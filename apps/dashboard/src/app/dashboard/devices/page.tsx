'use client';

import { useState } from 'react';
import { Pencil, Plus, Smartphone } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { createDevice, fetchDevices, updateDevice, type Device } from '@/lib/api';
import { Field, FormDialog, inputClass } from '@/components/form-dialog';
import { EnrollDialog } from '@/components/enroll-dialog';
import { EmployeeSelect } from '@/components/person-select';
import {
  Badge, DataTable, FilterSelect, Messages, PageHeader, Pagination, PrimaryButton, SearchInput,
  rowButtonClass, usePagedList,
} from '@/components/list';

const STATUSES: Record<string, string> = {
  ACTIVE: 'Actif',
  MAINTENANCE: 'En réparation',
  LOST: 'Perdu',
  STOLEN: 'Volé',
  DECOMMISSIONED: 'Retiré',
};

const STATUS_CLASSES: Record<string, string> = {
  ACTIVE: 'bg-green-900/40 text-green-300',
  MAINTENANCE: 'bg-amber-900/40 text-amber-300',
  LOST: 'bg-red-900/40 text-red-300',
  STOLEN: 'bg-red-900/40 text-red-300',
  DECOMMISSIONED: 'bg-slate-700 text-slate-400',
};

export default function DevicesPage() {
  const list = usePagedList(fetchDevices);
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<'create' | Device | null>(null);
  const [enroll, setEnroll] = useState<Device | null>(null);

  const open = (next: 'create' | Device) => {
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
      <PageHeader title="Appareils" subtitle={`${list.total} résultat(s)`}>
        <PrimaryButton onClick={() => open('create')}><Plus className="w-4 h-4" /> Nouvel appareil</PrimaryButton>
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Modèle, IMEI, n° de série ou employé" />
        <FilterSelect label="Statut" allLabel="Tous les statuts" value={list.filters.status ?? ''} options={STATUSES} onChange={(v) => list.setFilter('status', v)} />
      </div>

      <Messages notice={notice} error={list.error} />

      <DataTable
        columns={['Appareil', 'IMEI', 'Employé', 'Statut', 'Batterie', 'Dernière activité']}
        loading={list.loading}
        emptyMessage={!list.loading && !list.error && list.items.length === 0 && 'Aucun appareil trouvé'}
      >
        {list.items.map((d) => (
          <tr key={d.id}>
            <td>
              <p className="text-white font-medium">{d.model}</p>
              <p className="text-xs text-slate-500">Android {d.androidVersion}</p>
            </td>
            <td className="tabular-nums">{d.imei}</td>
            <td>{d.employee ? `${d.employee.firstName} ${d.employee.lastName}` : '—'}</td>
            <td><Badge className={STATUS_CLASSES[d.status] ?? ''}>{STATUSES[d.status] ?? d.status}</Badge></td>
            <td>{d.batteryLevel === null ? '—' : `${d.batteryLevel} %`}</td>
            <td>{d.lastSeenAt ? formatDistanceToNow(new Date(d.lastSeenAt), { addSuffix: true, locale: fr }) : 'Jamais'}</td>
            <td>
              <div className="flex justify-end gap-2">
                <button onClick={() => setEnroll(d)} className={rowButtonClass}><Smartphone className="w-3.5 h-3.5" /> Jumeler</button>
                <button onClick={() => open(d)} className={rowButtonClass}><Pencil className="w-3.5 h-3.5" /> Modifier</button>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />

      {dialog === 'create' && (
        <FormDialog
          title="Nouvel appareil"
          description="L'IMEI s'affiche en composant *#06# sur le téléphone."
          submitLabel="Ajouter"
          duplicateMessage="Cet IMEI ou ce numéro de série existe déjà."
          onClose={() => setDialog(null)}
          onSubmit={async (form) => {
            const text = (name: string) => String(form.get(name) ?? '').trim();
            await createDevice({
              imei: text('imei').replace(/\s/g, ''),
              serialNumber: text('serialNumber'),
              model: text('model'),
              androidVersion: text('androidVersion'),
              employeeId: text('employeeId') || undefined,
            });
            done('Appareil ajouté.');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Modèle"><input name="model" required placeholder="Galaxy A15" className={inputClass} /></Field>
            <Field label="Version Android"><input name="androidVersion" required placeholder="14" className={inputClass} /></Field>
            <Field label="IMEI (15 chiffres)"><input name="imei" required inputMode="numeric" className={inputClass} /></Field>
            <Field label="N° de série"><input name="serialNumber" required className={inputClass} /></Field>
          </div>
          <Field label="Employé (facultatif)"><EmployeeSelect /></Field>
        </FormDialog>
      )}

      {dialog && dialog !== 'create' && (
        <FormDialog
          title="Modifier l'appareil"
          description={`${dialog.model} · ${dialog.imei}`}
          submitLabel="Enregistrer"
          onClose={() => setDialog(null)}
          onSubmit={async (form) => {
            await updateDevice(dialog.id, {
              status: String(form.get('status')),
              employeeId: String(form.get('employeeId')) || null,
            });
            done('Modifications enregistrées.');
          }}
        >
          <Field label="Statut">
            <select name="status" defaultValue={dialog.status} className={inputClass}>
              {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label="Employé"><EmployeeSelect current={dialog.employee} /></Field>
        </FormDialog>
      )}
      {enroll && <EnrollDialog device={enroll} onClose={() => setEnroll(null)} />}
    </div>
  );
}
