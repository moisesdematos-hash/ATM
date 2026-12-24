export const USER_ROLES = [
  "client",
  "transporter",
  "enterprise_admin",
  "enterprise_member",
  "admin",
  "super_admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type PortalKey = "cliente" | "transportador" | "empresa" | "admin";

export const ROLE_LABELS: Record<UserRole, string> = {
  client: "Cliente",
  transporter: "Transportador / Motorista",
  enterprise_admin: "Administrador Empresarial",
  enterprise_member: "Colaborador Empresarial",
  admin: "Administrador da Plataforma",
  super_admin: "Super Administrador",
};

const PORTAL_ACCESS_MATRIX: Record<PortalKey, readonly UserRole[]> = {
  cliente: ["client", "enterprise_admin", "enterprise_member", "admin", "super_admin"],
  transportador: ["transporter", "admin", "super_admin"],
  empresa: ["enterprise_admin", "enterprise_member", "admin", "super_admin"],
  admin: ["admin", "super_admin"],
};

export function canAccessPortal(role: UserRole, portal: PortalKey): boolean {
  return PORTAL_ACCESS_MATRIX[portal].includes(role);
}

export function isAdminRole(role: UserRole): boolean {
  return role === "admin" || role === "super_admin";
}
