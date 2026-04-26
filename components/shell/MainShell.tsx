'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase, Footprints, LayoutGrid, LineChart, Plus, Settings as SettingsIcon,
  Sparkles, Target, Users,
} from 'lucide-react';
import type { AppState } from '@/types';
import { StoreProvider } from '@/hooks/useStore';
import { useDaypart } from '@/hooks/useDaypart';
import { ToastProvider } from '@/hooks/useToast';
import { ConfirmProvider } from '@/hooks/useConfirm';
import { RecordModalProvider, useRecordModal } from '@/hooks/useRecordModal';
import { RecordModal } from '@/features/records/components/RecordModal';
import { formatDateEnShort } from '@/lib/domain/date';

type MenuItem = {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
};

const menuItems: MenuItem[] = [
  { href: '/',         label: '營運看板', icon: LayoutGrid },
  { href: '/goals',    label: '目標進度', icon: Target },
  { href: '/projects', label: '專案管理', icon: Briefcase },
  { href: '/partners', label: '客戶列表', icon: Users },
  { href: '/records',  label: '收支紀錄', icon: Footprints },
  { href: '/advanced', label: '進階探索', icon: LineChart },
];

const isActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');

const getPageTitle = (pathname: string) => {
  const match = menuItems.find(i => isActive(pathname, i.href));
  if (match) return match.label;
  if (pathname.startsWith('/settings')) return '系統設定';
  return 'SoleFlow';
};

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const { openAdd, state: modalState, close: closeModal } = useRecordModal();
  const [scrolled, setScrolled] = useState(false);
  // Today's date is rendered into HTML and would mismatch between SSR (server's TZ)
  // and hydration (user's TZ) at midnight boundaries — defer to a client useEffect.
  const [todayLabel, setTodayLabel] = useState('');

  useDaypart();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setTodayLabel(formatDateEnShort(new Date()));
  }, []);

  const settingsActive = pathname.startsWith('/settings');

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col md:flex-row text-sm md:text-base">
      <aside className="hidden md:flex w-72 flex-col bg-white border-r border-stone-100 h-screen sticky top-0 z-30">
        <div className="p-8 pb-6">
          <Link
            href="/"
            className="serif-font font-bold text-primary tracking-wider text-2xl flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <Sparkles size={22} className="text-accent animate-float" />
            SoleFlow
          </Link>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {menuItems.map(item => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 font-bold ${active ? 'bg-primary/5 text-primary shadow-sm' : 'text-stone-400 hover:bg-stone-50 hover:text-ink'}`}
              >
                <item.icon size={20} strokeWidth={active ? 2.5 : 2} />
                <span className="tracking-wide">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-6 mt-auto">
          <Link
            href="/settings"
            className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl transition-all ${settingsActive ? 'bg-stone-100 text-ink font-bold' : 'text-stone-400 hover:bg-stone-50'}`}
          >
            <SettingsIcon size={20} />
            <span className="tracking-wide font-bold">系統設定</span>
          </Link>
        </div>
      </aside>

      <header className={`md:hidden fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${scrolled ? 'bg-white/90 backdrop-blur-md shadow-sm' : 'bg-transparent'}`}>
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={20} className="text-primary" />
            <h1 className="text-lg font-bold serif-font text-ink">{getPageTitle(pathname)}</h1>
          </div>
          <div className="text-xs font-bold text-stone-400 bg-stone-100/50 px-2 py-1 rounded-lg min-w-[3.5rem] text-center">
            {todayLabel}
          </div>
        </div>
      </header>

      <main className="flex-1 relative bg-paper min-h-screen md:h-screen md:overflow-y-auto overflow-x-hidden pt-16 md:pt-0">
        <div className="p-5 md:p-12 max-w-6xl mx-auto pb-24 md:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="w-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <div className="fixed bottom-24 md:bottom-12 right-6 md:right-12 z-40">
        <button
          onClick={() => openAdd('INCOME')}
          className="group flex items-center justify-center w-14 h-14 bg-ink text-white rounded-full shadow-lg hover:scale-110 hover:shadow-xl transition-all duration-300 relative"
          title="記一筆"
        >
          <Plus size={28} />
          <span className="absolute right-full mr-4 bg-white text-ink text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            記一筆
          </span>
        </button>
      </div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-stone-100 flex justify-around items-center p-3 pb-safe-area z-40 shadow-soft">
        {menuItems.slice(0, 5).map(item => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 p-2 ${active ? 'text-primary' : 'text-stone-300'}`}
            >
              <item.icon size={24} strokeWidth={active ? 2.5 : 2} />
              <span className="text-[11px] font-bold">{item.label.slice(0, 2)}</span>
            </Link>
          );
        })}
      </nav>

      <RecordModal
        isOpen={modalState.open}
        onClose={closeModal}
        initialRecord={modalState.record}
        initialType={modalState.type}
      />
    </div>
  );
};

interface MainShellProps {
  children: React.ReactNode;
  initialState: AppState | null;
}

export const MainShell: React.FC<MainShellProps> = ({ children, initialState }) => (
  <StoreProvider initialState={initialState}>
    <ToastProvider>
      <ConfirmProvider>
        <RecordModalProvider>
          <Shell>{children}</Shell>
        </RecordModalProvider>
      </ConfirmProvider>
    </ToastProvider>
  </StoreProvider>
);
