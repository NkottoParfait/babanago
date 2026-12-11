import logoSvg from '../../assets/logo.svg';

const NAVIGATION = [
  { id: 'overview', label: 'Vue d’ensemble', icon: 'dashboard' },
  { id: 'users', label: 'Utilisateurs', icon: 'group' },
  { id: 'drivers', label: 'Dossiers conducteurs', icon: 'verified_user' },
  { id: 'trips', label: 'Trajets & Réservations', icon: 'route' },
  { id: 'subscriptions', label: 'Abonnements VIP & Premium', icon: 'workspace_premium' },
  { id: 'reports', label: 'Signalements & Litiges', icon: 'gavel' },
];

export default function AdminSidebar({ tab, onSelect, open, onClose, user, pendingCount, reportCount, onLogout }) {
  return (
    <>
      {open && <button type="button" aria-label="Fermer le menu" onClick={onClose} className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden" />}
      <aside className={`fixed bottom-0 left-0 top-0 z-50 flex w-[278px] flex-col border-r border-slate-border/70 bg-surface-container-lowest px-3 py-5 shadow-2xl transition-transform duration-300 dark:border-slate-800 dark:bg-slate-950 lg:z-30 lg:shadow-none ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <button type="button" onClick={() => onSelect('overview')} className="mb-7 flex items-center gap-2 px-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
          <img src={logoSvg} alt="Babana Go" className="h-11 w-14 object-contain" />
          <div>
            <p className="font-headline-sm text-slate-dark dark:text-white">Babana Go</p>
            <p className="font-label-sm text-primary dark:text-primary-fixed">Administration</p>
          </div>
        </button>

        <nav className="space-y-1" aria-label="Navigation principale">
          {NAVIGATION.map((item) => {
            const count = item.id === 'drivers' ? pendingCount : item.id === 'reports' ? reportCount : 0;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`group flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-label-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${active ? 'bg-brand-gradient text-on-primary shadow-glow' : 'text-slate-600 hover:-translate-y-0.5 hover:bg-primary/5 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-primary-fixed'}`}
              >
                <span className="material-symbols-outlined text-[21px]">{item.icon}</span>
                <span className="min-w-0 flex-1">{item.label}</span>
                {count > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-label-sm bg-alert-red/10 text-alert-red">{count}</span>}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2 border-t border-slate-border/70 pt-4 dark:border-slate-800">
          <p className="px-3 pb-1 font-label-sm uppercase tracking-[0.14em] text-slate-400">Général</p>
          <button type="button" onClick={() => onSelect('settings')} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 font-label-lg transition-all hover:bg-primary/5 hover:text-primary dark:hover:bg-slate-800 ${tab === 'settings' ? 'bg-primary/10 text-primary dark:text-primary-fixed' : 'text-slate-600 dark:text-slate-300'}`}>
            <span className="material-symbols-outlined text-[21px]">settings</span><span>Paramètres</span>
          </button>
          <button type="button" onClick={onLogout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 font-label-lg text-alert-red transition-all hover:bg-alert-red/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-alert-red">
            <span className="material-symbols-outlined text-[21px]">logout</span><span>Déconnexion</span>
          </button>
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-surface-container-low p-3 dark:bg-slate-900">
            {user?.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-title-md text-on-primary">{user?.fullName?.[0] || 'A'}</span>}
            <div className="min-w-0">
              <p className="truncate font-label-lg text-slate-dark dark:text-white">{user?.fullName || 'Administrateur'}</p>
              <p className="font-body-sm text-on-surface-variant dark:text-slate-400">Administrateur</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
