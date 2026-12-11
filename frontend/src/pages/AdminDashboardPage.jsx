import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import api from '../services/api';

const STATUS_LABELS = {
  ACTIVE: 'Actif',
  SUSPENDED: 'Suspendu',
  PENDING: 'En attente',
  APPROVED: 'Validé',
  REJECTED: 'Refusé',
};

export default function AdminDashboardPage() {
  const { user, usersAdmin, setUsersAdmin, reports, setReports, trips, darkMode, setDarkMode } = useApp();
  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [confirmation, setConfirmation] = useState(null);
  const [toast, setToast] = useState('');
  const [actionReason, setActionReason] = useState('');
  const [detailItem, setDetailItem] = useState(null);
  const [auditEntries, setAuditEntries] = useState([
    { id: 'audit-1', action: 'Compte suspendu', target: 'Marc K.', actor: 'Administrateur', reason: 'Suspicion d’activité frauduleuse', createdAt: '08 déc. 2026 • 09:42' },
    { id: 'audit-2', action: 'Conducteur validé', target: 'Jean-Pierre T.', actor: 'Administrateur', reason: 'Documents vérifiés', createdAt: '07 déc. 2026 • 16:18' },
    { id: 'audit-3', action: 'Signalement clôturé', target: 'Litige #rep-101', actor: 'Administrateur', reason: 'Information insuffisante', createdAt: '06 déc. 2026 • 11:05' },
  ]);
  const [newDriverApplications, setNewDriverApplications] = useState(0);

  const knownPendingIds = useRef(null);

  const pendingDrivers = usersAdmin.filter((u) => u.driverStatus === 'PENDING');
  const openReports = reports.filter((r) => r.status === 'OPEN');
  const activeUsers = usersAdmin.filter((u) => u.accountStatus === 'ACTIVE').length;
  const approvedDrivers = usersAdmin.filter((u) => u.driverStatus === 'APPROVED').length;

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return usersAdmin.filter((item) => {
      const matchesSearch = !term || [item.fullName, item.email, item.phone]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term));
      const matchesRole = roleFilter === 'ALL' || item.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [usersAdmin, search, roleFilter]);

  const showToast = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3000);
  };

  const addAuditEntry = (action, target, reason) => {
    setAuditEntries((current) => [{
      id: `audit-${Date.now()}`,
      action,
      target,
      actor: user?.fullName || 'Administrateur',
      reason: reason || 'Aucun motif complémentaire',
      createdAt: new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date()),
    }, ...current]);
  };

  const handleValidateDriver = async (userId, decision, reason) => {
    const target = usersAdmin.find((item) => item.id === userId);
    try {
      const { data } = await api.patch(`/admin/drivers/${userId}/validate`, { decision });
      const updatedUser = data.user;
      setUsersAdmin((prev) => prev.map((item) => item.id === userId
        ? { ...item, ...updatedUser, role: updatedUser.role, driverStatus: updatedUser.driverStatus }
        : item));
      showToast(decision === 'APPROVED' ? 'Conducteur validé et rôle permanent attribué.' : 'Demande conducteur refusée.');
      addAuditEntry(decision === 'APPROVED' ? 'Conducteur validé' : 'Demande conducteur refusée', target?.fullName || updatedUser.fullName || userId, reason);
    } catch (error) {
      showToast(error.response?.data?.message || 'Échec de la validation du conducteur.');
      throw error;
    }
  };

  const handleToggleSuspend = async (userId, reason) => {
    const target = usersAdmin.find((item) => item.id === userId);
    const nextStatus = target?.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const { data } = await api.patch(`/admin/users/${userId}/status`, { accountStatus: nextStatus });
      setUsersAdmin((prev) => prev.map((item) => item.id === userId
        ? { ...item, ...data.user, accountStatus: data.user.accountStatus }
        : item));
      showToast(nextStatus === 'SUSPENDED' ? 'Compte suspendu.' : 'Compte réactivé.');
      addAuditEntry(nextStatus === 'SUSPENDED' ? 'Compte suspendu' : 'Compte réactivé', target?.fullName || data.user.fullName || userId, reason);
    } catch (error) {
      showToast(error.response?.data?.message || 'Échec de la modification du compte.');
      throw error;
    }
  };

  const handleResolveReport = async (reportId, status, reason) => {
    const target = reports.find((item) => item.id === reportId);
    try {
      await api.patch(`/admin/reports/${reportId}`, { status, adminNote: reason });
      setReports((prev) => prev.map((item) => item.id === reportId ? { ...item, status } : item));
      showToast('Signalement clôturé avec succès.');
      addAuditEntry('Signalement clôturé', target?.reason || reportId, reason);
    } catch (error) {
      showToast(error.response?.data?.message || 'Échec de la clôture du signalement.');
      throw error;
    }
  };

  const executeConfirmation = async () => {
    if (!confirmation) return;
    if (!actionReason.trim()) {
      showToast('Veuillez saisir un motif avant de confirmer.');
      return;
    }
    try {
      if (confirmation.type === 'driver') await handleValidateDriver(confirmation.id, confirmation.value, actionReason.trim());
      if (confirmation.type === 'account') await handleToggleSuspend(confirmation.id, actionReason.trim());
      if (confirmation.type === 'report') await handleResolveReport(confirmation.id, 'RESOLVED', actionReason.trim());
      setActionReason('');
      setConfirmation(null);
    } catch {
      // Le message d’erreur est déjà affiché par l’action concernée.
    }
  };

  const exportUsers = () => {
    const header = ['Nom', 'E-mail', 'Téléphone', 'Rôle', 'Offre', 'Statut'];
    const rows = filteredUsers.map((item) => [
      item.fullName,
      item.email || '',
      item.phone || '',
      item.role,
      item.subscriptionTier,
      item.accountStatus,
    ]);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'utilisateurs-babana-go.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const navigation = [
    { id: 'overview', label: 'Vue d’ensemble', icon: 'dashboard' },
    { id: 'drivers', label: 'Conducteurs', icon: 'verified_user', count: pendingDrivers.length },
    { id: 'users', label: 'Utilisateurs', icon: 'group' },
    { id: 'reports', label: 'Signalements', icon: 'report', count: openReports.length },
    { id: 'audit', label: 'Journal d’audit', icon: 'history' },
  ];

  const kpis = [
    { label: 'Utilisateurs actifs', value: activeUsers, note: '+12 % ce mois', icon: 'group', tone: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300' },
    { label: 'Conducteurs validés', value: approvedDrivers, note: '+3 cette semaine', icon: 'verified', tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' },
    { label: 'Trajets disponibles', value: trips.length, note: 'Mise à jour en direct', icon: 'route', tone: 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300' },
    { label: 'Litiges ouverts', value: openReports.length, note: openReports.length ? 'Action requise' : 'Tout est traité', icon: 'priority_high', tone: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' },
  ];

  const selectTab = (nextTab) => {
    setTab(nextTab);
    setSidebarOpen(false);
  };

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;

    const loadAdminData = async (notifyNewApplications = true) => {
      try {
        const [usersResponse, reportsResponse] = await Promise.all([
          api.get('/admin/users'),
          api.get('/admin/reports'),
        ]);

        if (Array.isArray(usersResponse.data?.users)) {
          const users = usersResponse.data.users;
          const pendingIds = users
            .filter((item) => item.driverStatus === 'PENDING')
            .map((item) => item.id);

          if (knownPendingIds.current === null) {
            knownPendingIds.current = new Set(pendingIds);
          } else {
            const newlyAdded = pendingIds.filter((id) => !knownPendingIds.current.has(id));
            if (notifyNewApplications && newlyAdded.length > 0) {
              setNewDriverApplications((count) => count + newlyAdded.length);
              showToast(`${newlyAdded.length} nouvelle${newlyAdded.length > 1 ? 's' : ''} demande${newlyAdded.length > 1 ? 's' : ''} conducteur reçue${newlyAdded.length > 1 ? 's' : ''}.`);
            }
            knownPendingIds.current = new Set(pendingIds);
          }

          setUsersAdmin(users);
        }

        if (Array.isArray(reportsResponse.data?.reports)) {
          setReports(reportsResponse.data.reports.map((report) => ({
            id: report.id,
            reporterName: report.reporter?.fullName || 'Utilisateur',
            reportedName: report.reported?.fullName || 'Utilisateur',
            tripRoute: report.booking?.trip
              ? `${report.booking.trip.departureCity} → ${report.booking.trip.arrivalCity}`
              : 'Trajet non renseigné',
            reason: report.reason,
            description: report.description,
            status: report.status,
            createdAt: report.createdAt?.slice(0, 10) || '',
          })));
        }
      } catch (error) {
        if (notifyNewApplications) {
          showToast(error.response?.data?.message || 'Impossible de charger les données administrateur.');
        }
      }
    };

    loadAdminData(false);
    const intervalId = window.setInterval(() => loadAdminData(true), 5000);
    return () => window.clearInterval(intervalId);
  }, [user?.role, setUsersAdmin, setReports]);

  const fetchPendingDrivers = async () => {
    if (tab !== 'drivers') return;
    try {
      const { data } = await api.get('/admin/drivers/pending');
      setUsersAdmin((prev) => prev.map((item) => data.drivers.find((d) => d.id === item.id) ? { ...item, ...data.drivers.find((d) => d.id === item.id) } : item));
    } catch (error) {
      if (error.response?.status !== 404) showToast(error.response?.data?.message || 'Erreur lors de la récupération des nouvelles demandes.');
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      fetchPendingDrivers();
    }, 5000);
    return () => clearInterval(interval);
  }, [tab]);

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {sidebarOpen && (
        <button type="button" aria-label="Fermer le menu" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" />
      )}

      <aside className={`fixed bottom-0 left-0 top-0 z-50 flex w-[260px] flex-col border-r border-slate-200 bg-white px-4 py-5 shadow-xl transition-transform dark:border-slate-800 dark:bg-slate-900 lg:z-30 lg:shadow-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="mb-6 flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#064e3b] text-white"><span className="material-symbols-outlined">admin_panel_settings</span></span>
          <div>
            <p className="text-sm font-bold">Babana Go</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Administration</p>
          </div>
        </div>

        <nav className="space-y-1" aria-label="Navigation administration">
          {navigation.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${tab === item.id ? 'bg-[#064e3b] text-white shadow-md' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              <span className="flex-1">{item.label}</span>
              {item.count > 0 && <span className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] ${tab === item.id ? 'bg-white/20' : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'}`}>{item.count}</span>}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#064e3b] text-sm font-bold text-white">{user?.fullName?.[0] || 'A'}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{user?.fullName || 'Administrateur'}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Accès administrateur</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="lg:ml-[260px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <button type="button" onClick={() => setSidebarOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 lg:hidden dark:border-slate-700" aria-label="Ouvrir le menu">
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div className="hidden flex-1 md:block">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Centre de gestion</p>
            <p className="text-sm font-bold text-slate-800 dark:text-white">{navigation.find((item) => item.id === tab)?.label}</p>
          </div>
          <div className="relative flex-1 md:max-w-sm">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">search</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher..." className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/10 dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800" role="group" aria-label="Mode d’affichage">
            <button type="button" onClick={() => setDarkMode(false)} className={`flex h-8 w-8 items-center justify-center rounded-md ${!darkMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`} title="Mode clair" aria-label="Activer le mode clair"><span className="material-symbols-outlined text-[18px]">light_mode</span></button>
            <button type="button" onClick={() => setDarkMode(true)} className={`flex h-8 w-8 items-center justify-center rounded-md ${darkMode ? 'bg-slate-700 text-vip-yellow shadow-sm' : 'text-slate-400'}`} title="Mode sombre" aria-label="Activer le mode sombre"><span className="material-symbols-outlined text-[18px]">dark_mode</span></button>
          </div>
          <button type="button" onClick={() => { setNotificationsOpen((prev) => !prev); setNewDriverApplications(0); }} className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300" aria-label="Notifications">
            <span className="material-symbols-outlined">notifications</span>
            {(pendingDrivers.length + openReports.length + newDriverApplications) > 0 && (
              <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white dark:border-slate-900">
                {pendingDrivers.length + openReports.length + newDriverApplications}
              </span>
            )}
          </button>
          {notificationsOpen && (
            <div className="absolute right-3 top-[58px] z-50 w-[calc(100vw-24px)] max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:right-6">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <div><p className="font-bold">Centre de notifications</p><p className="text-xs text-slate-500 dark:text-slate-400">Alertes et modifications récentes</p></div>
                <button type="button" onClick={() => setNotificationsOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Fermer les notifications"><span className="material-symbols-outlined text-[19px]">close</span></button>
              </div>

              <div className="max-h-[520px] overflow-y-auto">
                <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">À traiter</p>
                  {pendingDrivers.length === 0 && openReports.length === 0 ? (
                    <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-3 py-3 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"><span className="material-symbols-outlined text-[20px]">task_alt</span>Aucune action urgente</div>
                  ) : (
                    <div className="space-y-2">
                      {pendingDrivers.map((driver) => (
                        <button key={driver.id} type="button" onClick={() => { setNotificationsOpen(false); setTab('drivers'); }} className="flex w-full items-center gap-3 rounded-xl bg-amber-50 px-3 py-3 text-left hover:bg-amber-100 dark:bg-amber-950/20 dark:hover:bg-amber-950/40"><span className="material-symbols-outlined text-amber-700 dark:text-amber-300">badge</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm">Demande conducteur</strong><small className="text-xs text-slate-500 dark:text-slate-400">{driver.fullName} • En attente</small></span><span className="material-symbols-outlined text-slate-400">chevron_right</span></button>
                      ))}
                      {openReports.map((report) => (
                        <button key={report.id} type="button" onClick={() => { setNotificationsOpen(false); setTab('reports'); }} className="flex w-full items-center gap-3 rounded-xl bg-red-50 px-3 py-3 text-left hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40"><span className="material-symbols-outlined text-red-700 dark:text-red-300">gavel</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm">Nouveau litige</strong><small className="text-xs text-slate-500 dark:text-slate-400">{report.reason}</small></span><span className="material-symbols-outlined text-slate-400">chevron_right</span></button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="px-4 py-3">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Modifications récentes</p>
                  {auditEntries.length === 0 ? (
                    <p className="py-4 text-center text-sm text-slate-500">Aucune modification enregistrée</p>
                  ) : (
                    <div className="space-y-1">
                      {auditEntries.slice(0, 5).map((entry) => (
                        <button key={entry.id} type="button" onClick={() => { setNotificationsOpen(false); setTab('audit'); }} className="flex w-full gap-3 rounded-xl px-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><span className="material-symbols-outlined text-[18px]">history</span></span>
                          <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{entry.action}</strong><small className="block truncate text-xs text-slate-500 dark:text-slate-400">{entry.target} • {entry.reason}</small><time className="mt-1 block text-[11px] text-slate-400">{entry.createdAt}</time></span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <button type="button" onClick={() => { setNotificationsOpen(false); setTab('audit'); }} className="w-full border-t border-slate-100 px-4 py-3 text-sm font-bold text-[#064e3b] hover:bg-slate-50 dark:border-slate-800 dark:text-primary-fixed dark:hover:bg-slate-800">Voir tout le journal d’audit</button>
            </div>
          )}
        </header>

        <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#064e3b] dark:text-primary-fixed">Back-office Babana Go</p>
                  <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Bonjour, {user?.fullName?.split(' ')[0] || 'Administrateur'}</h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Voici l’activité de votre plateforme aujourd’hui.</p>
                </div>
                <button type="button" onClick={() => exportUsers()} className="flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"><span className="material-symbols-outlined text-[18px]">download</span>Exporter</button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {kpis.map((kpi) => (
                  <article key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-start justify-between">
                      <div><p className="text-sm font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p><p className="mt-2 text-3xl font-bold tabular-nums">{kpi.value}</p></div>
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.tone}`}><span className="material-symbols-outlined">{kpi.icon}</span></span>
                    </div>
                    <p className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">{kpi.note}</p>
                  </article>
                ))}
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between"><div><h2 className="font-bold">Activité de la plateforme</h2><p className="mt-1 text-xs text-slate-500">Derniers 7 jours</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">En croissance</span></div>
                  <div className="mt-6 flex h-52 items-end gap-3 border-b border-slate-200 px-2 dark:border-slate-700">
                    {[42, 58, 49, 72, 64, 86, 76].map((height, index) => (
                      <div key={index} className="flex h-full flex-1 items-end justify-center"><div className="w-full max-w-10 rounded-t-lg bg-[#064e3b] opacity-90 transition hover:opacity-100" style={{ height: `${height}%` }} title={`${height} activités`} /></div>
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-7 text-center text-xs font-medium text-slate-400"><span>Lun</span><span>Mar</span><span>Mer</span><span>Jeu</span><span>Ven</span><span>Sam</span><span>Dim</span></div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="font-bold">Actions prioritaires</h2>
                  <div className="mt-4 space-y-3">
                    <button type="button" onClick={() => selectTab('drivers')} className="flex w-full items-center gap-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-left hover:border-amber-300 dark:border-amber-900/50 dark:bg-amber-950/20"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300"><span className="material-symbols-outlined">badge</span></span><span className="flex-1"><strong className="block text-sm">{pendingDrivers.length} demande(s) conducteur</strong><small className="text-xs text-slate-500">À vérifier rapidement</small></span><span className="material-symbols-outlined text-slate-400">chevron_right</span></button>
                    <button type="button" onClick={() => selectTab('reports')} className="flex w-full items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-3 text-left hover:border-red-300 dark:border-red-900/50 dark:bg-red-950/20"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"><span className="material-symbols-outlined">gavel</span></span><span className="flex-1"><strong className="block text-sm">{openReports.length} litige(s) ouvert(s)</strong><small className="text-xs text-slate-500">Nécessite une décision</small></span><span className="material-symbols-outlined text-slate-400">chevron_right</span></button>
                  </div>
                </section>
              </div>
            </div>
          )}

          {tab === 'drivers' && (
            <section className="space-y-5">
              <div><p className="text-sm font-semibold text-[#064e3b] dark:text-primary-fixed">Modération</p><h1 className="mt-1 text-2xl font-bold">Demandes conducteurs</h1></div>
              {pendingDrivers.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900"><span className="material-symbols-outlined text-5xl text-emerald-600">task_alt</span><h2 className="mt-3 font-bold">Aucune demande en attente</h2><p className="mt-1 text-sm text-slate-500">Toutes les demandes ont été traitées.</p></div>
              ) : pendingDrivers.map((driver) => (
                <article key={driver.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#064e3b] text-lg font-bold text-white">{driver.fullName?.[0] || 'C'}</span>
                      <div><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{driver.fullName}</h2><span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">En attente</span></div><p className="mt-1 text-sm text-slate-500">{driver.email} • {driver.phone}</p></div>
                    </div>
                    <div className="flex gap-2"><button type="button" onClick={() => setConfirmation({ type: 'driver', id: driver.id, value: 'REJECTED', title: 'Refuser cette demande ?', description: 'Le dossier restera accessible comme compte passager.', confirmLabel: 'Refuser', tone: 'danger' })} className="h-10 rounded-lg border border-red-200 px-4 text-sm font-bold text-red-700 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30">Refuser</button><button type="button" onClick={() => setConfirmation({ type: 'driver', id: driver.id, value: 'APPROVED', title: 'Valider ce conducteur ?', description: 'Le compte recevra les droits conducteur.', confirmLabel: 'Valider', tone: 'success' })} className="h-10 rounded-lg bg-[#064e3b] px-4 text-sm font-bold text-white hover:bg-[#053b2d]">Valider</button></div>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">CNI</p><p className="mt-1 text-sm font-bold">{driver.cniNumber || 'Non renseigné'}</p></div><div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">Permis</p><p className="mt-1 text-sm font-bold">{driver.licenseNumber || 'Non renseigné'}</p></div><div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">Véhicule</p><p className="mt-1 text-sm font-bold">{driver.vehicle || 'Non renseigné'}</p></div></div>
                </article>
              ))}
            </section>
          )}

          {tab === 'users' && (
            <section className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-semibold text-[#064e3b] dark:text-primary-fixed">Communauté</p><h1 className="mt-1 text-2xl font-bold">Gestion des utilisateurs</h1></div><div className="flex gap-2"><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"><option value="ALL">Tous les rôles</option><option value="PASSENGER">Passagers</option><option value="DRIVER">Conducteurs</option><option value="ADMIN">Administrateurs</option></select><button type="button" onClick={exportUsers} className="flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold dark:border-slate-700 dark:bg-slate-900"><span className="material-symbols-outlined text-[18px]">download</span><span className="hidden sm:inline">Exporter</span></button></div></div>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/60"><tr><th className="px-5 py-4">Utilisateur</th><th className="px-5 py-4">Rôle</th><th className="px-5 py-4">Offre</th><th className="px-5 py-4">Statut</th><th className="px-5 py-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{filteredUsers.map((item) => (<tr key={item.id} className="text-sm hover:bg-slate-50/70 dark:hover:bg-slate-800/50"><td className="px-5 py-4"><button type="button" onClick={() => setDetailItem(item)} className="text-left"><p className="font-bold hover:text-[#064e3b] dark:hover:text-primary-fixed">{item.fullName}</p><p className="mt-0.5 text-xs text-slate-500">{item.email} • {item.phone}</p></button></td><td className="px-5 py-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold dark:bg-slate-800">{item.role}</span></td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.subscriptionTier === 'VIP' ? 'bg-vip-yellow text-slate-900' : item.subscriptionTier === 'PREMIUM' ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{item.subscriptionTier}</span></td><td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${item.accountStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'}`}><span className={`h-1.5 w-1.5 rounded-full ${item.accountStatus === 'ACTIVE' ? 'bg-emerald-500' : 'bg-red-500'}`} />{STATUS_LABELS[item.accountStatus] || item.accountStatus}</span></td><td className="px-5 py-4 text-right"><button type="button" onClick={() => setConfirmation({ type: 'account', id: item.id, title: item.accountStatus === 'ACTIVE' ? 'Suspendre ce compte ?' : 'Réactiver ce compte ?', description: item.accountStatus === 'ACTIVE' ? 'Cet utilisateur ne pourra plus accéder aux fonctionnalités.' : 'Cet utilisateur retrouvera l’accès à son compte.', confirmLabel: item.accountStatus === 'ACTIVE' ? 'Suspendre' : 'Réactiver', tone: item.accountStatus === 'ACTIVE' ? 'danger' : 'success' })} className={`rounded-lg px-3 py-2 text-xs font-bold ${item.accountStatus === 'ACTIVE' ? 'text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30' : 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/30'}`}>{item.accountStatus === 'ACTIVE' ? 'Suspendre' : 'Réactiver'}</button></td></tr>))}</tbody></table></div>
                {filteredUsers.length === 0 && <div className="py-12 text-center"><span className="material-symbols-outlined text-4xl text-slate-300">person_search</span><p className="mt-2 text-sm font-semibold text-slate-500">Aucun utilisateur trouvé</p></div>}
              </div>
            </section>
          )}

          {tab === 'reports' && (
            <section className="space-y-5">
              <div><p className="text-sm font-semibold text-[#064e3b] dark:text-primary-fixed">Modération</p><h1 className="mt-1 text-2xl font-bold">Signalements et litiges</h1></div>
              {reports.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center dark:border-slate-800 dark:bg-slate-900"><span className="material-symbols-outlined text-5xl text-emerald-600">verified</span><h2 className="mt-3 font-bold">Aucun signalement</h2></div> : reports.map((report) => (
                <article key={report.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{report.reason}</h2><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${report.status === 'OPEN' ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'}`}>{report.status === 'OPEN' ? 'Ouvert' : 'Clôturé'}</span></div><p className="mt-2 text-sm text-slate-500">Par {report.reporterName} contre <strong className="text-slate-700 dark:text-slate-200">{report.reportedName}</strong> • {report.tripRoute} • {report.createdAt}</p><p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">{report.description}</p></div>{report.status === 'OPEN' && <button type="button" onClick={() => setConfirmation({ type: 'report', id: report.id, title: 'Clôturer ce litige ?', description: 'Le signalement sera marqué comme résolu.', confirmLabel: 'Clôturer', tone: 'success' })} className="h-10 shrink-0 rounded-lg bg-[#064e3b] px-4 text-sm font-bold text-white">Clôturer</button>}</div>
                </article>
              ))}
            </section>
          )}

          {tab === 'audit' && (
            <section className="space-y-5">
              <div>
                <p className="text-sm font-semibold text-[#064e3b] dark:text-primary-fixed">Traçabilité</p>
                <h1 className="mt-1 text-2xl font-bold">Journal d’audit</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Historique des décisions sensibles effectuées dans l’administration.</p>
              </div>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                {auditEntries.map((entry) => (
                  <article key={entry.id} className="flex gap-4 border-b border-slate-100 px-5 py-4 last:border-b-0 dark:border-slate-800">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><span className="material-symbols-outlined text-[20px]">fact_check</span></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><p className="font-bold">{entry.action}</p><time className="text-xs text-slate-400">{entry.createdAt}</time></div>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300"><strong>{entry.target}</strong> • {entry.actor}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Motif : {entry.reason}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      {confirmation && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <span className={`flex h-12 w-12 items-center justify-center rounded-full ${confirmation.tone === 'danger' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}><span className="material-symbols-outlined">{confirmation.tone === 'danger' ? 'warning' : 'verified'}</span></span>
            <h2 className="mt-4 text-xl font-bold">{confirmation.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{confirmation.description}</p>
            <label htmlFor="admin-action-reason" className="mt-5 block text-sm font-bold">Motif de la décision</label>
            <textarea id="admin-action-reason" value={actionReason} onChange={(event) => setActionReason(event.target.value)} rows={3} placeholder="Décrivez brièvement la raison…" className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/10 dark:border-slate-700 dark:bg-slate-800" />
            <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => { setActionReason(''); setConfirmation(null); }} className="h-11 rounded-lg border border-slate-200 px-4 text-sm font-bold dark:border-slate-700">Annuler</button><button type="button" onClick={executeConfirmation} className={`h-11 rounded-lg px-4 text-sm font-bold text-white ${confirmation.tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>{confirmation.confirmLabel}</button></div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed inset-x-4 bottom-4 z-50">
          <div className="rounded-lg bg-white px-4 py-3 text-sm shadow-md ring-1 ring-slate-900/5 dark:bg-slate-800 dark:ring-slate-700">
            <p className="text-center font-medium text-slate-900 dark:text-slate-100">{toast}</p>
          </div>
        </div>
      )}
    </div>
  );
}
