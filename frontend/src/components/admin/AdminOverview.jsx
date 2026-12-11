import { useMemo, useState } from 'react';

const PERIOD_DATA = {
  Jour: { labels: ['6h', '9h', '12h', '15h', '18h', '21h'], values: [18, 32, 46, 38, 68, 54] },
  Semaine: { labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], values: [42, 58, 49, 72, 64, 86, 76] },
  Mois: { labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'], values: [48, 62, 55, 82] },
};

export default function AdminOverview({ users, drivers, reports, trips, onSelect }) {
  const [period, setPeriod] = useState('Semaine');
  const pending = drivers.filter((item) => item.driverStatus === 'PENDING');
  const openReports = reports.filter((item) => item.status === 'OPEN' || item.status === 'IN_REVIEW');
  const activeUsers = users.filter((item) => item.accountStatus === 'ACTIVE').length;
  const chart = PERIOD_DATA[period];
  const approved = drivers.filter((item) => item.driverStatus === 'APPROVED').length;

  const kpis = useMemo(() => {
    const factor = period === 'Jour' ? 1 : period === 'Semaine' ? 7 : 30;
    return [
      { label: 'Utilisateurs actifs', value: activeUsers, note: `${period.toLower ? period : period} • comptes actifs`, icon: 'group', trend: '+12 %' },
      { label: 'Conducteurs habilités', value: approved, note: 'Pièces validées / autorisés', icon: 'verified', trend: '+3' },
      { label: 'Trajets actifs', value: trips.length, note: 'En direct • départs actuellement programmés', icon: 'route', trend: 'Direct' },
      { label: 'Volume de trajets', value: trips.length * factor, note: `Sur la période • ${period.toLowerCase()}`, icon: 'calendar_month', trend: '+18 %' },
    ];
  }, [activeUsers, approved, trips.length, period]);

  const urgentItems = [
    ...pending.map((item) => ({ id: item.id, kind: 'Dossier conducteur', title: item.fullName, meta: 'Pièces à vérifier', action: 'drivers', tone: 'yellow' })),
    ...openReports.map((item) => ({ id: item.id, kind: 'Litige urgent', title: item.reason || 'Signalement', meta: item.tripRoute || 'Axe non renseigné', action: 'reports', tone: 'red' })),
  ].slice(0, 5);

  const oldestReports = [...openReports].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).slice(0, 3);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Back-office Babana Go</p>
          <h1 className="mt-2 font-headline-lg text-slate-dark dark:text-white">Vue d’ensemble</h1>
          <p className="mt-1 font-body-md text-on-surface-variant dark:text-slate-400">Activité opérationnelle de la plateforme.</p>
        </div>
        <div className="flex rounded-xl border border-slate-border bg-surface-container-lowest p-1 dark:border-slate-700 dark:bg-slate-900" role="group" aria-label="Période">
          {Object.keys(PERIOD_DATA).map((item) => (
            <button key={item} type="button" onClick={() => setPeriod(item)} className={`min-h-9 rounded-lg px-4 font-label-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${period === item ? 'bg-primary text-on-primary shadow-md' : 'text-slate-600 hover:bg-primary/5 dark:text-slate-300 dark:hover:bg-slate-800'}`}>{item}</button>
          ))}
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-border/70 px-5 py-4 dark:border-slate-800">
          <div><h2 className="font-headline-sm text-slate-dark dark:text-white">À traiter aujourd’hui</h2><p className="font-body-sm text-on-surface-variant dark:text-slate-400">Dossiers conducteurs et litiges prioritaires</p></div>
          <span className="badge badge-red"><span className="h-1.5 w-1.5 rounded-full bg-alert-red" />{urgentItems.length} priorités</span>
        </div>
        {urgentItems.length ? (
          <div className="grid divide-y divide-slate-border/70 dark:divide-slate-800 md:grid-cols-2 md:divide-x md:divide-y-0">
            {urgentItems.slice(0, 4).map((item) => (
              <button key={`${item.action}-${item.id}`} type="button" onClick={() => onSelect(item.action)} className="flex items-center gap-3 px-5 py-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.tone === 'red' ? 'bg-alert-red/10 text-alert-red' : 'bg-vip-yellow/30 text-amber-700 dark:text-vip-yellow'}`}><span className="material-symbols-outlined">{item.tone === 'red' ? 'gavel' : 'assignment'}</span></span>
                <span className="min-w-0 flex-1"><small className="font-label-sm text-on-surface-variant dark:text-slate-400">{item.kind}</small><strong className="block truncate font-label-lg text-slate-dark dark:text-white">{item.title}</strong><span className="font-body-sm text-on-surface-variant dark:text-slate-400">{item.meta}</span></span>
                <span className="material-symbols-outlined text-slate-400">chevron_right</span>
              </button>
            ))}
          </div>
        ) : <div className="flex items-center gap-3 px-5 py-5 font-label-lg text-primary dark:text-primary-fixed"><span className="material-symbols-outlined">task_alt</span>Aucune priorité immédiate</div>}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <article key={kpi.label} className="card card-lift p-5">
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-label-md text-on-surface-variant dark:text-slate-400">{kpi.label}</p><p className="mt-2 font-headline-md tabular-nums text-slate-dark dark:text-white">{kpi.value}</p></div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-fixed/60 text-primary dark:bg-primary/25 dark:text-primary-fixed"><span className="material-symbols-outlined">{kpi.icon}</span></span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2"><p className="font-body-sm text-on-surface-variant dark:text-slate-400">{kpi.note}</p><span className="badge badge-green whitespace-nowrap">{kpi.trend}</span></div>
          </article>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_0.75fr]">
        <section className="card p-5">
          <div className="flex items-start justify-between"><div><h2 className="font-headline-sm text-slate-dark dark:text-white">Évolution des trajets</h2><p className="mt-1 font-body-sm text-on-surface-variant dark:text-slate-400">Volume enregistré sur la période • {period}</p></div><span className="badge badge-green">En croissance</span></div>
          <div className="mt-6 flex h-52 items-end gap-2 border-b border-slate-border px-1 dark:border-slate-700 sm:gap-4">
            {chart.values.map((value, index) => <div key={chart.labels[index]} className="flex h-full flex-1 items-end justify-center"><div className="w-full max-w-12 rounded-t-xl bg-brand-gradient opacity-90 transition-all duration-300 hover:opacity-100 hover:shadow-glow" style={{ height: `${value}%` }} title={`${value} trajets`} /></div>)}
          </div>
          <div className="mt-2 grid text-center font-label-sm text-slate-500 dark:text-slate-400" style={{ gridTemplateColumns: `repeat(${chart.labels.length}, minmax(0, 1fr))` }}>{chart.labels.map((label) => <span key={label}>{label}</span>)}</div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between"><h2 className="font-headline-sm text-slate-dark dark:text-white">Médiation & Litiges</h2><button type="button" onClick={() => onSelect('reports')} className="font-label-md text-primary hover:underline dark:text-primary-fixed">Voir tout</button></div>
          <div className="mt-4 space-y-2">
            {oldestReports.length ? oldestReports.map((report, index) => (
              <button key={report.id} type="button" onClick={() => onSelect('reports')} className="flex w-full items-center gap-3 rounded-xl border border-slate-border/70 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/5 dark:border-slate-800 dark:hover:bg-slate-800">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-alert-red/10 font-label-lg text-alert-red">{index + 1}</span>
                <span className="min-w-0 flex-1"><strong className="block truncate font-label-md text-slate-dark dark:text-white">#{String(report.id).slice(-6)}</strong><small className="block truncate font-body-sm text-on-surface-variant dark:text-slate-400">{report.tripRoute || report.reason}</small></span>
                <span className="badge badge-red">Urgent</span>
              </button>
            )) : <div className="rounded-xl bg-primary-fixed/40 p-4 text-center font-body-md text-primary dark:text-primary-fixed">Aucun litige ouvert</div>}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-border/70 px-5 py-4 dark:border-slate-800"><div><h2 className="font-headline-sm text-slate-dark dark:text-white">Dossiers conducteurs</h2><p className="font-body-sm text-on-surface-variant dark:text-slate-400">Derniers dossiers à examiner</p></div><button type="button" onClick={() => onSelect('drivers')} className="btn btn-primary btn-sm"><span className="material-symbols-outlined text-[18px]">task_alt</span>Examiner les dossiers</button></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead className="bg-surface-container-low text-label-sm uppercase tracking-wide text-on-surface-variant dark:bg-slate-800/60 dark:text-slate-400"><tr><th className="px-5 py-3">Conducteur</th><th className="px-5 py-3">Véhicule</th><th className="px-5 py-3">Statut</th><th className="px-5 py-3">Habilitation / Dossier</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-border/70 dark:divide-slate-800">{pending.slice(0, 5).map((item) => <tr key={item.id} className="transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/5"><td className="px-5 py-4"><p className="font-label-lg text-slate-dark dark:text-white">{item.fullName}</p><p className="font-body-sm text-on-surface-variant dark:text-slate-400">{item.email}</p></td><td className="px-5 py-4 font-body-md">{item.vehicles?.[0]?.brandModel || item.vehicle || 'Non renseigné'}</td><td className="px-5 py-4"><span className="badge badge-yellow">En attente</span></td><td className="px-5 py-4 font-body-md">Permis + CNI à vérifier</td><td className="px-5 py-4 text-right"><button type="button" onClick={() => onSelect('drivers')} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 font-label-md text-primary hover:bg-primary/10 dark:text-primary-fixed"><span className="material-symbols-outlined text-[18px]">task_alt</span>Examiner</button></td></tr>)}</tbody></table>{pending.length === 0 && <div className="py-10 text-center font-body-md text-on-surface-variant dark:text-slate-400">Tous les dossiers sont traités.</div>}</div>
        </section>

        <section className="card p-5">
          <div className="flex items-start justify-between"><div><p className="font-label-md text-on-surface-variant dark:text-slate-400">Durée moyenne des trajets</p><p className="mt-2 font-headline-md text-slate-dark dark:text-white">3 h 45</p></div><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-fixed/60 text-primary dark:bg-primary/25 dark:text-primary-fixed"><span className="material-symbols-outlined">schedule</span></span></div>
          <div className="mt-5 flex items-end gap-2"><span className="badge badge-green"><span className="material-symbols-outlined text-[15px]">trending_down</span>12 min</span><p className="font-body-sm text-on-surface-variant dark:text-slate-400">moins que le mois précédent</p></div>
          <p className="mt-4 border-t border-slate-border/70 pt-4 font-body-sm text-on-surface-variant dark:border-slate-800 dark:text-slate-400">Périmètre : trajets urbains et interurbains terminés ou en cours sur la période.</p>
        </section>
      </div>
    </div>
  );
}
