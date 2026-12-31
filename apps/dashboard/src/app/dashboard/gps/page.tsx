'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { fetchLiveGps } from '@/lib/api';
import { RefreshCw } from 'lucide-react';
import { freshness, FRESHNESS } from './freshness';

// Leaflet needs the browser window
const LiveMap = dynamic(() => import('./live-map'), { ssr: false });

export interface LiveEmployee {
  employeeId: string;
  name: string;
  role: string;
  zone: string | null;
  lastLocation: {
    latitude: string;
    longitude: string;
    speed: number | null;
    timestamp: string;
  } | null;
}

export default function GpsPage() {
  const [employees, setEmployees] = useState<LiveEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [error, setError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const data = await fetchLiveGps();
      setEmployees(data as LiveEmployee[]);
      setLastRefresh(new Date());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30_000);
    return () => clearInterval(interval);
  }, []);

  const withLocation = employees.filter((e) => e.lastLocation !== null);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">GPS Temps réel</h2>
          <p className="text-slate-400 text-sm">
            Actualisé: {lastRefresh?.toLocaleTimeString('fr-MA') ?? '—'} · {withLocation.length}/{employees.length} localisés
          </p>
        </div>
        <button
          onClick={loadData}
          className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm"
        >
          <RefreshCw className="w-4 h-4" /> Actualiser
        </button>
      </div>

      {error && (
        <p className="bg-red-900/30 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-sm">
          Actualisation impossible. Les positions affichées peuvent être anciennes.
        </p>
      )}

      <div className="relative z-0 border border-slate-700 rounded-xl overflow-hidden h-96">
        <LiveMap employees={withLocation} selectedId={selectedId} onSelect={setSelectedId} />
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-slate-400">
        {Object.values(FRESHNESS).map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} /> {label}
          </span>
        ))}
      </div>

      {/* Employee list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {employees.map((emp) => (
          <button
            key={emp.employeeId}
            type="button"
            disabled={!emp.lastLocation}
            onClick={() => setSelectedId(emp.employeeId)}
            className={`text-left bg-slate-800 border rounded-xl p-4 enabled:hover:border-slate-500 ${
              selectedId === emp.employeeId ? 'border-blue-500' : 'border-slate-700'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0"
                style={{ backgroundColor: emp.lastLocation ? FRESHNESS[freshness(emp.lastLocation.timestamp)].color : '#475569' }}
              />
              <div>
                <p className="text-sm font-medium text-white">{emp.name}</p>
                <p className="text-xs text-slate-400">{emp.role} · {emp.zone ?? 'Zone non définie'}</p>
                {emp.lastLocation ? (
                  <div className="mt-1.5 text-xs text-slate-500 space-y-0.5">
                    <p>{Number(emp.lastLocation.latitude).toFixed(5)}, {Number(emp.lastLocation.longitude).toFixed(5)}</p>
                    {emp.lastLocation.speed !== null && emp.lastLocation.speed >= 0 && (
                      <p>{(emp.lastLocation.speed * 3.6).toFixed(0)} km/h</p>
                    )}
                    <p>{new Date(emp.lastLocation.timestamp).toLocaleString('fr-MA')}</p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-600">Pas de position</p>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {loading && employees.length === 0 && (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
