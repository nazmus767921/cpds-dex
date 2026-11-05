import type { AuthenticatedActor } from "@/server/authorization";
import { LOCAL_OWNER } from "@/server/db/bootstrap";

/**
 * Desktop build: there is no login. Every request is performed by the single
 * local operator, who holds every permission. The optional `customHeaders`
 * parameter is kept so existing call sites compile unchanged.
 */
export async function getCurrentActor(
  _customHeaders?: Headers
): Promise<AuthenticatedActor | null> {
  return {
    id: LOCAL_OWNER.id,
    name: LOCAL_OWNER.name,
    email: LOCAL_OWNER.email,
    role: "admin",
    isActive: true,
  };
}
