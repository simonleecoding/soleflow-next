'use client';

import { type FC, type FormEvent, type MouseEvent, useState, useMemo } from 'react';
import { useStore } from '@/hooks/useStore';
import { useConfirm } from '@/hooks/useConfirm';
import { Client } from '@/types';
import { Search, UserPlus, Edit2, Archive, X, TrendingUp, RefreshCcw, MessageSquare, Sprout, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BentoTab } from '@/components/ui/BentoTab';
import { EmptyState } from '@/components/ui/EmptyState';

export const PartnersPage: FC = () => {
  const { clients, addClient, updateClient, deleteClient, records } = useStore();
  const confirm = useConfirm();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Partial<Client>>({});
  
  // Detailed Drawer State
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);

  const filteredClients = useMemo(() => {
    return clients
      .filter(c => c.status === activeTab)
      .filter(c => 
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.contactInfo.toLowerCase().includes(searchTerm.toLowerCase())
      );
  }, [clients, activeTab, searchTerm]);

  const stats = useMemo(() => {
    const map = new Map<string, { income: number, projects: number }>();
    records.forEach(r => {
        if (!r.clientId) return;
        const curr = map.get(r.clientId) || { income: 0, projects: 0 };
        if (r.type === 'INCOME') curr.income += r.amount;
        // Count records as interactions
        curr.projects += 1;
        map.set(r.clientId, curr);
    });
    return map;
  }, [records]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingClient.name) return;
    if (editingClient.id) {
        updateClient(editingClient as Client);
    } else {
        addClient({
            name: editingClient.name!,
            contactInfo: editingClient.contactInfo || '',
            note: editingClient.note || '',
            status: 'ACTIVE'
        });
    }
    setIsFormOpen(false);
    setEditingClient({});
  };

  const handleArchive = (client: Client, e: MouseEvent) => {
      e.stopPropagation();
      const newStatus = client.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE';
      updateClient({ ...client, status: newStatus });
  }

  return (
    <div className="space-y-8 relative min-h-screen">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold serif-font text-ink">合作夥伴</h1>
            <p className="text-subtle text-sm mt-1">那些支撐著工作室成長的溫暖連結</p>
          </div>
          <button 
            onClick={() => {setEditingClient({ status: 'ACTIVE' }); setIsFormOpen(true)}}
            className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl font-bold shadow-soft hover:bg-primary/90 transition-all hover:scale-[1.02]"
          >
            <UserPlus size={18} /> 新增夥伴
          </button>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <BentoTab 
              tabs={[{id: 'ACTIVE', label: '進行中'}, {id: 'ARCHIVED', label: '已封存'}]}
              activeTab={activeTab}
              onChange={(id) => setActiveTab(id as any)}
          />
          
          <div className="flex bg-white px-3 py-2 rounded-xl border border-stone-100 items-center gap-2 w-full sm:w-auto shadow-sm">
               <Search size={14} className="text-stone-300" />
               <input 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="搜尋客戶..." 
                  className="bg-transparent outline-none text-xs w-full sm:w-32 font-bold text-ink"
               />
          </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div 
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
            {filteredClients.map(client => {
                const clientStat = stats.get(client.id) || { income: 0, projects: 0 };
                return (
                    <motion.div 
                        key={client.id} 
                        layoutId={client.id}
                        onClick={() => setSelectedClientId(client.id)}
                        className="bg-white p-6 rounded-bento shadow-soft border border-stone-50 hover:border-primary/20 hover:shadow-lg transition-all group cursor-pointer relative"
                    >
                        {/* ... Client Card Content ... */}
                        <div className="flex justify-between items-start mb-6">
                            <div className="w-12 h-12 rounded-2xl bg-paper flex items-center justify-center text-primary font-serif font-bold text-xl group-hover:bg-primary/10 transition-colors">
                                {client.name[0]}
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={(e) => { e.stopPropagation(); setEditingClient(client); setIsFormOpen(true) }} className="p-2 text-stone-300 hover:text-ink transition-colors bg-stone-50 rounded-lg"><Edit2 size={16}/></button>
                            </div>
                        </div>
                        
                        <h3 className="text-xl font-bold serif-font text-ink mb-1">{client.name}</h3>
                        <div className="flex items-center gap-2 text-xs text-subtle mb-4">
                            <MessageSquare size={12} /> {client.contactInfo || '尚未填寫聯繫方式'}
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-6 border-t border-stone-50">
                            <div>
                                <p className="text-[10px] text-stone-300 uppercase tracking-widest mb-1 flex items-center gap-1"><Sprout size={10}/> 共創收穫</p>
                                <p className="text-lg font-bold text-secondary serif-font">
                                    <span className="text-xs mr-0.5 opacity-50">$</span>
                                    {clientStat.income.toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p className="text-[10px] text-stone-300 uppercase tracking-widest mb-1">互動次數</p>
                                <p className="text-lg font-bold text-ink serif-font">{clientStat.projects}</p>
                            </div>
                        </div>
                    </motion.div>
                )
            })}

            {activeTab === 'ARCHIVED' && filteredClients.length === 0 && (
                <EmptyState
                    icon={Archive}
                    title="還沒有封存的客戶"
                    description="當某段合作告一段落，封存的名字會靜靜地留在這裡。"
                />
            )}

            {activeTab === 'ACTIVE' && searchTerm && filteredClients.length === 0 && (
                <EmptyState
                    icon={Search}
                    title="找不到這位夥伴"
                    description={`沒有符合「${searchTerm}」的客戶。試試另一個關鍵字？`}
                    actionLabel="清除搜尋"
                    onAction={() => setSearchTerm('')}
                />
            )}

            {/* Virtual Add Card */}
            {activeTab === 'ACTIVE' && (
                <motion.button 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={() => { setEditingClient({ status: 'ACTIVE' }); setIsFormOpen(true); }}
                    className="border-2 border-dashed border-stone-200 rounded-bento p-6 flex flex-col items-center justify-center text-stone-300 hover:border-primary/30 hover:bg-white hover:text-primary transition-all min-h-[220px] group"
                >
                    <div className="w-14 h-14 rounded-full bg-paper flex items-center justify-center mb-4 group-hover:shadow-soft transition-shadow">
                        <Plus size={24} />
                    </div>
                    <span className="font-bold text-lg serif-font">新增合作夥伴</span>
                    <span className="text-sm mt-2 opacity-70">建立新的連結</span>
                </motion.button>
            )}
        </motion.div>
      </AnimatePresence>

      {/* Detail Drawer - Kept same logic as before */}
      <AnimatePresence>
          {selectedClientId && (
              <div className="fixed inset-0 z-40 flex justify-end">
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={() => setSelectedClientId(null)} />
                  <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="relative w-full max-w-2xl bg-paper h-full shadow-2xl flex flex-col">
                      {(() => {
                          const client = clients.find(c => c.id === selectedClientId);
                          if (!client) return null;
                          const clientStat = stats.get(client.id) || { income: 0, projects: 0 };
                          const clientRecords = records.filter(r => r.clientId === client.id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                          return (
                              <>
                                  <div className="p-8 border-b border-stone-100 bg-white z-10 sticky top-0">
                                      <div className="flex justify-between items-start mb-6">
                                          <div className="flex items-center gap-3">
                                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${client.status === 'ACTIVE' ? 'bg-primary/10 text-primary' : 'bg-stone-200 text-stone-500'}`}>
                                                  {client.status === 'ACTIVE' ? '進行中' : '已封存'}
                                              </span>
                                          </div>
                                          <button onClick={() => setSelectedClientId(null)} className="p-2 bg-stone-50 rounded-full text-stone-400 hover:bg-stone-100 transition-colors"><X size={20}/></button>
                                      </div>
                                      <h2 className="text-3xl font-bold text-ink serif-font mb-2">{client.name}</h2>
                                      <p className="text-sm text-subtle leading-relaxed">{client.note || '暫無備註'}</p>
                                      <div className="grid grid-cols-2 gap-4 mt-8">
                                          <div className="bg-stone-50 p-4 rounded-2xl"><p className="text-[10px] text-stone-400 uppercase tracking-wide mb-1 font-bold">歷史貢獻營收</p><p className="font-bold text-2xl text-secondary serif-font">${clientStat.income.toLocaleString()}</p></div>
                                          <div className="bg-stone-50 p-4 rounded-2xl"><p className="text-[10px] text-stone-400 uppercase tracking-wide mb-1 font-bold">總互動筆數</p><p className="font-bold text-2xl text-ink serif-font">{clientStat.projects}</p></div>
                                      </div>
                                  </div>
                                  <div className="flex-1 overflow-y-auto p-8 bg-paper">
                                      <h3 className="font-bold text-ink mb-6 flex items-center gap-2"><TrendingUp size={18} className="text-primary" /> 互動軌跡</h3>
                                      <div className="space-y-4 relative">
                                          <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-stone-200"></div>
                                          {clientRecords.length > 0 ? clientRecords.map(record => (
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
                                              <div className="pl-10 text-stone-300 text-sm py-8">尚無互動紀錄。</div>
                                          )}
                                      </div>
                                      <div className="mt-12 pt-8 border-t border-dashed border-stone-200">
                                          <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-4">客戶管理</h4>
                                          <div className="flex gap-4">
                                               <button onClick={(e) => handleArchive(client, e)} className="flex-1 py-4 bg-stone-100 text-stone-500 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-200 transition-colors">
                                                  {client.status === 'ACTIVE' ? <><Archive size={16} /> 封存客戶</> : <><RefreshCcw size={16} /> 恢復進行中</>}
                                               </button>
                                               <button onClick={() => { setIsFormOpen(true); setEditingClient(client); setSelectedClientId(null); }} className="flex-1 py-4 bg-white border border-stone-200 text-ink rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-50 transition-colors"><Edit2 size={16} /> 編輯資料</button>
                                          </div>
                                          <div className="mt-6 text-center">
                                              <button onClick={async () => { if (await confirm({ title: '永久刪除此客戶資料？', body: `${client.name} 的資料將被收起。已紀錄的歷史交易仍會保留，但客戶名稱不再顯示。`, confirmLabel: '永久刪除', danger: true })) { deleteClient(client.id); setSelectedClientId(null); } }} className="text-xs text-rose-300 hover:text-rose-500 hover:underline">永久刪除資料</button>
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

      <AnimatePresence>
      {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 backdrop-blur-sm p-4">
              <motion.div 
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 50, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="bg-white w-full max-w-md rounded-bento p-8 shadow-2xl"
              >
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-bold serif-font text-ink">{editingClient.id ? '編輯客戶' : '新增客戶'}</h3>
                    <button onClick={() => setIsFormOpen(false)} className="p-2 bg-stone-100 rounded-full text-stone-500 hover:bg-stone-200"><X size={20}/></button>
                  </div>
                  <form onSubmit={handleSubmit} className="space-y-5">
                      <div><label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-2">客戶名稱</label><input required className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-primary/10 transition-all font-bold text-ink" value={editingClient.name || ''} onChange={e => setEditingClient({...editingClient, name: e.target.value})} /></div>
                      <div><label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-2">聯繫方式</label><input className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-primary/10 transition-all font-medium text-ink" placeholder="Line, Email, 或 IG" value={editingClient.contactInfo || ''} onChange={e => setEditingClient({...editingClient, contactInfo: e.target.value})} /></div>
                      <div><label className="block text-xs font-bold text-subtle uppercase tracking-widest mb-2">經營小筆記</label><textarea className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-primary/10 transition-all h-24 resize-none font-medium text-ink" value={editingClient.note || ''} onChange={e => setEditingClient({...editingClient, note: e.target.value})} /></div>
                      <button type="submit" className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-soft hover:bg-primary/90 transition-all mt-4">儲存客戶資料</button>
                  </form>
              </motion.div>
          </div>
      )}
      </AnimatePresence>
    </div>
  );
};
