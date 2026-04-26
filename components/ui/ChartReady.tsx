'use client';

import { type FC, type ReactNode, useEffect, useRef, useState } from 'react';

interface ChartSize {
  width: number;
  height: number;
}

interface ChartReadyProps {
  /** Receives measured px dimensions; pass them to `<PieChart width={w} height={h}>` etc. */
  children: (size: ChartSize) => ReactNode;
  className?: string;
}

/**
 * Replacement for recharts' `ResponsiveContainer` that avoids its `-1` first-render
 * warning. We observe the parent ourselves and only render the chart once we have real
 * px dimensions, then feed them as explicit `width`/`height` props. Pass charts via a
 * render prop: `<ChartReady>{({ width, height }) => <PieChart width={width} height={height}>…</PieChart>}</ChartReady>`.
 */
export const ChartReady: FC<ChartReadyProps> = ({ children, className = 'w-full h-full' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<ChartSize | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        setSize(prev => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {size ? children(size) : null}
    </div>
  );
};
