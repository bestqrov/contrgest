export const ROLES: Record<string, string> = {
  VENDEUR: 'Vendeur',
  LIVREUR: 'Livreur',
  CHAUFFEUR: 'Chauffeur',
  CREATOR: 'Créateur',
  ADMIN: 'Administrateur',
};

export const STATUSES: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: 'Actif', className: 'bg-green-900/40 text-green-300' },
  ON_LEAVE: { label: 'En congé', className: 'bg-blue-900/40 text-blue-300' },
  SUSPENDED: { label: 'Suspendu', className: 'bg-amber-900/40 text-amber-300' },
  TERMINATED: { label: 'Parti', className: 'bg-slate-700 text-slate-400' },
};
