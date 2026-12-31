'use client';

import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Eye } from 'lucide-react';
import { fetchMessages, type Message } from '@/lib/api';
import { ViewDialog } from '@/components/form-dialog';
import { MediaPreview } from '@/components/media-preview';
import { Badge, DataTable, FilterSelect, Messages, PageHeader, Pagination, SearchInput, rowButtonClass, usePagedList } from '@/components/list';

const CHANNELS: Record<string, string> = {
  WHATSAPP: 'WhatsApp', MESSENGER: 'Messenger', INSTAGRAM: 'Instagram',
  TELEGRAM: 'Telegram', SIGNAL: 'Signal', SMS: 'SMS', OTHER: 'Autre',
};

const TYPES: Record<string, string> = {
  TEXT: 'Texte', IMAGE: 'Image', VIDEO: 'Vidéo', AUDIO: 'Audio', DOCUMENT: 'Document',
  LOCATION: 'Position', STICKER: 'Sticker', REACTION: 'Réaction', STORY: 'Statut',
};

const contactName = (m: Message) =>
  m.isGroupMessage ? m.groupName ?? 'Groupe' : m.contactName ?? (m.contactPhone ? `+${m.contactPhone}` : 'Inconnu');

function Flags({ message: m }: { message: Message }) {
  return (
    <div className="flex flex-wrap gap-1">
      {m.isFlagged && <Badge className="bg-amber-900/40 text-amber-300">Signalé</Badge>}
      {m.deletedAt && <Badge className="bg-red-900/40 text-red-300">Supprimé</Badge>}
      {!m.isFlagged && !m.deletedAt && '—'}
    </div>
  );
}

export default function MessagesPage() {
  const list = usePagedList(fetchMessages);
  const [selected, setSelected] = useState<Message | null>(null);

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Messages" subtitle={`Tous les canaux surveillés · ${list.total} résultat(s)`} />

      <div className="flex flex-wrap gap-3">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Texte, contact ou employé" />
        <FilterSelect label="Signalement" allLabel="Tous" value={list.filters.isFlagged ?? ''} options={{ true: 'Signalés', false: 'Non signalés' }} onChange={(v) => list.setFilter('isFlagged', v)} />
        <FilterSelect label="Suppression" allLabel="Supprimés ou non" value={list.filters.isDeleted ?? ''} options={{ true: 'Supprimés' }} onChange={(v) => list.setFilter('isDeleted', v)} />
        <FilterSelect label="Canal" allLabel="Tous les canaux" value={list.filters.channel ?? ''} options={CHANNELS} onChange={(v) => list.setFilter('channel', v)} />
      </div>

      <Messages notice="" error={list.error} />

      <DataTable
        columns={['Date', 'Employé', 'Canal', 'Contact', 'Message', 'État']}
        loading={list.loading}
        emptyMessage={!list.loading && !list.error && list.items.length === 0 && 'Aucun message trouvé'}
      >
        {list.items.map((m) => (
          <tr key={m.id}>
            <td className="whitespace-nowrap">{new Date(m.timestamp).toLocaleString('fr-MA', { dateStyle: 'short', timeStyle: 'short' })}</td>
            <td>{m.employee.firstName} {m.employee.lastName}</td>
            <td><Badge className="bg-slate-700/60 text-slate-200">{CHANNELS[m.channel] ?? m.channel}</Badge></td>
            <td>{contactName(m)}</td>
            <td className="max-w-xs">
              <div className="flex items-center gap-2">
                {m.direction === 'OUTBOUND'
                  ? <ArrowUpRight className="w-4 h-4 flex-shrink-0 text-blue-400" aria-label="Envoyé par l'entreprise" />
                  : <ArrowDownLeft className="w-4 h-4 flex-shrink-0 text-green-400" aria-label="Reçu" />}
                <span className="truncate" dir="auto">{m.content ?? `[${TYPES[m.type] ?? m.type}]`}</span>
              </div>
            </td>
            <td><Flags message={m} /></td>
            <td>
              <div className="flex justify-end">
                <button onClick={() => setSelected(m)} className={rowButtonClass}><Eye className="w-3.5 h-3.5" /> Voir</button>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />

      {selected && (
        <ViewDialog
          title={contactName(selected)}
          description={`${selected.employee.firstName} ${selected.employee.lastName} · ${new Date(selected.timestamp).toLocaleString('fr-MA')}`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-4">
            {selected.content && <p dir="auto" className="whitespace-pre-wrap break-words text-sm text-white bg-slate-900 rounded-lg p-3">{selected.content}</p>}
            {selected.hasMedia && <MediaPreview path={`/messages/${selected.id}/media`} />}
            {!selected.content && !selected.hasMedia && <p className="text-sm text-slate-400">[{TYPES[selected.type] ?? selected.type}] Fichier non archivé.</p>}
            {selected.isFlagged && <p className="text-sm text-amber-300">Motif du signalement : {selected.flagReason ?? 'non précisé'}</p>}
            {selected.deletedAt && <p className="text-sm text-red-300">Supprimé le {new Date(selected.deletedAt).toLocaleString('fr-MA')}</p>}
          </div>
        </ViewDialog>
      )}
    </div>
  );
}
