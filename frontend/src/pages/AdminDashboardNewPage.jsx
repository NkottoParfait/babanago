import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import api from '../services/api';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminHeader from '../components/admin/AdminHeader';
import AdminOverview from '../components/admin/AdminOverview';

const getInitials = (name) => String(name || 'Candidat').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

const resolveUploadUrl = (url) => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const apiBase = api.defaults.baseURL || '';
  const backendBase = apiBase.replace(/\/api\/?$/, '');
  return `${backendBase}${url}`;
};

const formatDate = (value) => value ? new Date(value).toLocaleDateString('fr-FR') : 'Non renseignée';

const TITLES = {
  overview: 'Vue d’ensemble', users: 'Utilisateurs', drivers: 'Dossiers conducteurs', trips: 'Trajets & Réservations', subscriptions: 'Abonnements VIP & Premium', reports: 'Signalements & Litiges', settings: 'Paramètres',
};

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { user, logoutUser, usersAdmin, setUsersAdmin, reports, setReports, trips, darkMode, setDarkMode } = useApp();
  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [confirmation, setConfirmation] = useState(null);
  const [detailDriver, setDetailDriver] = useState(null);
  const [actionReason, setActionReason] = useState('');
  const [toast, setToast] = useState('');
  const [auditEntries, setAuditEntries] = useState([]);

  const pendingDrivers = usersAdmin.filter((item) => ['PENDING', 'COMPLEMENT_REQUESTED'].includes(item.driverStatus));
  const openReports = reports.filter((item) => item.status === 'OPEN' || item.status === 'IN_REVIEW');

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(''), 3000);
  };

  const addAudit = (action, target, reason) => setAuditEntries((current) => [{ id: `audit-${Date.now()}`, action, target, actor: user?.fullName || 'Administrateur', reason: reason || 'Aucune précision', createdAt: new Date() }, ...current]);

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    let active = true;
    const load = async (silent = false) => {
      try {
        const [usersResponse, reportsResponse] = await Promise.all([api.get('/admin/users'), api.get('/admin/reports')]);
        if (!active) return;
        if (Array.isArray(usersResponse.data?.users)) setUsersAdmin(usersResponse.data.users);
        if (Array.isArray(reportsResponse.data?.reports)) setReports(reportsResponse.data.reports.map((item) => ({
          id: item.id,
          reporterName: item.reporter?.fullName || 'Utilisateur',
          reportedName: item.reported?.fullName || 'Utilisateur',
          tripRoute: item.booking?.trip ? `${item.booking.trip.departureCity} → ${item.booking.trip.arrivalCity}` : 'Trajet non renseigné',
          reason: item.reason,
          description: item.description,
          status: item.status,
          createdAt: item.createdAt?.slice(0, 10) || '',
        })));
      } catch (error) {
        if (!silent) showToast(error.response?.data?.message || 'Impossible de charger les données administrateur.');
      }
    };
    load(false);
    const interval = window.setInterval(() => load(true), 5000);
    return () => { active = false; window.clearInterval(interval); };
  }, [user?.role, setUsersAdmin, setReports]);

  const selectTab = (nextTab) => {
    setTab(nextTab);
    setSidebarOpen(false);
  };

  const executeConfirmation = async () => {
    if (!confirmation) return;
    if (!actionReason.trim()) { showToast('Veuillez saisir un motif avant de confirmer.'); return; }
    try {
      if (confirmation.type === 'driver') {
        const target = usersAdmin.find((item) => item.id === confirmation.id);
        const { data } = await api.patch(`/admin/drivers/${confirmation.id}/validate`, { decision: confirmation.value });
        setUsersAdmin((current) => current.map((item) => item.id === confirmation.id ? { ...item, ...data.user } : item));
        addAudit(confirmation.value === 'APPROVED' ? 'Conducteur habilité' : confirmation.value === 'COMPLEMENT_REQUESTED' ? 'Complément demandé' : 'Dossier conducteur rejeté', target?.fullName || confirmation.id, actionReason.trim());
        showToast(confirmation.value === 'APPROVED' ? 'Conducteur habilité avec succès.' : confirmation.value === 'COMPLEMENT_REQUESTED' ? 'Complément demandé au candidat.' : 'Dossier conducteur rejeté.');
      }
      if (confirmation.type === 'account') {
        const target = usersAdmin.find((item) => item.id === confirmation.id);
        const nextStatus = target?.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
        const { data } = await api.patch(`/admin/users/${confirmation.id}/status`, { accountStatus: nextStatus });
        setUsersAdmin((current) => current.map((item) => item.id === confirmation.id ? { ...item, ...data.user } : item));
        addAudit(nextStatus === 'SUSPENDED' ? 'Compte suspendu' : 'Compte réactivé', target?.fullName || confirmation.id, actionReason.trim());
        showToast(nextStatus === 'SUSPENDED' ? 'Compte suspendu.' : 'Compte réactivé.');
      }
      if (confirmation.type === 'report') {
        const target = reports.find((item) => item.id === confirmation.id);
        await api.patch(`/admin/reports/${confirmation.id}`, { status: 'RESOLVED', adminNote: actionReason.trim() });
        setReports((current) => current.map((item) => item.id === confirmation.id ? { ...item, status: 'RESOLVED' } : item));
        addAudit('Litige arbitré', target?.reason || confirmation.id, actionReason.trim());
        showToast('Litige clôturé avec succès.');
      }
      setActionReason('');
      setConfirmation(null);
      setDetailDriver(null);
    } catch (error) {
      showToast(error.response?.data?.message || 'L’action n’a pas pu être enregistrée.');
    }
  };

  const logout = () => {
    logoutUser();
    navigate('/');
  };

  const exportUsers = () => {
    const header = ['Nom', 'E-mail', 'Téléphone', 'Rôle', 'Habilitation', 'Compte actif', 'Offre'];
    const rows = usersAdmin.map((item) => [item.fullName, item.email || '', item.phone || '', item.role, item.driverStatus, item.accountStatus, item.subscriptionTier]);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = 'utilisateurs-babana-go.csv'; link.click(); URL.revokeObjectURL(url);
  };

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return usersAdmin.filter((item) => {
      const matchesSearch = !term || [item.fullName, item.email, item.phone, item.cniNumber, item.licenseNumber].filter(Boolean).some((value) => String(value).toLowerCase().includes(term));
      const matchesRole = roleFilter === 'ALL' || (roleFilter === 'PASSENGER' ? item.role === 'PASSENGER' : item.role === 'DRIVER');
      return matchesSearch && matchesRole;
    });
  }, [usersAdmin, search, roleFilter]);

  const sectionTitle = TITLES[tab];

  return (
    <div className="min-h-screen bg-slate-100/70 font-sans text-on-surface transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      <AdminSidebar tab={tab} onSelect={selectTab} open={sidebarOpen} onClose={() => setSidebarOpen(false)} user={user} pendingCount={pendingDrivers.length} reportCount={openReports.length} onLogout={logout} />
      <main className="lg:ml-[278px]">
        <AdminHeader title={sectionTitle} search={search} onSearch={setSearch} darkMode={darkMode} setDarkMode={setDarkMode} user={user} onOpenMenu={() => setSidebarOpen(true)} pendingCount={pendingDrivers.length} reportCount={openReports.length} onSelect={selectTab} />

        <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
          {tab === 'overview' && <AdminOverview users={usersAdmin} drivers={usersAdmin} reports={reports} trips={trips} onSelect={selectTab} />}

          {tab === 'users' && (
            <section className="space-y-5 animate-fade-in">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="eyebrow">Communauté</p><h1 className="mt-2 font-headline-lg text-slate-dark dark:text-white">Utilisateurs</h1></div><button type="button" onClick={exportUsers} className="btn btn-ghost btn-sm"><span className="material-symbols-outlined text-[18px]">download</span>Exporter</button></div>
              <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-border/70 bg-surface-container-lowest p-2 dark:border-slate-800 dark:bg-slate-900">
                {[['ALL','Tous'],['PASSENGER','Passagers'],['DRIVER','Conducteurs']].map(([value,label]) => <button key={value} type="button" onClick={() => setRoleFilter(value)} className={`min-h-10 rounded-xl px-4 font-label-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${roleFilter === value ? 'bg-primary text-on-primary shadow-md' : 'text-slate-600 hover:bg-primary/5 dark:text-slate-300'}`}>{label}</button>)}
              </div>
              <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead className="bg-surface-container-low text-label-sm uppercase tracking-wide text-on-surface-variant dark:bg-slate-800/60 dark:text-slate-400"><tr><th className="px-5 py-4">Utilisateur</th><th className="px-5 py-4">Rôle</th><th className="px-5 py-4">Habilité</th><th className="px-5 py-4">Actif</th><th className="px-5 py-4">Offre</th><th className="px-5 py-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-border/70 dark:divide-slate-800">{filteredUsers.map((item) => <tr key={item.id} className="text-body-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/5"><td className="px-5 py-4"><p className="font-label-lg text-slate-dark dark:text-white">{item.fullName}</p><p className="font-body-sm text-on-surface-variant dark:text-slate-400">{item.email} • {item.phone}</p></td><td className="px-5 py-4"><span class="badge badge-slate">{item.role === 'DRIVER' ? 'Conducteur' : item.role === 'ADMIN' ? 'Administrateur' : 'Passager'}</span></td><td className="px-5 py-4"><span className={`badge ${item.driverStatus === 'APPROVED' ? 'badge-green' : item.driverStatus === 'PENDING' ? 'badge-yellow' : 'badge-slate'}`}>{item.driverStatus === 'APPROVED' ? 'Habilité' : item.driverStatus === 'PENDING' ? 'Dossier en attente' : 'Non habilité'}</span></td><td className="px-5 py-4"><span className={`badge ${item.accountStatus === 'ACTIVE' ? 'badge-green' : 'badge-red'}`}><span className={`h-1.5 w-1.5 rounded-full ${item.accountStatus === 'ACTIVE' ? 'bg-primary' : 'bg-alert-red'}`} />{item.accountStatus === 'ACTIVE' ? 'Actif' : 'Suspendu'}</span></td><td className="px-5 py-4"><span className={`badge ${item.subscriptionTier === 'VIP' ? 'badge-yellow' : item.subscriptionTier === 'PREMIUM' ? 'badge-slate' : 'badge-slate'}`}>{item.subscriptionTier || 'FREE'}</span></td><td className="px-5 py-4 text-right"><button type="button" onClick={() => setConfirmation({ type: 'account', id: item.id, title: item.accountStatus === 'ACTIVE' ? 'Suspendre ce compte ?' : 'Réactiver ce compte ?', description: item.accountStatus === 'ACTIVE' ? 'Le compte n’aura plus accès aux fonctionnalités.' : 'Le compte retrouvera son accès.', confirmLabel: item.accountStatus === 'ACTIVE' ? 'Suspendre' : 'Réactiver', tone: item.accountStatus === 'ACTIVE' ? 'danger' : 'success' })} className={`rounded-lg px-3 py-2 font-label-md ${item.accountStatus === 'ACTIVE' ? 'text-alert-red hover:bg-alert-red/10' : 'text-primary hover:bg-primary/10 dark:text-primary-fixed'}`}>{item.accountStatus === 'ACTIVE' ? 'Suspendre' : 'Réactiver'}</button></td></tr>)}</tbody></table>{filteredUsers.length === 0 && <div className="py-14 text-center"><span className="material-symbols-outlined text-5xl text-slate-300">person_search</span><p className="mt-2 font-label-lg text-on-surface-variant dark:text-slate-400">Aucun utilisateur trouvé</p></div>}</div></div>
            </section>
          )}

          {tab === 'drivers' && (
            <section className="space-y-5 animate-fade-in"><div><p className="eyebrow">Modération</p><h1 className="mt-2 font-headline-lg text-slate-dark dark:text-white">Dossiers conducteurs</h1><p className="mt-1 font-body-md text-on-surface-variant dark:text-slate-400">Triés du plus ancien au plus récent.</p></div>{pendingDrivers.length === 0 ? <div className="card py-14 text-center"><span className="material-symbols-outlined text-5xl text-primary dark:text-primary-fixed">task_alt</span><h2 className="mt-3 font-headline-sm">Aucun dossier en attente</h2></div> : pendingDrivers.map((item) => <article key={item.id} className="card card-lift p-5"><div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"><div className="flex min-w-0 gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-gradient font-title-md text-on-primary">{getInitials(item.fullName)}</span><div><div class="flex flex-wrap items-center gap-2"><h2 className="font-headline-sm text-slate-dark dark:text-white">{item.fullName}</h2><span className="badge badge-yellow">{item.driverStatus === 'COMPLEMENT_REQUESTED' ? 'Complément demandé' : 'En attente'}</span></div><p className="mt-1 font-body-md text-on-surface-variant dark:text-slate-400">{item.email} • {item.phone}</p></div></div><button type="button" onClick={() => setDetailDriver(item)} className="btn btn-primary btn-sm"><span class="material-symbols-outlined text-[18px]">description</span>Examiner</button></div><div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="panel-soft p-3"><p className="font-label-sm text-on-surface-variant dark:text-slate-400">CNI</p><p className="mt-1 font-label-lg">{item.cniNumber || 'Non renseigné'}</p></div><div className="panel-soft p-3"><p className="font-label-sm text-on-surface-variant dark:text-slate-400">Permis</p><p className="mt-1 font-label-lg">{item.licenseNumber || 'Non renseigné'}</p></div><div className="panel-soft p-3"><p className="font-label-sm text-on-surface-variant dark:text-slate-400">Véhicule & carte grise</p><p className="mt-1 font-label-lg">{item.vehicles?.[0]?.brandModel || item.vehicle || 'Non renseigné'}</p></div></div></article>)}</section>
          )}

          {tab === 'trips' && (
            <section className="space-y-5 animate-fade-in"><div><p className="eyebrow">Mobilité</p><h1 className="mt-2 font-headline-lg text-slate-dark dark:text-white">Trajets & Réservations</h1></div><div className="grid gap-4 sm:grid-cols-3"><article className="card p-5"><p className="font-label-md text-on-surface-variant dark:text-slate-400">Trajets en direct</p><p className="mt-2 font-headline-md text-primary dark:text-primary-fixed">{trips.length}</p></article><article className="card p-5"><p className="font-label-md text-on-surface-variant dark:text-slate-400">Places disponibles</p><p className="mt-2 font-headline-md text-slate-dark dark:text-white">{trips.reduce((total, item) => total + (item.availableSeats || 0), 0)}</p></article><article className="card p-5"><p className="font-label-md text-on-surface-variant dark:text-slate-400">Réservations sur la période</p><p className="mt-2 font-headline-md text-slate-dark dark:text-white">{trips.reduce((total, item) => total + (item.totalSeats - item.availableSeats || 0), 0)}</p></article></div><div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-surface-container-low text-label-sm uppercase tracking-wide text-on-surface-variant dark:bg-slate-800/60 dark:text-slate-400"><tr><th class="px-5 py-4">Trajet</th><th class="px-5 py-4">Conducteur</th><th class="px-5 py-4">Départ</th><th class="px-5 py-4">Places</th><th class="px-5 py-4">Statut</th></tr></thead><tbody className="divide-y divide-slate-border/70 dark:divide-slate-800">{trips.map((item) => <tr key={item.id} className="font-body-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/5"><td className="px-5 py-4"><p className="font-label-lg text-slate-dark dark:text-white">{item.departureCity} → {item.arrivalCity}</p><p className="font-body-sm text-on-surface-variant dark:text-slate-400">{item.distanceLabel || 'Axe urbain / interurbain'}</p></td><td className="px-5 py-4">{item.driver?.fullName}</td><td className="px-5 py-4">{item.departureDate} • {item.departureTime}</td><td className="px-5 py-4"><strong>{item.availableSeats}</strong> / {item.totalSeats}</td><td className="px-5 py-4"><span className="badge badge-green">En direct</span></td></tr>)}</tbody></table></div></div></section>
          )}

          {tab === 'subscriptions' && (
            <section className="space-y-5 animate-fade-in"><div><p class="eyebrow">Monétisation</p><h1 className="mt-2 font-headline-lg text-slate-dark dark:text-white">Abonnements VIP & Premium</h1></div><div className="grid gap-4 sm:grid-cols-3"><div className="card p-5"><p className="font-label-md text-on-surface-variant dark:text-slate-400">Abonnés VIP</p><p className="mt-2 font-headline-md text-slate-dark dark:text-white">{usersAdmin.filter((item) => item.subscriptionTier === 'VIP').length}</p></div><div className="card p-5"><p className="font-label-md text-on-surface-variant dark:text-slate-400">Abonnés Premium</p><p className="mt-2 font-headline-md text-slate-dark dark:text-white">{usersAdmin.filter((item) => item.subscriptionTier === 'PREMIUM').length}</p></div><div className="card p-5"><p className="font-label-md text-on-surface-variant dark:text-slate-400">Renouvellements proches</p><p className="mt-2 font-headline-md text-slate-dark dark:text-white">0</p></div></div><div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead className="bg-surface-container-low text-label-sm uppercase tracking-wide text-on-surface-variant dark:bg-slate-800/60 dark:text-slate-400"><tr><th className="px-5 py-4">Abonné</th><th className="px-5 py-4">Formule</th><th className="px-5 py-4">Renouvellement</th><th className="px-5 py-4">Statut</th></tr></thead><tbody className="divide-y divide-slate-border/70 dark:divide-slate-800">{usersAdmin.filter((item) => item.subscriptionTier === 'VIP' || item.subscriptionTier === 'PREMIUM').map((item) => <tr key={item.id} className="font-body-md transition-all hover:bg-primary/5"><td className="px-5 py-4 font-label-lg">{item.fullName}</td><td className="px-5 py-4"><span className={item.subscriptionTier === 'VIP' ? 'badge badge-yellow' : 'badge badge-slate'}>{item.subscriptionTier}</span></td><td className="px-5 py-4">À confirmer</td><td className="px-5 py-4"><span className="badge badge-green">Actif</span></td></tr>)}</tbody></table>{usersAdmin.every((item) => !['VIP','PREMIUM'].includes(item.subscriptionTier)) && <div className="py-12 text-center font-body-md text-on-surface-variant dark:text-slate-400">Aucun abonnement actif</div>}</div></div></section>
          )}

          {tab === 'reports' && (
            <section className="space-y-5 animate-fade-in"><div><p className="eyebrow">Médiation</p><h1 className="mt-2 font-headline-lg text-slate-dark dark:text-white">Signalements & Litiges</h1></div>{reports.length === 0 ? <div className="card py-14 text-center"><span className="material-symbols-outlined text-5xl text-primary">verified</span><h2 className="mt-3 font-headline-sm">Aucun signalement</h2></div> : reports.map((report) => <article key={report.id} className="card card-lift p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-headline-sm text-slate-dark dark:text-white">#{String(report.id).slice(-6)} • {report.reason}</h2><span className={`badge ${report.status === 'OPEN' || report.status === 'IN_REVIEW' ? 'badge-red' : 'badge-green'}`}>{report.status === 'OPEN' ? 'Ouvert' : report.status === 'IN_REVIEW' ? 'Médiation' : 'Clôturé'}</span></div><p className="mt-2 font-body-md text-on-surface-variant dark:text-slate-400">{report.reporterName} contre {report.reportedName} • {report.tripRoute}</p><p className="mt-3 rounded-xl bg-surface-container-low p-3 font-body-md dark:bg-slate-800">{report.description}</p></div>{report.status !== 'RESOLVED' && <button type="button" onClick={() => setConfirmation({ type: 'report', id: report.id, title: 'Arbitrer ce litige ?', description: 'Ajoutez le motif de médiation avant clôture.', confirmLabel: 'Clôturer', tone: 'success' })} className="btn btn-primary btn-sm"><span class="material-symbols-outlined text-[18px]">gavel</span>Arbitrer</button>}</div></article>)}</section>
          )}

          {tab === 'settings' && (
            <section className="space-y-5 animate-fade-in"><div><p className="eyebrow">Général</p><h1 className="mt-2 font-headline-lg text-slate-dark dark:text-white">Paramètres</h1></div><div className="grid gap-5 md:grid-cols-2"><article className="card p-5"><h2 className="font-headline-sm">Affichage</h2><p class="mt-1 font-body-md text-on-surface-variant dark:text-slate-400">Le thème est synchronisé avec toute l’application.</p><button type="button" onClick={() => setDarkMode(!darkMode)} className="btn btn-ghost mt-5"><span class="material-symbols-outlined">{darkMode ? 'light_mode' : 'dark_mode'}</span>{darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}</button></article><article className="card p-5"><h2 class="font-headline-sm">Sécurité</h2><p className="mt-1 font-body-md text-on-surface-variant dark:text-slate-400">Toutes les décisions sensibles peuvent être motivées et suivies dans l’activité récente.</p><div className="mt-5 space-y-2">{auditEntries.length ? auditEntries.slice(0, 4).map((item) => <div key={item.id} className="rounded-xl bg-surface-container-low p-3 dark:bg-slate-800"><p className="font-label-lg">{item.action}</p><p className="font-body-sm text-on-surface-variant dark:text-slate-400">{item.target} • {item.reason}</p></div>) : <p className="rounded-xl bg-surface-container-low p-4 font-body-md text-on-surface-variant dark:bg-slate-800 dark:text-slate-400">Aucune modification enregistrée.</p>}</div></article></div></section>
          )}
        </div>
      </main>

      {detailDriver && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="modal-panel max-h-[90vh] w-full max-w-4xl overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {detailDriver.avatarUrl ? <img src={detailDriver.avatarUrl} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-gradient font-title-md text-on-primary">{getInitials(detailDriver.fullName)}</span>}
                <div><p className="eyebrow">Examen du dossier</p><h2 className="mt-2 font-headline-sm text-slate-dark dark:text-white">{detailDriver.fullName}</h2><p className="mt-1 text-sm text-slate-500">{detailDriver.email} • {detailDriver.phone}</p></div>
              </div>
              <button type="button" onClick={() => setDetailDriver(null)} className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-surface-container dark:hover:bg-slate-800" aria-label="Fermer"><span className="material-symbols-outlined">close</span></button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="panel-soft p-4"><p className="font-label-sm text-on-surface-variant">CNI</p><p className="mt-1 font-label-lg">{detailDriver.cniNumber || 'Non renseignée'}</p><p className="mt-1 text-xs text-slate-500">Emission : {formatDate(detailDriver.cniIssueDate)}<br />Validité : {formatDate(detailDriver.cniExpiryDate)}</p></div>
              <div className="panel-soft p-4"><p className="font-label-sm text-on-surface-variant">Permis</p><p className="mt-1 font-label-lg">{detailDriver.licenseNumber || 'Non renseigné'}</p><p className="mt-1 text-xs text-slate-500">Emission : {formatDate(detailDriver.licenseIssueDate)}<br />Validité : {formatDate(detailDriver.licenseExpiryDate)}</p></div>
              <div className="panel-soft p-4"><p className="font-label-sm text-on-surface-variant">Statut</p><p className="mt-1 font-label-lg">{detailDriver.driverStatus === 'PENDING' ? 'En attente' : detailDriver.driverStatus}</p><p className="mt-1 text-xs text-slate-500">Mis à jour : {formatDate(detailDriver.driverApplicationUpdatedAt || detailDriver.updatedAt)}</p></div>
              <div className="panel-soft p-4 sm:col-span-2 lg:col-span-3"><p className="font-label-sm text-on-surface-variant">Présentation</p><p className="mt-1 font-body-md">{detailDriver.driverBio || 'Aucune présentation fournie.'}</p></div>
              <div className="panel-soft p-4 sm:col-span-2 lg:col-span-3"><p className="font-label-sm text-on-surface-variant">Véhicule</p><p className="mt-1 font-label-lg">{detailDriver.vehicles?.[0]?.brandModel || detailDriver.vehicle || 'Non renseigné'} • {detailDriver.vehicles?.[0]?.plateNumber || 'Plaque non renseignée'}</p><p className="mt-1 text-sm text-slate-500">{detailDriver.vehicles?.[0]?.color || 'Couleur non renseignée'} • {detailDriver.vehicles?.[0]?.seats || 4} places • {detailDriver.vehicles?.[0]?.hasAC ? 'Climatisation' : 'Sans climatisation'} • {detailDriver.vehicles?.[0]?.hasTrunk ? 'Coffre disponible' : 'Coffre non renseigné'}</p></div>
            </div>

            <section className="mt-5"><h3 className="font-headline-sm text-slate-dark dark:text-white">Pièces justificatives</h3><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[['CNI', detailDriver.cniDocumentUrl], ['Permis', detailDriver.licenseDocumentUrl], ['Carte grise', detailDriver.vehicles?.[0]?.registrationDocumentUrl], ['Assurance', detailDriver.vehicles?.[0]?.insuranceDocumentUrl], ['Contrôle technique', detailDriver.vehicles?.[0]?.technicalInspectionUrl]].map(([label, url]) => {
                const resolvedUrl = resolveUploadUrl(url);
                return <div key={label} className="rounded-xl border border-slate-border p-4 dark:border-slate-700"><p className="font-label-lg">{label}</p>{resolvedUrl ? <a href={resolvedUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary dark:text-primary-fixed"><span className="material-symbols-outlined text-[18px]">open_in_new</span>Consulter / agrandir</a> : <p className="mt-2 text-xs text-slate-500">Document non fourni</p>}</div>;
              })}
            </div></section>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setConfirmation({ type:'driver', id:detailDriver.id, value:'REJECTED', title:'Rejeter ce dossier ?', description:'Le compte restera passager et la demande sera refusée.', confirmLabel:'Rejeter', tone:'danger' })} className="btn btn-danger"><span className="material-symbols-outlined">close</span>Rejeter</button>
              <button type="button" onClick={() => setConfirmation({ type:'driver', id:detailDriver.id, value:'APPROVED', title:'Valider ce conducteur ?', description:'L’administrateur vérifie les pièces, le permis, la carte grise et le véhicule.', confirmLabel:'Valider', tone:'success' })} className="btn btn-primary"><span className="material-symbols-outlined">task_alt</span>Valider</button>
              <button type="button" onClick={() => setConfirmation({ type:'driver', id:detailDriver.id, value:'COMPLEMENT_REQUESTED', title:'Demander un complément ?', description:'Précisez les pièces ou informations encore nécessaires.', confirmLabel:'Demander', tone:'warning' })} className="btn btn-yellow"><span className="material-symbols-outlined">add_circle</span>Demander un complément</button>
            </div>
          </div>
        </div>
      )}

      {confirmation && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true"><div className="modal-panel"><span className={`flex h-12 w-12 items-center justify-center rounded-full ${confirmation.tone === 'danger' ? 'bg-alert-red/10 text-alert-red' : 'bg-primary-fixed/60 text-primary dark:bg-primary/25 dark:text-primary-fixed'}`}><span class="material-symbols-outlined">{confirmation.tone === 'danger' ? 'warning' : 'task_alt'}</span></span><h2 className="mt-4 font-headline-sm text-slate-dark dark:text-white">{confirmation.title}</h2><p className="mt-2 font-body-md text-on-surface-variant dark:text-slate-400">{confirmation.description}</p><label htmlFor="actionReason" className="label mt-5">Motif de la décision</label><textarea id="actionReason" value={actionReason} onChange={(event) => setActionReason(event.target.value)} rows={3} className="field resize-none" placeholder="Décrivez brièvement la raison…" /><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => { setActionReason(''); setConfirmation(null); }} className="btn btn-ghost btn-sm">Annuler</button><button type="button" onClick={executeConfirmation} className={`btn btn-sm ${confirmation.tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}>{confirmation.confirmLabel}</button></div></div></div>
      )}

      {toast && <div className="fixed inset-x-4 bottom-4 z-[90] mx-auto max-w-md animate-slide-down"><div className="rounded-xl border border-slate-border bg-surface-container-lowest px-4 py-3 shadow-xl dark:border-slate-700 dark:bg-slate-900"><p className="text-center font-label-lg text-slate-dark dark:text-white">{toast}</p></div></div>}
    </div>
  );
}
