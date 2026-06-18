import apiClient from '@/api/apiClient';

export type PermissionRow = {
  id: number;
  codename: string;
  name: string;
  module: string;
};

export type RoleRow = {
  id: number;
  slug: string;
  name: string;
  description: string;
  permission_codenames: string[];
};

export async function listPermissionCatalog(): Promise<PermissionRow[]> {
  const { data } = await apiClient.get<PermissionRow[]>('rbac/permissions/');
  return data;
}

export async function listStoreRoles(): Promise<RoleRow[]> {
  const { data } = await apiClient.get<RoleRow[]>('rbac/roles/');
  return data;
}

export async function listEffectivePermissionCodenames(): Promise<string[]> {
  const { data } = await apiClient.get<string[]>('rbac/me/effective/');
  return data;
}
