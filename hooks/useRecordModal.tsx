'use client';

import { type FC, type ReactNode, createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Record, RecordType } from '@/types';

interface RecordModalState {
  open: boolean;
  record: Record | null;
  type: RecordType;
}

interface RecordModalContextValue {
  state: RecordModalState;
  openAdd: (type?: RecordType) => void;
  openEdit: (record: Record) => void;
  close: () => void;
}

const RecordModalContext = createContext<RecordModalContextValue | undefined>(undefined);

export const useRecordModal = (): RecordModalContextValue => {
  const ctx = useContext(RecordModalContext);
  if (!ctx) throw new Error('useRecordModal must be used within RecordModalProvider');
  return ctx;
};

export const RecordModalProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<RecordModalState>({ open: false, record: null, type: 'INCOME' });

  const openAdd = useCallback((type: RecordType = 'INCOME') => {
    setState({ open: true, record: null, type });
  }, []);

  const openEdit = useCallback((record: Record) => {
    setState({ open: true, record, type: record.type });
  }, []);

  const close = useCallback(() => {
    setState(prev => ({ ...prev, open: false }));
  }, []);

  const value = useMemo(() => ({ state, openAdd, openEdit, close }), [state, openAdd, openEdit, close]);

  return <RecordModalContext.Provider value={value}>{children}</RecordModalContext.Provider>;
};
