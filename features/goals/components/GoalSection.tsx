'use client';

import { type FC, type FormEvent, type MouseEvent, useState, useMemo } from 'react';
import { useStore } from '@/hooks/useStore';
import { useConfirm } from '@/hooks/useConfirm';
import { useToast } from '@/hooks/useToast';
import { GoalCard, GoalType } from '@/types';
import { Plus, Trash2, Crown, Target, TrendingUp, X, Calendar, Edit2, ChevronDown, ChevronUp, Flag, Archive, Repeat, Sparkles, Hash } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BentoTab } from '@/components/ui/BentoTab';
import { EmptyState } from '@/components/ui/EmptyState';

export const GoalSection: FC = () => {
  // SOLID: Dependency Injection via useStore. 
  // The component doesn't know about storage implementation, only the interface exposed by the store.
  const { goalCards, records, addGoalCard, updateGoalCard, deleteGoalCard, setMainGoal, archiveGoal, availableTags } = useStore();
  const confirm = useConfirm();
  const { showToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [view, setView] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  
  const [settleGoal, setSettleGoal] = useState<GoalCard | null>(null);
  
  const [form, setForm] = useState<{
      title: string;
      type: GoalType;
      targetValue: string; 
      periodType: 'MONTH' | '90DAYS' | 'CUSTOM';
      startDate: string;
      endDate: string;
      linkedTag: string; 
      tags: string[]; 
  }>({
      title: '',
      type: 'REVENUE', 
      targetValue: '',
      periodType: 'MONTH',
      startDate: '',
      endDate: '',
      linkedTag: '',
      tags: []
  });

  const activeGoals = useMemo(() => goalCards.filter(g => g.status === 'ACTIVE' || g.status === 'CONCLUDED'), [goalCards]);
  const archivedGoals = useMemo(() => goalCards.filter(g => g.status === 'ARCHIVED' || g.status === 'COMPLETED').sort((a,b) => b.endDate.localeCompare(a.endDate)), [goalCards]);
  
  const displayedGoals = view === 'ACTIVE' ? activeGoals : archivedGoals;

  // Domain Logic: Calculate progress. 
  // In a stricter clean architecture, this might belong in a domain entity class, 
  // but for a React Functional Component structure, keeping it as a helper here is acceptable.
  const calculateProgress = (goal: GoalCard) => {
      let relevantRecords = records.filter(r => r.date >= goal.startDate && r.date <= goal.endDate);
      let current = 0;

      if (goal.type === 'COUNT') {
           if (goal.linkedTag) {
               current = relevantRecords.filter(r => r.tags?.includes(goal.linkedTag!)).length;
           } else {
               current = relevantRecords.length; 
           }
      } else {
           if (goal.type === 'NET') {
               const income = relevantRecords.filter(r => r.type === 'INCOME').reduce((s, r) => s + r.amount, 0);
               const expense = relevantRecords.filter(r => r.type === 'EXPENSE').reduce((s, r) => s + r.amount, 0);
               current = income - expense;
           } else {
               current = relevantRecords.filter(r => r.type === 'INCOME').reduce((s, r) => s + r.amount, 0);
           }
      }
      const percentage = Math.round((current / goal.targetValue) * 100);
      const today = new Date();
      const end = new Date(goal.endDate);
      const diffTime = end.getTime() - today.getTime();
      const daysLeft = Math.ceil(diffTime / (1000 * 3600 * 24));
      return { current, percentage, daysLeft: daysLeft < 0 ? 0 : daysLeft };
  };

  const handlePeriodChange = (type: 'MONTH' | '90DAYS' | 'CUSTOM') => {
      const today = new Date();
      let start = today.toISOString().slice(0, 10);
      let end = '';
      if (type === 'MONTH') {
          const y = today.getFullYear();
          const m = today.getMonth();
          start = new Date(y, m, 1).toISOString().slice(0, 10);
          end = new Date(y, m + 1, 0).toISOString().slice(0, 10);
      } else if (type === '90DAYS') {
          start = today.toISOString().slice(0, 10);
          const future = new Date(today);
          future.setDate(today.getDate() + 90);
          end = future.toISOString().slice(0, 10);
      } else {
          end = start;
      }
      setForm(prev => ({ ...prev, periodType: type, startDate: start, endDate: end }));
  };

  const openCreateModal = () => {
      if (activeGoals.length >= 5) {
          showToast('已有 5 個進行中的目標，先完成或封存舊的吧。', 'info');
          return;
      }
      handlePeriodChange('MONTH'); 
      setForm({
          title: '',
          type: 'REVENUE',
          targetValue: '',
          periodType: 'MONTH',
          startDate: new Date().toISOString().slice(0, 10),
          endDate: '',
          linkedTag: '',
          tags: []
      });
      const today = new Date();
      const y = today.getFullYear();
      const m = today.getMonth();
      const start = new Date(y, m, 1).toISOString().slice(0, 10);
      const end = new Date(y, m + 1, 0).toISOString().slice(0, 10);
      setForm(prev => ({ ...prev, startDate: start, endDate: end }));
      setEditingGoalId(null);
      setIsModalOpen(true);
  };

  const openEditModal = (goal: GoalCard, e?: MouseEvent) => {
      e?.stopPropagation();
      setEditingGoalId(goal.id);
      setForm({
          title: goal.title,
          type: goal.type,
          targetValue: goal.targetValue.toString(),
          periodType: 'CUSTOM',
          startDate: goal.startDate,
          endDate: goal.endDate,
          linkedTag: goal.linkedTag || '',
          tags: goal.tags || []
      });
      setIsModalOpen(true);
  };

  const submitGoal = (e: FormEvent) => {
      e.preventDefault();
      if (!form.title || !form.targetValue) return;
      if (form.type === 'COUNT' && !form.linkedTag) {
          showToast('次數目標需要選一個追蹤標籤（例如 #成交）。', 'info');
          return;
      }
      const payload = {
          title: form.title,
          type: form.type,
          targetValue: parseFloat(form.targetValue),
          startDate: form.startDate,
          endDate: form.endDate,
          linkedTag: form.linkedTag,
          tags: form.tags
      };
      if (editingGoalId) {
          const originalGoal = goalCards.find(g => g.id === editingGoalId);
          if (originalGoal) updateGoalCard({ ...originalGoal, ...payload });
      } else {
          addGoalCard(payload);
      }
      setIsModalOpen(false);
  };

  const handleDeleteFromModal = async () => {
      if (!editingGoalId) return;
      const target = goalCards.find(g => g.id === editingGoalId);
      const ok = await confirm({
          title: '確定要刪除此目標？',
          body: target ? `「${target.title}」會被收起，無法復原。` : undefined,
          confirmLabel: '刪除',
          danger: true,
      });
      if (ok) {
          deleteGoalCard(editingGoalId);
          setIsModalOpen(false);
          setSelectedGoalId(null);
      }
  };

  const handleArchive = () => {
      if (!settleGoal) return;
      archiveGoal(settleGoal.id);
      setSettleGoal(null);
  };

  const handleRestart = () => {
      if (!settleGoal) return;
      archiveGoal(settleGoal.id);
      setSettleGoal(null);
      handlePeriodChange('MONTH'); 
      setForm({
          title: settleGoal.title,
          type: settleGoal.type,
          targetValue: settleGoal.targetValue.toString(),
          periodType: 'MONTH',
          startDate: new Date().toISOString().slice(0, 10), 
          endDate: '',
          linkedTag: settleGoal.linkedTag || '',
          tags: settleGoal.tags || []
      });
      const today = new Date();
      const y = today.getFullYear();
      const m = today.getMonth();
      const start = new Date(y, m, 1).toISOString().slice(0, 10);
      const end = new Date(y, m + 1, 0).toISOString().slice(0, 10);
      setForm(prev => ({ ...prev, startDate: start, endDate: end }));
      setEditingGoalId(null); 
      setIsModalOpen(true);
  };

  const getGoalStatusLabel = (status: string) => {
      switch(status) {
          case 'ACTIVE': return { label: '進行中', color: 'bg-primary/10 text-primary' };
          case 'CONCLUDED': return { label: '已結束', color: 'bg-stone-200 text-stone-500' };
          case 'ARCHIVED': return { label: '已封存', color: 'bg-stone-100 text-stone-400' };
          case 'COMPLETED': return { label: '已達成', color: 'bg-secondary/10 text-secondary' };
          default: return { label: '未知', color: 'bg-stone-100' };
      }
  };

  return (
    <div className="pb-24 md:pb-6 space-y-8 min-h-screen">
       {/* Active Section */}
       <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h1 className="text-3xl font-bold text-ink serif-font mb-1">階段目標</h1>
                    <p className="text-subtle text-sm">專注於當下的重要戰役 ({activeGoals.length}/5)</p>
                </div>
                <button 
                    onClick={openCreateModal}
                    className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold shadow-soft transition-all ${
                        activeGoals.length >= 5 
                        ? 'bg-stone-100 text-stone-300 cursor-not-allowed' 
                        : 'bg-primary text-white hover:bg-primary/90 hover:scale-[1.02]'
                    }`}
                >
                    <Plus size={18} /> 設定目標
                </button>
            </div>

            <div className="flex">
                <BentoTab 
                    tabs={[{id: 'ACTIVE', label: '當下目標'}, {id: 'ARCHIVED', label: '封存回憶'}]}
                    activeTab={view}
                    onChange={(id) => setView(id as any)}
                />
            </div>

            {/* Goal Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AnimatePresence mode="popLayout">
                {displayedGoals.map(goal => {
                    const { current, percentage, daysLeft } = calculateProgress(goal);
                    const isCount = goal.type === 'COUNT';
                    const isConcluded = goal.status === 'CONCLUDED';
                    const isArchived = goal.status === 'ARCHIVED';
                    
                    let colorClass = 'text-primary';
                    let barColor = 'bg-primary';
                    let icon = <Target size={20} />;

                    if (goal.type === 'REVENUE' || goal.type === 'INCOME') {
                        icon = <TrendingUp size={20} />;
                        colorClass = 'text-secondary';
                        barColor = 'bg-secondary';
                    } else if (goal.type === 'COUNT') {
                        icon = <Hash size={20} />;
                        colorClass = 'text-accent';
                        barColor = 'bg-accent';
                    }

                    if (isConcluded || isArchived) {
                        colorClass = 'text-stone-400';
                        barColor = 'bg-stone-300';
                    }

                    return (
                        <motion.div 
                            key={goal.id} 
                            layout
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            onClick={() => setSelectedGoalId(goal.id)}
                            className={`bg-white p-6 rounded-bento shadow-soft border transition-all relative group overflow-hidden cursor-pointer ${isConcluded || isArchived ? 'border-stone-100 bg-paper' : goal.isMain ? 'border-primary/30 ring-4 ring-primary/5' : 'border-stone-100 hover:border-primary/20 hover:shadow-lg'}`}
                        >
                            {/* ... Content of Goal Card ... */}
                            {goal.isMain && !isConcluded && !isArchived && <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl rounded-full -mr-10 -mt-10" />}

                            <div className="flex justify-between items-start mb-4 relative z-10">
                                <div className="flex items-center gap-3">
                                    <div className={`p-3 rounded-full ${isConcluded || isArchived ? 'bg-stone-200 text-stone-500' : 'bg-paper shadow-inner ' + colorClass}`}>
                                        {isConcluded || isArchived ? <Archive size={20} /> : icon}
                                    </div>
                                    <div>
                                        <h3 className={`font-bold text-lg serif-font ${isConcluded || isArchived ? 'text-stone-500' : 'text-ink'}`}>{goal.title}</h3>
                                        <div className="flex items-center flex-wrap gap-2 mt-1">
                                            <span className="text-xs text-subtle font-medium">
                                                {isConcluded ? '已結束' : isArchived ? '已封存' : goal.type === 'COUNT' ? '次數累計' : '業績目標'}
                                            </span>
                                            {goal.linkedTag && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full text-ink/60 border border-stone-100 bg-stone-50">
                                                    #{goal.linkedTag}
                                                    </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                {!isConcluded && !isArchived && (
                                    <div className="flex gap-2">
                                        <div 
                                            className={`p-1.5 rounded-lg flex items-center gap-1 text-[10px] font-bold transition-all ${goal.isMain ? 'bg-accent text-white shadow-sm' : 'bg-stone-100 text-stone-300'}`}
                                            title="此目標是否顯示於首頁"
                                        >
                                            <Crown size={12} fill={goal.isMain ? "currentColor" : "none"} />
                                            {goal.isMain && <span>首頁焦點</span>}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="mb-6 relative z-10">
                                {isCount ? (
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap gap-2">
                                            {Array.from({length: Math.min(goal.targetValue, 20)}).map((_, i) => (
                                                <div 
                                                    key={i} 
                                                    className={`w-4 h-4 rounded-full border-2 transition-all duration-500 ${
                                                        i < current 
                                                            ? `bg-accent border-accent scale-100` 
                                                            : 'bg-transparent border-stone-200 scale-90'
                                                    }`} 
                                                />
                                            ))}
                                            {goal.targetValue > 20 && <span className="text-xs text-stone-300 self-center">...</span>}
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-ink">
                                                <span className="text-2xl mr-1">{current}</span> 
                                                <span className="text-stone-400">/ {goal.targetValue} 次</span>
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex justify-between items-end mb-2">
                                            <span className={`text-3xl font-bold serif-font ${colorClass}`}>
                                                {`$${current.toLocaleString()}`}
                                            </span>
                                            <span className="text-xs text-subtle font-medium mb-1">
                                                / {`$${goal.targetValue.toLocaleString()}`}
                                            </span>
                                        </div>
                                        <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-1000 ${barColor}`} 
                                                style={{ width: `${Math.min(percentage, 100)}%` }} 
                                            />
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="flex justify-between items-center text-xs pt-4 border-t border-dashed border-stone-200 relative z-10">
                                {isConcluded ? (
                                    <button 
                                            onClick={(e) => { e.stopPropagation(); setSettleGoal(goal); }}
                                            className="w-full py-2.5 bg-ink text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-black/80 transition-colors"
                                    >
                                        <Flag size={14} /> 進行成果結算
                                    </button>
                                ) : isArchived ? (
                                     <div className="w-full flex justify-between text-stone-400 font-mono">
                                         <span>{goal.startDate} ~ {goal.endDate}</span>
                                         <span className="font-bold">Final: {percentage}%</span>
                                     </div>
                                ) : (
                                    <>
                                    <div className="flex items-center gap-1.5 text-subtle font-medium">
                                        <Calendar size={14} />
                                        <span>{daysLeft > 0 ? `還有 ${daysLeft} 天` : '已到期'}</span>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button 
                                            onClick={(e) => openEditModal(goal, e)}
                                            className="p-1.5 text-stone-300 hover:text-ink hover:bg-stone-100 rounded-lg transition-colors"
                                            title="編輯"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                    </div>
                                    </>
                                )}
                            </div>
                        </motion.div>
                    );
                })}

                {view === 'ARCHIVED' && displayedGoals.length === 0 && (
                    <EmptyState
                        icon={Archive}
                        title="還沒有收藏的目標"
                        description="完成或封存的目標會留在這裡，像日記本裡的紀念章。"
                    />
                )}

                {/* Virtual Add Card - Intuitive add functionality */}
                {view === 'ACTIVE' && (
                    <motion.button 
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={openCreateModal}
                        className="border-2 border-dashed border-stone-200 rounded-bento p-6 flex flex-col items-center justify-center text-stone-300 hover:border-primary/30 hover:bg-white hover:text-primary transition-all min-h-[220px] group"
                    >
                        <div className="w-14 h-14 rounded-full bg-paper flex items-center justify-center mb-4 group-hover:shadow-soft transition-shadow">
                            <Plus size={24} />
                        </div>
                        <span className="font-bold text-lg serif-font">設定新目標</span>
                        <span className="text-sm mt-2 opacity-70">為生活增添新的動力</span>
                    </motion.button>
                )}
                </AnimatePresence>
            </div>
       </div>

       {/* Goal Detail Drawer (Full View) - Kept same logic as before */}
       <AnimatePresence>
          {selectedGoalId && (
              <div className="fixed inset-0 z-40 flex justify-end">
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={() => setSelectedGoalId(null)} />
                  <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="relative w-full max-w-2xl bg-paper h-full shadow-2xl flex flex-col">
                      {(() => {
                          const goal = goalCards.find(g => g.id === selectedGoalId);
                          if (!goal) return null;
                          const { current, percentage, daysLeft } = calculateProgress(goal);
                          const statusStyle = getGoalStatusLabel(goal.status);
                          
                          const goalRecords = records.filter(r => {
                              const inDate = r.date >= goal.startDate && r.date <= goal.endDate;
                              if (!inDate) return false;
                              if (goal.type === 'COUNT') return r.tags?.includes(goal.linkedTag || '');
                              if (goal.type === 'REVENUE') return r.type === 'INCOME';
                              return true;
                          }).sort((a,b) => b.date.localeCompare(a.date));

                          return (
                              <>
                                  <div className="p-8 border-b border-stone-100 bg-white z-10 sticky top-0">
                                      <div className="flex justify-between items-start mb-6">
                                          <div className="flex items-center gap-3">
                                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusStyle.color}`}>{statusStyle.label}</span>
                                          </div>
                                          <button onClick={() => setSelectedGoalId(null)} className="p-2 bg-stone-50 rounded-full text-stone-400 hover:bg-stone-100 transition-colors"><X size={20}/></button>
                                      </div>
                                      <h2 className="text-3xl font-bold text-ink serif-font mb-2">{goal.title}</h2>
                                      <div className="flex items-center gap-4 text-xs font-bold text-subtle mb-6">
                                          <span className="flex items-center gap-1 bg-stone-50 px-2 py-1 rounded"><Calendar size={12}/> {goal.startDate} ~ {goal.endDate}</span>
                                          {daysLeft > 0 ? <span className="text-primary">{daysLeft} 天後截止</span> : <span className="text-rose-400">已截止</span>}
                                      </div>

                                      <div className="relative pt-6">
                                          <div className="flex justify-between items-end mb-2">
                                              <div>
                                                  <span className="text-xs text-stone-400 font-bold uppercase tracking-wider block mb-1">目前進度</span>
                                                  <span className="text-3xl font-bold text-ink serif-font">
                                                      {goal.type === 'COUNT' ? current : `$${current.toLocaleString()}`}
                                                  </span>
                                                  <span className="text-base text-stone-300 ml-2">/ {goal.targetValue.toLocaleString()}</span>
                                              </div>
                                              <span className="text-4xl font-bold text-primary opacity-20 serif-font">{percentage}%</span>
                                          </div>
                                          <div className="w-full bg-stone-100 h-3 rounded-full overflow-hidden">
                                              <div className={`h-full rounded-full transition-all duration-1000 ${percentage >= 100 ? 'bg-secondary' : 'bg-primary'}`} style={{width: `${Math.min(percentage, 100)}%`}}></div>
                                          </div>
                                      </div>

                                      {/* Intuitive Main Goal Toggle */}
                                      {goal.status === 'ACTIVE' && (
                                          <div className="mt-6 flex items-center justify-between bg-stone-50 p-3 rounded-xl border border-stone-100">
                                              <div className="flex items-center gap-3">
                                                  <div className={`p-2 rounded-lg ${goal.isMain ? 'bg-accent text-white' : 'bg-stone-200 text-stone-400'}`}>
                                                      <Crown size={20} fill={goal.isMain ? "currentColor" : "none"} />
                                                  </div>
                                                  <div>
                                                      <p className="font-bold text-ink text-sm">設為首頁焦點</p>
                                                      <p className="text-xs text-stone-400">將此目標釘選在經營總覽的最上方</p>
                                                  </div>
                                              </div>
                                              <button 
                                                onClick={() => setMainGoal(goal.id)}
                                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${goal.isMain ? 'bg-white border border-stone-200 text-stone-400' : 'bg-ink text-white shadow-md'}`}
                                              >
                                                  {goal.isMain ? '已釘選' : '釘選'}
                                              </button>
                                          </div>
                                      )}
                                  </div>

                                  <div className="flex-1 overflow-y-auto p-8 bg-paper">
                                      <h3 className="font-bold text-ink mb-6 flex items-center gap-2"><TrendingUp size={18} className="text-primary" /> 目標軌跡</h3>
                                      <div className="space-y-4 relative">
                                          <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-stone-200"></div>
                                          {goalRecords.length > 0 ? goalRecords.map(record => (
                                              <div key={record.id} className="relative pl-10">
                                                  <div className="absolute left-[11px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-stone-200 bg-paper z-10"></div>
                                                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-50 flex justify-between items-center group hover:border-primary/20 transition-all">
                                                      <div>
                                                          <p className="text-xs font-bold text-stone-400 mb-0.5">{record.date}</p>
                                                          <p className="font-bold text-ink text-sm">{record.category} {record.note && <span className="font-normal text-stone-400">- {record.note}</span>}</p>
                                                      </div>
                                                      <div className="text-right">
                                                          {record.type === 'INCOME' && <span className="text-secondary font-bold text-sm">+${record.amount.toLocaleString()}</span>}
                                                          {record.type === 'EXPENSE' && <span className="text-stone-400 font-bold text-sm">-${record.amount.toLocaleString()}</span>}
                                                      </div>
                                                  </div>
                                              </div>
                                          )) : (
                                              <div className="pl-10 text-stone-300 text-sm py-8">
                                                  尚無相關紀錄。
                                                  {goal.type === 'COUNT' && `請新增帶有 #${goal.linkedTag} 標籤的紀錄。`}
                                                  {goal.type === 'REVENUE' && `請新增收入紀錄。`}
                                              </div>
                                          )}
                                      </div>
                                      
                                      <div className="mt-12 pt-8 border-t border-dashed border-stone-200">
                                          <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-4">目標管理</h4>
                                          <div className="flex gap-4">
                                               {goal.status === 'ACTIVE' && (
                                                   <button onClick={() => { setSettleGoal(goal); setSelectedGoalId(null); }} className="flex-1 py-4 bg-stone-800 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-black transition-colors">
                                                       <Flag size={16} /> 進行結算
                                                   </button>
                                               )}
                                               <button onClick={() => { openEditModal(goal); setSelectedGoalId(null); }} className="flex-1 py-4 bg-white border border-stone-200 text-ink rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-50 transition-colors">
                                                   <Edit2 size={16} /> 編輯目標
                                               </button>
                                               <button onClick={async () => { if (await confirm({ title: '確定要刪除此目標？', body: `「${goal.title}」會被收起，無法復原。`, confirmLabel: '刪除', danger: true })) { deleteGoalCard(goal.id); setSelectedGoalId(null); } }} className="p-4 bg-rose-50 text-rose-500 rounded-xl font-bold hover:bg-rose-100 transition-colors">
                                                   <Trash2 size={18} />
                                               </button>
                                          </div>
                                      </div>
                                  </div>
                              </>
                          );
                      })()}
                  </motion.div>
              </div>
          )}
      </AnimatePresence>

       {/* Modals - Kept same logic as before */}
       <AnimatePresence>
       {isModalOpen && (
           <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/10 backdrop-blur-sm p-4">
               <motion.div 
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 50, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="bg-white w-full max-w-md rounded-bento p-6 shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar relative"
               >
                   <div className="flex justify-between items-center mb-6">
                       <h3 className="text-xl font-bold serif-font text-ink">{editingGoalId ? '編輯目標' : '設定新目標'}</h3>
                       <div className="flex items-center gap-2">
                           {editingGoalId && (
                              <button onClick={handleDeleteFromModal} className="p-2 text-stone-300 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-colors"><Trash2 size={20} /></button>
                          )}
                           <button onClick={() => setIsModalOpen(false)} className="p-2 bg-stone-100 rounded-full text-stone-500 hover:bg-stone-200"><X size={20}/></button>
                       </div>
                   </div>
                   <form onSubmit={submitGoal} className="space-y-6">
                       <div>
                           <label className="block text-xs font-bold text-subtle uppercase tracking-wider mb-2">目標類型</label>
                           <div className="grid grid-cols-2 gap-3">
                               {[
                                   { id: 'REVENUE', label: '業績目標', icon: <TrendingUp size={18}/>, desc: '累計期間內的所有收入' },
                                   { id: 'COUNT', label: '次數累計', icon: <Hash size={18}/>, desc: '累計包含特定標籤的紀錄數' }
                               ].map(t => (
                                   <button key={t.id} type="button" onClick={() => setForm({...form, type: t.id as any})} className={`flex flex-col items-center justify-center gap-1.5 py-4 px-2 rounded-2xl border transition-all duration-300 ${form.type === t.id ? 'bg-ink text-white border-ink scale-100 shadow-md' : 'bg-white border-stone-100 text-subtle hover:bg-paper scale-95'}`}>
                                       {t.icon}
                                       <span className="text-sm font-bold">{t.label}</span>
                                       <span className="text-[10px] opacity-70">{t.desc}</span>
                                   </button>
                               ))}
                           </div>
                       </div>
                       <div><label className="block text-xs font-bold text-subtle uppercase tracking-wider mb-1">目標名稱</label><input required placeholder={form.type === 'COUNT' ? "例如：新案成交 8 件" : "例如：本月營收 10 萬"} className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-primary/10 transition-all font-serif" value={form.title} onChange={e => setForm({...form, title: e.target.value})} /></div>
                       <div>
                           <label className="block text-xs font-bold text-subtle uppercase tracking-wider mb-1">目標數值</label>
                           {form.type === 'COUNT' ? (
                               <input
                                   required
                                   type="number"
                                   inputMode="numeric"
                                   placeholder="0"
                                   className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-primary/10 transition-all font-serif text-xl font-bold"
                                   value={form.targetValue}
                                   onChange={e => setForm({ ...form, targetValue: e.target.value })}
                               />
                           ) : (
                               <div className="w-full flex items-center bg-stone-50 rounded-2xl px-4 py-3 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/10 transition-all">
                                   <span className="text-xl text-stone-300 mr-2 font-serif">$</span>
                                   <input
                                       required
                                       type="text"
                                       inputMode="numeric"
                                       placeholder="0"
                                       className="flex-1 bg-transparent outline-none font-serif text-xl font-bold text-ink"
                                       value={form.targetValue ? Number(form.targetValue).toLocaleString() : ''}
                                       onChange={e => {
                                           const val = e.target.value.replace(/,/g, '');
                                           if (val === '' || !isNaN(Number(val))) setForm({ ...form, targetValue: val });
                                       }}
                                   />
                               </div>
                           )}
                       </div>
                       {form.type === 'COUNT' && (
                            <div>
                               <label className="block text-xs font-bold text-subtle uppercase tracking-wider mb-2">選擇追蹤標籤 <span className="text-rose-400">*必填</span></label>
                               <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                                   {availableTags.map(tag => (
                                       <button key={tag.id} type="button" onClick={() => setForm({...form, linkedTag: tag.name})} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${form.linkedTag === tag.name ? 'border-primary bg-primary/10 text-primary shadow-sm' : 'border-stone-100 bg-white text-subtle hover:bg-stone-50'}`}>
                                           {form.linkedTag === tag.name && <span className="mr-1">✓</span>}#{tag.name}
                                       </button>
                                   ))}
                               </div>
                            </div>
                       )}
                       <div>
                           <label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-3">時間週期</label>
                           <div className="flex gap-2 overflow-x-auto no-scrollbar mb-4">
                               {[{ id: 'MONTH', label: '本月' },{ id: '90DAYS', label: '90天' },{ id: 'CUSTOM', label: '自訂' }].map(p => (
                                   <button key={p.id} type="button" onClick={() => handlePeriodChange(p.id as any)} className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${form.periodType === p.id ? 'bg-primary/10 text-primary border border-primary/20' : 'bg-stone-50 text-subtle border border-transparent'}`}>{p.label}</button>
                               ))}
                           </div>
                           <div className="flex items-center gap-3 bg-stone-50 p-3 rounded-2xl">
                               <input type="date" className="flex-1 p-2 bg-white rounded-xl text-sm outline-none text-center text-ink font-bold shadow-sm" value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value, periodType: 'CUSTOM'})} />
                               <span className="text-stone-300">→</span>
                               <input type="date" className="flex-1 p-2 bg-white rounded-xl text-sm outline-none text-center text-ink font-bold shadow-sm" value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value, periodType: 'CUSTOM'})} />
                           </div>
                       </div>
                       <div className="pt-2"><button type="submit" className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-soft shadow-primary/20 hover:scale-[1.01] transition-transform text-base tracking-widest flex items-center justify-center gap-2"><Sparkles size={18} />{editingGoalId ? '更新設定' : '確認建立'}</button></div>
                   </form>
               </motion.div>
           </div>
       )}
       </AnimatePresence>
       
       {/* Settle Modal logic reused - Kept same logic as before */}
       {settleGoal && (
           <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 backdrop-blur-sm p-4">
               <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white w-full max-w-sm rounded-bento p-8 shadow-2xl text-center relative overflow-hidden"
                >
                   <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-accent to-secondary" />
                   <h3 className="text-2xl font-bold mt-2 text-ink serif-font">旅程結算</h3>
                   <p className="text-subtle text-sm mt-2">「{settleGoal.title}」已經結束。</p>
                   <div className="py-8"><div className="inline-flex items-center justify-center w-28 h-28 rounded-full bg-paper border-8 border-white shadow-soft mb-3"><span className="text-4xl font-bold text-primary serif-font">{calculateProgress(settleGoal).percentage}%</span></div><p className="text-xs text-stone-400 uppercase tracking-widest">最終達成率</p></div>
                   <div className="space-y-3"><button onClick={handleRestart} className="w-full py-3.5 bg-ink text-white rounded-2xl font-bold shadow-lg hover:bg-black/90 flex items-center justify-center gap-2"><Repeat size={18} /> 複製到本月繼續挑戰</button><button onClick={handleArchive} className="w-full py-3.5 bg-stone-100 text-subtle rounded-2xl font-medium hover:bg-stone-200 flex items-center justify-center gap-2"><Archive size={18} /> 封存這段回憶</button></div>
               </motion.div>
           </div>
       )}
    </div>
  );
};
