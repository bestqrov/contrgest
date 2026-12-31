'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import {
  apiErrorMessage, createEmployee, setEmployeePassword, updateEmployee,
  type Employee, type EmployeeInput,
} from '@/lib/api';
import { ROLES, STATUSES } from './labels';

const inputClass =
  'w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';

function FormDialog({ title, description, submitLabel, onClose, onSubmit, children }: {
  title: string;
  description: string;
  submitLabel: string;
  onClose: () => void;
  onSubmit: (form: FormData) => Promise<void>;
  children: React.ReactNode;
}) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError('');
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(apiErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content className="fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg max-h-[90vh] overflow-y-auto bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <Dialog.Title className="text-lg font-semibold text-white">{title}</Dialog.Title>
              <Dialog.Description className="text-sm text-slate-400 mt-0.5">{description}</Dialog.Description>
            </div>
            <Dialog.Close className="text-slate-400 hover:text-white" aria-label="Fermer">
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            {children}
            {error && (
              <p role="alert" className="bg-red-900/30 border border-red-700 text-red-300 px-3 py-2 rounded-lg text-sm">{error}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-700">Annuler</Dialog.Close>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white"
              >
                {saving ? 'Enregistrement...' : submitLabel}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm text-slate-300 mb-1">{label}</span>
      {children}
    </label>
  );
}

export function EmployeeDialog({ employee, onClose, onCreated, onUpdated }: {
  employee: Employee | null;
  onClose: () => void;
  onCreated: (employee: Employee) => void;
  onUpdated: () => void;
}) {
  async function submit(form: FormData) {
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const input: EmployeeInput = {
      employeeNumber: text('employeeNumber'),
      firstName: text('firstName'),
      lastName: text('lastName'),
      phone: text('phone'),
      role: text('role'),
    };

    if (employee) {
      await updateEmployee(employee.id, {
        ...input,
        email: text('email') || null,
        zone: text('zone') || null,
        status: text('status'),
      });
      onUpdated();
    } else {
      onCreated(await createEmployee({
        ...input,
        email: text('email') || undefined,
        zone: text('zone') || undefined,
        hireDate: new Date(text('hireDate')).toISOString(),
      }));
    }
  }

  return (
    <FormDialog
      title={employee ? 'Modifier l\'employé' : 'Nouvel employé'}
      description={employee ? `${employee.firstName} ${employee.lastName}` : 'Vous choisirez son mot de passe juste après.'}
      submitLabel={employee ? 'Enregistrer' : 'Ajouter'}
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Prénom"><input name="firstName" required defaultValue={employee?.firstName} className={inputClass} /></Field>
        <Field label="Nom"><input name="lastName" required defaultValue={employee?.lastName} className={inputClass} /></Field>
        <Field label="Matricule"><input name="employeeNumber" required defaultValue={employee?.employeeNumber} placeholder="EMP-0010" className={inputClass} /></Field>
        <Field label="Téléphone"><input name="phone" type="tel" required defaultValue={employee?.phone} placeholder="0612345678" className={inputClass} /></Field>
        <Field label="Rôle">
          <select name="role" defaultValue={employee?.role ?? 'VENDEUR'} className={inputClass}>
            {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        {employee ? (
          <Field label="Statut">
            <select name="status" defaultValue={employee.status} className={inputClass}>
              {Object.entries(STATUSES).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
        ) : (
          <Field label="Date d'embauche">
            <input name="hireDate" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className={inputClass} />
          </Field>
        )}
        <Field label="Zone (facultatif)"><input name="zone" defaultValue={employee?.zone ?? ''} className={inputClass} /></Field>
        <Field label="Email (facultatif)"><input name="email" type="email" defaultValue={employee?.email ?? ''} className={inputClass} /></Field>
      </div>
    </FormDialog>
  );
}

export function PasswordDialog({ employee, onClose, onSaved }: {
  employee: Employee;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <FormDialog
      title="Mot de passe"
      description={`Pour ${employee.firstName} ${employee.lastName}, qui se connecte avec ${employee.phone}.`}
      submitLabel="Enregistrer"
      onClose={onClose}
      onSubmit={async (form) => {
        await setEmployeePassword(employee.id, String(form.get('password')));
        onSaved();
      }}
    >
      <Field label="Nouveau mot de passe (8 caractères minimum)">
        {/* Visible on purpose: the admin has to pass it on to the employee */}
        <input name="password" type="text" required minLength={8} maxLength={72} autoComplete="off" className={inputClass} />
      </Field>
    </FormDialog>
  );
}
