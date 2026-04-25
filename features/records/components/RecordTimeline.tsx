'use client';

import { type FC, type MouseEvent, useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/hooks/useStore';
import { useRecordModal } from '@/hooks/useRecordModal';
import { RecordType } from '@/types';
import { Search, Briefcase, Zap, X, Filter, TrendingUp, ArrowDownRight, ArrowUpRight, Footprints } from 'lucide-react';
import { BentoTab } from '@/components/ui/BentoTab';
import { EmptyState } from '@/components/ui/EmptyState';

const isRecordType = (value: string | null): value is RecordType =>
  value === 'INCOME' || value === 'EXPENSE' || value === 'WORKTIME' || value === 'JOURNAL';

export const RecordTimeline: FC = () => {
  const { records, clients } = useStore();
  const { openEdit } = useRecordModal();
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get('filter');
  const [filterType, setFilterType] = useState<RecordType | 'ALL'>(
    isRecordType(initialFilter) ? initialFilter : 'ALL',
  );
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isRecordType(initialFilter)) setFilterType(initialFilter);
  }, [initialFilter]);

  // Filtering logic
  const filteredRecords = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return records
      .filter(r => filterType === 'ALL' || r.type === filterType)
      .filter(r => {
        if (!term) return true;
        if (term.startsWith('#')) {
             const tagTerm = term.slice(1).trim();
             return r.tags?.some(t => t.toLowerCase().includes(tagTerm));
        }
        return r.category.toLowerCase().includes(term) || r.note?.toLowerCase().includes(term);
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [records, filterType, searchTerm]);

  // Calculate Summary for Side Panel
  const summary = useMemo(() => {
      return filteredRecords.reduce((acc, r) => {
          if (r.type === 'INCOME') acc.income += r.amount;
          if (r.type === 'EXPENSE') acc.expense += r.amount;
          return acc;
      }, { income: 0, expense: 0 });
  }, [filteredRecords]);

  // Grouping logic
  const groupedRecords = useMemo(() => {
    const groups: { [key: string]: typeof filteredRecords } = {};
    filteredRecords.forEach(r => {
      const dateKey = r.date;
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(r);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredRecords]);

  // Date helpers
  const getDateParts = (dateStr: string) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      return {
          day: d,
          month: dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
          weekday: dateObj.toLocaleString('en-US', { weekday: 'short' }).toUpperCase(),
          isToday: new Date().toISOString().slice(0, 10) === dateStr
      };
  };

  const getTypeStyles = (type: RecordType) => {
      switch(type) {
          case 'INCOME': return { bg: 'bg-secondary/10', text: 'text-secondary', icon: TrendingUp };
          case 'EXPENSE': return { bg: 'bg-rose-50', text: 'text-rose-400', icon: Zap }; 
          default: return { bg: 'bg-stone-50', text: 'text-stone-400', icon: Briefcase };
      }
  };

  const handleTagClick = (e: MouseEvent, tag: string) => {
      e.stopPropagation();
      setSearchTerm(`#${tag}`);
  };

  const clearSearch = () => {
      setSearchTerm('');
  };

  return (
    <div className="w-full">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold serif-font text-ink">歷程紀錄</h1>
            <p className="text-subtle text-sm mt-1">記錄下的每一筆，都是經營生活的證據</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <BentoTab 
                  tabs={[
                      {id: 'ALL', label: '全部'},
                      {id: 'INCOME', label: '收入'},
                      {id: 'EXPENSE', label: '支出'}
                  ]}
                  activeTab={filterType}
                  onChange={(id) => setFilterType(id as any)}
              />

              {/* Search Box */}
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white border border-stone-100 shadow-sm transition-all relative w-full sm:w-auto">
                 <Search size={16} className="text-stone-400" />
                 <input 
                    type="text" 
                    placeholder="搜尋紀錄..." 
                    className="bg-transparent border-none outline-none text-xs font-bold w-full sm:w-32 text-ink placeholder:text-stone-300"
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)}
                 />
                 {searchTerm && (
                     <button onClick={clearSearch} className="p-1 text-stone-300 hover:text-rose-400 rounded-full hover:bg-stone-100">
                         <X size={14} />
                     </button>
                 )}
              </div>
          </div>
      </div>
      
      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Timeline List (66%) */}
        <div className="lg:col-span-8 space-y-8 animate-fadeIn order-2 lg:order-1">
            {groupedRecords.length > 0 ? (
            groupedRecords.map(([date, items]) => {
                const { day, month, weekday, isToday } = getDateParts(date);
                return (
                    <div key={date} className="flex gap-4 md:gap-6 group">
                        {/* Date Column */}
                        <div className="flex flex-col items-center w-14 md:w-16 pt-1 shrink-0">
                            <span className={`text-3xl md:text-4xl font-bold serif-font leading-none ${isToday ? 'text-primary' : 'text-stone-300 group-hover:text-ink transition-colors'}`}>
                                {day}
                            </span>
                            <div className="flex flex-col items-center mt-1 space-y-0.5">
                                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{month}</span>
                                <span className="text-[10px] font-medium text-stone-300 uppercase tracking-widest">{weekday}</span>
                            </div>
                            {isToday && <span className="mt-2 w-1.5 h-1.5 bg-primary rounded-full"></span>}
                        </div>

                        {/* Records Block */}
                        <div className="flex-1 space-y-3">
                            {items.map((record) => {
                                // Standard Rendering for Financial
                                const styles = getTypeStyles(record.type);
                                const Icon = styles.icon;
                                return (
                                    <div 
                                        key={record.id} 
                                        onClick={() => openEdit(record)}
                                        className="bg-white p-4 md:p-5 rounded-bento shadow-sm border border-stone-100 flex items-center gap-4 cursor-pointer hover:shadow-md hover:-translate-y-0.5 hover:border-stone-200 transition-all group/card"
                                    >
                                        {/* Type Icon */}
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${styles.bg} ${styles.text} group-hover/card:scale-110`}>
                                            <Icon size={18} strokeWidth={2.5} />
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-bold text-ink text-base serif-font truncate">
                                                        {record.category}
                                                    </h4>
                                                    {record.clientId && (
                                                        <div className="hidden sm:flex items-center gap-1 text-[10px] font-bold text-stone-400 bg-stone-50 px-2 py-0.5 rounded-full shrink-0 border border-stone-100">
                                                            <Briefcase size={10} />
                                                            <span className="truncate max-w-[80px]">{clients.find(c => c.id === record.clientId)?.name}</span>
                                                        </div>
                                                    )}
                                                </div>
                                                
                                                <div className="flex items-center flex-wrap gap-2 mt-1">
                                                    {record.tags?.map(t => (
                                                        <button 
                                                            key={t} 
                                                            onClick={(e) => handleTagClick(e, t)}
                                                            className="text-[10px] text-stone-400 px-1.5 py-0.5 rounded hover:bg-stone-100 hover:text-ink transition-colors"
                                                        >
                                                            #{t}
                                                        </button>
                                                    ))}
                                                    {record.note && (
                                                        <span className="text-xs text-stone-400 italic truncate max-w-[200px]">
                                                            {record.note}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="text-left sm:text-right mt-1 sm:mt-0 flex flex-col justify-center">
                                                <p className={`font-bold text-lg serif-font ${styles.text}`}>
                                                    <span>
                                                        <span className="text-sm mr-0.5 opacity-50">$</span>
                                                        {record.amount.toLocaleString()}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })
            ) : searchTerm || filterType !== 'ALL' ? (
                <EmptyState
                    icon={Search}
                    title="找不到相關足跡"
                    description="沒有符合條件的紀錄，試試換個關鍵字或篩選吧。"
                    actionLabel={searchTerm ? '清除搜尋' : undefined}
                    onAction={clearSearch}
                />
            ) : (
                <EmptyState
                    icon={Footprints}
                    title="一切才剛開始"
                    description="按下右下的 + 按鈕，記下第一筆收入、支出或一段靈感。"
                />
            )}
        </div>

        {/* Right Column: Sticky Stats Sidebar (33%) */}
        <div className="lg:col-span-4 space-y-6 order-1 lg:order-2">
            <div className="sticky top-6">
                <div className="bg-white p-6 rounded-bento border border-stone-100 shadow-soft">
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-stone-50">
                        <h3 className="font-bold text-ink flex items-center gap-2">
                            <TrendingUp size={18} className="text-primary" />
                            <span>當前統計</span>
                        </h3>
                        <span className="text-[10px] font-bold text-stone-400 bg-stone-50 px-2 py-1 rounded">
                            {filteredRecords.length} 筆紀錄
                        </span>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 rounded-xl hover:bg-stone-50 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-secondary/10 rounded-lg text-secondary"><ArrowUpRight size={18}/></div>
                                <div>
                                    <p className="text-xs text-stone-400 font-bold uppercase">總收入</p>
                                    <p className="text-lg font-bold text-secondary serif-font">${summary.income.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-3 rounded-xl hover:bg-stone-50 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-rose-50 rounded-lg text-rose-400"><ArrowDownRight size={18}/></div>
                                <div>
                                    <p className="text-xs text-stone-400 font-bold uppercase">總支出</p>
                                    <p className="text-lg font-bold text-stone-500 serif-font">${summary.expense.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-dashed border-stone-200">
                             <div className="flex justify-between items-center">
                                 <span className="text-xs font-bold text-stone-400 uppercase">淨現金流</span>
                                 <span className={`text-xl font-bold serif-font ${summary.income - summary.expense >= 0 ? 'text-ink' : 'text-rose-400'}`}>
                                     ${(summary.income - summary.expense).toLocaleString()}
                                 </span>
                             </div>
                        </div>
                    </div>
                </div>

                {searchTerm.startsWith('#') && (
                     <div className="mt-4 bg-ink text-white p-4 rounded-bento shadow-lg flex items-center justify-between animate-fadeIn">
                        <div className="flex items-center gap-2">
                             <Filter size={16} className="text-stone-300" />
                             <span className="text-sm font-bold">標籤：{searchTerm.slice(1)}</span>
                        </div>
                        <button onClick={clearSearch} className="p-1 hover:bg-white/20 rounded-full transition-colors"><X size={16}/></button>
                     </div>
                )}
            </div>
        </div>

      </div>
    </div>
  );
};
