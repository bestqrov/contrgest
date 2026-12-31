'use client';

import {
  createEmployee, setEmployeePassword, updateEmployee,
  type Employee, type EmployeeInput,
} from '@/lib/api';
import { Field, FormDialog, inputClass } from '@/components/form-dialog';
import { todayInput } from '@/lib/format';
import { ROLES, STATUSES } from './labels';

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
      duplicateMessage="Ce téléphone, matricule ou email est déjà utilisé."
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
            <input name="hireDate" type="date" required defaultValue={todayInput()} className={inputClass} />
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
