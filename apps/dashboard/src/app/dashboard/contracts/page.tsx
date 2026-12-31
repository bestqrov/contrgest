'use client';

import { useState } from 'react';
import { PenLine, Plus } from 'lucide-react';
import { createContract, fetchContracts, signContract, type Contract } from '@/lib/api';
import { formatDate, formatMoney, todayInput } from '@/lib/format';
import { Field, FormDialog, inputClass } from '@/components/form-dialog';
import { EmployeeSelect } from '@/components/employee-select';
import {
  Badge, DataTable, Messages, PageHeader, Pagination, PrimaryButton, SearchInput,
  rowButtonClass, usePagedList,
} from '@/components/list';

const TYPES: Record<string, string> = {
  EMPLOYMENT: 'Travail',
  FREELANCE: 'Freelance',
  TRIAL: 'Essai',
  INTERNSHIP: 'Stage',
};

const DAY_MS = 86_400_000;

function EndDate({ iso }: { iso: string | null }) {
  if (!iso) return <>Indéterminée</>;
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS);
  return (
    <div className="flex items-center gap-2 whitespace-nowrap">
      {formatDate(iso)}
      {days <= 0 && <Badge className="bg-red-900/40 text-red-300">Expiré</Badge>}
      {days > 0 && days <= 30 && <Badge className="bg-amber-900/40 text-amber-300">{days} j restants</Badge>}
    </div>
  );
}

export default function ContractsPage() {
  const list = usePagedList(fetchContracts);
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<'create' | Contract | null>(null);

  const open = (next: 'create' | Contract) => {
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
      <PageHeader title="Contrats" subtitle={`${list.total} résultat(s)`}>
        <PrimaryButton onClick={() => open('create')}><Plus className="w-4 h-4" /> Nouveau contrat</PrimaryButton>
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Numéro ou employé" />
      </div>

      <Messages notice={notice} error={list.error} />

      <DataTable
        columns={['Contrat', 'Employé', 'Début', 'Fin', 'Salaire', 'Signature']}
        loading={list.loading}
        emptyMessage={!list.loading && !list.error && list.items.length === 0 && 'Aucun contrat trouvé'}
      >
        {list.items.map((c) => (
          <tr key={c.id}>
            <td>
              <p className="text-white font-medium whitespace-nowrap">{c.contractNumber}</p>
              <p className="text-xs text-slate-500">{TYPES[c.type] ?? c.type}</p>
            </td>
            <td>{c.employee.firstName} {c.employee.lastName}</td>
            <td className="whitespace-nowrap">{formatDate(c.startDate)}</td>
            <td><EndDate iso={c.endDate} /></td>
            <td className="text-white whitespace-nowrap tabular-nums">{formatMoney(c.salary, c.currency)}</td>
            <td>
              {c.isSigned
                ? <Badge className="bg-green-900/40 text-green-300">Signé{c.signedAt ? ` le ${formatDate(c.signedAt)}` : ''}</Badge>
                : <Badge className="bg-amber-900/40 text-amber-300">Non signé</Badge>}
            </td>
            <td>
              {!c.isSigned && (
                <div className="flex justify-end">
                  <button onClick={() => open(c)} className={rowButtonClass}><PenLine className="w-3.5 h-3.5" /> Marquer signé</button>
                </div>
              )}
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />

      {dialog === 'create' && (
        <FormDialog
          title="Nouveau contrat"
          description="Laissez la date de fin vide pour une durée indéterminée."
          submitLabel="Ajouter"
          duplicateMessage="Ce numéro de contrat existe déjà."
          onClose={() => setDialog(null)}
          onSubmit={async (form) => {
            const text = (name: string) => String(form.get(name) ?? '').trim();
            await createContract({
              contractNumber: text('contractNumber'),
              employeeId: text('employeeId'),
              type: text('type'),
              startDate: new Date(text('startDate')).toISOString(),
              endDate: text('endDate') ? new Date(text('endDate')).toISOString() : undefined,
              salary: Number(text('salary')),
              terms: text('terms') || undefined,
            });
            done('Contrat ajouté.');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Numéro"><input name="contractNumber" required placeholder="CT-2027-001" className={inputClass} /></Field>
            <Field label="Employé"><EmployeeSelect required /></Field>
            <Field label="Type">
              <select name="type" className={inputClass}>
                {Object.entries(TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label="Salaire (MAD)"><input name="salary" type="number" required min="0.01" step="0.01" className={inputClass} /></Field>
            <Field label="Début"><input name="startDate" type="date" required defaultValue={todayInput()} className={inputClass} /></Field>
            <Field label="Fin (facultatif)"><input name="endDate" type="date" className={inputClass} /></Field>
          </div>
          <Field label="Conditions (facultatif)"><textarea name="terms" rows={2} className={inputClass} /></Field>
        </FormDialog>
      )}

      {dialog && dialog !== 'create' && (
        <FormDialog
          title="Marquer le contrat comme signé"
          description={`${dialog.contractNumber} · ${dialog.employee.firstName} ${dialog.employee.lastName}. Cette action est définitive.`}
          submitLabel="Confirmer la signature"
          onClose={() => setDialog(null)}
          onSubmit={async () => {
            await signContract(dialog.id);
            done(`Contrat ${dialog.contractNumber} signé.`);
          }}
        >
          <p className="text-sm text-slate-300">Confirmez seulement si vous avez le contrat signé par l&apos;employé.</p>
        </FormDialog>
      )}
    </div>
  );
}
