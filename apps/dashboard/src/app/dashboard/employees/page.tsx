'use client';

import { useState } from 'react';
import { KeyRound, Pencil, UserPlus } from 'lucide-react';
import { fetchEmployees, type Employee } from '@/lib/api';
import {
  Badge, DataTable, FilterSelect, Messages, PageHeader, Pagination, PrimaryButton, SearchInput,
  rowButtonClass, usePagedList,
} from '@/components/list';
import { EmployeeDialog, PasswordDialog } from './employee-dialogs';
import { ROLES, STATUSES } from './labels';

type OpenDialog =
  | { kind: 'create' }
  | { kind: 'edit'; employee: Employee }
  | { kind: 'password'; employee: Employee }
  | null;

const STATUS_OPTIONS = Object.fromEntries(Object.entries(STATUSES).map(([key, { label }]) => [key, label]));

export default function EmployeesPage() {
  const list = usePagedList(fetchEmployees);
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<OpenDialog>(null);

  const open = (next: OpenDialog) => {
    setNotice('');
    setDialog(next);
  };
  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
    list.reload();
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Employés" subtitle={`${list.total} résultat(s)`}>
        <PrimaryButton onClick={() => open({ kind: 'create' })}><UserPlus className="w-4 h-4" /> Nouvel employé</PrimaryButton>
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Nom, téléphone ou matricule" />
        <FilterSelect label="Rôle" allLabel="Tous les rôles" value={list.filters.role ?? ''} options={ROLES} onChange={(v) => list.setFilter('role', v)} />
        <FilterSelect label="Statut" allLabel="Tous les statuts" value={list.filters.status ?? ''} options={STATUS_OPTIONS} onChange={(v) => list.setFilter('status', v)} />
      </div>

      <Messages notice={notice} error={list.error} />

      <DataTable
        columns={['Employé', 'Téléphone', 'Rôle', 'Zone', 'Statut', 'Appareil']}
        loading={list.loading}
        emptyMessage={!list.loading && !list.error && list.items.length === 0 && 'Aucun employé trouvé'}
      >
        {list.items.map((e) => (
          <tr key={e.id}>
            <td>
              <p className="text-white font-medium">{e.firstName} {e.lastName}</p>
              <p className="text-xs text-slate-500">{e.employeeNumber}</p>
            </td>
            <td className="whitespace-nowrap">{e.phone}</td>
            <td>{ROLES[e.role] ?? e.role}</td>
            <td>{e.zone || '—'}</td>
            <td><Badge className={STATUSES[e.status]?.className ?? ''}>{STATUSES[e.status]?.label ?? e.status}</Badge></td>
            <td>{e.device?.model ?? '—'}</td>
            <td>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => open({ kind: 'password', employee: e })}
                  className={e.hasPassword ? rowButtonClass : `${rowButtonClass} !bg-amber-900/40 hover:!bg-amber-900/60 !text-amber-300`}
                >
                  <KeyRound className="w-3.5 h-3.5" /> {e.hasPassword ? 'Mot de passe' : 'Créer mot de passe'}
                </button>
                <button onClick={() => open({ kind: 'edit', employee: e })} className={rowButtonClass}>
                  <Pencil className="w-3.5 h-3.5" /> Modifier
                </button>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <EmployeeDialog
          employee={dialog.kind === 'edit' ? dialog.employee : null}
          onClose={() => setDialog(null)}
          onCreated={(employee) => { list.reload(); setDialog({ kind: 'password', employee }); }}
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
