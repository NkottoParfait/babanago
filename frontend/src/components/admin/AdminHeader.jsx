import { useEffect, useRef, useState } from 'react';

export default function AdminHeader({ title, search, onSearch, darkMode, setDarkMode, user, onOpenMenu, pendingCount, reportCount, onSelect }) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setNotificationsOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const total = pendingCount + reportCount;

  return (
    <header className="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-slate-border/70 bg-surface-container-lowest/95 px-4 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95 sm:px-6">
      <button type="button" onClick={onOpenMenu} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-border text-slate-dark transition hover:border-primary hover:text-primary lg:hidden dark:border-slate-700 dark:text-white" aria-label="Ouvrir le menu">
        <span className="material-symbols-outlined">menu</span>
      </button>

      <div className="hidden min-w-[150px] xl:block">
        <p className="font-label-sm uppercase tracking-[0.12em] text-primary dark:text-primary-fixed">Centre de gestion</p>
        <p className="mt-0.5 font-title-md text-slate-dark dark:text-white">{title}</p>
      </div>

      <div className="relative mx-auto w-full max-w-[520px]">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-slate-400">search</span>
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Rechercher un utilisateur, dossier ou litige…"
          className="field h-11 pl-11 pr-11 font-body-md"
          aria-label="Recherche globale"
        />
        {search && <button type="button" onClick={() => onSearch('')} className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-surface-container hover:text-slate-dark dark:hover:bg-slate-800 dark:hover:text-white" aria-label="Effacer la recherche"><span className="material-symbols-outlined text-[17px]">close</span></button>}
      </div>

      <div className="flex shrink-0 items-center gap-2" ref={ref}>
        <button type="button" onClick={() => setNotificationsOpen((open) => !open)} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-border bg-surface-container-lowest text-slate-600 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300" aria-label="Notifications" aria-expanded={notificationsOpen}>
          <span className="material-symbols-outlined">notifications</span>
          {total > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-alert-red px-1 font-label-sm text-white dark:border-slate-950">{total}</span>}
        </button>

        <button type="button" onClick={() => setDarkMode(!darkMode)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-border bg-surface-container-lowest text-slate-600 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700 dark:bg-slate-900 dark:text-vip-yellow" aria-label={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}>
          <span className="material-symbols-outlined">{darkMode ? 'light_mode' : 'dark_mode'}</span>
        </button>

        {user?.avatarUrl ? <img src={user.avatarUrl} alt={user.fullName || 'Administrateur'} className="h-11 w-11 rounded-xl border border-slate-border object-cover dark:border-slate-700" /> : <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient font-title-md text-on-primary shadow-md">{user?.fullName?.[0] || 'A'}</span>}

        {notificationsOpen && (
          <div className="animate-scale-in absolute right-4 top-[64px] w-[calc(100vw-32px)] max-w-md overflow-hidden rounded-2xl border border-slate-border bg-surface-container-lowest shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:right-6">
            <div className="flex items-center justify-between border-b border-slate-border/70 px-4 py-3 dark:border-slate-800"><div><p className="font-title-md text-slate-dark dark:text-white">Notifications</p><p className="font-body-sm text-on-surface-variant dark:text-slate-400">Dossiers prioritaires</p></div><button type="button" onClick={() => setNotificationsOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface-container dark:hover:bg-slate-800"><span className="material-symbols-outlined">close</span></button></div>
            <div className="p-3 space-y-2">
              {pendingCount > 0 && <button type="button" onClick={() => { setNotificationsOpen(false); onSelect('drivers'); }} className="flex w-full items-center gap-3 rounded-xl bg-vip-yellow/20 p-3 text-left transition hover:-translate-y-0.5 hover:bg-vip-yellow/30"><span className="material-symbols-outlined text-amber-700 dark:text-vip-yellow">assignment</span><span className="flex-1"><strong className="block font-label-lg">Dossiers conducteurs</strong><small className="font-body-sm text-on-surface-variant dark:text-slate-400">{pendingCount} demande(s) à examiner</small></span><span className="material-symbols-outlined">chevron_right</span></button>}
              {reportCount > 0 && <button type="button" onClick={() => { setNotificationsOpen(false); onSelect('reports'); }} className="flex w-full items-center gap-3 rounded-xl bg-alert-red/10 p-3 text-left transition hover:-translate-y-0.5 hover:bg-alert-red/15"><span className="material-symbols-outlined text-alert-red">gavel</span><span className="flex-1"><strong className="block font-label-lg">Litiges urgents</strong><small className="font-body-sm text-on-surface-variant dark:text-slate-400">{reportCount} dossier(s) ouvert(s)</small></span><span className="material-symbols-outlined">chevron_right</span></button>}
              {total === 0 && <div className="flex items-center gap-3 rounded-xl bg-primary-fixed/40 p-4 text-primary dark:text-primary-fixed"><span className="material-symbols-outlined">task_alt</span><span className="font-label-lg">Aucune action urgente</span></div>}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
