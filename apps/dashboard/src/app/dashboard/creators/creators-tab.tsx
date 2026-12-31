'use client';

import { useState } from 'react';
import { Pencil, UserPlus } from 'lucide-react';
import { createCreator, fetchCreators, updateCreator, type Creator } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Field, FormDialog, inputClass } from '@/components/form-dialog';
import {
  Badge, DataTable, FilterSelect, Messages, PageHeader, Pagination, PrimaryButton, SearchInput,
  rowButtonClass, usePagedList,
} from '@/components/list';

const STATUSES: Record<string, string> = { ACTIVE: 'Actif', INACTIVE: 'Inactif' };

export function CreatorsTab() {
  const list = usePagedList(fetchCreators);
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<'create' | Creator | null>(null);

  const open = (next: 'create' | Creator) => {
    setNotice('');
    setDialog(next);
  };
  const creator = dialog === 'create' ? null : dialog;

  async function submit(form: FormData) {
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const input = {
      firstName: text('firstName'),
      lastName: text('lastName'),
      phone: text('phone'),
      commissionRate: Number(text('commissionRate')),
      tiktokHandle: text('tiktokHandle'),
      instagramHandle: text('instagramHandle'),
      youtubeHandle: text('youtubeHandle'),
    };
    if (creator) await updateCreator(creator.id, { ...input, email: text('email') || null, status: text('status') });
    else await createCreator({ ...input, email: text('email') || undefined });

    setDialog(null);
    setNotice(creator ? 'Modifications enregistrées.' : 'Créateur ajouté.');
    list.reload();
  }

  return (
    <>
      <PageHeader title="Créateurs" subtitle={`${list.total} résultat(s)`}>
        <PrimaryButton onClick={() => open('create')}><UserPlus className="w-4 h-4" /> Nouveau créateur</PrimaryButton>
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Nom ou téléphone" />
        <FilterSelect label="Statut" allLabel="Tous les statuts" value={list.filters.status ?? ''} options={STATUSES} onChange={(v) => list.setFilter('status', v)} />
      </div>

      <Messages notice={notice} error={list.error} />

      <DataTable
        columns={['Créateur', 'Réseaux', 'Contenus', 'Taux', 'Total gagné', 'Statut']}
        loading={list.loading}
        emptyMessage={!list.loading && !list.error && list.items.length === 0 && 'Aucun créateur trouvé'}
      >
        {list.items.map((c) => (
          <tr key={c.id}>
            <td>
              <p className="text-white font-medium">{c.firstName} {c.lastName}</p>
              <p className="text-xs text-slate-500">{c.phone}</p>
            </td>
            <td>{[c.tiktokHandle && 'TikTok', c.instagramHandle && 'Instagram', c.youtubeHandle && 'YouTube'].filter(Boolean).join(', ') || '—'}</td>
            <td>{c._count.submissions}</td>
            <td>{Number(c.commissionRate)} %</td>
            <td className="text-white whitespace-nowrap tabular-nums">{formatMoney(c.totalEarnings)}</td>
            <td><Badge className={c.status === 'ACTIVE' ? 'bg-green-900/40 text-green-300' : 'bg-slate-700 text-slate-400'}>{STATUSES[c.status] ?? c.status}</Badge></td>
            <td>
              <div className="flex justify-end">
                <button onClick={() => open(c)} className={rowButtonClass}><Pencil className="w-3.5 h-3.5" /> Modifier</button>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />

      {dialog && (
        <FormDialog
          title={creator ? 'Modifier le créateur' : 'Nouveau créateur'}
          description={creator ? 'Un créateur inactif n\'est plus inclus dans le calcul des commissions.' : 'Commission : 500 MAD × taux, pour chaque contenu approuvé.'}
          submitLabel={creator ? 'Enregistrer' : 'Ajouter'}
          duplicateMessage="Ce téléphone est déjà utilisé par un autre créateur."
          onClose={() => setDialog(null)}
          onSubmit={submit}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Prénom"><input name="firstName" required defaultValue={creator?.firstName} className={inputClass} /></Field>
            <Field label="Nom"><input name="lastName" required defaultValue={creator?.lastName} className={inputClass} /></Field>
            <Field label="Téléphone"><input name="phone" type="tel" required defaultValue={creator?.phone} placeholder="0612345678" className={inputClass} /></Field>
            <Field label="Taux de commission (%)"><input name="commissionRate" type="number" required min="0" max="100" step="0.01" defaultValue={creator ? Number(creator.commissionRate) : undefined} className={inputClass} /></Field>
            <Field label="Email (facultatif)"><input name="email" type="email" defaultValue={creator?.email ?? ''} className={inputClass} /></Field>
            <Field label="TikTok (facultatif)"><input name="tiktokHandle" defaultValue={creator?.tiktokHandle ?? ''} className={inputClass} /></Field>
            <Field label="Instagram (facultatif)"><input name="instagramHandle" defaultValue={creator?.instagramHandle ?? ''} className={inputClass} /></Field>
            <Field label="YouTube (facultatif)"><input name="youtubeHandle" defaultValue={creator?.youtubeHandle ?? ''} className={inputClass} /></Field>
            {creator && (
              <Field label="Statut">
                <select name="status" defaultValue={creator.status} className={inputClass}>
                  {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </Field>
            )}
          </div>
        </FormDialog>
      )}
    </>
  );
}
