'use client';

import { type FC, type FormEvent, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase, Calendar, ChevronDown, Coffee, Frown, Heart, Leaf, Lightbulb, Moon,
  Smile, Trash2, Users, X, Zap,
} from 'lucide-react';
import { useStore } from '@/hooks/useStore';
import { useToast } from '@/hooks/useToast';
import { useConfirm } from '@/hooks/useConfirm';
import { deriveCategory } from '@/lib/domain/record-helpers';
import { Record, RecordType } from '@/types';
import { ClientDrawer } from '@/features/clients/components/ClientDrawer';

const MOODS = [
  { label: '平靜', icon: Coffee, color: '#789c8a' },
  { label: '開心', icon: Smile, color: '#eec278' },
  { label: '感恩', icon: Heart, color: '#d68c76' },
  { label: '靈感', icon: Lightbulb, color: '#c9a56c' },
  { label: '療癒', icon: Leaf, color: '#8aa897' },
  { label: '興奮', icon: Zap, color: '#f43f5e' },
  { label: '焦慮', icon: Frown, color: '#a8a29e' },
  { label: '疲憊', icon: Moon, color: '#7c8298' },
];

const todayISO = () => new Date().toISOString().slice(0, 10);

const getDateLabel = (dateStr: string) => {
  if (!dateStr) return '';
  if (dateStr === todayISO()) return '今天';
  return new Date(dateStr).toLocaleDateString('zh-TW', { month: 'short', day: 'numeric' });
};

const makeEmptyForm = (type: RecordType): Partial<Record> => ({
  type,
  date: todayISO(),
  amount: 0,
  duration: 0,
  category: type === 'JOURNAL' ? '平靜' : '一般',
  note: '',
  tags: [],
});

export interface RecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRecord?: Record | null;
  initialType?: RecordType;
}

export const RecordModal: FC<RecordModalProps> = ({ isOpen, onClose, initialRecord, initialType = 'INCOME' }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <ModalContent
          onClose={onClose}
          initialRecord={initialRecord ?? null}
          initialType={initialType}
        />
      )}
    </AnimatePresence>
  );
};

interface ContentProps {
  onClose: () => void;
  initialRecord: Record | null;
  initialType: RecordType;
}

const ModalContent: FC<ContentProps> = ({ onClose, initialRecord, initialType }) => {
  const { addRecord, updateRecord, deleteRecord, clients, projects, availableTags } = useStore();
  const { showToast } = useToast();
  const confirm = useConfirm();

  const [recordForm, setRecordForm] = useState<Partial<Record>>(
    initialRecord ? { ...initialRecord } : makeEmptyForm(initialType),
  );
  const [workHours, setWorkHours] = useState(
    initialRecord?.type === 'WORKTIME' && initialRecord.duration ? Math.floor(initialRecord.duration / 60) : 0,
  );
  const [workMins, setWorkMins] = useState(
    initialRecord?.type === 'WORKTIME' && initialRecord.duration ? initialRecord.duration % 60 : 0,
  );
  const [isClientDrawerOpen, setIsClientDrawerOpen] = useState(false);

  const currentTags = availableTags.filter(t => t.category === recordForm.type);
  const activeProjects = projects.filter(p => p.status === 'ACTIVE' || p.status === 'PLANNING');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const finalDuration = workHours * 60 + workMins;
    const wasEdit = !!recordForm.id;

    const finalCategory = deriveCategory(
      recordForm.type as RecordType,
      recordForm.tags,
      recordForm.category,
    );

    try {
      if (wasEdit) {
        await updateRecord({
          ...(recordForm as Record),
          duration: recordForm.type === 'WORKTIME' ? finalDuration : 0,
          category: finalCategory,
        });
      } else {
        await addRecord({
          ...recordForm,
          duration: recordForm.type === 'WORKTIME' ? finalDuration : 0,
          category: finalCategory,
        } as Omit<Record, 'id' | 'createdAt'>);
      }
      showToast(wasEdit ? '已更新' : '已記下');
      onClose();
    } catch (err) {
      console.error('[RecordModal] save failed', err);
      const message = err instanceof Error ? err.message : '儲存失敗';
      showToast(message, 'info');
    }
  };

  const handleDelete = async () => {
    if (!recordForm.id) return;
    const ok = await confirm({
      title: '移除這筆記錄？',
      body: '這個動作無法復原。',
      confirmLabel: '刪除',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteRecord(recordForm.id);
      showToast('已收起', 'info');
      onClose();
    } catch (err) {
      console.error('[RecordModal] delete failed', err);
      const message = err instanceof Error ? err.message : '刪除失敗';
      showToast(message, 'info');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/20 backdrop-blur-sm p-4">
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 50, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="bg-white w-full max-w-sm rounded-[2rem] p-6 shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar relative"
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold serif-font text-ink">{recordForm.id ? '編輯紀錄' : '新增紀錄'}</h3>
          <div className="flex items-center gap-2">
            {recordForm.id && (
              <button type="button" onClick={handleDelete} className="p-2 text-stone-300 hover:text-rose-500 rounded-full">
                <Trash2 size={20} />
              </button>
            )}
            <button onClick={onClose} className="p-2 bg-stone-100 rounded-full text-stone-500"><X size={20} /></button>
          </div>
        </div>
        <form onSubmit={handleSave} className="space-y-6">
          <div className="flex bg-stone-50 p-1.5 rounded-2xl">
            {(['INCOME', 'EXPENSE', 'WORKTIME', 'JOURNAL'] as RecordType[]).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setRecordForm({ ...recordForm, type: t, tags: [] })}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${recordForm.type === t ? 'bg-white shadow-soft text-ink' : 'text-stone-400 hover:text-ink'}`}
              >
                {t === 'INCOME' ? '收入' : t === 'EXPENSE' ? '支出' : t === 'WORKTIME' ? '工時' : '隨筆'}
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center gap-2 py-2 min-h-[100px] justify-center">
            {recordForm.type === 'WORKTIME' ? (
              <div className="flex flex-col gap-4 w-full animate-fadeIn">
                <div className="flex items-center justify-center gap-2">
                  <div className="flex-1 bg-paper border border-stone-100 rounded-2xl p-4 flex flex-col items-center">
                    <input
                      type="number"
                      className="text-4xl font-bold bg-transparent text-center w-full outline-none text-ink font-serif"
                      value={workHours}
                      onChange={e => setWorkHours(Math.max(0, parseInt(e.target.value) || 0))}
                    />
                    <span className="text-xs text-subtle font-bold uppercase mt-1 tracking-wider">小時</span>
                  </div>
                  <span className="text-2xl text-stone-300">:</span>
                  <div className="flex-1 bg-paper border border-stone-100 rounded-2xl p-4 flex flex-col items-center">
                    <input
                      type="number"
                      className="text-4xl font-bold bg-transparent text-center w-full outline-none text-ink font-serif"
                      value={workMins}
                      onChange={e => setWorkMins(Math.max(0, parseInt(e.target.value) || 0))}
                    />
                    <span className="text-xs text-subtle font-bold uppercase mt-1 tracking-wider">分鐘</span>
                  </div>
                </div>
              </div>
            ) : recordForm.type === 'JOURNAL' ? (
              <div className="w-full space-y-4 animate-fadeIn">
                <p className="text-center text-subtle text-xs font-bold uppercase tracking-widest mb-2">此刻的心情</p>
                <div className="grid grid-cols-4 gap-y-3 gap-x-1">
                  {MOODS.map(m => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => setRecordForm({ ...recordForm, category: m.label })}
                      className={`flex flex-col items-center gap-1.5 transition-all ${recordForm.category === m.label ? 'scale-105' : 'opacity-55 hover:opacity-100 scale-95'}`}
                    >
                      <div className="p-2.5 rounded-2xl text-white shadow-md" style={{ backgroundColor: m.color }}>
                        <m.icon size={18} />
                      </div>
                      <span className="text-[10px] font-bold text-ink">{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center border-b border-dashed border-stone-200 pb-2 mx-4 w-full animate-fadeIn">
                <span className="text-2xl text-stone-300 mr-2 font-serif opacity-50">$</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  className="w-full text-5xl font-bold outline-none bg-transparent text-center text-ink font-serif"
                  value={recordForm.amount ? recordForm.amount.toLocaleString() : ''}
                  onChange={e => {
                    const val = e.target.value.replace(/,/g, '');
                    if (!isNaN(Number(val))) setRecordForm({ ...recordForm, amount: Number(val) });
                  }}
                />
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="relative bg-stone-50 rounded-2xl p-4 flex items-center justify-center gap-2 cursor-pointer hover:bg-stone-100 transition-colors">
                <input
                  type="date"
                  className="opacity-0 absolute inset-0 w-full h-full z-10 cursor-pointer"
                  value={recordForm.date}
                  onChange={e => setRecordForm({ ...recordForm, date: e.target.value })}
                />
                <Calendar size={18} className="text-secondary" />
                <span className="text-sm font-bold text-ink truncate">{getDateLabel(recordForm.date!)}</span>
                <ChevronDown size={14} className="text-stone-300" />
              </div>
              {recordForm.type !== 'JOURNAL' ? (
                <div
                  className="bg-stone-50 p-4 rounded-2xl flex items-center justify-center gap-2 cursor-pointer hover:bg-stone-100 transition-colors"
                  onClick={() => setIsClientDrawerOpen(true)}
                >
                  <Users size={18} className={recordForm.clientId ? 'text-primary' : 'text-subtle'} />
                  <span className={`text-sm font-bold truncate ${recordForm.clientId ? 'text-primary' : 'text-ink'}`}>
                    {clients.find(c => c.id === recordForm.clientId)?.name || '關聯客戶'}
                  </span>
                  <ChevronDown size={14} className="text-stone-300" />
                </div>
              ) : (
                <div className="bg-stone-50 p-4 rounded-2xl flex items-center justify-center gap-2 text-subtle cursor-not-allowed opacity-50">
                  <Users size={18} />
                  <span className="text-sm font-bold">不需關聯</span>
                </div>
              )}
            </div>

            {recordForm.type !== 'JOURNAL' && (
              <div className="relative bg-stone-50 p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-stone-100 transition-colors">
                <div className="flex items-center gap-2">
                  <Briefcase size={18} className={recordForm.projectId ? 'text-primary' : 'text-subtle'} />
                  <span className={`text-sm font-bold truncate ${recordForm.projectId ? 'text-primary' : 'text-ink'}`}>
                    {projects.find(p => p.id === recordForm.projectId)?.name || '關聯專案 (選填)'}
                  </span>
                </div>
                <select
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  value={recordForm.projectId || ''}
                  onChange={e => setRecordForm({ ...recordForm, projectId: e.target.value || undefined })}
                >
                  <option value="">無關聯專案</option>
                  {activeProjects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="text-stone-300" />
              </div>
            )}
          </div>

          <div className="space-y-3">
            {recordForm.type === 'JOURNAL' ? (
              <textarea
                autoFocus
                className="w-full p-4 bg-stone-50 rounded-2xl outline-none text-base placeholder:text-stone-400 focus:ring-1 focus:ring-primary/20 transition-all min-h-[120px] resize-none leading-relaxed font-sans"
                placeholder="寫下你的靈感、反思，或是今天發生的小故事..."
                value={recordForm.note}
                onChange={e => setRecordForm({ ...recordForm, note: e.target.value })}
              />
            ) : (
              <>
                <div className="flex flex-wrap gap-2 mb-2">
                  <p className="w-full text-xs font-bold text-subtle uppercase tracking-wider mb-1">
                    選擇{recordForm.type === 'INCOME' ? '收入' : recordForm.type === 'EXPENSE' ? '支出' : '工時'}分類
                  </p>
                  {currentTags.length > 0 ? currentTags.map(tag => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => setRecordForm({ ...recordForm, tags: [tag.name] })}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                        recordForm.tags?.includes(tag.name)
                          ? 'bg-ink text-white border-ink shadow-md scale-105'
                          : 'bg-white border-stone-200 text-stone-500 hover:bg-stone-50'
                      }`}
                    >
                      #{tag.name}
                    </button>
                  )) : (
                    <p className="text-xs text-stone-300 italic">請至「系統設定」新增此分類的標籤</p>
                  )}
                </div>
                <input
                  className="w-full p-4 bg-transparent border-b border-stone-100 outline-none text-sm text-ink placeholder:text-stone-300 font-sans"
                  placeholder="備註 (選填)"
                  value={recordForm.note}
                  onChange={e => setRecordForm({ ...recordForm, note: e.target.value })}
                />
              </>
            )}
          </div>

          {recordForm.type === 'JOURNAL' && (
            <div className="flex flex-wrap gap-2">
              {availableTags.filter(t => t.category === 'JOURNAL').map(tag => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => {
                    const hasTag = recordForm.tags?.includes(tag.name);
                    const newTags = hasTag
                      ? recordForm.tags?.filter(t => t !== tag.name)
                      : [...(recordForm.tags || []), tag.name];
                    setRecordForm({ ...recordForm, tags: newTags });
                  }}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                    recordForm.tags?.includes(tag.name)
                      ? 'bg-primary text-white border-primary shadow-md'
                      : 'bg-white border-stone-200 text-stone-500'
                  }`}
                >
                  #{tag.name}
                </button>
              ))}
            </div>
          )}

          <button type="submit" className="w-full py-4 bg-ink text-white rounded-2xl font-bold shadow-soft hover:bg-black/90 transition-all tracking-widest text-lg">
            確認儲存
          </button>
        </form>
      </motion.div>

      <ClientDrawer
        isOpen={isClientDrawerOpen}
        onClose={() => setIsClientDrawerOpen(false)}
        onSelect={c => {
          setRecordForm(prev => ({ ...prev, clientId: c.id }));
          setIsClientDrawerOpen(false);
        }}
      />
    </div>
  );
};
