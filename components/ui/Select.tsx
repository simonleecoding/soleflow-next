'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface SelectOption<V extends string> {
    value: V;
    label: ReactNode;
    hint?: ReactNode;
}

interface SelectProps<V extends string> {
    value: V;
    onChange: (value: V) => void;
    options: SelectOption<V>[];
    placeholder?: string;
    className?: string;
    ariaLabel?: string;
}

export function Select<V extends string>({
    value,
    onChange,
    options,
    placeholder = '請選擇',
    className = '',
    ariaLabel,
}: SelectProps<V>) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const selected = options.find(o => o.value === value);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e: MouseEvent | TouchEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('touchstart', onPointerDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('touchstart', onPointerDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const triggerHasValue = Boolean(selected);

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={ariaLabel}
                className={`w-full px-4 py-4 rounded-2xl outline-none text-sm flex items-center justify-between gap-2 transition-all border ${
                    open
                        ? 'bg-white ring-2 ring-primary/10 border-primary/20'
                        : 'bg-stone-50 border-transparent hover:bg-stone-100/70'
                }`}
            >
                <span className={`truncate ${triggerHasValue ? 'text-ink font-bold' : 'text-stone-400 font-medium'}`}>
                    {selected ? selected.label : placeholder}
                </span>
                <ChevronDown
                    size={16}
                    className={`text-stone-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180 text-primary' : ''}`}
                />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.ul
                        role="listbox"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.14, ease: 'easeOut' }}
                        className="absolute left-0 right-0 mt-2 bg-white border border-stone-100 rounded-2xl shadow-float p-1.5 z-50 max-h-64 overflow-y-auto no-scrollbar"
                    >
                        {options.map(o => {
                            const active = o.value === value;
                            return (
                                <li key={o.value} role="option" aria-selected={active}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onChange(o.value);
                                            setOpen(false);
                                        }}
                                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm text-left transition-colors ${
                                            active
                                                ? 'bg-primary/10 text-primary font-bold'
                                                : 'text-ink font-bold hover:bg-stone-50'
                                        }`}
                                    >
                                        <span className="flex flex-col items-start min-w-0">
                                            <span className="truncate">{o.label}</span>
                                            {o.hint && (
                                                <span className="text-[10px] font-medium text-stone-400 mt-0.5">
                                                    {o.hint}
                                                </span>
                                            )}
                                        </span>
                                        {active && <Check size={14} className="text-primary shrink-0" />}
                                    </button>
                                </li>
                            );
                        })}
                    </motion.ul>
                )}
            </AnimatePresence>
        </div>
    );
}
