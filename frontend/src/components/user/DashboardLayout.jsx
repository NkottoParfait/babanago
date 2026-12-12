import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import logoSvg from '../../assets/logo.svg';
import api from '../../services/api';

const passengerLinks = [
  { to: '/dashboard', label: 'Tableau de bord', icon: 'dashboard', end: true },
  { to: '/dashboard/trajets', label: 'Mes trajets & réservations', icon: 'confirmation_number' },
  { to: '/dashboard/messagerie', label: 'Messagerie & négociations', icon: 'forum' },
  { to: '/dashboard/portefeuille', label: 'Portefeuille & acomptes', icon: 'account_balance_wallet' },
];

const driverLinks = [
  { to: '/dashboard/conducteur/trajets', label: 'Mes trajets publiés', icon: 'route' },
  { to: '/dashboard/conducteur/vehicule', label: 'Mon véhicule', icon: 'directions_car' },
  { to: '/dashboard/conducteur/paiements', label: 'Acomptes & paiements', icon: 'payments' },
  { to: '/dashboard/conducteur/habilitation', label: 'Habilitation validée', icon: 'verified_user' },
];

function NavigationLink({ item, onClick }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        `group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 font-label-md transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md ${
          isActive
            ? 'bg-primary text-on-primary shadow-md'
            : 'text-slate-600 hover:bg-primary/5 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-primary-fixed'
        }`
      }
    >
      <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
      <span className="min-w-0 flex-1">{item.label}</span>
      {item.badge > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-alert-red px-1 text-[10px] font-bold text-white">
          {item.badge}
        </span>
      )}
    </NavLink>
  );
}

export default function DashboardLayout() {
  const { user, darkMode, setDarkMode, logoutUser, bookings = [] } = useApp();
  const [query, setQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileNotifications, setProfileNotifications] = useState([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return <Navigate to="/auth?mode=login" replace state={{ from: location }} />;
  if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;

  const isApprovedDriver = user.driverStatus === 'APPROVED';
  const activeBookings = bookings.filter((booking) => !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(booking.status));
  const conversationCount = bookings.filter((booking) => booking.messages?.length > 0).length;
  const unreadDriverNotifications = profileNotifications.filter((item) => !item.isRead).length;
  const notificationCount = activeBookings.filter((booking) => booking.status === 'PENDING').length +
    unreadDriverNotifications +
    (user.driverStatus === 'PENDING' && unreadDriverNotifications === 0 ? 1 : 0);
  const roleLabel = isApprovedDriver ? 'Conducteur habilité' : user.driverStatus === 'PENDING' ? 'Dossier en cours' : 'Passager';

  const submitSearch = (event) => {
    event.preventDefault();
    navigate(`/dashboard/trajets?q=${encodeURIComponent(query.trim())}`);
  };

  const logout = () => {
    logoutUser();
    navigate('/');
  };

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadNotifications = async () => {
      try {
        const { data } = await api.get('/auth/notifications');
        if (active) setProfileNotifications(data.notifications || []);
      } catch {
        // Conserve les notifications déjà chargées si l’API est temporairement indisponible.
      }
    };

    loadNotifications();
    const interval = window.setInterval(loadNotifications, 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [user?.id]);

  return (
    <div className="min-h-screen bg-surface dark:bg-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-border/70 bg-surface-container-lowest/90 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
        <div className="flag-bar absolute inset-x-0 top-0" aria-hidden="true" />
        <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-3 px-3 sm:px-5 lg:px-7">
          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Retour à l’accueil Babana Go">
            <img src={logoSvg} alt="" className="h-10 w-12 object-contain" />
            <span className="hidden font-display text-xl font-semibold text-slate-dark dark:text-white sm:block">
              Babana <em className="not-italic text-primary dark:text-primary-fixed">Go</em>
            </span>
          </Link>

          <form onSubmit={submitSearch} className="relative mx-auto w-full max-w-[460px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un trajet ou une réservation…"
              aria-label="Recherche rapide"
              className="field h-10 rounded-xl bg-surface-container-low pl-10 pr-3 dark:bg-slate-900"
            />
          </form>

          <Link to="/" className="hidden min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 font-label-md text-slate-600 transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/5 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex dark:text-slate-300 dark:hover:bg-slate-800">
            <span className="material-symbols-outlined text-[18px]">home</span>
            <span className="hidden xl:inline">Retour à l’accueil</span>
            <span className="xl:hidden">Accueil</span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              to="/dashboard/messagerie"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-border bg-white text-slate-600 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              aria-label={`Messagerie${conversationCount ? `, ${conversationCount} conversations` : ''}`}
            >
              <span className="material-symbols-outlined">forum</span>
              {conversationCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-alert-red px-1 text-[9px] font-bold text-white">{conversationCount}</span>}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={async () => {
                  setNotificationsOpen((open) => !open);
                  if (!notificationsOpen) {
                    try {
                      await api.patch('/auth/notifications/read');
                      setProfileNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
                    } catch {}
                  }
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-border bg-white text-slate-600 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
              >
                <span className="material-symbols-outlined">notifications</span>
                {notificationCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-alert-red px-1 text-[9px] font-bold text-white">{notificationCount}</span>}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-12 z-50 w-[min(320px,calc(100vw-24px))] animate-scale-in rounded-2xl border border-slate-border bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <p className="font-title-md text-slate-dark dark:text-white">Notifications</p>
                  <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                    {profileNotifications.length ? profileNotifications.slice(0, 8).map((item) => (
                      <div key={item.id} className="rounded-xl border border-slate-border/70 p-3 dark:border-slate-700">
                        <p className="font-label-md text-slate-dark dark:text-white">{item.title}</p>
                        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{item.message}</p>
                        <p className="mt-1 text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString('fr-FR')}</p>
                      </div>
                    )) : (
                      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Aucune notification en attente.</p>
                    )}
                  </div>
                  <button type="button" onClick={() => setNotificationsOpen(false)} className="mt-3 font-label-md text-primary hover:underline dark:text-primary-fixed">Fermer</button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-border bg-white text-slate-600 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700 dark:bg-slate-900 dark:text-vip-yellow"
              aria-label={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}
              title={darkMode ? 'Mode clair' : 'Mode sombre'}
            >
              <span className="material-symbols-outlined">{darkMode ? 'light_mode' : 'dark_mode'}</span>
            </button>

            <div className="relative">
              <button type="button" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen} aria-label={`Profil de ${user.fullName || 'l’utilisateur'} — ${roleLabel}`}
                className="relative flex h-10 items-center gap-2 rounded-full border border-slate-border bg-white py-1 pl-1 pr-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700 dark:bg-slate-900 sm:pr-3">
              <span className="relative h-8 w-8 overflow-hidden rounded-full bg-primary">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center font-bold text-white">{user.fullName?.[0] || 'U'}</span>}
                <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white ${isApprovedDriver ? 'bg-primary' : 'bg-vip-yellow'}`} />
              </span>
              <span className="hidden max-w-28 flex-col items-start leading-tight sm:flex">
                <strong className="max-w-28 truncate font-label-md text-slate-dark dark:text-white">{user.fullName || 'Mon compte'}</strong>
                <small className="font-body-sm text-slate-500 dark:text-slate-400">{roleLabel}</small>
              </span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 z-50 w-48 animate-scale-in rounded-xl border border-slate-border bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <Link onClick={() => setProfileOpen(false)} to="/dashboard/parametres" className="flex min-h-10 items-center gap-2 rounded-lg px-3 font-label-md text-slate-700 hover:bg-primary/5 dark:text-slate-200 dark:hover:bg-slate-800"><span className="material-symbols-outlined text-[18px]">settings</span>Paramètres</Link>
                  <button type="button" onClick={logout} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left font-label-md text-alert-red hover:bg-alert-red/10"><span className="material-symbols-outlined text-[18px]">logout</span>Déconnexion</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-[260px] shrink-0 flex-col border-r border-slate-border/70 bg-surface-container-lowest p-4 dark:border-slate-800 dark:bg-slate-950 lg:flex">
          <div className="mb-5 rounded-2xl bg-brand-gradient p-4 text-white">
            <p className="font-label-sm uppercase tracking-wider text-white/75">Espace personnel</p>
            <p className="mt-1 truncate font-title-md">{user.fullName || 'Bienvenue'}</p>
            <p className="mt-1 font-body-sm text-white/80">{roleLabel}</p>
          </div>

          <nav className="flex-1 space-y-1" aria-label="Menu du tableau de bord">
            <p className="mb-2 px-3 pt-1 font-label-sm uppercase tracking-wider text-slate-400">Principal</p>
            {passengerLinks.map((item) => <NavigationLink key={item.to} item={item} />)}

            {!isApprovedDriver && (
              <NavLink to="/dashboard/devenir-conducteur" className={({ isActive }) => `mt-3 flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 font-label-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${isActive ? 'border-primary bg-primary text-white' : 'border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 dark:text-primary-fixed'}`}>
                <span className="material-symbols-outlined text-[20px]">person_add</span>
                <span>Devenir conducteur</span>
                <span className="material-symbols-outlined ml-auto text-[18px]">arrow_forward</span>
              </NavLink>
            )}

            {isApprovedDriver && (
              <>
                <p className="mb-2 mt-6 px-3 font-label-sm uppercase tracking-wider text-slate-400">Espace conducteur</p>
                {driverLinks.map((item) => <NavigationLink key={item.to} item={item} />)}
                <Link to="/dashboard/conducteur/publier" className="btn btn-primary mt-3 w-full">
                  <span className="material-symbols-outlined text-[19px]">add</span>
                  Publier un trajet
                </Link>
              </>
            )}

            <p className="mb-2 mt-6 px-3 font-label-sm uppercase tracking-wider text-slate-400">Général</p>
            <NavigationLink item={{ to: '/dashboard/parametres', label: 'Paramètres', icon: 'settings' }} />
            <button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left font-label-md text-alert-red transition-colors hover:bg-alert-red/10 focus-visible:ring-2 focus-visible:ring-alert-red">
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Déconnexion
            </button>
          </nav>
          <div className="mt-4 border-t border-slate-border/70 pt-3 dark:border-slate-800">
            <Link to="/" className="flex min-h-10 items-center gap-2 rounded-xl px-3 font-label-md text-slate-500 transition-colors hover:bg-primary/5 hover:text-primary dark:text-slate-400 dark:hover:bg-slate-800">
              <span className="material-symbols-outlined text-[19px]">home</span>
              Retour à l’accueil
            </Link>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid border-t border-slate-border bg-surface-container-lowest/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_rgba(7,22,15,0.12)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95 lg:hidden" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }} aria-label="Navigation rapide">
        {[...passengerLinks.slice(0, 4), isApprovedDriver ? { to: '/dashboard/conducteur/trajets', label: 'Espace conducteur', icon: 'directions_car' } : { to: '/dashboard/devenir-conducteur', label: 'Devenir conducteur', icon: 'person_add' }].map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 text-center font-label-sm transition-colors ${isActive ? 'text-primary dark:text-primary-fixed' : 'text-slate-500 dark:text-slate-400'}`}>
            <span className="material-symbols-outlined text-[21px]">{item.icon}</span>
            <span className="max-w-full truncate text-[9px]">{item.label === 'Tableau de bord' ? 'Accueil' : item.label === 'Mes trajets & réservations' ? 'Trajets' : item.label === 'Messagerie & négociations' ? 'Messages' : item.label === 'Portefeuille & acomptes' ? 'Portefeuille' : isApprovedDriver ? 'Conducteur' : 'Conducteur +'}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
