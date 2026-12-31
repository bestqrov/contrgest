'use client';

import { useState } from 'react';
import { CreatorsTab } from './creators-tab';
import { CommissionsTab } from './commissions-tab';

const TABS = { creators: 'Créateurs', commissions: 'Commissions' } as const;

export default function CreatorsPage() {
  const [tab, setTab] = useState<keyof typeof TABS>('creators');

  return (
    <div className="p-6 space-y-6">
      <div role="tablist" className="flex gap-2">
        {(Object.keys(TABS) as Array<keyof typeof TABS>).map((key) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === key ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
          >
            {TABS[key]}
          </button>
        ))}
      </div>
      {tab === 'creators' ? <CreatorsTab /> : <CommissionsTab />}
    </div>
  );
}
