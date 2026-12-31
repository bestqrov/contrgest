'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { LiveEmployee } from './page';
import { freshness, FRESHNESS } from './freshness';

const MOROCCO: [number, number] = [31.8, -7.1];

interface Props {
  employees: LiveEmployee[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

function position(e: LiveEmployee): [number, number] {
  return [Number(e.lastLocation!.latitude), Number(e.lastLocation!.longitude)];
}

function Camera({ employees, selectedId }: Omit<Props, 'onSelect'>) {
  const map = useMap();
  const fitted = useRef(false);

  // Frame everyone once; later refreshes must not move the map under the user
  useEffect(() => {
    if (fitted.current || employees.length === 0) return;
    fitted.current = true;
    map.fitBounds(employees.map(position), { padding: [40, 40], maxZoom: 14 });
  }, [employees, map]);

  useEffect(() => {
    const selected = employees.find((e) => e.employeeId === selectedId);
    if (selected) map.setView(position(selected), Math.max(map.getZoom(), 14));
    // Only when the selection changes, not on every refresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, map]);

  return null;
}

export default function LiveMap({ employees, selectedId, onSelect }: Props) {
  return (
    <MapContainer center={MOROCCO} zoom={5} className="h-full w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
      />
      <Camera employees={employees} selectedId={selectedId} />
      {employees.map((e) => {
        const selected = e.employeeId === selectedId;
        return (
          <CircleMarker
            key={e.employeeId}
            center={position(e)}
            radius={selected ? 12 : 9}
            pathOptions={{
              color: selected ? '#1d4ed8' : '#0f172a',
              weight: selected ? 4 : 2,
              fillColor: FRESHNESS[freshness(e.lastLocation!.timestamp)].color,
              fillOpacity: 1,
            }}
            eventHandlers={{ click: () => onSelect(e.employeeId) }}
          >
            <Tooltip>
              <strong>{e.name}</strong>
              <br />
              {formatDistanceToNow(new Date(e.lastLocation!.timestamp), { addSuffix: true, locale: fr })}
            </Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
