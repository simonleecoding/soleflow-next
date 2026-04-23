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
 */
export const useDaypart = (): Daypart => {
  const [daypart, setDaypart] = useState<Daypart>(getDaypart);

  useEffect(() => {
    const tick = () => setDaypart(getDaypart());
    const id = window.setInterval(tick, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.daypart = daypart;
  }, [daypart]);

  return daypart;
};
