import { useCallback, useEffect, useState } from 'react';

export type PageId = 'DASHBOARD' | 'RECORDS' | 'GOALS' | 'SETTINGS' | 'PARTNERS' | 'PROJECTS' | 'ADVANCED';

export interface NavigationState {
  currentPage: PageId;
  pageParams: Record<string, unknown>;
  scrolled: boolean;
  navigate: (page: PageId, params?: Record<string, unknown>) => void;
}

export const useNavigation = (initial: PageId = 'DASHBOARD'): NavigationState => {
  const [currentPage, setCurrentPage] = useState<PageId>(initial);
  const [pageParams, setPageParams] = useState<Record<string, unknown>>({});
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigate = useCallback((page: PageId, params?: Record<string, unknown>) => {
    setPageParams(params ?? {});
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { currentPage, pageParams, scrolled, navigate };
};
