import React from 'react';
import { LucideIcon, Sparkles } from 'lucide-react';

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
    className?: string;
    /** Compact variant for nested lists (smaller padding, no decorative sparkle). */
    compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
    icon: Icon,
    title,
    description,
    actionLabel,
    onAction,
    className = '',
    compact = false,
}) => {
    return (
        <div
            className={`col-span-full relative overflow-hidden rounded-bento card-warm border border-primary/10 flex flex-col items-center justify-center text-center ${compact ? 'py-10 px-5' : 'py-14 px-6'} ${className}`}
        >
            {!compact && (
                <div className="absolute top-5 right-6 pointer-events-none">
                    <Sparkles size={14} className="text-accent/60 animate-float" />
                </div>
            )}

            <div
                className={`rounded-full bg-primary/10 ring-primary/5 flex items-center justify-center text-primary ${compact ? 'w-14 h-14 ring-4 mb-3' : 'w-20 h-20 ring-8 mb-5'}`}
            >
                <Icon size={compact ? 22 : 30} strokeWidth={1.75} />
            </div>

            <h3 className={`font-bold serif-font text-ink ${compact ? 'text-base mb-1' : 'text-lg mb-2'}`}>
                {title}
            </h3>
            <p
                className={`font-medium text-stone-500 max-w-xs leading-relaxed ${compact ? 'text-xs mb-4' : 'text-sm mb-6'}`}
            >
                {description}
            </p>

            {actionLabel && onAction && (
                <button
                    onClick={e => {
                        e.stopPropagation();
                        onAction();
                    }}
                    className="px-6 py-2.5 bg-ink text-white rounded-full text-sm font-bold hover:bg-black/90 hover:shadow-float transition-all shadow-soft tracking-wide"
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
};
