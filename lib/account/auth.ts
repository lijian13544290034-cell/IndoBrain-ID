import { cookies } from 'next/headers';
import { accountSessionCookieName } from './config';
import { findActiveSessionUser, hasRolePermission, hasSuperAdminRole } from './repository';

export async function getCurrentAccountUser() {
  const token = (await cookies()).get(accountSessionCookieName())?.value;
  if (!token) return null;
  try {
    return await findActiveSessionUser(token);
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  return requireSuperAdmin();
}

/** Commercial V1 deliberately exposes account administration to Super Admin only. */
export async function requireSuperAdmin() {
  const user = await getCurrentAccountUser();
  if (!user || !(await hasSuperAdminRole(user.id))) throw new Error('ADMIN_AUTH_REQUIRED');
  return user;
}

export async function requirePermission(permissionKey: string) {
  const user = await getCurrentAccountUser();
  if (!user || !(await hasRolePermission(user.id, permissionKey))) throw new Error('ADMIN_AUTH_REQUIRED');
  return user;
}
