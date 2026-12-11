import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import api from '../services/api';

const formatMoney = (value) => `${Number(value || 0).toLocaleString('fr-FR')} FCFA`;

const statusLabels = {
  NONE: 'Non soumis',
  ACCEPTED: 'Confirmée',
  PENDING: 'En attente',
  REJECTED: 'Refusée',
  COMPLEMENT_REQUESTED: 'Complément demandé',
  APPROVED: 'Validée',
  CANCELLED: 'Annulée',
  COMPLETED: 'Terminée',
};

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="font-label-sm uppercase tracking-[0.14em] text-primary dark:text-primary-fixed">{eyebrow}</p>}
        <h1 className="mt-1 font-headline-lg text-slate-dark dark:text-white">{title}</h1>
        {description && <p className="mt-1 max-w-2xl font-body-md text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function StatusBadge({ status }) {
  const tone = ['ACCEPTED', 'APPROVED', 'COMPLETED'].includes(status)
    ? 'badge-green'
    : ['PENDING'].includes(status)
      ? 'badge-yellow'
      : ['REJECTED', 'CANCELLED'].includes(status)
        ? 'badge-red'
        : 'badge-slate';
  return <span className={`badge ${tone}`}>{statusLabels[status] || status || 'À confirmer'}</span>;
}

function EmptyState({ icon, title, description, action }) {
  return (
    <div className="card flex flex-col items-center px-5 py-12 text-center">
      <span className="material-symbols-outlined text-5xl text-primary/70 dark:text-primary-fixed">{icon}</span>
      <h2 className="mt-3 font-title-md text-slate-dark dark:text-white">{title}</h2>
      <p className="mt-1 max-w-md font-body-md text-slate-500 dark:text-slate-400">{description}</p>
      {action}
    </div>
  );
}

function isPassengerBooking(booking, user) {
  return booking.passengerId === user?.id || (!booking.passengerId && booking.passengerName === user?.fullName);
}

function isDriverBooking(booking, user) {
  return booking.trip?.driverId === user?.id || booking.trip?.driver?.id === user?.id;
}

function getTripBucket(booking) {
  if (booking.status === 'COMPLETED') return 'COMPLETED';
  if (['CANCELLED', 'REJECTED'].includes(booking.status)) return 'CANCELLED';
  if (booking.status === 'PENDING') return 'UPCOMING';

  const date = booking.trip?.departureDate;
  const time = booking.trip?.departureTime || '00:00';
  if (typeof date === 'string' && /aujourd['’]hui/i.test(date)) return 'IN_PROGRESS';
  const departureAt = new Date(`${date || ''}T${time}`);
  if (Number.isNaN(departureAt.getTime())) return 'UPCOMING';
  return departureAt > new Date() ? 'UPCOMING' : 'IN_PROGRESS';
}

function BookingTable({ bookings, onContact, query = '', user }) {
  const filtered = bookings.filter((booking) => {
    const route = `${booking.trip?.departureCity || ''} ${booking.trip?.arrivalCity || ''}`.toLowerCase();
    return route.includes(query.toLowerCase());
  });

  if (!filtered.length) {
    return <EmptyState icon="commute" title="Aucun trajet à afficher" description="Vos réservations et vos trajets récents apparaîtront ici." />;
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left">
          <thead className="bg-surface-container-low text-label-sm uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3 font-semibold">Trajet</th>
              <th className="px-5 py-3 font-semibold">Date & heure</th>
              <th className="px-5 py-3 font-semibold">Rôle</th>
              <th className="px-5 py-3 font-semibold">Statut</th>
              <th className="px-5 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-border/70 dark:divide-slate-800">
            {filtered.map((booking) => (
              <tr key={booking.id} className="transition-colors hover:bg-primary/[0.025] dark:hover:bg-slate-800/50">
                <td className="px-5 py-4">
                  <p className="font-label-lg text-slate-dark dark:text-white">{booking.trip?.departureCity} <span className="text-primary">→</span> {booking.trip?.arrivalCity}</p>
                  <p className="mt-0.5 font-body-sm text-slate-500 dark:text-slate-400">{booking.seatsBooked || 1} place(s) · {formatMoney(booking.totalPriceFcfa)}</p>
                </td>
                <td className="px-5 py-4 font-body-sm text-slate-600 dark:text-slate-300">{booking.trip?.departureDate || 'Date à confirmer'} · {booking.trip?.departureTime || '--:--'}</td>
                <td className="px-5 py-4"><span className="badge badge-slate">{isDriverBooking(booking, user) ? 'Conducteur' : 'Passager'}</span></td>
                <td className="px-5 py-4"><StatusBadge status={booking.status} /></td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => onContact(booking)} className="btn btn-ghost btn-sm">
                      <span className="material-symbols-outlined text-[17px]">chat</span><span>Contacter</span>
                    </button>
                    {booking.status === 'ACCEPTED' && <Link to={`/dashboard/billet/${booking.id}`} className="btn btn-ghost btn-sm">Voir billet</Link>}
                    <Link to={`/trajets/${booking.trip?.id}`} className="btn btn-ghost btn-sm">Détails</Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DashboardOverview({ user, bookings, trips, approved, onContact, walletBalance }) {
  const passengerBookings = bookings.filter((booking) => isPassengerBooking(booking, user));
  const active = passengerBookings.filter((booking) => ['ACCEPTED', 'PENDING'].includes(booking.status));
  const activeTrip = active.find((booking) => booking.status === 'ACCEPTED');
  const activeDriverTrip = trips.find((trip) => (trip.driverId === user.id || trip.driver?.id === user.id) && trip.isActive !== false);
  const activeDriverBookings = activeDriverTrip ? bookings.filter((booking) => booking.trip?.id === activeDriverTrip.id) : [];
  const heldDeposits = active.reduce((sum, booking) => sum + Number(booking.depositFcfa || 0), 0);
  const [tripTab, setTripTab] = useState('ALL');
  const shown = tripTab === 'PASSENGER'
    ? passengerBookings
    : tripTab === 'DRIVER'
      ? bookings.filter((booking) => isDriverBooking(booking, user))
      : bookings;

  const cards = [
    { label: 'Trajet en cours', value: activeTrip ? `${activeTrip.trip.departureCity} → ${activeTrip.trip.arrivalCity}` : 'Aucun trajet actif', hint: activeTrip ? `Départ ${activeTrip.trip.departureDate} · ${activeTrip.trip.departureTime}` : 'Vos réservations confirmées seront ici', icon: 'route', tone: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-fixed' },
    { label: 'Réservations actives', value: String(active.length), hint: `${passengerBookings.length} réservation(s) au total`, icon: 'confirmation_number', tone: 'bg-vip-yellow/20 text-amber-700 dark:text-vip-yellow' },
    { label: 'Portefeuille / acomptes', value: formatMoney(walletBalance), hint: `${formatMoney(heldDeposits)} d’acomptes réservés`, icon: 'account_balance_wallet', tone: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  ];

  return (
    <>
      <PageHeading eyebrow="Votre espace Babana Go" title={`Bonjour ${user.fullName?.split(' ')[0] || ''} 👋`} description="Retrouvez vos voyages et les actions utiles à votre prochain départ." />

      {!approved && (
        <section className="mb-6 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-r from-primary/10 via-white to-primary-fixed/30 p-5 dark:from-primary/20 dark:via-slate-900 dark:to-primary/10 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
          <div className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
              <span className="material-symbols-outlined">verified_user</span>
            </span>
            <div>
              <p className="font-label-sm uppercase tracking-wider text-primary dark:text-primary-fixed">Votre prochain rôle</p>
              <h2 className="mt-1 font-headline-sm text-slate-dark dark:text-white">Devenir conducteur vérifié</h2>
              <p className="mt-1 max-w-xl font-body-sm text-slate-600 dark:text-slate-300">Soumettez vos informations et celles de votre véhicule. Vous pourrez publier des trajets après validation de l’administration.</p>
              {user.driverStatus && user.driverStatus !== 'NONE' && <p className="mt-2"><StatusBadge status={user.driverStatus} /></p>}
            </div>
          </div>
          <Link to="/dashboard/devenir-conducteur" className="btn btn-primary mt-4 shrink-0 sm:mt-0">
            {user.driverStatus === 'PENDING' ? 'Suivre mon dossier' : 'Soumettre mon dossier'}
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </section>
      )}

      {approved && (
        <section className="mb-6 grid gap-4 xl:grid-cols-2">
          <Link to="/dashboard/conducteur/vehicule" className="card card-lift flex items-center gap-4 p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-fixed"><span className="material-symbols-outlined">directions_car</span></span>
            <span className="min-w-0 flex-1">
              <span className="block font-label-sm uppercase tracking-wide text-slate-500 dark:text-slate-400">Mon véhicule</span>
              <strong className="mt-1 block truncate font-title-md text-slate-dark dark:text-white">{user.vehicles?.[0]?.brandModel || user.vehicle || 'Véhicule enregistré'}</strong>
              <span className="mt-1 inline-flex badge badge-green">Habilité & vérifié</span>
            </span>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>
          <Link to="/dashboard/conducteur/trajets" className="card card-lift flex items-center gap-4 p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-vip-yellow/20 text-amber-700 dark:text-vip-yellow"><span className="material-symbols-outlined">route</span></span>
            <span className="min-w-0 flex-1">
              <span className="block font-label-sm uppercase tracking-wide text-slate-500 dark:text-slate-400">Trajet actif conducteur</span>
              <strong className="mt-1 block truncate font-title-md text-slate-dark dark:text-white">{activeDriverTrip ? `${activeDriverTrip.departureCity} → ${activeDriverTrip.arrivalCity}` : 'Aucun trajet actif'}</strong>
              <span className="mt-1 block font-body-sm text-slate-500 dark:text-slate-400">{activeDriverTrip ? `${activeDriverTrip.totalSeats - activeDriverTrip.availableSeats} place(s) réservée(s) · ${activeDriverBookings.length} passager(s)` : 'Vos trajets publiés apparaîtront ici'}</span>
            </span>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>
        </section>
      )}

      <section className="mb-7 grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <article key={card.label} className="card flex items-start gap-4 p-5">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.tone}`}><span className="material-symbols-outlined">{card.icon}</span></span>
            <div className="min-w-0">
              <p className="font-label-md text-slate-500 dark:text-slate-400">{card.label}</p>
              <p className="mt-1 truncate font-title-md text-slate-dark dark:text-white">{card.value}</p>
              <p className="mt-1 truncate font-body-sm text-slate-500 dark:text-slate-400">{card.hint}</p>
            </div>
          </article>
        ))}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline-sm text-slate-dark dark:text-white">Mes trajets & réservations</h2>
            <p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Accédez rapidement à vos prochains échanges.</p>
          </div>
          <Link to="/dashboard/trajets" className="font-label-md text-primary hover:underline dark:text-primary-fixed">Tout afficher <span aria-hidden="true">→</span></Link>
        </div>
        {approved && (
          <div className="mb-4 inline-flex rounded-xl border border-slate-border bg-white p-1 dark:border-slate-700 dark:bg-slate-900" role="tablist" aria-label="Filtrer les trajets par rôle">
            {[['ALL', 'Tous'], ['PASSENGER', 'Comme passager'], ['DRIVER', 'Comme conducteur']].map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={tripTab === value} onClick={() => setTripTab(value)} className={`rounded-lg px-3 py-2 font-label-md transition-all duration-200 ${tripTab === value ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-primary/5 dark:text-slate-300 dark:hover:bg-slate-800'}`}>{label}</button>
            ))}
          </div>
        )}
        <BookingTable bookings={shown.slice(0, 5)} onContact={onContact} user={user} />
      </section>
    </>
  );
}

function TripsPage({ user, bookings, onContact, initialQuery }) {
  const [status, setStatus] = useState('ALL');
  const [type, setType] = useState('ALL');
  const [search, setSearch] = useState(initialQuery);
  const ownBookings = bookings.filter((booking) => isPassengerBooking(booking, user) || isDriverBooking(booking, user));
  const filtered = ownBookings.filter((booking) => {
    const dateString = `${booking.trip?.departureDate || ''} ${booking.trip?.departureTime || ''} ${booking.trip?.departureCity || ''} ${booking.trip?.arrivalCity || ''}`.toLowerCase();
    const departureCity = booking.trip?.departureCity?.trim();
    const arrivalCity = booking.trip?.arrivalCity?.trim();
    const sameCity = Boolean(departureCity && arrivalCity && departureCity.toLowerCase() === arrivalCity.toLowerCase());
    const isUrban = booking.trip?.tripType === 'URBAN' || booking.trip?.type === 'URBAN' || sameCity;
    const matchesType = type === 'ALL' || (type === 'URBAN' ? isUrban : !isUrban);
    return (status === 'ALL' || getTripBucket(booking) === status) && matchesType && dateString.includes(search.toLowerCase());
  });

  return (
    <>
      <PageHeading eyebrow="Espace passager" title="Mes trajets & réservations" description="Suivez vos demandes, vos départs confirmés et vos voyages terminés." action={<Link to="/" className="btn btn-primary"><span className="material-symbols-outlined">search</span>Rechercher un trajet</Link>} />
      <div className="card mb-5 grid gap-3 p-4 md:grid-cols-[minmax(200px,1fr)_auto_auto]">
        <label className="relative block">
          <span className="sr-only">Rechercher un trajet</span>
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ville, destination, date…" className="field h-11 pl-10" />
        </label>
        <label className="flex items-center gap-2">
          <span className="font-label-sm text-slate-500 dark:text-slate-400">Statut</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="field h-11 min-w-36 py-2">
            <option value="ALL">Tous</option><option value="IN_PROGRESS">En cours</option><option value="UPCOMING">À venir</option><option value="COMPLETED">Terminés</option><option value="CANCELLED">Annulés</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="font-label-sm text-slate-500 dark:text-slate-400">Type</span>
          <select value={type} onChange={(event) => setType(event.target.value)} className="field h-11 min-w-36 py-2">
            <option value="ALL">Tous</option><option value="URBAN">Urbain</option><option value="INTERCITY">Interurbain</option>
          </select>
        </label>
      </div>
      <BookingTable bookings={filtered} onContact={onContact} user={user} />
    </>
  );
}

function BookingTicket({ bookings, bookingId }) {
  const booking = bookings.find((item) => item.id === bookingId);
  if (!booking) {
    return <EmptyState icon="confirmation_number" title="Billet introuvable" description="Cette réservation n’est pas présente dans votre session." action={<Link to="/dashboard/trajets" className="btn btn-primary mt-4">Retour à mes trajets</Link>} />;
  }
  if (booking.status !== 'ACCEPTED') {
    return <EmptyState icon="hourglass_top" title="Billet non disponible" description="Le billet sera disponible une fois la réservation confirmée." action={<Link to="/dashboard/trajets" className="btn btn-primary mt-4">Voir la réservation</Link>} />;
  }
  return (
    <>
      <PageHeading eyebrow="Réservation confirmée" title="Mon billet" description="Présentez les informations de réservation au point de départ." action={<button type="button" onClick={() => window.print()} className="btn btn-ghost"><span className="material-symbols-outlined">print</span>Imprimer</button>} />
      <article className="card mx-auto max-w-2xl overflow-hidden">
        <div className="bg-brand-gradient p-6 text-white"><p className="font-label-sm uppercase tracking-wider text-white/75">Billet Babana Go</p><h2 className="mt-2 font-headline-sm">{booking.trip?.departureCity} → {booking.trip?.arrivalCity}</h2><p className="mt-1 font-body-md text-white/80">{booking.trip?.departureDate} · {booking.trip?.departureTime}</p></div>
        <div className="grid gap-4 p-6 sm:grid-cols-2"><div><p className="font-label-sm uppercase text-slate-400">Voyageur</p><p className="mt-1 font-label-lg text-slate-dark dark:text-white">{booking.passengerName || booking.passenger?.fullName || 'Voyageur'}</p></div><div><p className="font-label-sm uppercase text-slate-400">Conducteur</p><p className="mt-1 font-label-lg text-slate-dark dark:text-white">{booking.trip?.driver?.fullName || 'Conducteur Babana Go'}</p></div><div><p className="font-label-sm uppercase text-slate-400">Places</p><p className="mt-1 font-label-lg text-slate-dark dark:text-white">{booking.seatsBooked || 1}</p></div><div><p className="font-label-sm uppercase text-slate-400">Référence</p><p className="mt-1 font-label-lg tabular-nums text-slate-dark dark:text-white">#{booking.id.slice(-8).toUpperCase()}</p></div><div className="sm:col-span-2"><p className="font-label-sm uppercase text-slate-400">Acompte enregistré</p><p className="mt-1 font-headline-sm tabular-nums text-primary dark:text-primary-fixed">{formatMoney(booking.depositFcfa)} · {booking.paymentMethod || 'Paiement à confirmer'}</p><p className="mt-2 font-body-sm text-slate-500 dark:text-slate-400">Le statut du paiement Mobile Money n’est pas fourni par l’API ; vérifiez votre reçu auprès de votre opérateur.</p></div></div>
        <div className="perforation mx-6" />
        <div className="flex flex-wrap items-center justify-between gap-3 p-6"><StatusBadge status={booking.status} /><Link to="/dashboard/messagerie" className="btn btn-ghost btn-sm"><span className="material-symbols-outlined text-[17px]">chat</span>Contacter le conducteur</Link></div>
      </article>
    </>
  );
}

function MessagesPage({ bookings, user, sendBookingMessage, initialBookingId }) {
  const conversations = bookings.filter((booking) => isPassengerBooking(booking, user) || isDriverBooking(booking, user));
  const [selectedId, setSelectedId] = useState(initialBookingId || conversations[0]?.id || null);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [proposal, setProposal] = useState({ price: '', seats: 1 });
  const active = conversations.find((booking) => booking.id === selectedId) || conversations[0];
  const counterpart = active
    ? isDriverBooking(active, user) ? active.passengerName || active.passenger?.fullName || 'Passager' : active.trip?.driver?.fullName || 'Conducteur'
    : '';

  const send = async (event) => {
    event.preventDefault();
    if (!active || !message.trim()) return;
    try {
      await sendBookingMessage(active.id, message.trim());
      setMessage('');
      setFeedback('Message envoyé.');
    } catch (error) {
      setFeedback(error.response?.data?.message || 'Impossible d’envoyer le message. Vérifiez votre connexion.');
    }
  };

  const submitProposal = (event) => {
    event.preventDefault();
    setFeedback('Proposition enregistrée dans cette démonstration uniquement : aucune réservation ni aucun tarif serveur n’a été modifié.');
  };

  return (
    <>
      <PageHeading eyebrow="Échanges" title="Messagerie & négociations" description="Retrouvez les conversations liées à vos réservations et coordonnez votre départ." />
      {feedback && <div role="status" className="mb-4 rounded-xl border border-primary/20 bg-primary/5 p-3 font-body-sm text-slate-700 dark:text-slate-200">{feedback}<button type="button" onClick={() => setFeedback('')} className="ml-3 font-bold text-primary underline dark:text-primary-fixed">Fermer</button></div>}
      {!conversations.length ? (
        <EmptyState icon="forum" title="Aucune conversation" description="La messagerie s’ouvrira ici lorsqu’une réservation sera créée." action={<Link to="/" className="btn btn-primary mt-4">Trouver un trajet</Link>} />
      ) : (
        <div className="grid min-h-[620px] overflow-hidden rounded-2xl border border-slate-border bg-white shadow-md dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[300px_minmax(0,1fr)_260px]">
          <aside className="border-b border-slate-border dark:border-slate-800 lg:border-b-0 lg:border-r">
            <div className="border-b border-slate-border p-4 dark:border-slate-800"><h2 className="font-title-md text-slate-dark dark:text-white">Conversations</h2><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">{conversations.length} réservation(s)</p></div>
            <div className="max-h-64 overflow-y-auto lg:max-h-[540px]">
              {conversations.map((booking) => (
                <button key={booking.id} type="button" onClick={() => setSelectedId(booking.id)} className={`w-full border-b border-slate-border/60 p-4 text-left transition-colors dark:border-slate-800 ${active?.id === booking.id ? 'bg-primary/5 dark:bg-primary/10' : 'hover:bg-surface-container-low dark:hover:bg-slate-800'}`}>
                  <span className="flex items-center justify-between gap-2"><strong className="truncate font-label-lg text-slate-dark dark:text-white">{booking.trip?.departureCity} → {booking.trip?.arrivalCity}</strong><StatusBadge status={booking.status} /></span>
                  <span className="mt-1 block truncate font-body-sm text-slate-500 dark:text-slate-400">{booking.messages?.at(-1)?.content || `Échange avec ${isDriverBooking(booking, user) ? booking.passengerName || 'le passager' : booking.trip?.driver?.fullName || 'le conducteur'}`}</span>
                </button>
              ))}
            </div>
          </aside>
          {active && (
            <>
              <section className="flex min-h-[440px] flex-col">
                <div className="border-b border-slate-border px-4 py-3 dark:border-slate-800">
                  <p className="font-title-md text-slate-dark dark:text-white">{counterpart}</p>
                  <p className="font-body-sm text-slate-500 dark:text-slate-400">{active.trip?.departureCity} → {active.trip?.arrivalCity} · Réservation {active.id.slice(-6)}</p>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto bg-surface-container-low/50 p-4 dark:bg-slate-950/40">
                  {(active.messages || []).length === 0 && <p className="rounded-xl bg-white p-4 text-center font-body-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">Commencez la conversation pour convenir du point de rendez-vous.</p>}
                  {(active.messages || []).map((item) => {
                    const mine = item.senderId === user.id;
                    return <div key={item.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}><span className="mb-1 font-label-sm text-slate-400">{item.senderName} · {item.time}</span><p className={`max-w-[85%] rounded-2xl px-4 py-2.5 font-body-md ${mine ? 'bg-primary text-white' : 'bg-white text-slate-dark shadow-sm dark:bg-slate-800 dark:text-slate-100'}`}>{item.content}</p></div>;
                  })}
                </div>
                <form onSubmit={send} className="flex gap-2 border-t border-slate-border p-3 dark:border-slate-800">
                  <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Écrire un message…" className="field h-11 flex-1" aria-label="Votre message" />
                  <button type="submit" className="btn btn-primary px-3" aria-label="Envoyer"><span className="material-symbols-outlined">send</span></button>
                </form>
              </section>
              <aside className="border-t border-slate-border bg-surface-container-low/60 p-4 dark:border-slate-800 dark:bg-slate-950/40 lg:border-l lg:border-t-0">
                <h3 className="font-title-md text-slate-dark dark:text-white">Négociation</h3>
                <p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Tarif actuel : {formatMoney(active.trip?.priceFcfa)} · {active.seatsBooked || 1} place(s)</p>
                <form onSubmit={submitProposal} className="mt-4 space-y-3">
                  <label className="block"><span className="label">Proposer un tarif (FCFA)</span><input type="number" min="0" value={proposal.price} onChange={(event) => setProposal({ ...proposal, price: event.target.value })} placeholder={active.trip?.priceFcfa || 'Tarif'} className="field" /></label>
                  <label className="block"><span className="label">Places souhaitées</span><input type="number" min="1" max="8" value={proposal.seats} onChange={(event) => setProposal({ ...proposal, seats: event.target.value })} className="field" /></label>
                  <button type="submit" className="btn btn-ghost w-full">Proposer</button>
                  <p className="rounded-lg bg-vip-yellow/15 p-2.5 font-body-sm text-slate-600 dark:text-slate-300">Les négociations tarifaires ne sont pas encore reliées à une API : cette proposition n’engage pas l’autre partie.</p>
                </form>
              </aside>
            </>
          )}
        </div>
      )}
    </>
  );
}

function readWallet(userId) {
  try {
    const parsed = JSON.parse(localStorage.getItem(`babana_wallet_${userId}`) || 'null');
    return parsed && Array.isArray(parsed.transactions) ? parsed : { transactions: [] };
  } catch {
    return { transactions: [] };
  }
}

function WalletPage({ bookings, user, driverView = false }) {
  const [wallet, setWallet] = useState(() => readWallet(user.id));
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Orange Money');
  const [feedback, setFeedback] = useState('');
  const reservations = bookings.filter((booking) =>
    ['PENDING', 'ACCEPTED'].includes(booking.status) &&
    (driverView ? isDriverBooking(booking, user) : isPassengerBooking(booking, user))
  );
  const held = reservations.reduce((sum, booking) => sum + Number(booking.depositFcfa || 0), 0);
  const saveRequest = (kind) => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setFeedback('Saisissez un montant valide supérieur à zéro.');
      return;
    }
    const transaction = { id: `demo-${Date.now()}`, kind, amount: value, method, status: 'PENDING', date: new Date().toISOString() };
    const next = { ...wallet, transactions: [transaction, ...wallet.transactions] };
    setWallet(next);
    localStorage.setItem(`babana_wallet_${user.id}`, JSON.stringify(next));
    setFeedback(`${kind === 'RECHARGE' ? 'Demande de recharge' : 'Demande de remboursement'} enregistrée en démonstration. Aucun paiement réel n’a été effectué.`);
    setAmount('');
  };

  return (
    <>
      <PageHeading eyebrow={driverView ? 'Espace conducteur' : 'Espace passager'} title={driverView ? 'Acomptes & paiements' : 'Portefeuille & acomptes'} description="Consultez les acomptes liés à vos réservations et vos demandes de paiement." />
      <div className="mb-5 rounded-xl border border-vip-yellow/40 bg-vip-yellow/10 p-3 font-body-sm text-slate-700 dark:text-slate-200"><strong>Mode démonstration :</strong> le dépôt, le rechargement et le remboursement ne sont pas encore connectés à un prestataire de paiement.</div>
      {feedback && <div role="status" className="mb-4 rounded-xl bg-primary/5 p-3 font-body-sm text-slate-700 dark:text-slate-200">{feedback}<button type="button" onClick={() => setFeedback('')} className="ml-3 font-bold text-primary underline dark:text-primary-fixed">Fermer</button></div>}
      <section className="mb-6 grid gap-4 md:grid-cols-3">
        {[['Solde disponible', '0 FCFA', 'account_balance_wallet'], ['Acomptes réservés', formatMoney(held), 'lock_clock'], ['Moyens de paiement', 'Mobile Money', 'payments']].map(([label, value, icon]) => (
          <article key={label} className="card flex items-center gap-4 p-5"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-fixed"><span className="material-symbols-outlined">{icon}</span></span><div><p className="font-label-md text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 font-title-md text-slate-dark dark:text-white">{value}</p></div></article>
        ))}
      </section>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)]">
        <section className="card p-5">
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Acomptes liés aux réservations</h2>
          {reservations.length ? <div className="mt-4 divide-y divide-slate-border dark:divide-slate-800">{reservations.map((booking) => <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-label-lg text-slate-dark dark:text-white">{booking.trip?.departureCity} → {booking.trip?.arrivalCity}</p><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Réservation {booking.id.slice(-6)} · {booking.trip?.departureDate || 'Date à confirmer'}</p></div><div className="text-right"><p className="font-title-md tabular-nums text-slate-dark dark:text-white">{formatMoney(booking.depositFcfa)}</p><StatusBadge status={booking.status} /></div></div>)}</div> : <p className="mt-3 font-body-md text-slate-500 dark:text-slate-400">Aucun acompte bloqué pour l’instant.</p>}
        </section>
        <section className="card p-5">
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Actions portefeuille</h2>
          <label className="mt-4 block"><span className="label">Montant (FCFA)</span><input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className="field" placeholder="Ex. 5 000" /></label>
          <label className="mt-3 block"><span className="label">Moyen de paiement</span><select value={method} onChange={(event) => setMethod(event.target.value)} className="field"><option>Orange Money</option><option>MTN Mobile Money</option><option>Espèces au départ</option></select></label>
          <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => saveRequest('RECHARGE')} className="btn btn-primary px-3">Recharger</button><button type="button" onClick={() => saveRequest('REFUND')} className="btn btn-ghost px-3">Demander un remboursement</button></div>
        </section>
      </div>
      <section className="mt-6">
        <h2 className="mb-3 font-headline-sm text-slate-dark dark:text-white">Historique des demandes</h2>
        {wallet.transactions.length ? <div className="card divide-y divide-slate-border px-5 dark:divide-slate-800">{wallet.transactions.map((transaction) => <div key={transaction.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-label-lg text-slate-dark dark:text-white">{transaction.kind === 'RECHARGE' ? 'Recharge demandée' : 'Remboursement demandé'} · {transaction.method}</p><p className="font-body-sm text-slate-500 dark:text-slate-400">{new Date(transaction.date).toLocaleString('fr-FR')}</p></div><div className="text-right"><p className="font-title-md tabular-nums text-slate-dark dark:text-white">{formatMoney(transaction.amount)}</p><StatusBadge status={transaction.status} /></div></div>)}</div> : <p className="card p-5 font-body-md text-slate-500 dark:text-slate-400">Aucune demande de transaction.</p>}
      </section>
    </>
  );
}

function DriverApplicationPage({ user, loginUser }) {
  const [cni, setCni] = useState(user.cniNumber || '');
  const [license, setLicense] = useState(user.licenseNumber || '');
  const [vehicle, setVehicle] = useState('');
  const [plate, setPlate] = useState('');
  const [color, setColor] = useState('');
  const [seats, setSeats] = useState('4');
  const [bio, setBio] = useState(user.driverBio || '');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setFeedback('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/apply-driver', {
        cniNumber: cni.trim(),
        licenseNumber: license.trim(),
        brandModel: vehicle.trim(),
        plateNumber: plate.trim(),
        color: color.trim() || 'Non renseignée',
        seats: Number(seats),
        hasAC: false,
        hasTrunk: true,
        driverBio: bio.trim(),
      });
      loginUser(data.user, localStorage.getItem('token') || 'demo-jwt-token');
      setFeedback(data.message || 'Dossier soumis. En attente de validation.');
    } catch (error) {
      setFeedback(error.response?.data?.message || 'La soumission du dossier a échoué. Vérifiez votre connexion et réessayez.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeading eyebrow="Parcours conducteur" title="Devenir conducteur" description="Transmettez les informations requises. La publication de trajets est réservée aux conducteurs validés." />
      {user.driverStatus === 'PENDING' && <div className="card mb-5 flex items-start gap-3 border-vip-yellow/40 bg-vip-yellow/10 p-5"><span className="material-symbols-outlined text-amber-700 dark:text-vip-yellow">pending</span><div><h2 className="font-title-md text-slate-dark dark:text-white">En attente de validation</h2><p className="mt-1 font-body-md text-slate-600 dark:text-slate-300">Votre dossier a été transmis à l’administration. Les options conducteur seront activées après approbation.</p></div><StatusBadge status={user.driverStatus} /></div>}
      {user.driverStatus === 'COMPLEMENT_REQUESTED' && <div className="card mb-5 border-vip-yellow/40 bg-vip-yellow/10 p-5"><h2 className="font-title-md text-slate-dark dark:text-white">Complément demandé</h2><p className="mt-1 font-body-md text-slate-600 dark:text-slate-300">L’administration attend des informations supplémentaires. Contactez l’assistance pour connaître les pièces à fournir ; la modification du dossier n’est pas encore prise en charge par l’API.</p></div>}
      {user.driverStatus === 'REJECTED' && <div className="card mb-5 border-alert-red/20 bg-alert-red/5 p-5"><h2 className="font-title-md text-alert-red">Dossier rejeté</h2><p className="mt-1 font-body-md text-slate-600 dark:text-slate-300">Le statut a été transmis par l’administration. Contactez l’assistance pour connaître les étapes de correction avant une nouvelle demande.</p></div>}
      {user.driverStatus === 'APPROVED' && <div className="card mb-5 flex flex-wrap items-center justify-between gap-4 p-5"><div><h2 className="font-title-md text-slate-dark dark:text-white">Votre habilitation est validée</h2><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Les outils conducteur sont débloqués, sans retirer vos options passager.</p></div><Link to="/dashboard/conducteur/trajets" className="btn btn-primary">Accéder à l’espace conducteur</Link></div>}
      {feedback && <div role="status" className="mb-4 rounded-xl bg-primary/5 p-3 font-body-sm text-slate-700 dark:text-slate-200">{feedback}</div>}
      {user.driverStatus !== 'APPROVED' && user.driverStatus !== 'PENDING' && user.driverStatus !== 'REJECTED' && user.driverStatus !== 'COMPLEMENT_REQUESTED' && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,.8fr)]">
          <form onSubmit={submit} className="card space-y-5 p-5 sm:p-6">
            <section>
              <h2 className="font-headline-sm text-slate-dark dark:text-white">Identité & permis</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label><span className="label">Numéro CNI</span><input required value={cni} onChange={(event) => setCni(event.target.value)} className="field" placeholder="Votre numéro de CNI" /></label>
                <label><span className="label">Numéro de permis</span><input required value={license} onChange={(event) => setLicense(event.target.value)} className="field" placeholder="Votre numéro de permis" /></label>
              </div>
            </section>
            <section>
              <h2 className="font-headline-sm text-slate-dark dark:text-white">Véhicule</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label><span className="label">Marque & modèle</span><input required value={vehicle} onChange={(event) => setVehicle(event.target.value)} className="field" placeholder="Ex. Toyota Corolla" /></label>
                <label><span className="label">Immatriculation</span><input required value={plate} onChange={(event) => setPlate(event.target.value)} className="field" placeholder="Ex. LT 4521 AB" /></label>
                <label><span className="label">Couleur</span><input value={color} onChange={(event) => setColor(event.target.value)} className="field" placeholder="Ex. Gris" /></label>
                <label><span className="label">Places passagers</span><input type="number" min="1" max="8" required value={seats} onChange={(event) => setSeats(event.target.value)} className="field" /></label>
              </div>
            </section>
            <label className="block"><span className="label">Présentation (facultatif)</span><textarea rows="3" value={bio} onChange={(event) => setBio(event.target.value)} className="field" placeholder="Votre expérience et les axes habituels…" /></label>
            <button disabled={busy} type="submit" className="btn btn-primary w-full sm:w-auto">{busy ? 'Envoi en cours…' : 'Soumettre mon dossier'}</button>
          </form>
          <aside className="card h-fit p-5">
            <h2 className="font-headline-sm text-slate-dark dark:text-white">Étapes de validation</h2>
            <ol className="mt-4 space-y-4">
              {['Renseignez votre identité et votre permis.', 'Ajoutez les informations du véhicule.', 'L’administration vérifie votre dossier.', 'Après validation, vos outils conducteur sont activés.'].map((step, index) => <li key={step} className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-label-md text-primary dark:bg-primary/20 dark:text-primary-fixed">{index + 1}</span><span className="font-body-md text-slate-600 dark:text-slate-300">{step}</span></li>)}
            </ol>
            <div className="mt-5 rounded-xl border border-vip-yellow/40 bg-vip-yellow/10 p-3 font-body-sm text-slate-600 dark:text-slate-300">
              Préparez votre carte grise, votre assurance et votre contrôle technique. Le serveur actuel ne prend pas encore en charge le téléversement des pièces justificatives.
            </div>
          </aside>
        </div>
      )}
      {import.meta.env.DEV && user.driverStatus !== 'APPROVED' && (
        <details className="mt-6 rounded-xl border border-slate-border p-4 dark:border-slate-700">
          <summary className="cursor-pointer font-label-md text-slate-600 dark:text-slate-300">Outils de développement</summary>
          <p className="mt-2 font-body-sm text-slate-500 dark:text-slate-400">Cette simulation locale ne modifie pas les permissions du serveur.</p>
          <button type="button" onClick={() => loginUser({ ...user, role: 'DRIVER', driverStatus: 'APPROVED' }, localStorage.getItem('token') || 'demo-jwt-token')} className="btn btn-ghost btn-sm mt-3">Simuler l’habilitation validée</button>
        </details>
      )}
    </>
  );
}

function SettingsPage({ user, loginUser, darkMode, setDarkMode }) {
  const [name, setName] = useState(user.fullName || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [feedback, setFeedback] = useState('');
  const [notifications, setNotifications] = useState(() => localStorage.getItem('babana_notifications') !== 'off');
  const save = (event) => {
    event.preventDefault();
    loginUser({ ...user, fullName: name.trim(), phone: phone.trim() }, localStorage.getItem('token') || 'demo-jwt-token');
    localStorage.setItem('babana_notifications', notifications ? 'on' : 'off');
    setFeedback('Préférences enregistrées localement sur cet appareil.');
  };
  return (
    <>
      <PageHeading eyebrow="Compte" title="Paramètres" description="Gérez vos informations, vos préférences d’affichage et la sécurité de votre compte." />
      {feedback && <div role="status" className="mb-4 rounded-xl bg-primary/5 p-3 font-body-sm text-slate-700 dark:text-slate-200">{feedback}</div>}
      <form onSubmit={save} className="max-w-3xl space-y-5">
        <section className="card p-5">
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Informations personnelles</h2>
          <p className="mt-2 font-body-sm text-slate-500 dark:text-slate-400">L’API actuelle ne permet pas encore de synchroniser les modifications de profil avec le serveur.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label><span className="label">Nom complet</span><input required value={name} onChange={(event) => setName(event.target.value)} className="field" /></label>
            <label><span className="label">Téléphone</span><input value={phone} onChange={(event) => setPhone(event.target.value)} className="field" /></label>
            <label className="sm:col-span-2"><span className="label">Adresse e-mail</span><input disabled value={user.email || ''} className="field opacity-70" /><span className="mt-1 block font-body-sm text-slate-500">La modification de l’adresse e-mail n’est pas disponible.</span></label>
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Préférences</h2>
          <label className="mt-4 flex items-center justify-between gap-4"><span><strong className="block font-label-lg text-slate-dark dark:text-white">Mode sombre / nuit</strong><small className="font-body-sm text-slate-500 dark:text-slate-400">Enregistré automatiquement pour cet appareil</small></span><button type="button" role="switch" aria-checked={darkMode} onClick={() => setDarkMode(!darkMode)} className={`relative h-7 w-12 rounded-full transition-colors ${darkMode ? 'bg-primary' : 'bg-slate-300'}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${darkMode ? 'translate-x-6' : 'translate-x-1'}`} /></button></label>
          <label className="mt-5 flex items-center gap-3"><input type="checkbox" checked={notifications} onChange={(event) => setNotifications(event.target.checked)} className="h-4 w-4 accent-primary" /><span className="font-label-md text-slate-700 dark:text-slate-200">Recevoir les notifications dans l’application</span></label>
        </section>
        <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <div><h2 className="font-headline-sm text-slate-dark dark:text-white">Sécurité du compte</h2><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Pour modifier votre mot de passe, déconnectez-vous puis utilisez le parcours de connexion.</p></div>
          <Link to="/auth?mode=login" className="btn btn-ghost">Gérer mon accès</Link>
        </section>
        <button type="submit" className="btn btn-primary">Enregistrer les préférences</button>
      </form>
    </>
  );
}

function DriverPages({ path, user, bookings, trips }) {
  const [feedback, setFeedback] = useState('');
  const ownTrips = trips.filter((trip) => trip.driverId === user.id || trip.driver?.id === user.id);
  const vehicle = user.vehicles?.[0];
  if (path.endsWith('/publier')) {
    return <PageHeading eyebrow="Espace conducteur" title="Publier un trajet" description="Le formulaire de publication existant est disponible dans l’espace conducteur." action={<Link to="/conducteur" className="btn btn-primary">Ouvrir la publication</Link>} />;
  }
  if (path.endsWith('/vehicule')) {
    return (
      <>
        <PageHeading eyebrow="Espace conducteur" title="Mon véhicule" description="Véhicule associé à votre dossier d’habilitation." />
        {vehicle ? <div className="card max-w-2xl p-6"><div className="flex items-center gap-4"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-fixed"><span className="material-symbols-outlined text-3xl">directions_car</span></span><div><h2 className="font-headline-sm text-slate-dark dark:text-white">{vehicle.brandModel}</h2><p className="font-body-md text-slate-500 dark:text-slate-400">{vehicle.plateNumber} · {vehicle.color}</p></div><span className="ml-auto badge badge-green">Habilité & vérifié</span></div><div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-border pt-4 dark:border-slate-800"><p className="font-body-md text-slate-600 dark:text-slate-300"><strong>{vehicle.seats}</strong> places disponibles</p><p className="font-body-md text-slate-600 dark:text-slate-300">{vehicle.hasAC ? 'Climatisation' : 'Sans climatisation'}</p></div><p className="mt-4 rounded-xl bg-vip-yellow/10 p-3 font-body-sm text-slate-600 dark:text-slate-300">L’état des pièces justificatives n’est pas fourni par l’API actuelle.</p></div> : <EmptyState icon="directions_car" title="Véhicule non chargé" description="Aucun véhicule n’est associé à la session. Reconnectez-vous pour synchroniser votre dossier." />}</>
    );
  }
  if (path.endsWith('/habilitation')) {
    return <><PageHeading eyebrow="Espace conducteur" title="Habilitation validée" description="État de validation communiqué par le serveur." /><div className="card max-w-2xl p-6"><div className="flex items-center gap-4"><span className="material-symbols-outlined text-4xl text-primary dark:text-primary-fixed">verified</span><div><h2 className="font-headline-sm text-slate-dark dark:text-white">Conducteur habilité</h2><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Votre compte est approuvé par l’administration.</p></div><StatusBadge status={user.driverStatus} /></div><div className="mt-5 border-t border-slate-border pt-4 font-body-md text-slate-600 dark:border-slate-800 dark:text-slate-300">CNI : {user.cniNumber || '—'} · Permis : {user.licenseNumber || '—'}<p className="mt-2 font-body-sm text-slate-500 dark:text-slate-400">Le détail des pièces contrôlées n’est pas exposé par le service actuel.</p></div></div></>;
  }
  return (
    <>
      <PageHeading eyebrow="Espace conducteur" title="Mes trajets publiés" description="Gérez vos départs et suivez les réservations de vos passagers." action={<Link to="/dashboard/conducteur/publier" className="btn btn-primary"><span className="material-symbols-outlined">add</span>Publier un trajet</Link>} />
      {feedback && <div role="status" className="mb-4 rounded-xl bg-primary/5 p-3 font-body-sm">{feedback}</div>}
      {ownTrips.length ? <div className="grid gap-4 lg:grid-cols-2">{ownTrips.map((trip) => {
        const passengers = bookings.filter((booking) => booking.trip?.id === trip.id);
        return <article key={trip.id} className="card p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-title-md text-slate-dark dark:text-white">{trip.departureCity} → {trip.arrivalCity}</h2><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">{trip.departureDate} · {trip.departureTime} · {formatMoney(trip.priceFcfa)}</p></div><span className={`badge ${trip.isActive === false ? 'badge-slate' : 'badge-green'}`}>{trip.isActive === false ? 'Archivé' : 'Publié'}</span></div><div className="mt-4 flex items-center justify-between border-t border-slate-border pt-3 dark:border-slate-800"><span className="font-body-sm text-slate-600 dark:text-slate-300">{trip.availableSeats ?? '—'} place(s) libres · {passengers.length} réservation(s)</span><button type="button" onClick={() => setFeedback('La modification et l’annulation de trajets ne sont pas encore prises en charge par l’API.')} className="btn btn-ghost btn-sm">Gérer</button></div></article>;
      })}</div> : <EmptyState icon="route" title="Aucun trajet publié" description="Publiez votre premier trajet pour le proposer aux passagers." action={<Link to="/dashboard/conducteur/publier" className="btn btn-primary mt-4">Publier un trajet</Link>} />}
    </>
  );
}

export default function UserDashboardPage() {
  const { user, bookings = [], trips = [], sendBookingMessage, loginUser, darkMode, setDarkMode } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname.replace(/\/+$/, '') || '/dashboard';
  const initialBookingId = new URLSearchParams(location.search).get('booking');
  const bookingId = path.match(/\/dashboard\/billet\/([^/]+)$/)?.[1];
  const query = useMemo(() => new URLSearchParams(location.search).get('q') || '', [location.search]);
  const approved = user?.driverStatus === 'APPROVED';
  const passengerBookings = bookings.filter((booking) => isPassengerBooking(booking, user));
  const walletBalance = 0;
  const contactBooking = (booking) => navigate(`/dashboard/messagerie?booking=${encodeURIComponent(booking.id)}`);

  if (path.endsWith('/messagerie')) {
    return <MessagesPage bookings={bookings} user={user} sendBookingMessage={sendBookingMessage} initialBookingId={initialBookingId} />;
  }
  if (path.endsWith('/portefeuille')) {
    return <WalletPage bookings={bookings} user={user} />;
  }
  if (path.endsWith('/devenir-conducteur')) {
    return <DriverApplicationPage user={user} loginUser={loginUser} />;
  }
  if (path.endsWith('/parametres')) {
    return <SettingsPage user={user} loginUser={loginUser} darkMode={darkMode} setDarkMode={setDarkMode} />;
  }
  if (bookingId) {
    return <BookingTicket bookings={bookings} bookingId={bookingId} />;
  }
  if (path.endsWith('/trajets')) {
    return <TripsPage user={user} bookings={bookings} onContact={contactBooking} initialQuery={query} />;
  }
  if (path.includes('/conducteur/')) {
    if (!approved) {
      return <><PageHeading eyebrow="Espace conducteur" title="Options conducteur verrouillées" description="L’accès sera disponible après validation de votre dossier." /><div className="card max-w-xl p-5"><StatusBadge status={user?.driverStatus || 'NONE'} /><p className="mt-3 font-body-md text-slate-600 dark:text-slate-300">Les options conducteur sont réservées aux comptes dont le statut est APPROVED.</p><Link to="/dashboard/devenir-conducteur" className="btn btn-primary mt-4">Suivre mon dossier</Link></div></>;
    }
    if (path.endsWith('/paiements')) return <WalletPage bookings={bookings} user={user} driverView />;
    return <DriverPages path={path} user={user} bookings={bookings} trips={trips} />;
  }
  return <DashboardOverview user={user} bookings={bookings} trips={trips} approved={approved} onContact={contactBooking} walletBalance={walletBalance} />;
}
