export type AdminRole = 'admin' | 'editor';

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  admin: 'Administradora',
  editor: 'Editora',
};
