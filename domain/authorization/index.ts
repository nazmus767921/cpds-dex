export const ROLES = ["admin", "editor", "viewer"] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS_BN: Record<Role, string> = {
  admin: "অ্যাডমিন",
  editor: "এডিটর",
  viewer: "ভিউয়ার",
};

export const PERMISSIONS = [
  "people:view",
  "people:create",
  "people:update",
  "people:archive",
  "imports:manage",
  "groups:view",
  "groups:create",
  "groups:update",
  "groups:assign",
  "reports:view",
  "reports:generate",
  "reports:export",
  "reports:configure",
  "users:manage",
  "audit:view",
  "settings:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS_MAP: Record<Role, readonly Permission[]> = {
  admin: PERMISSIONS,
  editor: [
    "people:view",
    "people:create",
    "people:update",
    "imports:manage",
    "groups:view",
    "groups:create",
    "groups:update",
    "groups:assign",
    "reports:view",
    "reports:generate",
    "reports:export",
    "reports:configure",
  ],
  viewer: [
    "people:view",
    "groups:view",
    "reports:view",
    "reports:generate",
    "reports:export",
  ],
};

export function isValidRole(value: unknown): value is Role {
  return (
    typeof value === "string" && (ROLES as readonly string[]).includes(value)
  );
}

export function getPermissionsForRole(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS_MAP[role];
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS_MAP[role].includes(permission);
}
