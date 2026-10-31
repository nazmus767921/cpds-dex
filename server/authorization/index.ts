import {
  hasPermission,
  type Permission,
  type Role,
} from "@/domain/authorization";
import { getCurrentActor } from "@/server/auth";

export interface AuthenticatedActor {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
}

export type AuthErrorCode = "UNAUTHENTICATED" | "ACCOUNT_INACTIVE" | "FORBIDDEN";

export class AppAuthError extends Error {
  readonly code: AuthErrorCode;
  readonly status: 401 | 403;

  constructor(code: AuthErrorCode, message?: string) {
    const defaultMessages: Record<AuthErrorCode, string> = {
      UNAUTHENTICATED: "লগইন করা আবশ্যক (Authentication required).",
      ACCOUNT_INACTIVE:
        "আপনার অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে (Account is inactive).",
      FORBIDDEN:
        "এই কাজের জন্য আপনার অনুমতি নেই (Insufficient permissions).",
    };
    super(message ?? defaultMessages[code]);
    this.name = "AppAuthError";
    this.code = code;
    this.status = code === "UNAUTHENTICATED" ? 401 : 403;
  }
}

export function assertAuthenticatedActor(
  actor: AuthenticatedActor | null | undefined
): AuthenticatedActor {
  if (!actor) {
    throw new AppAuthError("UNAUTHENTICATED");
  }
  if (!actor.isActive) {
    throw new AppAuthError("ACCOUNT_INACTIVE");
  }
  return actor;
}

export function assertPermission(
  actor: AuthenticatedActor | null | undefined,
  permission: Permission
): AuthenticatedActor {
  const verifiedActor = assertAuthenticatedActor(actor);
  if (!hasPermission(verifiedActor.role, permission)) {
    throw new AppAuthError("FORBIDDEN");
  }
  return verifiedActor;
}

export function assertRole(
  actor: AuthenticatedActor | null | undefined,
  allowedRoles: readonly Role[]
): AuthenticatedActor {
  const verifiedActor = assertAuthenticatedActor(actor);
  if (!allowedRoles.includes(verifiedActor.role)) {
    throw new AppAuthError("FORBIDDEN");
  }
  return verifiedActor;
}

export async function requireAuth(
  customHeaders?: Headers
): Promise<AuthenticatedActor> {
  const actor = await getCurrentActor(customHeaders);
  return assertAuthenticatedActor(actor);
}

export async function requirePermission(
  permission: Permission,
  customHeaders?: Headers
): Promise<AuthenticatedActor> {
  const actor = await getCurrentActor(customHeaders);
  return assertPermission(actor, permission);
}

export async function requireRole(
  allowedRoles: readonly Role[],
  customHeaders?: Headers
): Promise<AuthenticatedActor> {
  const actor = await getCurrentActor(customHeaders);
  return assertRole(actor, allowedRoles);
}
