'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { apiErrorMessage, fetchFileUrl } from '@/lib/api';

const VIDEO = ['mp4', 'mov', 'qt', 'webm', '3gp'];
const IMAGE = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
const AUDIO = ['ogg', 'oga', 'mp3', 'm4a', 'aac', 'opus'];

/** `path` is the API address that returns a temporary link to the file. */
export function MediaPreview({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    let active = true;
    fetchFileUrl(path)
      .then((u) => { if (active) setUrl(u); })
      .catch((err) => { if (active) setError(apiErrorMessage(err)); });
    return () => { active = false; };
  }, [path]);

  if (error) return <p className="text-sm text-red-300">Fichier : {error}</p>;
  if (!url) return <p className="text-sm text-slate-400">Chargement du fichier...</p>;

  const extension = new URL(url).pathname.split('.').pop()?.toLowerCase() ?? '';
  const mediaClass = 'w-full max-h-80 object-contain rounded-lg bg-black';
  const onError = () => setBroken(true);

  return (
    <div className="space-y-2">
      {broken && <p className="text-sm text-amber-300">Aperçu impossible dans ce navigateur.</p>}
      {!broken && VIDEO.includes(extension) && <video src={url} controls onError={onError} className={mediaClass} />}
      {!broken && AUDIO.includes(extension) && <audio src={url} controls onError={onError} className="w-full" />}
      {/* Temporary signed link: the Next image optimiser cannot cache it */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!broken && IMAGE.includes(extension) && <img src={url} alt="" onError={onError} className={mediaClass} />}
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-blue-400 hover:underline">
        <ExternalLink className="w-3.5 h-3.5" /> Ouvrir le fichier
      </a>
    </div>
  );
}
