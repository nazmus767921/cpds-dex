"use server";

import QRCode from "qrcode";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor, assertPermission } from "@/server/authorization";
import { db } from "@/server/db";
import { groups, people, user } from "@/server/db/schema";
import { eq, and } from "drizzle-orm";
import {
  createScannerSessionAsync,
  resolveScannerSessionByTokenAsync,
  findActiveScannerSessionForGroupAsync,
  recordScannerScanAddedAsync,
  recordScannerScanNotFoundAsync,
  recordScannerScanErrorAsync,
  resumeScannerSessionAsync,
  closeScannerSessionAsync,
  type ScannerSession,
} from "@/server/scanner/scanner-session-store";
import { expressAddMemberForActor } from "./express-checkin-actions";

export interface CompanionScanResult {
  httpStatus: number;
  body: {
    status: "added" | "not_found" | "error" | "paused";
    ansarId?: string;
    member?: { id: string; fullName: string; ansarId: string | null };
    message: string;
    session?: ScannerSession;
  };
}

/**
 * Creates an authorized scanner session for a group and generates a pairing QR code.
 */
export async function createScannerPairingSessionAction(input: {
  groupId: string;
  origin?: string;
}): Promise<
  | {
      success: true;
      data: {
        token: string;
        pairUrl: string;
        qrSvgDataUrl: string;
        session: ScannerSession;
      };
    }
  | { success: false; error: string }
> {
  try {
    const actor = await getCurrentActor();
    const verifiedActor = assertAuthenticatedActor(actor);
    assertPermission(verifiedActor, "groups:assign");

    const [groupRecord] = await db
      .select({
        id: groups.id,
        leaderName: people.fullName,
        exportSlug: groups.exportSlugOverride,
      })
      .from(groups)
      .innerJoin(people, eq(groups.leaderPersonId, people.id))
      .where(and(eq(groups.id, input.groupId), eq(groups.status, "active")))
      .limit(1);

    if (!groupRecord) {
      return { success: false, error: "গ্রুপটি পাওয়া যায়নি বা সক্রিয় নয়।" };
    }

    const groupName = groupRecord.exportSlug || groupRecord.leaderName;

    // Reuse existing active session if one already exists for this group and operator
    const existing = await findActiveScannerSessionForGroupAsync(
      input.groupId,
      verifiedActor.id
    );
    let session = existing?.session;
    let token = existing?.token;

    if (!session || !token) {
      const created = await createScannerSessionAsync({
        groupId: input.groupId,
        groupName,
        actor: verifiedActor,
      });
      session = created.session;
      token = created.token;
    }

    const origin =
      input.origin?.trim() ||
      process.env.BETTER_AUTH_URL ||
      "http://localhost:3000";

    const pairUrl = `${origin.replace(/\/$/, "")}/scan/${encodeURIComponent(token)}`;

    const qrSvgDataUrl = await QRCode.toDataURL(pairUrl, {
      type: "image/png",
      width: 320,
      margin: 1,
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
    });

    return {
      success: true,
      data: {
        token,
        pairUrl,
        qrSvgDataUrl,
        session,
      },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "স্ক্যানার সেশন তৈরি করতে ব্যর্থ হয়েছে।",
    };
  }
}

/**
 * Validates the token and retrieves current session state.
 */
export async function getScannerPairingSessionAction(token: string): Promise<{
  success: boolean;
  session?: ScannerSession;
  error?: string;
}> {
  const session = await resolveScannerSessionByTokenAsync(token);
  if (!session) {
    return { success: false, error: "অবৈধ বা মেয়াদোত্তীর্ণ স্ক্যানার সেশন।" };
  }
  return { success: true, session };
}

/**
 * Checks if the current authenticated user already has an active scanner session for this group.
 */
export async function getActiveGroupScannerSessionAction(input: {
  groupId: string;
  origin?: string;
}): Promise<
  | {
      success: true;
      data: {
        token: string;
        pairUrl: string;
        qrSvgDataUrl: string;
        session: ScannerSession;
      };
    }
  | { success: false }
> {
  try {
    const actor = await getCurrentActor();
    if (!actor) return { success: false };

    const existing = await findActiveScannerSessionForGroupAsync(
      input.groupId,
      actor.id
    );
    if (!existing) return { success: false };

    const origin =
      input.origin?.trim() ||
      process.env.BETTER_AUTH_URL ||
      "http://localhost:3000";

    const pairUrl = `${origin.replace(/\/$/, "")}/scan/${encodeURIComponent(existing.token)}`;

    const qrSvgDataUrl = await QRCode.toDataURL(pairUrl, {
      type: "image/png",
      width: 320,
      margin: 1,
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
    });

    return {
      success: true,
      data: {
        token: existing.token,
        pairUrl,
        qrSvgDataUrl,
        session: existing.session,
      },
    };
  } catch {
    return { success: false };
  }
}

/**
 * Resumes scanner session from desktop (e.g. when QuickCreateMemberDialog finishes or closes).
 */
export async function resumeScannerPairingSessionAction(input: {
  token: string;
  reason?: "registered" | "skipped" | "cancelled";
}): Promise<{ success: boolean; session?: ScannerSession }> {
  const session = await resumeScannerSessionAsync(input.token, input.reason);
  if (!session) {
    return { success: false };
  }
  return { success: true, session };
}

/**
 * Closes scanner pairing session.
 */
export async function closeScannerPairingSessionAction(input: {
  token: string;
}): Promise<{ success: boolean }> {
  const session = await closeScannerSessionAsync(input.token);
  return { success: Boolean(session) };
}

/**
 * Processes a scanned 1D barcode on behalf of the paired mobile companion.
 */
export async function processCompanionScan(
  token: string,
  rawAnsarId: string
): Promise<CompanionScanResult> {
  const session = await resolveScannerSessionByTokenAsync(token);
  if (!session) {
    return {
      httpStatus: 401,
      body: {
        status: "error",
        message: "অবৈধ বা মেয়াদোত্তীর্ণ স্ক্যানার সেশন। পুনরায় পিসির QR স্ক্যান করুন।",
      },
    };
  }

  // 1. Check if paused for registration
  if (session.status === "paused_for_registration") {
    return {
      httpStatus: 409,
      body: {
        status: "paused",
        ansarId: session.pendingAnsarId ?? undefined,
        message: "পিসিতে নতুন সদস্যের তথ্য পূরণ চলছে। অনুগ্রহ করে অপেক্ষা করুন।",
        session,
      },
    };
  }

  const cleanAnsarId = rawAnsarId.trim().toUpperCase();
  if (!cleanAnsarId) {
    return {
      httpStatus: 400,
      body: {
        status: "error",
        message: "বারকোড থেকে কোনো আইডি পাওয়া যায়নি।",
      },
    };
  }

  // 2. Fetch issuing actor and verify active status & permission
  const [actorRow] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    })
    .from(user)
    .where(eq(user.id, session.actorId))
    .limit(1);

  if (!actorRow || !actorRow.isActive) {
    return {
      httpStatus: 403,
      body: {
        status: "error",
        message: "পিসি ব্যবহারকারীর অ্যাকাউন্টটি নিষ্ক্রিয়।",
      },
    };
  }

  const actor = {
    id: actorRow.id,
    name: actorRow.name,
    email: actorRow.email,
    role: actorRow.role,
    isActive: actorRow.isActive,
  };

  // 3. Delegate to domain expressAddMemberForActor
  const result = await expressAddMemberForActor({
    groupId: session.groupId,
    ansarId: cleanAnsarId,
    actor,
  });

  if (result.success && result.data) {
    const updatedSession = await recordScannerScanAddedAsync(token, {
      ansarId: result.data.ansarId || cleanAnsarId,
      memberName: result.data.fullName,
    });

    return {
      httpStatus: 200,
      body: {
        status: "added",
        ansarId: result.data.ansarId || cleanAnsarId,
        member: result.data,
        message: `${result.data.fullName} গ্রুপে যুক্ত হয়েছেন`,
        session: updatedSession ?? undefined,
      },
    };
  }

  if (!result.success && "notFound" in result && result.notFound) {
    const updatedSession = await recordScannerScanNotFoundAsync(token, cleanAnsarId);
    return {
      httpStatus: 200,
      body: {
        status: "not_found",
        ansarId: cleanAnsarId,
        message: `আইডি নম্বর ${cleanAnsarId} ডাটাবেজে নেই। পিসির পর্দায় তথ্য পূরণ করুন।`,
        session: updatedSession ?? undefined,
      },
    };
  }

  const errorMsg =
    (!result.success && "error" in result ? result.error : null) ||
    "সদস্য যুক্ত করতে ব্যর্থ হয়েছে।";
  const updatedSession = await recordScannerScanErrorAsync(
    token,
    cleanAnsarId,
    errorMsg
  );
  return {
    httpStatus: 400,
    body: {
      status: "error",
      ansarId: cleanAnsarId,
      message: errorMsg,
      session: updatedSession ?? undefined,
    },
  };
}
