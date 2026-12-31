'use client';

import { useState } from 'react';
import { Banknote } from 'lucide-react';
import { fetchCommissions, payCommission, type Commission } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { Field, FormDialog, inputClass } from '@/components/form-dialog';
import { Badge, DataTable, FilterSelect, Messages, PageHeader, Pagination, SearchInput, rowButtonClass, usePagedList } from '@/components/list';

function periodLabel(period: string): string {
  const [year, month] = period.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

export function CommissionsTab() {
  const list = usePagedList(fetchCommissions);
  const [notice, setNotice] = useState('');
  const [paying, setPaying] = useState<Commission | null>(null);

  return (
    <>
      <PageHeader title="Commissions" subtitle="Calculées automatiquement à partir du 28 de chaque mois" />

      <div className="flex flex-wrap gap-3">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Nom du créateur" />
        <FilterSelect label="Paiement" allLabel="Tous les paiements" value={list.filters.isPaid ?? ''} options={{ true: 'Payées', false: 'Non payées' }} onChange={(v) => list.setFilter('isPaid', v)} />
      </div>

      <Messages notice={notice} error={list.error} />

      <DataTable
        columns={['Créateur', 'Période', 'Contenus', 'Bonus', 'Total', 'Paiement']}
        loading={list.loading}
        emptyMessage={!list.loading && !list.error && list.items.length === 0 && 'Aucune commission trouvée'}
      >
        {list.items.map((c) => (
          <tr key={c.id}>
            <td className="text-white font-medium">{c.creator.firstName} {c.creator.lastName}</td>
            <td className="whitespace-nowrap">{periodLabel(c.period)}</td>
            <td>{c._count.lines}</td>
            <td className="whitespace-nowrap tabular-nums">{formatMoney(c.bonusAmount, c.currency)}</td>
            <td className="text-white whitespace-nowrap tabular-nums">{formatMoney(c.totalAmount, c.currency)}</td>
            <td>
              {c.isPaid
                ? <Badge className="bg-green-900/40 text-green-300">Payée{c.paidAt ? ` le ${formatDate(c.paidAt)}` : ''}</Badge>
                : <Badge className="bg-amber-900/40 text-amber-300">Non payée</Badge>}
              {c.paymentRef && <p className="text-xs text-slate-500 mt-1">{c.paymentRef}</p>}
            </td>
            <td>
              {!c.isPaid && (
                <div className="flex justify-end">
                  <button onClick={() => { setNotice(''); setPaying(c); }} className={rowButtonClass}><Banknote className="w-3.5 h-3.5" /> Marquer payée</button>
                </div>
              )}
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />

      {paying && (
        <FormDialog
          title="Marquer la commission comme payée"
          description={`${paying.creator.firstName} ${paying.creator.lastName} · ${periodLabel(paying.period)} · ${formatMoney(paying.totalAmount, paying.currency)}. Cette action est définitive.`}
          submitLabel="Confirmer le paiement"
          onClose={() => setPaying(null)}
          onSubmit={async (form) => {
            await payCommission(paying.id, String(form.get('paymentRef')).trim() || undefined);
            setPaying(null);
            setNotice('Paiement enregistré.');
            list.reload();
          }}
        >
          <p className="text-sm text-slate-400">L&apos;application n&apos;envoie pas d&apos;argent : elle note seulement que vous avez payé.</p>
          <Field label="Référence du paiement (facultatif)"><input name="paymentRef" placeholder="N° de virement" className={inputClass} /></Field>
        </FormDialog>
      )}
    </>
  );
}
