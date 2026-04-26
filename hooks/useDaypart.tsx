'use client';

import { useEffect, useState } from 'react';

export type Daypart = 'morning' | 'afternoon' | 'evening';

const getDaypart = (): Daypart => {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
};

/**
 * Returns the current daypart and syncs `document.documentElement.dataset.daypart`
 * so CSS can react (e.g. dim the paper + warm the card tint after 18:00).
 *
 * Always seeds with `'morning'` so SSR and the first client render produce identical
 * markup. The real daypart is computed in useEffect, after hydration — accepting a
 * one-frame "wrong greeting" flash for evening users in exchange for no React #418
 * hydration mismatch.
 */
export const useDaypart = (): Daypart => {
  const [daypart, setDaypart] = useState<Daypart>('morning');

  useEffect(() => {
    setDaypart(getDaypart());
    const tick = () => setDaypart(getDaypart());
    const id = window.setInterval(tick, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.daypart = daypart;
  }, [daypart]);

  return daypart;
};
