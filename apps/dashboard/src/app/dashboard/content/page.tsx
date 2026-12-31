'use client';

import { useState } from 'react';
import { Eye, Upload } from 'lucide-react';
import { fetchSubmissions, reviewSubmission, uploadSubmission, type Submission } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Field, FormDialog, ViewDialog, inputClass } from '@/components/form-dialog';
import { MediaPreview } from '@/components/media-preview';
import { CreatorSelect } from '@/components/person-select';
import {
  Badge, DataTable, FilterSelect, Messages, PageHeader, Pagination, PrimaryButton, SearchInput,
  rowButtonClass, usePagedList,
} from '@/components/list';

const PLATFORMS: Record<string, string> = { TIKTOK: 'TikTok', INSTAGRAM: 'Instagram', YOUTUBE: 'YouTube', OTHER: 'Autre' };
const CONTENT_TYPES: Record<string, string> = { VIDEO: 'Vidéo', IMAGE: 'Image', STORY: 'Story', REEL: 'Reel' };
const STATUSES: Record<string, string> = {
  PENDING: 'En attente',
  NEEDS_MANUAL_REVIEW: 'À vérifier',
  APPROVED: 'Approuvé',
  REJECTED: 'Refusé',
  AUTO_APPROVED: 'Approuvé (auto)',
  AUTO_REJECTED: 'Refusé (auto)',
};

function statusClass(status: string): string {
  if (status.endsWith('APPROVED')) return 'bg-green-900/40 text-green-300';
  if (status.endsWith('REJECTED')) return 'bg-red-900/40 text-red-300';
  return 'bg-amber-900/40 text-amber-300';
}

export default function ContentPage() {
  const list = usePagedList(fetchSubmissions);
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<'create' | Submission | null>(null);

  const open = (next: 'create' | Submission) => {
    setNotice('');
    setDialog(next);
  };
  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
    list.reload();
  };

  const selected = dialog === 'create' ? null : dialog;
  const heading = selected && {
    title: selected.title || selected.submissionNumber,
    description: `${selected.creator.firstName} ${selected.creator.lastName} · ${PLATFORMS[selected.platform] ?? selected.platform}`,
  };
  const details = selected && (
    <>
      <MediaPreview path={`/content/${selected.id}/file`} />
      {selected.description && <p dir="auto" className="text-sm text-slate-300 whitespace-pre-wrap">{selected.description}</p>}
    </>
  );

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Contenu" subtitle={`${list.total} résultat(s)`}>
        <PrimaryButton onClick={() => open('create')}><Upload className="w-4 h-4" /> Ajouter un contenu</PrimaryButton>
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Titre, numéro ou créateur" />
        <FilterSelect label="Statut" allLabel="Tous les statuts" value={list.filters.status ?? ''} options={STATUSES} onChange={(v) => list.setFilter('status', v)} />
      </div>

      <Messages notice={notice} error={list.error} />

      <DataTable
        columns={['Contenu', 'Créateur', 'Plateforme', 'Reçu le', 'Statut']}
        loading={list.loading}
        emptyMessage={!list.loading && !list.error && list.items.length === 0 && 'Aucun contenu trouvé'}
      >
        {list.items.map((s) => (
          <tr key={s.id}>
            <td>
              <p className="text-white font-medium" dir="auto">{s.title || 'Sans titre'}</p>
              <p className="text-xs text-slate-500">{CONTENT_TYPES[s.contentType] ?? s.contentType} · {s.submissionNumber}</p>
            </td>
            <td>{s.creator.firstName} {s.creator.lastName}</td>
            <td>{PLATFORMS[s.platform] ?? s.platform}</td>
            <td className="whitespace-nowrap">{formatDate(s.createdAt)}</td>
            <td><Badge className={statusClass(s.status)}>{STATUSES[s.status] ?? s.status}</Badge></td>
            <td>
              <div className="flex justify-end">
                <button onClick={() => open(s)} className={rowButtonClass}><Eye className="w-3.5 h-3.5" /> Examiner</button>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />

      {dialog === 'create' && (
        <FormDialog
          title="Ajouter un contenu"
          description="Vidéo MP4 ou MOV, image JPG, PNG ou WebP."
          submitLabel="Envoyer"
          savingLabel="Envoi en cours..."
          onClose={() => setDialog(null)}
          onSubmit={async (form) => {
            // Fields first, file last, so the server knows what it is receiving
            const ordered = new FormData();
            for (const name of ['creatorId', 'platform', 'contentType', 'title', 'description']) {
              const value = String(form.get(name) ?? '').trim();
              if (value) ordered.append(name, value);
            }
            ordered.append('content', form.get('content') as File);
            await uploadSubmission(ordered);
            done('Contenu ajouté. Il attend votre validation.');
          }}
        >
          <Field label="Créateur"><CreatorSelect /></Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Plateforme">
              <select name="platform" className={inputClass}>
                {Object.entries(PLATFORMS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label="Type">
              <select name="contentType" className={inputClass}>
                {Object.entries(CONTENT_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Titre"><input name="title" required className={inputClass} /></Field>
          <Field label="Description (facultatif)"><textarea name="description" rows={2} className={inputClass} /></Field>
          <Field label="Fichier">
            <input name="content" type="file" required accept="video/mp4,video/quicktime,image/jpeg,image/png,image/webp" className={inputClass} />
          </Field>
        </FormDialog>
      )}

      {selected && heading && (selected.inCommission ? (
        <ViewDialog {...heading} onClose={() => setDialog(null)}>
          <div className="space-y-4">
            {details}
            <p className="text-sm text-slate-400">Déjà compté dans une commission : la décision ne peut plus changer.</p>
          </div>
        </ViewDialog>
      ) : (
        <FormDialog
          {...heading}
          submitLabel="Enregistrer la décision"
          onClose={() => setDialog(null)}
          onSubmit={async (form) => {
            const status = String(form.get('status'));
            await reviewSubmission(selected.id, { status, reviewNotes: String(form.get('reviewNotes')).trim() });
            done(status === 'APPROVED' ? 'Contenu approuvé.' : 'Contenu refusé.');
          }}
        >
          {details}
          <Field label="Décision">
            <select name="status" required defaultValue={['APPROVED', 'REJECTED'].includes(selected.status) ? selected.status : ''} className={inputClass}>
              <option value="" disabled>Choisir</option>
              <option value="APPROVED">Approuver (compte pour la commission)</option>
              <option value="REJECTED">Refuser</option>
            </select>
          </Field>
          <Field label="Remarque (facultatif)"><textarea name="reviewNotes" rows={2} defaultValue={selected.reviewNotes ?? ''} className={inputClass} /></Field>
        </FormDialog>
      ))}
    </div>
  );
}
