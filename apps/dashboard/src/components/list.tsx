'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { apiErrorMessage, type Page } from '@/lib/api';

export const filterClass =
  'px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

export const rowButtonClass =
  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap bg-slate-700 hover:bg-slate-600 text-slate-300';

/** Search, filters and pages of a list. `fetchPage` must keep the same identity between renders. */
export function usePagedList<T>(fetchPage: (params: Record<string, string>) => Promise<Page<T>>) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    const isLatest = () => request === latestRequest.current; // false once a newer search started
    setLoading(true);
    try {
      const used = Object.entries(filters).filter(([, value]) => value);
      const result = await fetchPage({ ...Object.fromEntries(used), page: String(page), limit: '20' });
      if (!isLatest()) return;
      setItems(result.items);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setError('');
    } catch (err) {
      if (isLatest()) setError(apiErrorMessage(err));
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, [fetchPage, filters, page]);

  useEffect(() => { load(); }, [load]);

  const setFilter = useCallback((name: string, value: string) => {
    setFilters((f) => ((f[name] ?? '') === value ? f : { ...f, [name]: value }));
    setPage(1);
  }, []);

  const appliedSearch = filters.search ?? '';
  useEffect(() => {
    if (search.trim() === appliedSearch) return;
    const timer = setTimeout(() => setFilter('search', search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search, appliedSearch, setFilter]);

  return { items, total, totalPages, page, setPage, filters, setFilter, search, setSearch, loading, error, reload: load };
}

export function PageHeader({ title, subtitle, children }: {
  title: string; subtitle: string; children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
        <p className="text-slate-400 text-sm">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export function PrimaryButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium"
    >
      {children}
    </button>
  );
}

export function SearchInput({ value, onChange, placeholder }: {
  value: string; onChange: (value: string) => void; placeholder: string;
}) {
  return (
    <div className="relative flex-1 min-w-[14rem]">
      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Rechercher"
        className={`${filterClass} w-full pl-9 placeholder-slate-500`}
      />
    </div>
  );
}

export function FilterSelect({ label, allLabel, value, options, onChange }: {
  label: string; allLabel: string; value: string; options: Record<string, string>; onChange: (value: string) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={filterClass}>
      <option value="">{allLabel}</option>
      {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  );
}

export function Messages({ notice, error }: { notice: string; error: string }) {
  return (
    <>
      {notice && <p role="status" className="bg-green-900/30 border border-green-700 text-green-300 px-4 py-3 rounded-lg text-sm">{notice}</p>}
      {error && <p role="alert" className="bg-red-900/30 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-sm">{error}</p>}
    </>
  );
}

export function DataTable({ columns, loading, emptyMessage, children }: {
  columns: string[]; loading: boolean; /** Set only when there is nothing to show */ emptyMessage: string | false; children: React.ReactNode;
}) {
  return (
    <div className={`bg-slate-800 border border-slate-700 rounded-xl overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
      <table className="w-full text-sm text-slate-300">
        <thead>
          <tr className="text-left text-slate-400 border-b border-slate-700">
            {columns.map((c) => <th key={c} className="px-4 py-3 font-medium">{c}</th>)}
            <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-700 [&_td]:px-4 [&_td]:py-3">
          {children}
          {emptyMessage && (
            <tr><td colSpan={columns.length + 1} className="!py-12 text-center text-slate-500">{emptyMessage}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`px-2 py-1 rounded text-xs whitespace-nowrap ${className}`}>{children}</span>;
}

export function Pagination({ page, totalPages, onChange }: {
  page: number; totalPages: number; onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const buttonClass = 'p-2 rounded-lg bg-slate-800 border border-slate-700 disabled:opacity-40';
  return (
    <div className="flex items-center justify-end gap-3 text-sm text-slate-400">
      <button aria-label="Page précédente" disabled={page <= 1} onClick={() => onChange(page - 1)} className={buttonClass}>
        <ChevronLeft className="w-4 h-4" />
      </button>
      Page {page} / {totalPages}
      <button aria-label="Page suivante" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className={buttonClass}>
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
