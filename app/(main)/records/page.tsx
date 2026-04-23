import { Suspense } from 'react';
import { RecordTimeline } from '@/features/records/components/RecordTimeline';

export default function RecordsPage() {
  return (
    <Suspense fallback={null}>
      <RecordTimeline />
    </Suspense>
  );
}
