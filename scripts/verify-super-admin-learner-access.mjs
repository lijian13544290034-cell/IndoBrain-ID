import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  learnerHomePath,
  resolvePostLoginDestination,
  safePostLoginDestination,
} from '../lib/account/post-login-destination.ts';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const superAdmin = { isSuperAdmin: true, learningDirection: 'ZH_TO_ID', mustChangePassword: false };
const learner = { isSuperAdmin: false, learningDirection: 'ZH_TO_ID', mustChangePassword: false };

// Super Admin returns to the Indonesian learner route that initiated login.
assert.equal(resolvePostLoginDestination(superAdmin, '/micro-scenes?module=factory&scene=N01'), '/micro-scenes?module=factory&scene=N01');
assert.equal(resolvePostLoginDestination(superAdmin, '/'), '/');
// Direct admin login keeps the established admin default and explicit admin destinations.
assert.equal(resolvePostLoginDestination(superAdmin), '/admin');
assert.equal(resolvePostLoginDestination(superAdmin, '/admin'), '/admin');
assert.equal(learnerHomePath('ZH_TO_ID'), '/');
assert.equal(learnerHomePath('ID_TO_ZH'), '/learn-chinese');
// A regular learner cannot use `next` to enter Admin.
assert.equal(resolvePostLoginDestination(learner, '/admin'), '/');
assert.equal(resolvePostLoginDestination({ ...learner, learningDirection: 'ID_TO_ZH' }, '/admin/users'), '/learn-chinese');
// Existing Mandarin learner routing remains intact.
assert.equal(resolvePostLoginDestination({ ...learner, learningDirection: 'ID_TO_ZH' }, '/learn-chinese/level-2/31'), '/learn-chinese/level-2/31');
// Unsafe or looping destinations are rejected.
for (const unsafe of ['https://example.com', '//example.com', '/\\example.com', '/login?next=/admin', '/api/admin/users']) {
  assert.equal(safePostLoginDestination(unsafe), null);
}
assert.equal(resolvePostLoginDestination({ ...superAdmin, mustChangePassword: true }, '/'), '/change-initial-password');

const proxy = read('proxy.ts');
assert.match(proxy, /findActiveSessionUser\(token\)/);
assert.match(proxy, /request\.cookies\.get\(accountSessionCookieName\(\)\)/);
assert.match(proxy, /if \(await hasSuperAdminRole\(user\.id\)\) return NextResponse\.next\(\)/);
assert.ok(proxy.indexOf('await hasSuperAdminRole(user.id)') < proxy.indexOf("await hasMembershipPermission(user.membership_code, 'learning.access')"));
assert.match(proxy, /request\.nextUrl\.pathname}\$\{request\.nextUrl\.search/);

const loginPage = read('app/login/page.tsx');
assert.match(loginPage, /PhoneLoginForm nextPath=\{nextPath\}/);
assert.match(loginPage, /if \(user\) \{\s+redirect\(resolvePostLoginDestination/);
const loginForm = read('components/PhoneLoginForm.tsx');
assert.match(loginForm, /window\.location\.replace\(resolvePostLoginDestination/);
assert.match(loginForm, /setLearningProfileScope\(`\$\{data\.user\.publicId}:\$\{data\.user\.learningDirection}`\)/);
assert.doesNotMatch(loginForm, /clearLearningProfileScope/);

// The same account/direction scope remains selected while navigating between Admin and learning.
const profile = read('lib/learning-profile.ts');
assert.match(profile, /const scopeKey = 'indobrain_learning_profile_scope'/);
assert.match(profile, /`\$\{storageKey}:\$\{scope \|\| 'guest'}`/);
assert.match(profile, /window\.localStorage\.setItem\(scopedStorageKey\(\), JSON\.stringify\(profile\)\)/);

// Admin authorization stays server-side and ordinary learners remain isolated.
const adminPage = read('app/admin/page.tsx');
assert.match(adminPage, /requireSuperAdmin\(\)/);
assert.match(adminPage, /<a href=\{learnerHomePath\(user\.learning_direction\)\}/);
const returnLink = read('components/BackToAdminLink.tsx');
assert.match(returnLink, /await hasSuperAdminRole\(user\.id\)/);
assert.match(returnLink, /<a href="\/admin"/);
for (const home of ['app/page.tsx', 'app/learn-chinese/page.tsx']) {
  assert.match(read(home), /adminLink=\{<BackToAdminLink \/>}/);
}
assert.doesNotMatch(read('components/AccountLogoutActions.tsx'), /切换账号/);
const auth = read('lib/account/auth.ts');
assert.match(auth, /findActiveSessionUser\(token\)/);
assert.match(auth, /hasSuperAdminRole\(user\.id\)/);
assert.match(read('lib/account/repository.ts'), /getUserRoles\(userId\)\)\.includes\('SUPER_ADMIN'\)/);
// No login or routing code mutates the account's learning direction or learning records.
for (const path of ['components/PhoneLoginForm.tsx', 'app/api/auth/login/route.ts', 'proxy.ts']) {
  assert.doesNotMatch(read(path), /learning_direction\s*:/);
}

console.log('SUPER ADMIN LEARNER ACCESS VERIFIED');
