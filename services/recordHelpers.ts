import { RecordType } from '../types';

const FALLBACK_BY_TYPE: { [K in RecordType]?: string } = {
    INCOME: '一般收入',
    EXPENSE: '一般支出',
    WORKTIME: '專注時刻',
};

/**
 * Derives the record's final category from tags/type. Journal entries keep their
 * user-selected mood category; other types prefer the first tag, else fall back.
 */
export const deriveCategory = (
    type: RecordType,
    tags: string[] | undefined,
    currentCategory: string | undefined,
): string => {
    if (type === 'JOURNAL') return currentCategory || '平靜';
    if (tags && tags.length > 0) return tags[0];
    return FALLBACK_BY_TYPE[type] ?? currentCategory ?? '一般';
};
