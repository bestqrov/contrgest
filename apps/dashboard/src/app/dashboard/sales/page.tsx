'use client';

import { useCallback, useEffect, useState } from 'react';
import { Banknote, Plus } from 'lucide-react';
import { createSale, fetchSales, fetchSalesSummary, markSalePaid, type Sale } from '@/lib/api';
import { formatDate, formatMoney, todayInput } from '@/lib/format';
import { Field, FormDialog, inputClass } from '@/components/form-dialog';
import { EmployeeSelect } from '@/components/employee-select';
import {
  Badge, DataTable, FilterSelect, Messages, PageHeader, Pagination, PrimaryButton, SearchInput,
  rowButtonClass, usePagedList,
} from '@/components/list';

const PAYMENT_METHODS = ['Espèces', 'Virement', 'Chèque', 'Carte'];

function suggestedNumber(): string {
  const time = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
  return `V-${todayInput().replace(/-/g, '')}-${time}`;
}

export default function SalesPage() {
  const list = usePagedList(fetchSales);
  const [summary, setSummary] = useState<{ amount: string | number; count: number } | null>(null);
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<'create' | Sale | null>(null);

  const loadSummary = useCallback(() => {
    fetchSalesSummary(30).then((s) => setSummary(s?.total ?? null)).catch(() => setSummary(null));
  }, []);
  useEffect(loadSummary, [loadSummary]);

  const open = (next: 'create' | Sale) => {
    setNotice('');
    setDialog(next);
  };
  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
    list.reload();
    loadSummary();
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Ventes"
        subtitle={summary ? `30 derniers jours : ${formatMoney(summary.amount)} · ${summary.count} vente(s)` : `${list.total} résultat(s)`}
      >
        <PrimaryButton onClick={() => open('create')}><Plus className="w-4 h-4" /> Nouvelle vente</PrimaryButton>
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Numéro, client ou employé" />
        <FilterSelect
          label="Paiement"
          allLabel="Tous les paiements"
          value={list.filters.isPaid ?? ''}
          options={{ true: 'Payées', false: 'Non payées' }}
          onChange={(v) => list.setFilter('isPaid', v)}
        />
      </div>

      <Messages notice={notice} error={list.error} />

      <DataTable
        columns={['Vente', 'Client', 'Employé', 'Date', 'Montant', 'Paiement']}
        loading={list.loading}
        emptyMessage={!list.loading && !list.error && list.items.length === 0 && 'Aucune vente trouvée'}
      >
        {list.items.map((s) => (
          <tr key={s.id}>
            <td className="text-white font-medium whitespace-nowrap">{s.saleNumber}</td>
            <td>
              <p>{s.clientName}</p>
              {s.clientPhone && <p className="text-xs text-slate-500">{s.clientPhone}</p>}
            </td>
            <td>{s.employee.firstName} {s.employee.lastName}</td>
            <td className="whitespace-nowrap">{formatDate(s.saleDate)}</td>
            <td className="text-white whitespace-nowrap tabular-nums">{formatMoney(s.amount, s.currency)}</td>
            <td>
              {s.isPaid
                ? <Badge className="bg-green-900/40 text-green-300">Payée{s.paymentMethod ? ` · ${s.paymentMethod}` : ''}</Badge>
                : <Badge className="bg-amber-900/40 text-amber-300">Non payée</Badge>}
            </td>
            <td>
              {!s.isPaid && (
                <div className="flex justify-end">
                  <button onClick={() => open(s)} className={rowButtonClass}><Banknote className="w-3.5 h-3.5" /> Encaisser</button>
                </div>
              )}
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />

      {dialog === 'create' && (
        <FormDialog
          title="Nouvelle vente"
          description="La vente est enregistrée comme non payée."
          submitLabel="Ajouter"
          duplicateMessage="Ce numéro de vente existe déjà."
          onClose={() => setDialog(null)}
          onSubmit={async (form) => {
            const text = (name: string) => String(form.get(name) ?? '').trim();
            await createSale({
              saleNumber: text('saleNumber'),
              employeeId: text('employeeId'),
              clientName: text('clientName'),
              clientPhone: text('clientPhone') || undefined,
              amount: Number(text('amount')),
              saleDate: new Date(text('saleDate')).toISOString(),
              notes: text('notes') || undefined,
            });
            done('Vente ajoutée.');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Numéro"><input name="saleNumber" required defaultValue={suggestedNumber()} className={inputClass} /></Field>
            <Field label="Employé"><EmployeeSelect required /></Field>
            <Field label="Client"><input name="clientName" required className={inputClass} /></Field>
            <Field label="Téléphone du client (facultatif)"><input name="clientPhone" type="tel" className={inputClass} /></Field>
            <Field label="Montant (MAD)"><input name="amount" type="number" required min="0.01" step="0.01" className={inputClass} /></Field>
            <Field label="Date"><input name="saleDate" type="date" required defaultValue={todayInput()} className={inputClass} /></Field>
          </div>
          <Field label="Notes (facultatif)"><textarea name="notes" rows={2} className={inputClass} /></Field>
        </FormDialog>
      )}

      {dialog && dialog !== 'create' && (
        <FormDialog
          title="Encaisser la vente"
          description={`${dialog.saleNumber} · ${dialog.clientName} · ${formatMoney(dialog.amount, dialog.currency)}. Cette action est définitive.`}
          submitLabel="Marquer comme payée"
          onClose={() => setDialog(null)}
          onSubmit={async (form) => {
            await markSalePaid(dialog.id, String(form.get('paymentMethod')));
            done(`Vente ${dialog.saleNumber} payée.`);
          }}
        >
          <Field label="Mode de paiement">
            <select name="paymentMethod" className={inputClass}>
              {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </Field>
        </FormDialog>
      )}
    </div>
  );
}
