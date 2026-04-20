import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase, Footprints, LayoutGrid, LineChart, Plus, Settings as SettingsIcon,
  Sparkles, Target, Users,
} from 'lucide-react';
import { StoreProvider } from './hooks/useStore';
import { PageId, useNavigation } from './hooks/useNavigation';
import { useDaypart } from './hooks/useDaypart';
import { ToastProvider } from './hooks/useToast';
import { AdvancedPage } from './components/AdvancedPage';
import { Dashboard } from './components/Dashboard';
import { GoalSection } from './components/GoalSection';
import { PartnersPage } from './components/PartnersPage';
import { ProjectsPage } from './components/ProjectsPage';
import { RecordModal } from './components/RecordModal';
import { RecordTimeline } from './components/RecordTimeline';
import { Settings } from './components/Settings';
import { Record, RecordType } from './types';

const menuItems = [
  { id: 'DASHBOARD' as const, label: '營運看板', icon: LayoutGrid },
  { id: 'GOALS' as const, label: '目標進度', icon: Target },
  { id: 'PROJECTS' as const, label: '專案管理', icon: Briefcase },
  { id: 'PARTNERS' as const, label: '客戶列表', icon: Users },
  { id: 'RECORDS' as const, label: '收支紀錄', icon: Footprints },
  { id: 'ADVANCED' as const, label: '進階探索', icon: LineChart },
];

const getPageTitle = (id: PageId) =>
  menuItems.find(i => i.id === id)?.label ?? 'SoleFlow';

const AppContent: React.FC = () => {
  const { currentPage, pageParams, scrolled, navigate } = useNavigation();
  useDaypart();
  const [modal, setModal] = useState<{ open: boolean; record: Record | null; type: RecordType }>({
    open: false,
    record: null,
    type: 'INCOME',
  });

  const openAdd = (type: RecordType = 'INCOME') => setModal({ open: true, record: null, type });
  const openEdit = (record: Record) => setModal({ open: true, record, type: record.type });
  const closeModal = () => setModal(prev => ({ ...prev, open: false }));

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col md:flex-row text-sm md:text-base">
      <aside className="hidden md:flex w-72 flex-col bg-white border-r border-stone-100 h-screen sticky top-0 z-30">
        <div className="p-8 pb-6">
          <button
            onClick={() => navigate('DASHBOARD')}
            className="serif-font font-bold text-primary tracking-wider text-2xl flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <Sparkles size={22} className="text-accent animate-float" />
            SoleFlow
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 font-bold ${currentPage === item.id ? 'bg-primary/5 text-primary shadow-sm' : 'text-stone-400 hover:bg-stone-50 hover:text-ink'}`}
            >
              <item.icon size={20} strokeWidth={currentPage === item.id ? 2.5 : 2} />
              <span className="tracking-wide">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6 mt-auto">
          <button
            onClick={() => navigate('SETTINGS')}
            className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl transition-all ${currentPage === 'SETTINGS' ? 'bg-stone-100 text-ink font-bold' : 'text-stone-400 hover:bg-stone-50'}`}
          >
            <SettingsIcon size={20} />
            <span className="tracking-wide font-bold">系統設定</span>
          </button>
        </div>
      </aside>

      <header className={`md:hidden fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${scrolled ? 'bg-white/90 backdrop-blur-md shadow-sm' : 'bg-transparent'}`}>
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={20} className="text-primary" />
            <h1 className="text-lg font-bold serif-font text-ink">{getPageTitle(currentPage)}</h1>
          </div>
          <div className="text-xs font-bold text-stone-400 bg-stone-100/50 px-2 py-1 rounded-lg">
            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </div>
        </div>
      </header>

      <main className="flex-1 relative bg-paper min-h-screen md:h-screen md:overflow-y-auto overflow-x-hidden pt-16 md:pt-0">
        <div className="p-5 md:p-12 max-w-6xl mx-auto pb-24 md:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="w-full"
            >
              {currentPage === 'DASHBOARD' && <Dashboard onAddRecord={openAdd} onNavigate={navigate} />}
              {currentPage === 'RECORDS' && <RecordTimeline onEdit={openEdit} initialFilter={pageParams?.filter as RecordType | undefined} />}
              {currentPage === 'GOALS' && <GoalSection />}
              {currentPage === 'PROJECTS' && <ProjectsPage initialProjectId={pageParams?.projectId as string | undefined} />}
              {currentPage === 'PARTNERS' && <PartnersPage />}
              {currentPage === 'ADVANCED' && <AdvancedPage />}
              {currentPage === 'SETTINGS' && <Settings onOpenClientManager={() => navigate('PARTNERS')} />}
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
        {menuItems.slice(0, 5).map(item => (
          <button
            key={item.id}
            onClick={() => navigate(item.id)}
            className={`flex flex-col items-center gap-1 p-2 ${currentPage === item.id ? 'text-primary' : 'text-stone-300'}`}
          >
            <item.icon size={24} strokeWidth={currentPage === item.id ? 2.5 : 2} />
            <span className="text-[11px] font-bold">{item.label.slice(0, 2)}</span>
          </button>
        ))}
      </nav>

      <RecordModal
        isOpen={modal.open}
        onClose={closeModal}
        initialRecord={modal.record}
        initialType={modal.type}
      />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </StoreProvider>
  );
}
