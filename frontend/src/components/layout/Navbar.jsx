import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import logoSvg from '../../assets/logo.svg';

export default function Navbar() {
  const { darkMode, setDarkMode, user, logoutUser, bookings = [] } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  const isAdmin = user?.role === 'ADMIN';
  const isDriver = user?.driverStatus === 'APPROVED';
  const isPassenger = Boolean(user) && !isAdmin && !isDriver;
  const bookingCount = bookings.filter((booking) => booking.status !== 'COMPLETED' && booking.status !== 'CANCELLED').length;

  useEffect(() => {
    const closeProfile = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
    };
    const closeWithEscape = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    document.addEventListener('mousedown', closeProfile);
    document.addEventListener('keydown', closeWithEscape);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', closeProfile);
      document.removeEventListener('keydown', closeWithEscape);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const navLinkClass = ({ isActive }) =>
    `relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 font-label-lg transition-all duration-300 ${
      isActive
        ? 'bg-primary text-on-primary shadow-glow'
        : 'text-on-surface-variant hover:bg-primary/10 hover:text-primary dark:text-slate-300 dark:hover:bg-primary-fixed/10 dark:hover:text-primary-fixed'
    }`;

  const roleLabel = isAdmin ? 'Administrateur' : isDriver ? 'Conducteur vérifié' : isPassenger ? 'Passager' : '';

  const desktopLinks = isAdmin
    ? [
        { to: '/admin', label: 'Tableau de bord', icon: 'dashboard' },
        { to: '/', label: 'Voir les trajets', icon: 'route' },
      ]
    : isDriver
    ? [
        { to: '/dashboard', label: 'Tableau de bord', icon: 'dashboard' },
        { to: '/dashboard/conducteur/trajets', label: 'Mes trajets publiés', icon: 'directions_car' },
        { to: '/dashboard/trajets', label: 'Réservations', icon: 'confirmation_number', badge: bookingCount },
      ]
    : isPassenger
    ? [
        { to: '/dashboard', label: 'Tableau de bord', icon: 'dashboard' },
        { to: '/dashboard/trajets', label: 'Mes réservations', icon: 'confirmation_number', badge: bookingCount },
        { to: '/dashboard/devenir-conducteur', label: 'Devenir conducteur', icon: 'person_add' },
      ]
    : [];

  const mobileLinks = isAdmin
    ? [
        { to: '/admin', label: 'Dashboard', icon: 'dashboard' },
        { to: '/', label: 'Trajets', icon: 'route' },
        { to: '/reservations', label: 'Réservations', icon: 'confirmation_number' },
      ]
    : isDriver
    ? [
        { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
        { to: '/dashboard/conducteur/trajets', label: 'Trajets', icon: 'directions_car' },
        { to: '/dashboard/trajets', label: 'Réservations', icon: 'confirmation_number', badge: bookingCount },
      ]
    : isPassenger
    ? [
        { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
        { to: '/dashboard/trajets', label: 'Réservations', icon: 'confirmation_number', badge: bookingCount },
        { to: '/dashboard/devenir-conducteur', label: 'Conducteur', icon: 'person_add' },
      ]
    : [
        { to: '/auth?mode=login', label: 'Connexion', icon: 'login' },
        { to: '/auth?mode=register', label: 'Inscription', icon: 'person_add' },
      ];

  const bottomLinks = user
    ? [...mobileLinks.slice(0, 3), { label: 'Profil', icon: 'account_circle', profile: true }]
    : mobileLinks.slice(0, 3);

  const logout = () => {
    logoutUser();
    setProfileOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const menuItem =
    'flex min-h-11 items-center gap-3 rounded-xl px-3 transition-colors hover:bg-primary/10 dark:hover:bg-slate-800';

  return (
    <>
      <header
        className={`fixed top-0 z-50 w-full border-b transition-all duration-300 ${
          scrolled
            ? 'border-slate-border/70 bg-surface-container-lowest/85 shadow-lg backdrop-blur-2xl dark:border-slate-800 dark:bg-slate-950/85'
            : 'border-transparent bg-surface-container-lowest/60 backdrop-blur-md dark:bg-slate-950/55'
        }`}
      >
        <div className="flag-bar absolute inset-x-0 top-0" aria-hidden="true" />
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-margin-mobile sm:px-margin lg:h-20">
          <Link className="group flex shrink-0 items-center gap-2" to="/" aria-label="Accueil Babana Go">
            <img
              alt="Logo Babana Go"
              className="h-12 w-16 object-contain drop-shadow-sm transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 md:h-14 md:w-[76px]"
              src={logoSvg}
            />
            <span className="hidden font-display text-[26px] font-semibold tracking-tight text-slate-dark dark:text-white md:block">
              Babana <em className="not-italic text-primary dark:text-primary-fixed">Go</em>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {desktopLinks.map((link) => (
              <NavLink key={link.to} className={navLinkClass} to={link.to} end={link.to === '/'}>
                <span className="material-symbols-outlined text-[19px]">{link.icon}</span>
                <span>{link.label}</span>
                {link.badge > 0 && (
                  <span className="flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-alert-red px-1 text-[11px] font-bold text-white">
                    {link.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center rounded-full border border-slate-border/70 bg-surface-container-low p-1 dark:border-slate-700 dark:bg-slate-900 sm:flex" role="group" aria-label="Thème">
              <button onClick={() => setDarkMode(false)} className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 ${!darkMode ? 'bg-white text-slate-dark shadow-md' : 'text-slate-400 hover:text-slate-200'}`} title="Mode clair" type="button">
                <span className="material-symbols-outlined text-[18px]">light_mode</span>
              </button>
              <button onClick={() => setDarkMode(true)} className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 ${darkMode ? 'bg-slate-700 text-vip-yellow shadow-md' : 'text-on-surface-variant hover:text-primary'}`} title="Mode sombre" type="button">
                <span className="material-symbols-outlined text-[18px]">dark_mode</span>
              </button>
            </div>

            {!user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link className="btn btn-ghost" to="/auth?mode=login">
                  Connexion
                </Link>
                <Link className="btn btn-primary" to="/auth?mode=register">
                  Inscription
                </Link>
              </div>
            ) : (
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((open) => !open)}
                  className="group flex min-h-11 items-center gap-2 rounded-full border border-slate-border/70 bg-white/70 py-1 pl-1 pr-3 text-slate-dark shadow-sm transition-all duration-300 hover:border-primary/40 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                >
                  <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-primary ring-2 ring-primary/30 transition group-hover:ring-primary/60">
                    {user.avatarUrl ? <img src={user.avatarUrl} alt={user.fullName || 'Utilisateur Babana Go'} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center font-label-md text-white">{user.fullName?.trim()?.[0]?.toUpperCase() || 'U'}</span>}
                  </span>
                  {bookingCount > 0 && <span className="absolute left-7 top-0 h-3 w-3 rounded-full border-2 border-white bg-alert-red dark:border-slate-900" />}
                  <span className="hidden flex-col items-start leading-tight xl:flex">
                    <strong className="max-w-32 truncate font-label-md">{user.fullName}</strong>
                    <small className="font-body-sm text-on-surface-variant dark:text-slate-400">{roleLabel}</small>
                  </span>
                  <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${profileOpen ? 'rotate-180' : ''}`}>expand_more</span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-3 w-72 origin-top-right animate-scale-in rounded-2xl border border-slate-border bg-surface-container-lowest p-2 shadow-2xl dark:border-slate-700 dark:bg-slate-900" role="menu">
                    <div className="mb-1 flex items-center gap-3 rounded-xl bg-brand-gradient px-3 py-3 text-white">
                      <span className="h-10 w-10 overflow-hidden rounded-full ring-2 ring-white/40">
                        {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center bg-white/15 font-label-lg text-white">{user.fullName?.trim()?.[0]?.toUpperCase() || 'U'}</span>}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-title-md">{user.fullName}</p>
                        <p className="font-body-sm text-white/80">{roleLabel}</p>
                      </div>
                    </div>
                    {isAdmin ? (
                      <Link onClick={() => setProfileOpen(false)} className={menuItem} role="menuitem" to="/admin">
                        <span className="material-symbols-outlined">dashboard</span>
                        <span>Administration</span>
                      </Link>
                    ) : (
                      <>
                        <Link onClick={() => setProfileOpen(false)} className={menuItem} role="menuitem" to="/dashboard/trajets">
                          <span className="material-symbols-outlined">confirmation_number</span>
                          <span className="flex-1">Mes réservations</span>
                          {bookingCount > 0 && <span className="rounded-full bg-alert-red px-2 py-0.5 text-xs text-white">{bookingCount}</span>}
                        </Link>
                        <Link onClick={() => setProfileOpen(false)} className={menuItem} role="menuitem" to={isDriver ? '/dashboard/conducteur/trajets' : '/dashboard/devenir-conducteur'}>
                          <span className="material-symbols-outlined">{isDriver ? 'directions_car' : 'person_add'}</span>
                          <span>{isDriver ? 'Espace conducteur' : 'Devenir conducteur'}</span>
                        </Link>
                      </>
                    )}
                    <button onClick={logout} className={`${menuItem} mt-1 w-full text-alert-red hover:bg-alert-red/10 dark:hover:bg-alert-red/10`} role="menuitem" type="button">
                      <span className="material-symbols-outlined">logout</span>
                      <span>Déconnexion</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <button onClick={() => setMobileOpen((open) => !open)} className="flex h-11 w-11 items-center justify-center rounded-full text-slate-dark transition-colors hover:bg-primary/10 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden" type="button" aria-label="Ouvrir le menu" aria-expanded={mobileOpen}>
              <span className="material-symbols-outlined">{mobileOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="max-h-[70vh] animate-slide-down overflow-y-auto border-t border-slate-border bg-surface-container-lowest px-margin py-3 shadow-2xl dark:border-slate-800 dark:bg-slate-950 lg:hidden">
            <nav className="grid grid-cols-2 gap-2" aria-label="Navigation mobile">
              {mobileLinks.map((link) => (
                <NavLink
                  key={`${link.label}-${link.to}`}
                  onClick={() => setMobileOpen(false)}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `relative flex min-h-12 items-center gap-2 rounded-xl px-3 font-label-lg transition-all duration-300 ${
                      isActive ? 'bg-primary text-on-primary shadow-glow' : 'bg-surface-container-low text-slate-dark hover:bg-primary/10 dark:bg-slate-900 dark:text-slate-200'
                    }`
                  }
                >
                  <span className="material-symbols-outlined text-[20px]">{link.icon}</span>
                  <span>{link.label}</span>
                  {link.badge > 0 && <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-alert-red px-1 text-[11px] text-white">{link.badge}</span>}
                </NavLink>
              ))}
              {user && (
                <button onClick={logout} className="flex min-h-12 items-center gap-2 rounded-xl bg-alert-red/10 px-3 font-label-lg text-alert-red" type="button">
                  <span className="material-symbols-outlined text-[20px]">logout</span>
                  <span>Déconnexion</span>
                </button>
              )}
            </nav>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-surface-container-low px-3 py-2 dark:bg-slate-900 sm:hidden">
              <span className="font-label-md text-on-surface-variant dark:text-slate-300">Apparence</span>
              <div className="flex items-center rounded-full bg-white p-1 dark:bg-slate-800">
                <button onClick={() => setDarkMode(false)} className={`flex h-8 w-8 items-center justify-center rounded-full ${!darkMode ? 'bg-primary text-white' : 'text-slate-400'}`} type="button" aria-label="Mode clair"><span className="material-symbols-outlined text-[18px]">light_mode</span></button>
                <button onClick={() => setDarkMode(true)} className={`flex h-8 w-8 items-center justify-center rounded-full ${darkMode ? 'bg-slate-700 text-vip-yellow' : 'text-slate-400'}`} type="button" aria-label="Mode sombre"><span className="material-symbols-outlined text-[18px]">dark_mode</span></button>
              </div>
            </div>
          </div>
        )}
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-40 h-[60px] border-t border-slate-border bg-surface-container-lowest/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_rgba(7,22,15,0.12)] backdrop-blur-2xl dark:border-slate-800 dark:bg-slate-950/90 lg:hidden" aria-label="Navigation rapide">
        <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${bottomLinks.length}, minmax(0, 1fr))` }}>
          {bottomLinks.map((link) =>
            link.profile ? (
              <button key="bottom-profile" onClick={() => setProfileOpen((open) => !open)} className="relative flex min-w-0 flex-col items-center justify-center gap-0.5 font-label-sm text-[11px] text-on-surface-variant transition-colors hover:text-primary dark:text-slate-400" type="button">
                <span className="material-symbols-outlined text-[22px]">account_circle</span>
                <span>Profil</span>
              </button>
            ) : (
              <NavLink
                key={`bottom-${link.label}-${link.to}`}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `relative flex min-w-0 flex-col items-center justify-center gap-0.5 font-label-sm text-[11px] transition-colors ${isActive ? 'text-primary dark:text-primary-fixed' : 'text-on-surface-variant dark:text-slate-400'}`}
              >
                {({ isActive }) => (
                  <>
                    <span className={`absolute top-0 h-[3px] rounded-full bg-primary transition-all duration-300 dark:bg-primary-fixed ${isActive ? 'w-8 opacity-100' : 'w-0 opacity-0'}`} />
                    <span className={`material-symbols-outlined relative text-[22px] transition-transform duration-300 ${isActive ? '-translate-y-0.5 scale-110' : ''}`}>
                      {link.icon}
                      {link.badge > 0 && <span className="absolute -right-3 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-alert-red px-0.5 text-[9px] text-white">{link.badge}</span>}
                    </span>
                    <span className="max-w-[84px] truncate">{link.label}</span>
                  </>
                )}
              </NavLink>
            )
          )}
        </div>
      </nav>
    </>
  );
}