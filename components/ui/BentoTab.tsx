'use client';

import { useId } from 'react';
import { motion } from 'framer-motion';

interface TabItem<T extends string> {
    id: T;
    label: string;
}

interface BentoTabProps<T extends string> {
    tabs: TabItem<T>[];
    activeTab: T;
    onChange: (id: T) => void;
    className?: string;
}

export const BentoTab = <T extends string>({ tabs, activeTab, onChange, className = '' }: BentoTabProps<T>) => {
    // `layoutId` must be unique per BentoTab instance. When multiple instances
    // shared the same id (`"activeTab"`), framer-motion's projection system
    // treated the indicator pill as a single element across the whole app, and
    // route transitions deadlocked the new page's enter animation until a
    // window resize forced a re-measure (Settings would render blank, etc.).
    const layoutId = useId();
    return (
        <div className={`inline-flex bg-stone-100/80 p-1.5 rounded-2xl gap-1 overflow-x-auto no-scrollbar border border-stone-100 ${className}`}>
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    onClick={() => onChange(tab.id)}
                    className={`relative px-5 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap z-0 ${
                        activeTab === tab.id ? 'text-ink' : 'text-stone-400 hover:text-stone-500'
                    }`}
                >
                    {activeTab === tab.id && (
                        <motion.div
                            layoutId={layoutId}
                            className="absolute inset-0 bg-white shadow-sm rounded-xl border border-stone-200/50"
                            initial={false}
                            transition={{ type: "spring", stiffness: 500, damping: 36 }}
                        />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                </button>
            ))}
        </div>
    );
};
