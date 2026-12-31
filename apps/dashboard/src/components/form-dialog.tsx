'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { apiErrorMessage } from '@/lib/api';

export const inputClass =
  'w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500';

export function ViewDialog({ title, description, onClose, children }: {
  title: string;
  description: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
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
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function FormDialog({ title, description, submitLabel, savingLabel = 'Enregistrement...', duplicateMessage, onClose, onSubmit, children }: {
  title: string;
  description: string;
  submitLabel: string;
  savingLabel?: string;
  /** Shown when the server answers that a unique value is taken */
  duplicateMessage?: string;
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
      setError(apiErrorMessage(err, duplicateMessage));
      setSaving(false);
    }
  }

  return (
    <ViewDialog title={title} description={description} onClose={() => { if (!saving) onClose(); }}>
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
            {saving ? savingLabel : submitLabel}
          </button>
        </div>
      </form>
    </ViewDialog>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm text-slate-300 mb-1">{label}</span>
      {children}
    </label>
  );
}
