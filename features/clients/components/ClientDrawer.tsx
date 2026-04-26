'use client';

import { type FC, type FormEvent, type MouseEvent, useState, useMemo } from 'react';
import { useStore } from '@/hooks/useStore';
import { useConfirm } from '@/hooks/useConfirm';
import { Client } from '@/types';
import { X, Plus, Edit2, Trash2, UserPlus } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';

interface ClientDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect?: (client: Client) => void;
}

export const ClientDrawer: FC<ClientDrawerProps> = ({ isOpen, onClose, onSelect }) => {
  const { clients, addClient, updateClient, deleteClient, records } = useStore();
  const confirm = useConfirm();
  const [view, setView] = useState<'LIST' | 'FORM'>('LIST');
  const [editingClient, setEditingClient] = useState<Partial<Client>>({});
  
  const currentMonth = new Date().toISOString().slice(0, 7);

  // Determine Mode
  const mode = onSelect ? 'SELECT' : 'MANAGE';

  const clientStats = useMemo(() => {
     const stats = new Map<string, { income: number }>();
     records.filter(r => r.date.startsWith(currentMonth) && r.clientId).forEach(r => {
         const current = stats.get(r.clientId!) || { income: 0 };
         if (r.type === 'INCOME') current.income += r.amount;
         stats.set(r.clientId!, current);
     });
     return stats;
  }, [records, currentMonth]);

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
    setView('LIST');
    setEditingClient({});
  };

  const startEdit = (e: MouseEvent, client: Client) => {
    e.stopPropagation();
    setEditingClient(client);
    setView('FORM');
  };

  const startAdd = () => {
    setEditingClient({});
    setView('FORM');
  };

  const handleCardClick = (client: Client) => {
      if (mode === 'SELECT' && onSelect) {
          onSelect(client);
      } else {
          setEditingClient(client);
          setView('FORM');
      }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full md:max-w-md bg-paper h-full shadow-2xl flex flex-col animate-slideInRight">
        
        {/* Header */}
        <div className="p-5 border-b border-stone-100 flex justify-between items-center bg-white">
           <h2 className="font-bold text-lg text-ink">
               {view === 'LIST' 
                 ? (mode === 'SELECT' ? '選擇客戶' : '合作夥伴管理') 
                 : (editingClient.id ? '編輯客戶' : '新增客戶')
               }
           </h2>
           <button onClick={onClose} className="p-2 bg-stone-100 rounded-full text-subtle hover:bg-stone-200">
               <X size={18} />
           </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 no-scrollbar">
            {view === 'LIST' ? (
                <div className="space-y-4">
                    <button 
                        onClick={startAdd}
                        className="w-full py-3 border-2 border-dashed border-primary/30 rounded-2xl text-primary font-medium flex items-center justify-center gap-2 hover:bg-primary/5 transition-colors"
                    >
                        <Plus size={18} /> 新增客戶
                    </button>
                    
                    {clients.map(client => {
                        const stat = clientStats.get(client.id);
                        return (
                            <div 
                                key={client.id} 
                                onClick={() => handleCardClick(client)}
                                className={`bg-white p-4 rounded-2xl shadow-sm border border-stone-50 group transition-all relative
                                    ${mode === 'SELECT' ? 'cursor-pointer hover:border-primary/50 hover:shadow-md active:scale-[0.98]' : ''}
                                `}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <h3 className="font-bold text-ink">{client.name}</h3>
                                        <p className="text-xs text-subtle">{client.contactInfo}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={(e) => startEdit(e, client)} className="p-1.5 text-stone-300 hover:text-primary z-10"><Edit2 size={14}/></button>
                                        <button onClick={async (e) => { e.stopPropagation(); if (await confirm({ title: '確定要刪除此客戶？', body: `${client.name} 的資料將會被收起。`, confirmLabel: '刪除', danger: true })) deleteClient(client.id); }} className="p-1.5 text-stone-300 hover:text-rose-500 z-10"><Trash2 size={14}/></button>
                                    </div>
                                </div>
                                
                                <div className="mt-3 pt-3 border-t border-stone-50">
                                    <div className="flex justify-between items-center">
                                        <p className="text-[10px] text-subtle uppercase tracking-wider">本月貢獻</p>
                                        <p className="font-medium text-secondary text-sm">
                                            +${(stat?.income || 0).toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    {clients.length === 0 && (
                        <EmptyState
                            icon={UserPlus}
                            title="還沒有客戶"
                            description="先在「客戶列表」新增一位合作夥伴，就能在記帳時關聯他們了。"
                            compact
                        />
                    )}
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-subtle mb-1">客戶名稱</label>
                        <input 
                            required
                            value={editingClient.name || ''}
                            onChange={e => setEditingClient({...editingClient, name: e.target.value})}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none focus:border-primary"
                            placeholder="例如：有森林設計"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-subtle mb-1">聯絡方式 (Line/IG)</label>
                        <input 
                            value={editingClient.contactInfo || ''}
                            onChange={e => setEditingClient({...editingClient, contactInfo: e.target.value})}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none focus:border-primary"
                            placeholder="@username"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-subtle mb-1">備註</label>
                        <textarea 
                            value={editingClient.note || ''}
                            onChange={e => setEditingClient({...editingClient, note: e.target.value})}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none focus:border-primary h-24"
                            placeholder="相關筆記..."
                        />
                    </div>
                    <div className="flex gap-3 pt-4">
                        <button type="button" onClick={() => setView('LIST')} className="flex-1 py-3 bg-stone-100 rounded-xl font-medium text-subtle hover:bg-stone-200">取消</button>
                        <button type="submit" className="flex-1 py-3 bg-primary text-white rounded-xl font-medium shadow-md shadow-primary/20 hover:bg-primary/90">儲存</button>
                    </div>
                </form>
            )}
        </div>
      </div>
    </div>
  );
};
