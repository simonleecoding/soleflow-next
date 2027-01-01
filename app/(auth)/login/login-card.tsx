'use client';

import { type FC, type FormEvent, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Sparkles, Mail, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser';
import { IS_STATIC_DEMO } from '@/lib/static-demo';

const isConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

type Status =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'sent' }
  | { kind: 'error'; message: string };

const GoogleMark: FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.15-4.53H2.17v2.84A11 11 0 0 0 12 23Z"/>
    <path fill="#FBBC05" d="M5.85 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.35-2.11V7.05H2.17A11 11 0 0 0 1 12c0 1.78.42 3.47 1.17 4.95l3.68-2.84Z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.64l3.15-3.15C17.45 2.15 14.97 1 12 1 7.7 1 3.99 3.47 2.17 7.05l3.68 2.84C6.71 7.31 9.14 5.38 12 5.38Z"/>
  </svg>
);

export const LoginCard: FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') ?? '/';
  const urlError = searchParams.get('error');
  const errorReason = searchParams.get('reason');

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>(
    urlError
      ? {
          kind: 'error',
          message: errorReason
            ? `登入失敗：${decodeURIComponent(errorReason)}`
            : '登入連結失效了，請再試一次。',
        }
      : { kind: 'idle' },
  );

  const configured = isConfigured();
  // The static demo has no auth backend, but the screen should still be explorable.
  const enabled = configured || IS_STATIC_DEMO;
  const supabase = useMemo(() => (configured ? createClient() : null), [configured]);
  const redirectTo = typeof window !== 'undefined'
    ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`
    : undefined;

  const handleGoogle = async () => {
    if (IS_STATIC_DEMO) return router.push('/');
    if (!supabase) return;
    setStatus({ kind: 'submitting' });
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) setStatus({ kind: 'error', message: error.message });
  };

  const handleEmail = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (IS_STATIC_DEMO) {
      if (email.trim()) setStatus({ kind: 'sent' });
      return;
    }
    if (!supabase || !email.trim()) return;
    setStatus({ kind: 'submitting' });
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });
    setStatus(error ? { kind: 'error', message: error.message } : { kind: 'sent' });
  };

  const submitting = status.kind === 'submitting';

  return (
    <div className="card-warm w-full max-w-md rounded-bento p-10 shadow-soft border border-primary/10">
      <div className="flex items-center gap-2 mb-8">
        <Sparkles size={22} className="text-accent animate-float" />
        <span className="serif-font font-bold text-primary tracking-wider text-2xl">SoleFlow</span>
      </div>

      <h1 className="text-3xl serif-font font-bold text-ink mb-2">歡迎回來</h1>
      <p className="text-stone-500 mb-8 leading-relaxed">
        一杯咖啡的時間，從容地打開今天的帳本與心情。
      </p>

      {IS_STATIC_DEMO && (
        <div className="mb-6 rounded-2xl border border-accent/30 bg-accent/5 px-5 py-4 text-sm text-ink leading-relaxed">
          這是靜態展示版，不會真的登入或寄信。點「用 Google 繼續」就能直接走進範例資料。
        </div>
      )}

      {!enabled && (
        <div className="mb-6 rounded-2xl border border-accent/30 bg-accent/5 px-5 py-4 text-sm text-ink leading-relaxed">
          Supabase 尚未連上。請先設定 <span className="font-bold">.env.local</span> 裡的
          <span className="font-bold"> NEXT_PUBLIC_SUPABASE_URL</span> 與
          <span className="font-bold"> NEXT_PUBLIC_SUPABASE_ANON_KEY</span>，再重新整理。
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogle}
        disabled={submitting || !enabled}
        className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-2xl bg-white border border-stone-200 text-ink font-bold tracking-wide hover:bg-stone-50 hover:shadow-sm transition-all disabled:opacity-60"
      >
        <GoogleMark />
        用 Google 繼續
      </button>

      <div className="my-6 flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-stone-300">
        <div className="flex-1 h-px bg-stone-100" />
        或
        <div className="flex-1 h-px bg-stone-100" />
      </div>

      {status.kind === 'sent' ? (
        <div className="rounded-2xl border border-secondary/30 bg-secondary/5 px-5 py-4 text-sm text-ink leading-relaxed">
          已寄出登入連結到 <span className="font-bold">{email}</span>。
          <br />點開信裡的連結，就能無聲無息地登入。
        </div>
      ) : (
        <form onSubmit={handleEmail} className="space-y-3">
          <label className="block">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-widest">Email</span>
            <div className="mt-2 flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 focus-within:border-primary/50 transition-colors">
              <Mail size={16} className="text-stone-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@yourdomain.com"
                className="flex-1 bg-transparent text-ink placeholder:text-stone-300 focus:outline-none"
                disabled={submitting || !enabled}
              />
            </div>
          </label>
          <button
            type="submit"
            disabled={submitting || !email.trim() || !enabled}
            className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-ink text-white font-bold tracking-wide hover:bg-ink/90 transition-all disabled:opacity-50"
          >
            {submitting ? '寄送中…' : (<>寄送登入連結 <ArrowRight size={16} /></>)}
          </button>
        </form>
      )}

      {status.kind === 'error' && (
        <p className="mt-4 text-sm text-rose-500">{status.message}</p>
      )}
    </div>
  );
};
