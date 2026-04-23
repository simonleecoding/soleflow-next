'use client';

import React, { useMemo, useState } from 'react';
import { useStore } from '@/hooks/useStore';
import { AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid } from 'recharts';
import { Search, Calendar, Filter, Download, ArrowUpRight, ArrowDownRight, TrendingUp } from 'lucide-react';
import { ChartReady } from '@/components/ui/ChartReady';

export const AdvancedPage: React.FC = () => {
  const { records } = useStore();
  
  // State
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10);

  const [dateRange, setDateRange] = useState({ start: startOfMonth, end: endOfMonth });
  const [searchTerm, setSearchTerm] = useState('');
  const [activeType, setActiveType] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

  // Filter Logic
  const filteredData = useMemo(() => {
      const term = searchTerm.toLowerCase();
      return records.filter(r => {
          const inDate = r.date >= dateRange.start && r.date <= dateRange.end;
          const matchType = activeType === 'ALL' || r.type === activeType;
          const matchSearch = !term || r.category.toLowerCase().includes(term) || r.note?.toLowerCase().includes(term) || r.tags?.some(t => t.toLowerCase().includes(term));
          return inDate && matchType && matchSearch && !r.isDeleted;
      }).sort((a,b) => a.date.localeCompare(b.date));
  }, [records, dateRange, searchTerm, activeType]);

  // Chart Data: Trend
  const trendData = useMemo(() => {
      const dailyMap = new Map<string, { date: string, income: number, expense: number }>();
      
      // Initialize range (simple version: just days with data, for smoother chart ideally fill gaps)
      filteredData.forEach(r => {
          const curr = dailyMap.get(r.date) || { date: r.date, income: 0, expense: 0 };
          if (r.type === 'INCOME') curr.income += r.amount;
          if (r.type === 'EXPENSE') curr.expense += r.amount;
          dailyMap.set(r.date, curr);
      });

      return Array.from(dailyMap.values()).sort((a,b) => a.date.localeCompare(b.date));
  }, [filteredData]);

  // Chart Data: Category
  const categoryData = useMemo(() => {
      const catMap = new Map<string, number>();
      filteredData.forEach(r => {
          if (r.type === 'INCOME' || r.type === 'EXPENSE') {
             catMap.set(r.category, (catMap.get(r.category) || 0) + r.amount);
          }
      });
      return Array.from(catMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a,b) => b.value - a.value)
        .slice(0, 8); // Top 8
  }, [filteredData]);

  // Totals
  const totals = useMemo(() => {
      return filteredData.reduce((acc, r) => {
          if (r.type === 'INCOME') acc.income += r.amount;
          if (r.type === 'EXPENSE') acc.expense += r.amount;
          return acc;
      }, { income: 0, expense: 0 });
  }, [filteredData]);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
              <h1 className="text-3xl font-bold text-ink serif-font">成果檢視</h1>
              <p className="text-subtle text-sm mt-1">深入數據，發現經營的脈絡</p>
          </div>
          {/* Controls */}
          <div className="flex flex-wrap gap-3 items-center bg-white p-2 rounded-2xl shadow-sm border border-stone-100">
               <div className="flex items-center gap-2 px-3 border-r border-stone-100">
                   <Calendar size={16} className="text-stone-400" />
                   <input type="date" value={dateRange.start} onChange={e => setDateRange({...dateRange, start: e.target.value})} className="bg-transparent text-xs font-bold outline-none text-ink w-24" />
                   <span className="text-stone-300">-</span>
                   <input type="date" value={dateRange.end} onChange={e => setDateRange({...dateRange, end: e.target.value})} className="bg-transparent text-xs font-bold outline-none text-ink w-24" />
               </div>
               
               <div className="flex items-center gap-2 px-2">
                   <Filter size={16} className="text-stone-400" />
                   <select 
                      value={activeType} 
                      onChange={e => setActiveType(e.target.value as any)}
                      className="bg-transparent text-xs font-bold outline-none text-ink cursor-pointer"
                   >
                       <option value="ALL">全部類型</option>
                       <option value="INCOME">只看收入</option>
                       <option value="EXPENSE">只看支出</option>
                   </select>
               </div>

               <div className="flex items-center gap-2 px-2 border-l border-stone-100">
                   <Search size={16} className="text-stone-400" />
                   <input 
                      placeholder="關鍵字搜尋..." 
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="bg-transparent text-xs outline-none w-24 md:w-32"
                   />
               </div>
          </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-bento border border-stone-50 shadow-sm flex items-center justify-between">
              <div><p className="text-xs text-stone-400 font-bold uppercase tracking-wider">區間總收入</p><p className="text-2xl font-bold text-secondary font-serif mt-1">${totals.income.toLocaleString()}</p></div>
              <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center text-secondary"><ArrowUpRight size={20} /></div>
          </div>
          <div className="bg-white p-5 rounded-bento border border-stone-50 shadow-sm flex items-center justify-between">
              <div><p className="text-xs text-stone-400 font-bold uppercase tracking-wider">區間總支出</p><p className="text-2xl font-bold text-rose-400 font-serif mt-1">${totals.expense.toLocaleString()}</p></div>
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-400"><ArrowDownRight size={20} /></div>
          </div>
          <div className="bg-white p-5 rounded-bento border border-stone-50 shadow-sm flex items-center justify-between">
              <div><p className="text-xs text-stone-400 font-bold uppercase tracking-wider">淨現金流</p><p className={`text-2xl font-bold font-serif mt-1 ${totals.income - totals.expense >= 0 ? 'text-ink' : 'text-stone-400'}`}>${(totals.income - totals.expense).toLocaleString()}</p></div>
              <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center text-ink"><TrendingUp size={20} /></div>
          </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trend Chart */}
          <div className="lg:col-span-2 bg-white p-6 rounded-bento border border-stone-50 shadow-sm min-h-[300px] flex flex-col">
              <h3 className="font-bold text-ink mb-6 text-sm flex items-center gap-2"><TrendingUp size={16} className="text-primary"/> 收支趨勢走勢</h3>
              <div className="flex-1 w-full min-h-[250px]">
                <ChartReady>
                  {({ width, height }) => (
                    <AreaChart width={width} height={height} data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <defs>
                              <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#789c8a" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#789c8a" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                              </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f4" />
                          <XAxis dataKey="date" tick={{fontSize: 10, fill: '#9ca3af'}} axisLine={false} tickLine={false} tickFormatter={str => str.slice(5)} />
                          <YAxis tick={{fontSize: 10, fill: '#9ca3af'}} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
                          <Area type="monotone" dataKey="income" stroke="#789c8a" fillOpacity={1} fill="url(#colorIncome)" strokeWidth={2} name="收入" />
                          <Area type="monotone" dataKey="expense" stroke="#f43f5e" fillOpacity={1} fill="url(#colorExpense)" strokeWidth={2} name="支出" />
                      </AreaChart>
                  )}
                </ChartReady>
              </div>
          </div>

          {/* Top Categories */}
          <div className="bg-white p-6 rounded-bento border border-stone-50 shadow-sm min-h-[300px] flex flex-col">
              <h3 className="font-bold text-ink mb-6 text-sm">熱門分類排行</h3>
              <div className="flex-1 w-full min-h-[250px]">
                <ChartReady>
                  {({ width, height }) => (
                    <BarChart width={width} height={height} data={categoryData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={70} tick={{fontSize: 11, fill: '#4a4a4a', fontWeight: 'bold'}} axisLine={false} tickLine={false} />
                            <Tooltip cursor={{fill: '#faf9f6'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
                            <Bar dataKey="value" fill="#d68c76" radius={[0, 4, 4, 0]} barSize={20} />
                        </BarChart>
                  )}
                </ChartReady>
              </div>
          </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-bento border border-stone-50 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-stone-50 flex justify-between items-center">
              <h3 className="font-bold text-ink text-sm">資料明細 ({filteredData.length} 筆)</h3>
              <button className="text-xs text-stone-400 hover:text-primary flex items-center gap-1 font-bold">
                  <Download size={14} /> 匯出結果
              </button>
          </div>
          <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 text-stone-500 font-bold text-xs uppercase tracking-wider">
                      <tr>
                          <th className="px-6 py-4">日期</th>
                          <th className="px-6 py-4">分類</th>
                          <th className="px-6 py-4">金額</th>
                          <th className="px-6 py-4">備註</th>
                          <th className="px-6 py-4">標籤</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                      {filteredData.length > 0 ? filteredData.map(r => (
                          <tr key={r.id} className="hover:bg-paper transition-colors">
                              <td className="px-6 py-4 font-medium text-stone-600 whitespace-nowrap">{r.date}</td>
                              <td className="px-6 py-4 font-bold text-ink">
                                  <span className={`inline-block w-2 h-2 rounded-full mr-2 ${r.type === 'INCOME' ? 'bg-secondary' : 'bg-rose-400'}`}></span>
                                  {r.category}
                              </td>
                              <td className="px-6 py-4 font-serif text-ink">
                                  ${r.amount.toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-stone-400 max-w-[200px] truncate">{r.note || '-'}</td>
                              <td className="px-6 py-4">
                                  <div className="flex gap-1 flex-wrap">
                                      {r.tags?.map(t => <span key={t} className="px-2 py-0.5 bg-stone-100 rounded text-xs text-stone-500">#{t}</span>)}
                                  </div>
                              </td>
                          </tr>
                      )) : (
                          <tr><td colSpan={5} className="px-6 py-8 text-center text-stone-300">查無資料</td></tr>
                      )}
                  </tbody>
              </table>
          </div>
      </div>
    </div>
  );
};
