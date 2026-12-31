'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, KeyRound, Pencil, Search, UserPlus } from 'lucide-react';
import { apiErrorMessage, fetchEmployees, type Employee } from '@/lib/api';
import { EmployeeDialog, PasswordDialog } from './employee-dialogs';
import { ROLES, STATUSES } from './labels';

type OpenDialog =
  | { kind: 'create' }
  | { kind: 'edit'; employee: Employee }
  | { kind: 'password'; employee: Employee }
  | null;

const filterClass =
  'px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', role: '', status: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(query.page), limit: '20' };
      if (query.search) params.search = query.search;
      if (query.role) params.role = query.role;
      if (query.status) params.status = query.status;

      const result = await fetchEmployees(params);
      if (request !== latestRequest.current) return; // a newer search is on its way
      setEmployees((result.data ?? []) as Employee[]);
      setMeta({ total: result.meta?.total ?? 0, totalPages: Math.max(1, result.meta?.totalPages ?? 1) });
      setError('');
    } catch (err) {
      if (request === latestRequest.current) setError(apiErrorMessage(err));
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
    load();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Employés</h2>
          <p className="text-slate-400 text-sm">{meta.total} résultat(s)</p>
        </div>
        <button
          onClick={() => { setNotice(''); setDialog({ kind: 'create' }); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium"
        >
          <UserPlus className="w-4 h-4" /> Nouvel employé
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[14rem]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom, téléphone ou matricule"
            aria-label="Rechercher"
            className={`${filterClass} w-full pl-9 placeholder-slate-500`}
          />
        </div>
        <select
          aria-label="Rôle"
          value={query.role}
          onChange={(e) => setQuery((q) => ({ ...q, role: e.target.value, page: 1 }))}
          className={filterClass}
        >
          <option value="">Tous les rôles</option>
          {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select
          aria-label="Statut"
          value={query.status}
          onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
          className={filterClass}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(STATUSES).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {notice && <p role="status" className="bg-green-900/30 border border-green-700 text-green-300 px-4 py-3 rounded-lg text-sm">{notice}</p>}
      {error && <p role="alert" className="bg-red-900/30 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-sm">{error}</p>}

      <div className={`bg-slate-800 border border-slate-700 rounded-xl overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-400 border-b border-slate-700">
              <th className="px-4 py-3 font-medium">Employé</th>
              <th className="px-4 py-3 font-medium">Téléphone</th>
              <th className="px-4 py-3 font-medium">Rôle</th>
              <th className="px-4 py-3 font-medium">Zone</th>
              <th className="px-4 py-3 font-medium">Statut</th>
              <th className="px-4 py-3 font-medium">Appareil</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id} className="border-b border-slate-700 last:border-0">
                <td className="px-4 py-3">
                  <p className="text-white font-medium">{e.firstName} {e.lastName}</p>
                  <p className="text-xs text-slate-500">{e.employeeNumber}</p>
                </td>
                <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{e.phone}</td>
                <td className="px-4 py-3 text-slate-300">{ROLES[e.role] ?? e.role}</td>
                <td className="px-4 py-3 text-slate-300">{e.zone || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs whitespace-nowrap ${STATUSES[e.status]?.className ?? 'text-slate-300'}`}>
                    {STATUSES[e.status]?.label ?? e.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-300">{e.device?.model ?? '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => { setNotice(''); setDialog({ kind: 'password', employee: e }); }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap ${
                        e.hasPassword ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-amber-900/40 hover:bg-amber-900/60 text-amber-300'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" /> {e.hasPassword ? 'Mot de passe' : 'Créer mot de passe'}
                    </button>
                    <button
                      onClick={() => { setNotice(''); setDialog({ kind: 'edit', employee: e }); }}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs bg-slate-700 hover:bg-slate-600 text-slate-300"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Modifier
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && !error && employees.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500">Aucun employé trouvé</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm text-slate-400">
          <button
            aria-label="Page précédente"
            disabled={query.page <= 1}
            onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
            className="p-2 rounded-lg bg-slate-800 border border-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          Page {query.page} / {meta.totalPages}
          <button
            aria-label="Page suivante"
            disabled={query.page >= meta.totalPages}
            onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
            className="p-2 rounded-lg bg-slate-800 border border-slate-700 disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <EmployeeDialog
          employee={dialog.kind === 'edit' ? dialog.employee : null}
          onClose={() => setDialog(null)}
          onCreated={(employee) => { load(); setDialog({ kind: 'password', employee }); }}
          onUpdated={() => done('Modifications enregistrées.')}
        />
      )}
      {dialog?.kind === 'password' && (
        <PasswordDialog
          key={dialog.employee.id}
          employee={dialog.employee}
          onClose={() => setDialog(null)}
          onSaved={() => done(`Mot de passe enregistré pour ${dialog.employee.firstName} ${dialog.employee.lastName}.`)}
        />
      )}
    </div>
  );
}
