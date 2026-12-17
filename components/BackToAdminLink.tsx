import { getCurrentAccountUser } from '@/lib/account/auth';
import { hasSuperAdminRole } from '@/lib/account/repository';

export default async function BackToAdminLink() {
  const user = await getCurrentAccountUser();
  if (!user || user.must_change_password || !(await hasSuperAdminRole(user.id).catch(() => false))) return null;

  return (
    <div className="mb-3 flex justify-end">
      <a href="/admin" className="inline-flex min-h-11 items-center rounded-xl border border-[var(--ib-border-soft)] bg-white px-4 text-sm font-semibold text-[var(--ib-primary)] hover:bg-[var(--ib-primary-soft)]">
        Kembali ke Admin（返回管理后台）
      </a>
    </div>
  );
}
