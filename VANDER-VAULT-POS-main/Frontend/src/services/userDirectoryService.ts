import apiClient from '@/api/apiClient';
import { unwrapList } from '@/services/posService';

const DISPLAY_TO_API_ROLE: Record<string, string> = {
  hr: 'hr_manager',
  tax: 'tax_handler',
  employee: 'employee',
  admin: 'admin',
  cashier: 'cashier',
  inventory_officer: 'inventory_officer',
  manufacturing_manager: 'manufacturing_manager',
};

export function toApiRole(role: string): string {
  return DISPLAY_TO_API_ROLE[role] ?? role;
}

export type StoreUserRow = {
  id: number;
  username: string;
  email: string;
  role: string;
  first_name: string;
  last_name: string;
  last_login: string | null;
  is_active: boolean;
  primary_role: number | null;
  primary_role_slug: string | null;
};

export async function listStoreUsers(): Promise<StoreUserRow[]> {
  const { data } = await apiClient.get<StoreUserRow[] | { results?: StoreUserRow[] }>('users/list/');
  return unwrapList<StoreUserRow>(data);
}

export async function createStoreEmployee(payload: {
  email: string;
  password: string;
  first_name: string;
  last_name?: string;
  username?: string;
  role: string;
}): Promise<StoreUserRow> {
  const { data } = await apiClient.post<StoreUserRow>('users/employees/', {
    ...payload,
    role: toApiRole(payload.role),
  });
  return data;
}

export async function patchStoreUserPrimaryRole(
  userId: number,
  primaryRoleId: number | null,
  newRole?: string | null
): Promise<StoreUserRow> {
  const payload: Record<string, unknown> = { primary_role: primaryRoleId };
  if (newRole) payload.new_role = toApiRole(newRole);
  const { data } = await apiClient.patch<StoreUserRow>(`users/employees/${userId}/`, payload);
  return data;
}

export async function fetchUserDirectPermissions(userId: number): Promise<string[]> {
  const { data } = await apiClient.get<{ codenames: string[] }>(`users/employees/${userId}/permissions/`);
  return data.codenames;
}

export async function saveUserDirectPermissions(userId: number, codenames: string[]): Promise<void> {
  await apiClient.put(`users/employees/${userId}/permissions/`, { codenames });
}
