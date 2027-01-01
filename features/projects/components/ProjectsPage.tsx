'use client';

import { type FC, type FormEvent, type MouseEvent, useMemo, useState, useEffect } from 'react';
import { useStore } from '@/hooks/useStore';
import { useConfirm } from '@/hooks/useConfirm';
import { TrendingUp, Sparkles, Sprout, Plus, Calendar, ArrowRight, X, Trash2, Edit2, Archive, CheckCircle2, User, Briefcase } from 'lucide-react';
import { Project, ProjectStatus } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { BentoTab } from '@/components/ui/BentoTab';
import { EmptyState } from '@/components/ui/EmptyState';
import { Select } from '@/components/ui/Select';
import { IS_STATIC_DEMO } from '@/lib/static-demo';

interface ProjectsPageProps {
  initialProjectId?: string; // New Prop for navigation
}

export const ProjectsPage: FC<ProjectsPageProps> = ({ initialProjectId }) => {
  const { records, projects, clients, addProject, updateProject, deleteProject } = useStore();
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Partial<Project>>({});
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  // Handle Initial Project from Navigation
  useEffect(() => {
      // The static demo can't route to /projects/<id>, so it passes the id as ?id= instead.
      const id = initialProjectId
          ?? (IS_STATIC_DEMO ? new URLSearchParams(window.location.search).get('id') : null);
      if (id) setSelectedProjectId(id);
  }, [initialProjectId]);

  const displayedProjects = useMemo(() => {
      return projects.filter(p => {
          if (activeTab === 'ACTIVE') return p.status === 'ACTIVE' || p.status === 'PLANNING' || p.status === 'PAUSED';
          return p.status === 'COMPLETED';
      }).sort((a,b) => b.createdAt - a.createdAt);
  }, [projects, activeTab]);

  const getProjectStats = (projectId: string) => {
      let income = 0; let expense = 0; let recordCount = 0;
      records.forEach(r => {
          if (r.projectId === projectId) {
              if (r.type === 'INCOME') income += r.amount;
              if (r.type === 'EXPENSE') expense += r.amount;
              recordCount++;
          }
      });
      return { income, expense, net: income - expense, recordCount };
  };

  const headerStats = useMemo(() => {
      const activeIds = projects.filter(p => p.status === 'ACTIVE').map(p => p.id);
      let totalIncome = 0;
      records.forEach(r => {
          if (r.projectId && activeIds.includes(r.projectId)) {
              if (r.type === 'INCOME') totalIncome += r.amount;
          }
      });
      return { totalIncome };
  }, [projects, records]);

  const handleSubmit = (e: FormEvent) => {
      e.preventDefault();
      if (!editingProject.name) return;
      const payload = {
          name: editingProject.name,
          description: editingProject.description || '',
          status: editingProject.status || 'PLANNING',
          startDate: editingProject.startDate || new Date().toISOString().slice(0, 10),
          endDate: editingProject.endDate || '',
          clientId: editingProject.clientId || undefined
      };
      if (editingProject.id) updateProject({ ...editingProject, ...payload } as Project);
      else addProject(payload);
      setIsFormOpen(false);
      setEditingProject({});
  };

  const handleDelete = async (id: string, e?: MouseEvent) => {
      if(e) e.stopPropagation();
      const project = projects.find(p => p.id === id);
      const ok = await confirm({
          title: '確定要刪除此專案？',
          body: project ? `「${project.name}」將會被收起，相關的歷史紀錄會保留。` : undefined,
          confirmLabel: '刪除',
          danger: true,
      });
      if (ok) {
          deleteProject(id);
          if (selectedProjectId === id) setSelectedProjectId(null);
      }
  };

  const openEdit = (p: Project, e: MouseEvent) => {
      e.stopPropagation();
      setEditingProject(p);
      setIsFormOpen(true);
  }

  const getStatusLabel = (status: ProjectStatus) => {
      switch (status) {
          case 'PLANNING': return { label: '籌備中', color: 'bg-stone-100 text-stone-500' };
          case 'ACTIVE': return { label: '進行中', color: 'bg-primary/10 text-primary' };
          case 'PAUSED': return { label: '暫停', color: 'bg-orange-100 text-orange-500' };
          case 'COMPLETED': return { label: '已結案', color: 'bg-secondary/10 text-secondary' };
      }
  };

  const getDaysLeft = (endDate?: string) => {
      if (!endDate) return null;
      const diff = new Date(endDate).getTime() - new Date().getTime();
      return Math.ceil(diff / (1000 * 3600 * 24));
  };

  return (
    <div className="space-y-8 relative min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <h1 className="text-3xl font-bold serif-font text-ink">執行項目</h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-subtle">
                 <span className="flex items-center gap-1"><Briefcase size={14}/> 進行中：{projects.filter(p => p.status === 'ACTIVE').length}</span>
                 <span className="w-1 h-1 bg-stone-300 rounded-full"></span>
                 <span>預估營收：${headerStats.totalIncome.toLocaleString()}</span>
            </div>
          </div>
          <button 
             onClick={() => { setEditingProject({ status: 'PLANNING', startDate: new Date().toISOString().slice(0, 10) }); setIsFormOpen(true); }}
             className="flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-2xl font-bold shadow-soft hover:bg-primary/90 transition-all hover:scale-[1.02]"
          >
             <Plus size={18} /> 新增項目
          </button>
      </div>

      <div className="flex">
           <BentoTab 
              tabs={[{id: 'ACTIVE', label: '進行中'}, {id: 'ARCHIVED', label: '已結案'}]}
              activeTab={activeTab}
              onChange={(id) => setActiveTab(id as any)}
          />
      </div>

      <AnimatePresence mode="wait">
        <motion.div 
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
        >
            {displayedProjects.map(project => {
                const stats = getProjectStats(project.id);
                const statusStyle = getStatusLabel(project.status);
                const daysLeft = getDaysLeft(project.endDate);

                return (
                    <motion.div 
                        key={project.id}
                        layoutId={project.id} // Added layoutId for smooth transitions if re-ordered
                        onClick={() => setSelectedProjectId(project.id)}
                        className="bg-white p-6 rounded-bento shadow-soft border border-stone-100 hover:shadow-lg transition-all group relative overflow-hidden flex flex-col h-full cursor-pointer hover:border-primary/20"
                    >   
                        {/* ... Card Content ... */}
                        <div className="flex justify-between items-start mb-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusStyle.color}`}>{statusStyle.label}</span>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={(e) => openEdit(project, e)} className="p-1.5 text-stone-300 hover:text-ink bg-stone-50 rounded-lg transition-colors"><Edit2 size={14}/></button>
                            </div>
                        </div>
                        <div className="mb-6 flex-1">
                            <h3 className="text-xl font-bold text-ink serif-font mb-2 truncate" title={project.name}>{project.name}</h3>
                            <p className="text-xs text-subtle line-clamp-2 leading-relaxed">{project.description || '暫無描述...'}</p>
                            <div className="flex items-center gap-2 mt-3 flex-wrap">
                                {project.clientId && (
                                    <span className="flex items-center gap-1 text-[10px] font-bold text-stone-400 bg-stone-50 px-2 py-0.5 rounded-full">
                                        <User size={10} /> {clients.find(c => c.id === project.clientId)?.name}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 py-4 border-t border-dashed border-stone-100">
                             <div><p className="text-[10px] text-stone-300 uppercase font-bold mb-1">累計營收</p><p className="text-lg font-bold text-secondary font-serif">${stats.income.toLocaleString()}</p></div>
                             <div><p className="text-[10px] text-stone-300 uppercase font-bold mb-1">紀錄筆數</p><p className="text-lg font-bold text-ink font-serif">{stats.recordCount}</p></div>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                             <div className="text-xs font-bold text-stone-400 flex items-center gap-1.5"><Calendar size={12} />{daysLeft !== null ? (daysLeft > 0 ? <span className="text-primary">{daysLeft} 天後截止</span> : <span className="text-rose-400">已過期</span>) : <span>長期專案</span>}</div>
                             <span className="flex items-center gap-1 text-xs font-bold text-primary hover:underline">查看詳情 <ArrowRight size={12} /></span>
                        </div>
                    </motion.div>
                );
            })}

            {activeTab === 'ARCHIVED' && displayedProjects.length === 0 && (
                <EmptyState
                    icon={CheckCircle2}
                    title="還沒有結案的專案"
                    description="當你為一段旅程畫下句點，它會收進這裡當作珍藏。"
                />
            )}

            {/* Virtual Add Card */}
            {activeTab === 'ACTIVE' && (
                <motion.button 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={() => { setEditingProject({ status: 'PLANNING', startDate: new Date().toISOString().slice(0, 10) }); setIsFormOpen(true); }}
                    className="border-2 border-dashed border-stone-200 rounded-bento p-6 flex flex-col items-center justify-center text-stone-300 hover:border-primary/30 hover:bg-white hover:text-primary transition-all min-h-[280px] group"
                >
                    <div className="w-14 h-14 rounded-full bg-paper flex items-center justify-center mb-4 group-hover:shadow-soft transition-shadow">
                        <Plus size={24} />
                    </div>
                    <span className="font-bold text-lg serif-font">建立新專案</span>
                    <span className="text-sm mt-2 opacity-70">開啟一段新的旅程</span>
                </motion.button>
            )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
      {isFormOpen && (
           <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 backdrop-blur-sm p-4">
               <motion.div 
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 50, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="bg-white w-full max-w-md rounded-bento p-8 shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar"
                >
                   <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-bold serif-font text-ink">{editingProject.id ? '編輯專案' : '新增專案'}</h3>
                        <div className="flex gap-2">
                            {editingProject.id && (
                                <button type="button" onClick={(e) => { handleDelete(editingProject.id!, e); setIsFormOpen(false); }} className="p-2 text-stone-300 hover:text-rose-500 rounded-full"><Trash2 size={20}/></button>
                            )}
                            <button onClick={() => setIsFormOpen(false)} className="p-2 bg-stone-100 rounded-full text-stone-500 hover:bg-stone-200"><X size={20}/></button>
                        </div>
                   </div>
                   <form onSubmit={handleSubmit} className="space-y-5">
                       <div><label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-2">專案名稱</label><input required className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-primary/10 transition-all font-bold text-ink" value={editingProject.name || ''} onChange={e => setEditingProject({...editingProject, name: e.target.value})} placeholder="例如：2024 官網改版" /></div>
                       <div className="grid grid-cols-2 gap-4">
                           <div>
                                <label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-2">專案狀態</label>
                                <Select<ProjectStatus>
                                    value={(editingProject.status || 'PLANNING') as ProjectStatus}
                                    onChange={v => setEditingProject({ ...editingProject, status: v })}
                                    ariaLabel="專案狀態"
                                    options={[
                                        { value: 'PLANNING', label: '籌備中', hint: '尚未啟動' },
                                        { value: 'ACTIVE', label: '進行中', hint: '正在執行' },
                                        { value: 'PAUSED', label: '暫停', hint: '暫時擱置' },
                                        { value: 'COMPLETED', label: '已結案', hint: '收尾完成' },
                                    ]}
                                />
                           </div>
                           <div>
                                <label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-2">關聯客戶</label>
                                <Select<string>
                                    value={editingProject.clientId || ''}
                                    onChange={v => setEditingProject({ ...editingProject, clientId: v || undefined })}
                                    placeholder="無關聯"
                                    ariaLabel="關聯客戶"
                                    options={[
                                        { value: '', label: '無關聯', hint: '不綁定客戶' },
                                        ...clients.map(c => ({ value: c.id, label: c.name })),
                                    ]}
                                />
                           </div>
                       </div>
                        <div>
                           <label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-2">時程規劃</label>
                           <div className="flex items-center gap-2"><input type="date" className="flex-1 p-4 bg-stone-50 rounded-2xl text-sm font-bold text-ink" value={editingProject.startDate || ''} onChange={e => setEditingProject({...editingProject, startDate: e.target.value})} /><span className="text-stone-300">→</span><input type="date" className="flex-1 p-4 bg-stone-50 rounded-2xl text-sm font-bold text-ink" value={editingProject.endDate || ''} onChange={e => setEditingProject({...editingProject, endDate: e.target.value})} /></div>
                       </div>
                       <div><label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-2">專案描述</label><textarea className="w-full p-4 bg-stone-50 rounded-2xl outline-none text-sm h-24 resize-none font-medium text-ink" value={editingProject.description || ''} onChange={e => setEditingProject({...editingProject, description: e.target.value})} placeholder="備註事項..." /></div>
                       <button type="submit" className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-soft hover:bg-primary/90 transition-all mt-4">確認儲存</button>
                   </form>
               </motion.div>
           </div>
      )}
      </AnimatePresence>

      {/* Project Detail Drawer (Full View) - Kept same logic as before */}
      <AnimatePresence>
          {selectedProjectId && (
              <div className="fixed inset-0 z-40 flex justify-end">
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={() => setSelectedProjectId(null)} />
                  <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="relative w-full max-w-2xl bg-paper h-full shadow-2xl flex flex-col">
                      {(() => {
                          const project = projects.find(p => p.id === selectedProjectId);
                          if (!project) return null;
                          const stats = getProjectStats(project.id);
                          const projectRecords = records.filter(r => r.projectId === project.id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                          return (
                              <>
                                  <div className="p-8 border-b border-stone-100 bg-white z-10 sticky top-0">
                                      <div className="flex justify-between items-start mb-6">
                                          <div className="flex items-center gap-3">
                                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusLabel(project.status).color}`}>{getStatusLabel(project.status).label}</span>
                                          </div>
                                          <button onClick={() => setSelectedProjectId(null)} className="p-2 bg-stone-50 rounded-full text-stone-400 hover:bg-stone-100 transition-colors"><X size={20}/></button>
                                      </div>
                                      <h2 className="text-3xl font-bold text-ink serif-font mb-2">{project.name}</h2>
                                      <p className="text-sm text-subtle leading-relaxed">{project.description}</p>
                                      <div className="grid grid-cols-2 gap-4 mt-8">
                                          <div className="bg-stone-50 p-4 rounded-2xl"><p className="text-[10px] text-stone-400 uppercase tracking-wide mb-1 font-bold">淨收益</p><p className={`font-bold text-xl ${stats.net >= 0 ? 'text-secondary' : 'text-rose-400'} serif-font`}>${stats.net.toLocaleString()}</p></div>
                                          <div className="bg-stone-50 p-4 rounded-2xl"><p className="text-[10px] text-stone-400 uppercase tracking-wide mb-1 font-bold">紀錄筆數</p><p className="font-bold text-xl text-stone-600 serif-font">{stats.recordCount}</p></div>
                                      </div>
                                  </div>
                                  <div className="flex-1 overflow-y-auto p-8 bg-paper">
                                      <h3 className="font-bold text-ink mb-6 flex items-center gap-2"><TrendingUp size={18} className="text-primary" /> 專案軌跡</h3>
                                      <div className="space-y-4 relative">
                                          <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-stone-200"></div>
                                          {projectRecords.length > 0 ? projectRecords.map(record => (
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
                                              <div className="pl-10 text-stone-300 text-sm py-8">尚無相關紀錄。請在記帳時選擇此專案。</div>
                                          )}
                                      </div>
                                      <div className="mt-12 pt-8 border-t border-dashed border-stone-200">
                                          <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-4">專案管理</h4>
                                          <div className="flex gap-4">
                                              {project.status === 'ACTIVE' && <button onClick={() => { updateProject({...project, status: 'COMPLETED'}); setSelectedProjectId(null); }} className="flex-1 py-4 bg-stone-800 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-black transition-colors"><CheckCircle2 size={16} /> 標記為已結案</button>}
                                              {project.status === 'COMPLETED' && <button onClick={() => { updateProject({...project, status: 'ACTIVE'}); }} className="flex-1 py-4 bg-stone-100 text-ink rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-200 transition-colors"><Archive size={16} /> 重啟專案</button>}
                                               <button onClick={() => { setIsFormOpen(true); setEditingProject(project); setSelectedProjectId(null); }} className="flex-1 py-4 bg-white border border-stone-200 text-ink rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-50 transition-colors"><Edit2 size={16} /> 編輯資訊</button>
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
    </div>
  );
};
