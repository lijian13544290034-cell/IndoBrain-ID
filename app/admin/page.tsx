import { redirect } from 'next/navigation';
import AdminDashboard from '@/components/AdminDashboard';
import AccountLogoutActions from '@/components/AccountLogoutActions';
import { getCurrentAccountUser, requireSuperAdmin } from '@/lib/account/auth';
import { initialStudentPassword } from '@/lib/account/config';
import { learnerHomePath } from '@/lib/account/post-login-destination';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getCurrentAccountUser();
  if (!user) redirect('/login?next=%2Fadmin');
  if (user.must_change_password) redirect('/change-initial-password');
  try {
    await requireSuperAdmin();
  } catch {
    redirect('/account');
  }
  const initialPassword = initialStudentPassword();
  return <main className="mx-auto min-h-screen w-full max-w-6xl px-5 py-10 sm:px-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <a href={learnerHomePath(user.learning_direction)} className="inline-flex min-h-11 items-center rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-800 hover:bg-stone-50">
          Masuk ke Belajar（进入学习端）
        </a>
        <p className="mt-7 text-sm text-gray-400">IndoBrain Commercial</p>
        <h1 className="mt-2 text-3xl font-semibold">Admin（管理后台）</h1>
        <p className="mt-2 text-sm text-gray-500">仅 SUPER_ADMIN 可创建和管理账号。</p>
      </div>
      <AccountLogoutActions />
    </header>
    <div className="mt-8"><AdminDashboard initialPassword={initialPassword} /></div>
  </main>;
}
