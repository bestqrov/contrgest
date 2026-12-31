'use client';

import { useEffect, useState } from 'react';
import { fetchAllEmployees, type EmployeeRef } from '@/lib/api';
import { inputClass } from './form-dialog';

/** Active employees, plus the current one even if that person is no longer active. */
export function EmployeeSelect({ current, required }: { current?: EmployeeRef | null; required?: boolean }) {
  const [employees, setEmployees] = useState<EmployeeRef[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [value, setValue] = useState(current?.id ?? '');

  useEffect(() => {
    fetchAllEmployees().then(setEmployees).catch(() => setFailed(true));
  }, []);

  const options = employees ?? [];
  const missing = current && !options.some((e) => e.id === current.id);

  return (
    <>
      <select name="employeeId" required={required} value={value} onChange={(e) => setValue(e.target.value)} className={inputClass}>
        <option value="">{employees || failed ? (required ? 'Choisir un employé' : 'Aucun') : 'Chargement...'}</option>
        {missing && <option value={current.id}>{current.firstName} {current.lastName}</option>}
        {options.map((e) => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
      </select>
      {failed && <span className="block text-xs text-red-300 mt-1">Liste des employés indisponible.</span>}
    </>
  );
}
