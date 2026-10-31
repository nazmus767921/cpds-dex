import { randomUUID } from "node:crypto";
import { and, count, desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import {
  account,
  designations,
  session,
  user,
} from "@/server/db/schema";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import type { Role } from "@/domain/authorization";
import { DEFAULT_DESIGNATIONS } from "@/domain/designations/default-catalogue";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import { hashUserPassword } from "@/server/auth/password";
import {
  createUserSchema,
  setUserActiveStatusSchema,
  updateUserRoleSchema,
} from "../schemas/user-schemas";

export type UserDomainErrorCode =
  | "EMAIL_ALREADY_EXISTS"
  | "USER_NOT_FOUND"
  | "LAST_ADMIN_REQUIRED"
  | "SELF_DEACTIVATION_FORBIDDEN"
  | "SELF_ROLE_CHANGE_FORBIDDEN"
  | "VALIDATION_ERROR";

export class UserDomainError extends Error {
  readonly code: UserDomainErrorCode;

  constructor(code: UserDomainErrorCode, message: string) {
    super(message);
    this.name = "UserDomainError";
    this.code = code;
  }
}

export interface UserSummaryDTO {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function normalizeUserEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateAdminSafetyInvariant(params: {
  targetUser: { id: string; role: Role; isActive: boolean };
  actorId: string;
  nextRole?: Role;
  nextIsActive?: boolean;
  activeAdminCount: number;
}): void {
  const { targetUser, actorId, nextRole, nextIsActive, activeAdminCount } =
    params;

  if (nextIsActive === false && targetUser.id === actorId) {
    throw new UserDomainError(
      "SELF_DEACTIVATION_FORBIDDEN",
      "নিজের অ্যাকাউন্ট নিজে নিষ্ক্রিয় করা যাবে না (You cannot deactivate your own account)."
    );
  }

  if (
    nextRole !== undefined &&
    nextRole !== targetUser.role &&
    targetUser.id === actorId
  ) {
    throw new UserDomainError(
      "SELF_ROLE_CHANGE_FORBIDDEN",
      "নিজের অ্যাকাউন্টের ভূমিকা নিজে পরিবর্তন করা যাবে না (You cannot change your own role)."
    );
  }

  const wasActiveAdmin =
    targetUser.role === "admin" && targetUser.isActive === true;
  const willRemainActiveAdmin =
    (nextRole ?? targetUser.role) === "admin" &&
    (nextIsActive ?? targetUser.isActive) === true;

  if (wasActiveAdmin && !willRemainActiveAdmin && activeAdminCount <= 1) {
    throw new UserDomainError(
      "LAST_ADMIN_REQUIRED",
      "সিস্টেমে অন্তত একজন সক্রিয় অ্যাডমিন থাকতে হবে (At least one active Admin is required)."
    );
  }
}

export async function listUsers(
  actor: AuthenticatedActor | null | undefined
): Promise<UserSummaryDTO[]> {
  assertPermission(actor, "users:manage");

  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })
    .from(user)
    .orderBy(desc(user.createdAt));

  return rows;
}

export async function createUserByAdmin(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown
): Promise<UserSummaryDTO> {
  const verifiedActor = assertPermission(actor, "users:manage");

  const parsed = createUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new UserDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "অবৈধ তথ্য প্রদান করা হয়েছে।"
    );
  }

  const normalizedEmail = normalizeUserEmail(parsed.data.email);
  const passwordHash = await hashUserPassword(parsed.data.password);

  return await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, normalizedEmail))
      .limit(1);

    if (existing) {
      throw new UserDomainError(
        "EMAIL_ALREADY_EXISTS",
        "এই ইমেইল দিয়ে ইতোমধ্যে একটি অ্যাকাউন্ট রয়েছে (Email already exists)."
      );
    }

    const userId = randomUUID();
    const now = new Date();

    const [created] = await tx
      .insert(user)
      .values({
        id: userId,
        name: parsed.data.name,
        email: normalizedEmail,
        emailVerified: true,
        role: parsed.data.role,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      });

    await tx.insert(account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    });

    await recordAuditEvent(tx, {
      actorUserId: verifiedActor.id,
      action: "user.created",
      entityType: "user",
      entityId: userId,
      afterState: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        isActive: created.isActive,
      },
    });

    return created;
  });
}

export async function updateUserRoleByAdmin(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown
): Promise<UserSummaryDTO> {
  const verifiedActor = assertPermission(actor, "users:manage");

  const parsed = updateUserRoleSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new UserDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "অবৈধ তথ্য প্রদান করা হয়েছে।"
    );
  }

  return await db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(user)
      .where(eq(user.id, parsed.data.userId))
      .limit(1);

    if (!target) {
      throw new UserDomainError(
        "USER_NOT_FOUND",
        "ব্যবহারকারী পাওয়া যায়নি (User not found)."
      );
    }

    const [{ value: activeAdminCount }] = await tx
      .select({ value: count() })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.isActive, true)));

    validateAdminSafetyInvariant({
      targetUser: {
        id: target.id,
        role: target.role,
        isActive: target.isActive,
      },
      actorId: verifiedActor.id,
      nextRole: parsed.data.role,
      activeAdminCount,
    });

    const [updated] = await tx
      .update(user)
      .set({
        role: parsed.data.role,
        updatedAt: new Date(),
      })
      .where(eq(user.id, target.id))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      });

    await recordAuditEvent(tx, {
      actorUserId: verifiedActor.id,
      action: "user.role_updated",
      entityType: "user",
      entityId: target.id,
      beforeState: { role: target.role },
      afterState: { role: updated.role },
    });

    return updated;
  });
}

export async function setUserActiveStatusByAdmin(
  actor: AuthenticatedActor | null | undefined,
  rawInput: unknown
): Promise<UserSummaryDTO> {
  const verifiedActor = assertPermission(actor, "users:manage");

  const parsed = setUserActiveStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new UserDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "অবৈধ তথ্য প্রদান করা হয়েছে।"
    );
  }

  return await db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(user)
      .where(eq(user.id, parsed.data.userId))
      .limit(1);

    if (!target) {
      throw new UserDomainError(
        "USER_NOT_FOUND",
        "ব্যবহারকারী পাওয়া যায়নি (User not found)."
      );
    }

    const [{ value: activeAdminCount }] = await tx
      .select({ value: count() })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.isActive, true)));

    validateAdminSafetyInvariant({
      targetUser: {
        id: target.id,
        role: target.role,
        isActive: target.isActive,
      },
      actorId: verifiedActor.id,
      nextIsActive: parsed.data.isActive,
      activeAdminCount,
    });

    const [updated] = await tx
      .update(user)
      .set({
        isActive: parsed.data.isActive,
        updatedAt: new Date(),
      })
      .where(eq(user.id, target.id))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      });

    if (!parsed.data.isActive) {
      await tx.delete(session).where(eq(session.userId, target.id));
    }

    await recordAuditEvent(tx, {
      actorUserId: verifiedActor.id,
      action: parsed.data.isActive
        ? "user.activated"
        : "user.deactivated",
      entityType: "user",
      entityId: target.id,
      beforeState: { isActive: target.isActive },
      afterState: { isActive: updated.isActive },
    });

    return updated;
  });
}

export async function bootstrapInitialAdminAndDesignations(params: {
  email: string;
  password: string;
  name: string;
}): Promise<{ adminUserId: string; designationsCount: number }> {
  const normalizedEmail = normalizeUserEmail(params.email);
  const passwordHash = await hashUserPassword(params.password);

  return await db.transaction(async (tx) => {
    for (const item of DEFAULT_DESIGNATIONS) {
      await tx
        .insert(designations)
        .values({
          code: item.code,
          nameBn: item.nameBn,
          category: item.category,
          badgeTypeLabel: item.badgeTypeLabel,
          reportPriority: item.reportPriority,
          positionOrder: item.positionOrder,
          isActive: true,
        })
        .onConflictDoUpdate({
          target: designations.code,
          set: {
            nameBn: item.nameBn,
            category: item.category,
            badgeTypeLabel: item.badgeTypeLabel,
            reportPriority: item.reportPriority,
            positionOrder: item.positionOrder,
            updatedAt: new Date(),
          },
        });
    }

    const [existingUser] = await tx
      .select()
      .from(user)
      .where(eq(user.email, normalizedEmail))
      .limit(1);

    const now = new Date();
    let adminUserId: string;

    if (existingUser) {
      adminUserId = existingUser.id;
      await tx
        .update(user)
        .set({
          name: params.name,
          role: "admin",
          isActive: true,
          emailVerified: true,
          updatedAt: now,
        })
        .where(eq(user.id, existingUser.id));

      const [existingCredential] = await tx
        .select()
        .from(account)
        .where(
          and(
            eq(account.userId, existingUser.id),
            eq(account.providerId, "credential")
          )
        )
        .limit(1);

      if (existingCredential) {
        await tx
          .update(account)
          .set({ password: passwordHash, updatedAt: now })
          .where(eq(account.id, existingCredential.id));
      } else {
        await tx.insert(account).values({
          id: randomUUID(),
          accountId: existingUser.id,
          providerId: "credential",
          userId: existingUser.id,
          password: passwordHash,
          createdAt: now,
          updatedAt: now,
        });
      }
    } else {
      adminUserId = randomUUID();
      await tx.insert(user).values({
        id: adminUserId,
        name: params.name,
        email: normalizedEmail,
        emailVerified: true,
        role: "admin",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      await tx.insert(account).values({
        id: randomUUID(),
        accountId: adminUserId,
        providerId: "credential",
        userId: adminUserId,
        password: passwordHash,
        createdAt: now,
        updatedAt: now,
      });
    }

    await recordAuditEvent(tx, {
      actorUserId: adminUserId,
      action: "system.bootstrap_admin",
      entityType: "user",
      entityId: adminUserId,
      afterState: {
        email: normalizedEmail,
        role: "admin",
        designationsCount: DEFAULT_DESIGNATIONS.length,
      },
    });

    return {
      adminUserId,
      designationsCount: DEFAULT_DESIGNATIONS.length,
    };
  });
}
