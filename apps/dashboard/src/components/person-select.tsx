'use client';

import { useEffect, useState } from 'react';
import { fetchAllCreators, fetchAllEmployees, type EmployeeRef } from '@/lib/api';
import { inputClass } from './form-dialog';

interface PersonSelectProps {
  name: string;
  load: () => Promise<EmployeeRef[]>;
  chooseLabel: string;
  current?: EmployeeRef | null;
  required?: boolean;
}

export function EmployeeSelect(props: { current?: EmployeeRef | null; required?: boolean }) {
  return <PersonSelect name="employeeId" load={fetchAllEmployees} chooseLabel="Choisir un employé" {...props} />;
}

export function CreatorSelect() {
  return <PersonSelect name="creatorId" load={fetchAllCreators} chooseLabel="Choisir un créateur" required />;
}

/** Active people, plus the current one even if that person is no longer active. */
function PersonSelect({ name, load, chooseLabel, current, required }: PersonSelectProps) {
  const [people, setPeople] = useState<EmployeeRef[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [value, setValue] = useState(current?.id ?? '');

  useEffect(() => {
    load().then(setPeople).catch(() => setFailed(true));
  }, [load]);

  const options = people ?? [];
  const missing = current && !options.some((p) => p.id === current.id);

  return (
    <>
      <select name={name} required={required} value={value} onChange={(e) => setValue(e.target.value)} className={inputClass}>
        <option value="">{people || failed ? (required ? chooseLabel : 'Aucun') : 'Chargement...'}</option>
        {missing && <option value={current.id}>{current.firstName} {current.lastName}</option>}
        {options.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
      </select>
      {failed && <span className="block text-xs text-red-300 mt-1">Liste indisponible.</span>}
    </>
  );
}
