'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CatalogExperience } from '@/lib/experience-catalog';
import { readLearningProfile, subscribeProfile } from '@/lib/learning-profile';
import { getLearningAchievementStats } from '@/lib/learning-achievements';
import { getIndonesiaPowerFromLearning } from '@/lib/v2/indonesia-power';
import { withSearchContext } from '@/lib/experience-navigation';
import { vocabularyLibrary } from '@/lib/vocabulary-library';
import IndonesiaPowerBadge from '@/components/IndonesiaPowerBadge';
import type { getContentStats } from '@/lib/content-stats';
import type { getMicroSceneStats } from '@/lib/micro-scenes';
import type { BasicSearchEntry } from '@/lib/basic-essentials';

type ProfileState = ReturnType<typeof readLearningProfile>;
type IconName = 'menu' | 'search' | 'scene' | 'book' | 'heart' | 'arrow';
type ContentStats = ReturnType<typeof getContentStats>;
type MicroSceneStats = ReturnType<typeof getMicroSceneStats>;

function Icon({ name }: { name: IconName }) {
  const common = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (name === 'menu') return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
  if (name === 'search') return <svg {...common}><circle cx="11" cy="11" r="6" /><path d="m20 20-4.2-4.2" /></svg>;
  if (name === 'scene') return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="m15.5 8.5-2.4 4.1-4.2 2.4 2.4-4.2Z" /><circle cx="12" cy="12" r="1" /></svg>;
  if (name === 'book') return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22Z" /><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5A2.5 2.5 0 0 1 20 22Z" /></svg>;
  if (name === 'heart') return <svg {...common}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.9-8.6a5.5 5.5 0 0 0-.1-7.8Z" /></svg>;
  return <svg {...common}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>;
}

export default function V2HomeDashboard({ catalog, contentStats, microSceneStats, basicSearchEntries, adminLink }: { catalog: readonly CatalogExperience[]; contentStats: ContentStats; microSceneStats: MicroSceneStats; basicSearchEntries: BasicSearchEntry[]; adminLink?: ReactNode }) {
  const [profile, setProfile] = useState<ProfileState | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setProfile(readLearningProfile());
    return subscribeProfile(() => setProfile(readLearningProfile()));
  }, []);

  const completed = profile?.completed ?? [];
  const catalogIds = useMemo(() => new Set(catalog.map((item) => item.id)), [catalog]);
  const completedCatalogIds = useMemo(() => completed.filter((id) => catalogIds.has(id)), [catalogIds, completed]);
  const continueExperience = useMemo(() => catalog.find((item) => !completed.includes(item.id)) ?? catalog[0], [catalog, completed]);
  const progress = catalog.length ? Math.round((completedCatalogIds.length / catalog.length) * 100) : 0;
  const achievements = useMemo(() => getLearningAchievementStats(completedCatalogIds, catalog), [catalog, completedCatalogIds]);
  const indonesiaPower = useMemo(() => getIndonesiaPowerFromLearning(achievements.completedExperienceCount, achievements.masteredHarvestCount), [achievements]);

  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('id-ID');
    if (!term) return [];
    const experiences = catalog
      .filter((item) => [item.id, item.task, item.indonesian, ...item.harvest].join(' ').toLocaleLowerCase('id-ID').includes(term))
      .slice(0, 5)
      .map((item) => ({ key: item.id, title: item.indonesian, detail: `${item.id} · ${item.task}`, href: withSearchContext(item.href, query), type: 'Experience' }));
    const basicEssentials = basicSearchEntries
      .filter((item) => item.searchText.includes(term))
      .slice(0, 5)
      .map((item) => ({ key: item.id, title: item.indonesian, detail: `${item.chinese} · 基础必会`, href: item.href, type: '基础必会' }));
    const vocabulary = vocabularyLibrary
      .filter((item) => [item.textId, item.textZh, ...item.tags].join(' ').toLocaleLowerCase('id-ID').includes(term))
      .slice(0, 5)
      .map((item) => ({ key: item.id, title: item.textId, detail: `${item.textZh} · ${item.id}`, href: '/vocabulary', type: '词库' }));
    return [...basicEssentials, ...experiences, ...vocabulary].slice(0, 8);
  }, [basicSearchEntries, catalog, query]);

  const quickLinks = [
    { href: '/love-indonesian', step: '♥', label: '印尼语恋爱大全', description: '真实恋爱口语 · 永久免费', count: `${contentStats.loveSceneCount} 句`, icon: 'heart' as const },
    { href: '/vocabulary', step: '词', label: '生词', description: '常用词汇与自然词组', count: `${contentStats.vocabularyCount} 个`, icon: 'book' as const },
    { href: '/basic-essentials', step: '1', label: '基础必会', description: '从最简单的开始', count: `${contentStats.basicEssentialsConceptCount} 个`, icon: 'book' as const },
    { href: '/micro-scenes', step: '2', label: '微场景', description: '马上会说', count: `${microSceneStats.visibleAssetCount} 个`, icon: 'scene' as const },
    { href: '/life?type=golden', step: '3', label: '黄金场景', description: '处理完整真实场景', count: `${contentStats.goldenSceneCount} 个`, icon: 'scene' as const },
  ];

  return <main className="v2-home mx-auto min-h-[100dvh] w-full max-w-6xl overflow-hidden px-5 pb-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8 sm:pb-10 sm:pt-8">
    <header data-home-part="brand-header" className="relative z-10 flex h-[68px] items-start justify-between sm:h-[80px]">
      <div><p className="font-serif text-[36px] font-bold leading-none tracking-tight text-[var(--ib-primary-strong)] sm:text-5xl">尼会说</p><div className="mt-1 flex items-center gap-2 text-[13px] leading-4 sm:text-sm"><span className="font-semibold tracking-wide text-[var(--ib-primary)]">IndoBrain</span><span aria-hidden="true" className="h-3 w-px bg-[var(--ib-border-soft)]" /><span className="text-[var(--ib-text-secondary)]">会说，机会更多。</span></div></div>
      <div className="flex items-center gap-1"><IndonesiaPowerBadge totalIndonesiaPower={indonesiaPower} size="compact" href="/about#learning-achievement" /><Link href="/about" aria-label="打开菜单" className="flex size-11 items-center justify-center rounded-2xl text-[var(--ib-primary-strong)] transition hover:bg-[var(--ib-primary-soft)] active:bg-[var(--ib-primary-soft)]"><Icon name="menu" /></Link></div>
    </header>

    {adminLink}

    <section data-home-part="search" className="relative mt-3">
      <label className="flex h-[52px] items-center gap-3 rounded-[18px] border border-[var(--ib-border-soft)] bg-[var(--ib-bg-card)] px-4 text-[var(--ib-text-secondary)] shadow-[var(--ib-shadow-card)] sm:px-5"><Icon name="search" /><span className="sr-only">统一搜索</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索场景、句子、词汇" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--ib-text-muted)] sm:text-base" /></label>
      {query.trim() && <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-[18px] border border-[var(--ib-border-soft)] bg-[var(--ib-bg-card)] p-2 shadow-xl">{results.length ? results.map((result) => <Link key={result.key} href={result.href} className="block rounded-xl px-4 py-3 transition hover:bg-[var(--ib-primary-soft)]"><p className="text-sm font-semibold text-[var(--ib-text-primary)]">{result.title}<span className="ml-2 text-xs font-normal text-[var(--ib-text-secondary)]">{result.type}</span></p><p className="mt-1 text-xs text-[var(--ib-text-secondary)]">{result.detail}</p></Link>) : <p className="px-4 py-5 text-sm text-[var(--ib-text-secondary)]">没有找到相关内容。</p>}</div>}
    </section>

    {continueExperience && <Link data-home-part="continue-learning" href={continueExperience.href} className="group relative mt-3 flex h-[88px] overflow-hidden rounded-[18px] border border-[var(--ib-border-soft)] bg-[var(--ib-bg-card)] px-4 py-2.5 shadow-[var(--ib-shadow-card)] transition hover:bg-[var(--ib-primary-soft)] active:bg-[var(--ib-primary-soft)]">
      <div className="min-w-0 pr-9"><p className="text-[13px] font-semibold leading-4 text-[var(--ib-primary)]">继续学习</p><h1 className="mt-1 truncate text-[18px] font-semibold leading-5 text-[var(--ib-text-primary)]">{continueExperience.task}</h1><p className="mt-1 truncate text-xs leading-4 text-[var(--ib-text-secondary)]">{continueExperience.module} · {continueExperience.id} · 进度 {progress}%</p></div>
      <span aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--ib-primary)] transition group-hover:translate-x-1"><Icon name="arrow" /></span>
      <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-[2px] overflow-hidden bg-[var(--ib-border-soft)]"><span className="block h-full bg-[var(--ib-primary)]" style={{ width: `${progress}%` }} /></span>
    </Link>}

    <section data-home-part="quick-start" className="mt-4">
      <h2 className="h-6 text-[16px] font-semibold leading-6 text-[var(--ib-text-primary)]">学习路径</h2>
      <div data-home-part="quick-links" className="mt-2 overflow-hidden rounded-[18px] border border-[var(--ib-border-soft)] bg-[var(--ib-bg-card)] shadow-[var(--ib-shadow-card)]">
        {quickLinks.map((link, index) => <Link key={link.href} href={link.href} className={`relative flex h-[66px] items-center gap-3 px-4 transition hover:bg-[var(--ib-primary-soft)] active:bg-[var(--ib-primary-soft)] ${index ? 'border-t border-[var(--ib-border-soft)]' : ''}`}><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--ib-primary-soft)] text-xs font-bold text-[var(--ib-primary)]">{link.step}</span><span className="shrink-0 text-[var(--ib-primary)]"><Icon name={link.icon} /></span><span className="min-w-0 flex-1"><span className="flex min-w-0 items-baseline gap-2"><span className="truncate text-[16px] font-semibold leading-5 text-[var(--ib-text-primary)]">{link.label}</span><span className="shrink-0 text-xs font-normal tabular-nums text-[var(--ib-text-secondary)]">{link.count}</span></span><span className="mt-0.5 block truncate text-[13px] leading-4 text-[var(--ib-text-secondary)]">{link.description}</span></span><span aria-hidden="true" className="shrink-0 text-[var(--ib-text-secondary)]"><Icon name="arrow" /></span></Link>)}
      </div>
    </section>
  </main>;
}
