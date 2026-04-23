import { Suspense } from 'react';
import { LoginCard } from './login-card';

export const metadata = {
  title: '登入 · SoleFlow',
};

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <Suspense fallback={null}>
        <LoginCard />
      </Suspense>
    </main>
  );
}
