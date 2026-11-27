export const roles = [
  "super_admin",
  "admin",
  "editor",
  "reviewer",
  "viewer",
] as const;
export type AdminRole = (typeof roles)[number];
export const modules = [
  "content",
  "social",
  "media",
  "resources",
  "operations",
  "backup",
  "users",
  "security",
  "audit",
] as const;
export type AdminModule = (typeof modules)[number];
export const actions = [
  "view",
  "create",
  "edit",
  "delete",
  "publish",
  "manage",
] as const;
export type AdminAction = (typeof actions)[number];
export type Grants = Partial<Record<AdminModule, AdminAction[]>>;
export const roleLabels: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  editor: "Editor",
  reviewer: "Reviewer",
  viewer: "Viewer",
};
export const moduleLabels: Record<AdminModule, string> = {
  content: "Nội dung website",
  social: "Facebook / TikTok",
  media: "Hình ảnh / merchandise / ấn phẩm",
  resources: "Tài nguyên game hai map",
  operations: "Thông báo / bảo trì",
  backup: "Sao lưu / xuất dữ liệu",
  users: "Tài khoản / phân quyền",
  security: "Bảo mật / hệ thống",
  audit: "Nhật ký hoạt động",
};
export const roleGrants: Record<AdminRole, Grants> = {
  super_admin: Object.fromEntries(modules.map((m) => [m, [...actions]])),
  admin: {
    content: ["view", "create", "edit", "delete", "publish"],
    social: ["view", "create", "edit", "delete", "publish"],
    media: ["view", "create", "edit", "delete", "publish"],
    resources: ["view", "create", "edit", "delete", "publish"],
    operations: ["view", "edit", "publish"],
    backup: ["view"],
  },
  editor: {
    content: ["view", "create", "edit"],
    social: ["view", "create", "edit"],
    media: ["view", "create", "edit"],
    resources: ["view", "create", "edit"],
  },
  reviewer: {
    content: ["view"],
    social: ["view"],
    media: ["view"],
    resources: ["view", "publish"],
  },
  viewer: {
    content: ["view"],
    social: ["view"],
    media: ["view"],
    resources: ["view"],
  },
};
export interface AdminIdentity {
  id: string;
  username: string;
  role: AdminRole;
  grants: Grants;
  version: number;
  status: "active" | "locked";
  createdAt?: string;
  lastLoginAt?: string;
  legacy?: boolean;
}
export function can(
  identity: Pick<AdminIdentity, "role" | "grants"> | null | undefined,
  module: AdminModule,
  action: AdminAction,
) {
  return (
    !!identity &&
    (identity.role === "super_admin" ||
      !!identity.grants[module]?.includes(action))
  );
}
