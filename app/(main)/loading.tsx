import { Sparkles } from 'lucide-react';

export default function MainLoading() {
  return (
    <div className="space-y-8 pb-12 animate-fadeIn">
      <div className="flex items-center gap-3 text-stone-300">
        <Sparkles size={18} className="text-accent animate-float" />
        <span className="text-sm font-bold tracking-wide">稍候，正在整理今天的資料…</span>
      </div>

      <div className="h-60 rounded-bento card-warm border border-primary/10 shadow-soft animate-pulse" />

      <div className="grid grid-cols-1 gap-6">
        <div className="h-48 rounded-bento bg-white border border-stone-100 shadow-soft animate-pulse" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="h-64 rounded-bento bg-white border border-stone-100 shadow-soft animate-pulse" />
        <div className="h-64 rounded-bento bg-white border border-stone-100 shadow-soft animate-pulse" />
      </div>
    </div>
  );
}
