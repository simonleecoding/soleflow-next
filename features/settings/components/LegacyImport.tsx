'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Database, Upload, X } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { importLegacyStateAction } from '@/features/dashboard/actions';
import type { AppState } from '@/types';

const LEGACY_KEY = 'soleflow_data_v2';
const DISMISS_KEY = 'soleflow_legacy_import_dismissed';

type Detected = {
  payload: AppState;
  counts: { records: number; clients: number; projects: number; goals: number; tags: number };
};

const readLegacy = (): Detected | null => {
  try {
    if (localStorage.getItem(DISMISS_KEY)) return null;
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed?.records) return null;
    return {
      payload: parsed,
      counts: {
        records: parsed.records?.length ?? 0,
        clients: parsed.clients?.length ?? 0,
        projects: parsed.projects?.length ?? 0,
        goals: parsed.goalCards?.length ?? 0,
        tags: parsed.availableTags?.length ?? 0,
      },
    };
  } catch {
    return null;
  }
};

export const LegacyImport: React.FC = () => {
  const [detected, setDetected] = useState<Detected | null>(null);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setDetected(readLegacy());
  }, []);

  if (!detected) return null;

  const handleImport = async () => {
    setBusy(true);
    try {
      await importLegacyStateAction(detected.payload);
      localStorage.removeItem(LEGACY_KEY);
      localStorage.removeItem(DISMISS_KEY);
      showToast('已從舊版資料匯入', 'success');
      setDetected(null);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : '匯入失敗';
      showToast(message, 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setDetected(null);
  };

  const { records, clients, projects, goals, tags } = detected.counts;

  return (
    <div className="card-warm rounded-bento p-6 md:p-8 border border-accent/30 shadow-soft relative overflow-hidden">
      <button
        type="button"
        onClick={handleDismiss}
        className="absolute top-4 right-4 text-stone-400 hover:text-ink p-1.5 rounded-lg hover:bg-stone-100 transition-colors"
        title="暫時略過"
      >
        <X size={16} />
      </button>

      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-accent/15 ring-4 ring-accent/5 flex items-center justify-center text-primary">
          <Database size={18} strokeWidth={1.75} />
        </div>
        <h3 className="serif-font text-xl font-bold text-ink">發現舊版本地資料</h3>
      </div>

      <p className="text-sm text-stone-500 leading-relaxed mb-5">
        你的瀏覽器裡還留著一份舊版 SoleFlow 的資料。現在可以一次匯入到你的帳號裡，讓它跟著你跨裝置同步。
      </p>

      <div className="grid grid-cols-3 md:grid-cols-5 gap-2 mb-6 text-center">
        {[
          { label: '紀錄', count: records },
          { label: '客戶', count: clients },
          { label: '專案', count: projects },
          { label: '目標', count: goals },
          { label: '標籤', count: tags },
        ].map(item => (
          <div key={item.label} className="bg-white/70 rounded-xl py-3 border border-stone-100">
            <div className="serif-font text-xl font-bold text-ink">{item.count}</div>
            <div className="text-[11px] text-stone-400 font-bold tracking-wide">{item.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={handleImport}
          disabled={busy}
          className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-ink text-white font-bold tracking-wide hover:bg-ink/90 transition-all disabled:opacity-50"
        >
          <Upload size={16} />
          {busy ? '匯入中…' : '匯入並覆蓋雲端資料'}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          disabled={busy}
          className="sm:w-auto px-5 py-3 rounded-2xl text-stone-500 font-bold hover:text-ink hover:bg-stone-50 transition-colors disabled:opacity-50"
        >
          之後再說
        </button>
      </div>

      <p className="mt-4 text-xs text-stone-400 leading-relaxed">
        匯入會先清空雲端現有資料，再寫入本地版本。完成後瀏覽器的舊資料會被清除。
      </p>
    </div>
  );
};
