'use client';

import { type FC, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/hooks/useStore';
import { useRecordModal } from '@/hooks/useRecordModal';
import { useDaypart } from '@/hooks/useDaypart';
import { Tooltip as RechartsTooltip, Cell, PieChart, Pie } from 'recharts';
import { Target, Minimize2, Maximize2, Crown, Award, Zap, Sprout, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDateZhTW } from '@/lib/domain/date';
import { projectHref } from '@/lib/static-demo';
import { ChartReady } from '@/components/ui/ChartReady';

const GREETING_COPY = {
  morning: { lead: '早安', sub: '一日之計在於晨，為今天設定一個小目標吧。' },
  afternoon: { lead: '午安', sub: '稍微休息一下，喝杯咖啡再繼續衝刺。' },
  evening: { lead: '晚安', sub: '別忘了記錄今天的成果，讓心靈沉澱下來。' },
} as const;

export const Dashboard: FC = () => {
  const router = useRouter();
  const { openAdd } = useRecordModal();
  const { records, goalCards, projects, getTagColor, userProfile } = useStore();
  const [expandedCard, setExpandedCard] = useState<'NONE' | 'MONTH_NET'>('NONE');
  const daypart = useDaypart();

  // Date-dependent values are computed on the client only, to avoid SSR/client
  // divergence when the server's clock/timezone differs from the user's. Without
  // this, React error #418 fires whenever the server-rendered text doesn't match.
  const [clientNow, setClientNow] = useState<Date | null>(null);
  useEffect(() => { setClientNow(new Date()); }, []);
  const currentMonth = clientNow ? clientNow.toISOString().slice(0, 7) : '';
  const dateStr = clientNow ? formatDateZhTW(clientNow) : '';

  const { lead, sub: subGreeting } = GREETING_COPY[daypart];
  const greeting = `${lead}，${userProfile.name}`;

  // 1. The MAIN Goal
  const mainGoal = useMemo(() => {
      const main = goalCards.find(g => g.isMain && g.status === 'ACTIVE');
      return main || goalCards.find(g => g.status === 'ACTIVE') || null;
  }, [goalCards]);

  const mainGoalProgress = useMemo(() => {
      if (!mainGoal) return { current: 0, percentage: 0, daysLeft: 0 };
      let relevantRecords = records.filter(r => r.date >= mainGoal.startDate && r.date <= mainGoal.endDate);
      let current = 0;
      if (mainGoal.type === 'REVENUE') {
           current = relevantRecords.filter(r => r.type === 'INCOME').reduce((s, r) => s + r.amount, 0);
      } else if (mainGoal.type === 'COUNT') {
           if (mainGoal.linkedTag) {
               current = relevantRecords.filter(r => r.tags?.includes(mainGoal.linkedTag!)).length;
           } else {
               current = relevantRecords.length;
           }
      }
      const percentage = Math.round((current / mainGoal.targetValue) * 100);
      const today = new Date();
      const end = new Date(mainGoal.endDate);
      const diffTime = end.getTime() - today.getTime();
      const daysLeft = Math.ceil(diffTime / (1000 * 3600 * 24));
      return { current, percentage, daysLeft: daysLeft < 0 ? 0 : daysLeft };
  }, [mainGoal, records]);

  // 2. Stats: Monthly Net — empty currentMonth (pre-mount) returns zeros so SSR
  // and first-client-render produce identical HTML.
  const monthStats = useMemo(() => {
    if (!currentMonth) {
      return { income: 0, expense: 0, net: 0, pieData: [] as Array<{ name: string; value: number }> };
    }
    const monthRecords = records.filter(r => r.date.startsWith(currentMonth));
    const income = monthRecords.filter(r => r.type === 'INCOME').reduce((sum, r) => sum + r.amount, 0);
    const expense = monthRecords.filter(r => r.type === 'EXPENSE').reduce((sum, r) => sum + r.amount, 0);

    const incomeByCat = new Map<string, number>();
    monthRecords.filter(r => r.type === 'INCOME').forEach(r => {
        const cat = r.category || '一般';
        incomeByCat.set(cat, (incomeByCat.get(cat) || 0) + r.amount);
    });
    const pieData = Array.from(incomeByCat.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a,b) => b.value - a.value);

    return { income, expense, net: income - expense, pieData };
  }, [records, currentMonth]);

  // 4. Top Projects
  const topProjects = useMemo(() => {
      if (!currentMonth) return [];
      return projects.map(p => {
          const revenue = records
            .filter(r => r.date.startsWith(currentMonth) && r.type === 'INCOME' && r.projectId === p.id)
            .reduce((sum, r) => sum + r.amount, 0);
          return { ...p, revenue };
      })
      .filter(p => p.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 3);
  }, [projects, records, currentMonth]);

  const toggleExpand = (card: 'MONTH_NET') => {
      setExpandedCard(prev => prev === card ? 'NONE' : card);
  };

  return (
    <div className="space-y-8 max-w-5xl pb-12">
      <div className="mb-8 flex items-start justify-between">
          <div>
              <h1 className="text-3xl md:text-4xl font-bold text-ink serif-font mb-2">{greeting}</h1>
              <p className="text-stone-500 font-medium text-lg mb-1">{subGreeting}</p>
              <p className="text-stone-400 font-medium text-sm">{dateStr}</p>
          </div>
          {/* Mobile Avatar (Desktop is in sidebar) */}
      </div>

      {/* 1. Hero: Main Goal */}
      <motion.div
        onClick={() => router.push('/goals')}
        className="relative card-warm p-8 rounded-bento shadow-soft border border-primary/10 overflow-hidden cursor-pointer hover:shadow-lg hover:border-primary/25 transition-all group"
      >
        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
            <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg">前往目標管理</span>
            <ArrowRight size={16} className="text-primary" />
        </div>
        {mainGoal ? (
            <div className="flex flex-col md:flex-row items-center justify-between gap-8 md:gap-12 relative z-10">
                <div className="flex-1 text-center md:text-left">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-4">
                        <Crown size={14} fill="currentColor" /> 目前焦點
                    </div>
                    <h2 className="text-3xl font-bold text-ink serif-font mb-2">{mainGoal.title}</h2>
                    <p className="text-stone-400 text-sm mb-6">
                        {mainGoal.linkedTag && `標籤: #${mainGoal.linkedTag} | `}
                        距離結算還有 {mainGoalProgress.daysLeft > 0 ? <span className="text-ink font-bold">{mainGoalProgress.daysLeft}</span> : '0'} 天
                    </p>
                    <div className="inline-block bg-stone-50 rounded-2xl px-5 py-3 border border-stone-100">
                        <span className="text-xs text-stone-400 uppercase font-bold mr-2">目前進度</span>
                        <span className="text-xl font-bold text-ink font-serif">
                           {mainGoal.type === 'COUNT' ? mainGoalProgress.current : `$${mainGoalProgress.current.toLocaleString()}`}
                        </span>
                        <span className="text-stone-300 mx-1">/</span>
                        <span className="text-sm font-bold text-stone-400">
                           {mainGoal.type === 'COUNT' ? mainGoal.targetValue : `$${mainGoal.targetValue.toLocaleString()}`}
                        </span>
                    </div>
                </div>

                <div className="relative w-48 h-48 md:w-56 md:h-56 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle cx="50%" cy="50%" r="42%" stroke="#f5f5f4" strokeWidth="12" fill="transparent" />
                        <circle 
                            cx="50%" cy="50%" r="42%" 
                            stroke="#d68c76" strokeWidth="12" 
                            fill="transparent" 
                            strokeDasharray={264} 
                            strokeDashoffset={264 - (264 * Math.min(mainGoalProgress.percentage, 100)) / 100} 
                            strokeLinecap="round" 
                            className="transition-all duration-1000 ease-out" 
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-4xl md:text-5xl font-bold text-ink serif-font">{mainGoalProgress.percentage}%</span>
                        <span className="text-xs font-bold text-primary mt-1 uppercase tracking-wider">達成率</span>
                    </div>
                </div>
            </div>
        ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 ring-8 ring-primary/5 flex items-center justify-center text-primary mb-4">
                    <Target size={26} strokeWidth={1.75} />
                </div>
                <p className="text-lg font-bold serif-font text-ink mb-1">還沒有焦點目標</p>
                <p className="text-sm text-stone-500">點這裡，為這個季度許下一個小小的約定。</p>
            </div>
        )}
      </motion.div>

      <div className="grid grid-cols-1 gap-6 relative z-0">
        
        {/* Card A: Monthly Net (Full Width now) */}
        <motion.div 
            layout
            transition={{ duration: 0.4, ease: "easeInOut" }}
            onClick={() => toggleExpand('MONTH_NET')}
            className={`bg-white rounded-bento shadow-soft border border-stone-100 overflow-hidden cursor-pointer relative group hover:border-secondary/30 transition-colors ${expandedCard === 'MONTH_NET' ? 'h-[280px]' : 'h-[200px]'}`}
        >
            <motion.div className="p-6 h-full flex flex-col relative z-10">
                <div className="flex justify-between items-start mb-2 shrink-0">
                     <p className="text-stone-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                        <Sprout size={14} className="text-secondary" /> 本月結餘
                     </p>
                     <motion.div>
                         {expandedCard === 'MONTH_NET' ? <Minimize2 size={16} className="text-stone-300"/> : <Maximize2 size={16} className="text-stone-300 opacity-0 group-hover:opacity-100 transition-opacity"/>}
                     </motion.div>
                </div>
                
                <div className="flex flex-row items-center h-full">
                    {/* Left: Numbers */}
                    <motion.div className={`flex-1 transition-all duration-500 ${expandedCard === 'MONTH_NET' ? 'w-1/3 border-r border-stone-50 pr-6' : 'w-full'}`}>
                        <p className="font-bold text-ink serif-font text-4xl mb-4">
                            <span className="text-2xl text-stone-300 mr-2 font-sans font-light">$</span>
                            {monthStats.net.toLocaleString()}
                        </p>
                        <div className="flex flex-col gap-3">
                            <div className="flex justify-between items-center bg-stone-50 px-3 py-2 rounded-xl">
                                <span className="text-stone-400 text-[10px] uppercase font-bold">總收入</span>
                                <span className="text-secondary text-sm font-bold">+${monthStats.income.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center bg-stone-50 px-3 py-2 rounded-xl">
                                <span className="text-stone-400 text-[10px] uppercase font-bold">總支出</span>
                                <span className="text-stone-500 text-sm font-bold">-${monthStats.expense.toLocaleString()}</span>
                            </div>
                        </div>
                    </motion.div>
                    
                    {/* Right: Chart (Only visible when expanded) */}
                    <AnimatePresence mode="popLayout">
                    {expandedCard === 'MONTH_NET' && (
                        <motion.div 
                            initial={{ opacity: 0, x: 20 }} 
                            animate={{ opacity: 1, x: 0 }} 
                            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                            transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
                            className="flex-[2] h-full relative flex items-center justify-center pl-6"
                        >
                             <div className="w-full h-full relative">
                                <ChartReady>
                                  {({ width, height }) => (
                                    <PieChart width={width} height={height}>
                                        <Pie
                                            data={monthStats.pieData}
                                            innerRadius={50}
                                            outerRadius={70}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {monthStats.pieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={getTagColor(entry.name)} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip formatter={(value: number) => `$${value.toLocaleString()}`} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
                                    </PieChart>
                                  )}
                                </ChartReady>
                             </div>
                            
                            <button 
                                onClick={(e) => { e.stopPropagation(); router.push('/records?filter=INCOME'); }}
                                className="absolute bottom-0 right-0 px-4 py-2 bg-stone-100 text-stone-500 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-stone-200 hover:text-ink transition-colors shadow-sm"
                            >
                                查看詳情 <ArrowRight size={14} />
                            </button>
                        </motion.div>
                    )}
                    </AnimatePresence>
                </div>
            </motion.div>
        </motion.div>
      </div>

      {/* 3. Top Projects (Static) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <motion.div className="bg-white p-6 rounded-bento border border-stone-100 shadow-soft flex flex-col h-full">
              <div className="flex justify-between items-center mb-6 border-b border-stone-50 pb-4">
                  <h3 className="text-sm font-bold text-ink uppercase tracking-widest flex items-center gap-2">
                      <Crown size={14} className="text-accent" /> 本月營收主力專案
                  </h3>
              </div>
              <div className="space-y-4 flex-1">
                 {topProjects.length > 0 ? (
                    topProjects.map((p, i) => (
                        <div 
                            key={p.id} 
                            onClick={() => router.push(projectHref(p.id))}
                            className="flex items-center justify-between group p-3 hover:bg-stone-50 rounded-2xl transition-colors border border-transparent hover:border-stone-100 cursor-pointer"
                        >
                            <div className="flex items-center gap-4">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white
                                    ${i === 0 ? 'bg-accent shadow-md shadow-accent/20' : i === 1 ? 'bg-stone-400' : 'bg-stone-300'}
                                `}>
                                    {i+1}
                                </div>
                                <div>
                                    <span className="text-ink font-bold text-base block">{p.name}</span>
                                    <span className="text-xs text-stone-400 font-medium truncate max-w-[120px] block">{p.description}</span>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-sm bg-secondary/10 text-secondary px-2 py-1 rounded-lg flex items-center gap-1 font-bold">
                                    <Award size={12} /> ${p.revenue.toLocaleString()}
                                </span>
                            </div>
                        </div>
                    ))
                 ) : (
                    <div className="h-full flex flex-col items-center justify-center text-stone-300 py-8">
                        <Sprout size={32} className="mb-2 opacity-30" />
                        <p className="text-sm font-bold">本月尚無專案營收</p>
                    </div>
                 )}
              </div>
          </motion.div>
          
          <motion.div className="bg-ink p-8 rounded-bento shadow-lg flex flex-col justify-between text-white relative overflow-hidden min-h-[240px]">
              <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-white/5 rounded-full" />
              <div className="relative z-10">
                  <p className="text-xs font-bold uppercase tracking-widest text-white/40 mb-2">快速紀錄</p>
                  <p className="text-2xl font-bold serif-font mb-8 leading-relaxed">捕捉這一刻的<br/>經營靈感與成果</p>
              </div>
              <div className="grid grid-cols-2 gap-3 relative z-10">
                  <button onClick={() => openAdd('INCOME')} className="py-4 bg-white text-ink rounded-2xl font-bold text-sm hover:bg-stone-100 transition-all flex flex-col items-center gap-1.5 shadow-md">
                      <Sprout size={20} className="text-secondary" /> 記收入
                  </button>
                  <button onClick={() => openAdd('EXPENSE')} className="py-4 bg-white/10 text-white border border-white/20 rounded-2xl font-bold text-sm hover:bg-white/20 transition-all flex flex-col items-center gap-1.5 backdrop-blur-sm">
                      <Zap size={20} className="text-rose-400" /> 記支出
                  </button>
              </div>
          </motion.div>
      </div>
    </div>
  );
};
