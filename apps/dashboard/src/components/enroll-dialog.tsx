'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ViewDialog } from './form-dialog';
import { generateEnrollmentToken, apiErrorMessage, type Device } from '@/lib/api';

// Shows a one-time enrolment token as a QR code. The agent on the company phone
// scans it (or the token is pushed through MDM provisioning) to finish enrolment.
export function EnrollDialog({ device, onClose }: { device: Device; onClose: () => void }) {
  const [token, setToken] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [hours, setHours] = useState<number>(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await generateEnrollmentToken(device.id);
        if (!alive) return;
        setToken(res.token);
        setHours(res.expiresInHours);
        // Rendered locally — the token never leaves the browser
        setQr(await QRCode.toDataURL(res.token, { margin: 1, width: 240 }));
      } catch (err) {
        if (alive) setError(apiErrorMessage(err));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [device.id]);

  return (
    <ViewDialog title="Jumeler l'appareil" description={`${device.model} · ${device.imei}`} onClose={onClose}>
      <div className="space-y-4 text-center">
        {loading && <p className="text-sm text-slate-400">Génération du code…</p>}
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        {qr && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR de jumelage" width={240} height={240} className="mx-auto rounded-lg bg-white p-2" />
            <p className="text-xs text-slate-400">Ouvrez l&apos;app FieldOps sur le téléphone professionnel et scannez ce code.</p>
            <code className="block select-all break-all text-xs text-slate-300 bg-slate-900 rounded p-2">{token}</code>
            <p className="text-xs text-slate-500">Valable {hours} h, à usage unique.</p>
          </>
        )}
      </div>
    </ViewDialog>
  );
}
