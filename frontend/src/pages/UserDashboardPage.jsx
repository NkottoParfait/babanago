import { useEffect, useMemo, useState } from 'react';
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
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        {eyebrow && <p className="font-label-sm uppercase tracking-[0.14em] text-primary dark:text-primary-fixed">{eyebrow}</p>}
        <h1 className="mt-1 font-headline-lg text-slate-dark dark:text-white">{title}</h1>
        {description && <p className="max-w-2xl mt-1 font-body-md text-slate-500 dark:text-slate-400">{description}</p>}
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
    <div className="flex flex-col items-center px-5 py-12 text-center card">
      <span className="text-5xl material-symbols-outlined text-primary/70 dark:text-primary-fixed">{icon}</span>
      <h2 className="mt-3 font-title-md text-slate-dark dark:text-white">{title}</h2>
      <p className="max-w-md mt-1 font-body-md text-slate-500 dark:text-slate-400">{description}</p>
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
    <div className="overflow-hidden card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left">
          <thead className="tracking-wide uppercase bg-surface-container-low text-label-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3 font-semibold">Trajet</th>
              <th className="px-5 py-3 font-semibold">Date & heure</th>
              <th className="px-5 py-3 font-semibold">Rôle</th>
              <th className="px-5 py-3 font-semibold">Statut</th>
              <th className="px-5 py-3 font-semibold text-right">Actions</th>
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
        <section className="p-5 mb-6 overflow-hidden border rounded-2xl border-primary/15 bg-gradient-to-r from-primary/10 via-white to-primary-fixed/30 dark:from-primary/20 dark:via-slate-900 dark:to-primary/10 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
          <div className="flex gap-4">
            <span className="flex items-center justify-center w-12 h-12 text-white shrink-0 rounded-2xl bg-primary">
              <span className="material-symbols-outlined">verified_user</span>
            </span>
            <div>
              <p className="tracking-wider uppercase font-label-sm text-primary dark:text-primary-fixed">Votre prochain rôle</p>
              <h2 className="mt-1 font-headline-sm text-slate-dark dark:text-white">Devenir conducteur vérifié</h2>
              <p className="max-w-xl mt-1 font-body-sm text-slate-600 dark:text-slate-300">Soumettez vos informations et celles de votre véhicule. Vous pourrez publier des trajets après validation de l’administration.</p>
              {user.driverStatus && user.driverStatus !== 'NONE' && <p className="mt-2"><StatusBadge status={user.driverStatus} /></p>}
            </div>
          </div>
          <Link to="/dashboard/devenir-conducteur" className="mt-4 btn btn-primary shrink-0 sm:mt-0">
            {user.driverStatus === 'PENDING' ? 'Suivre mon dossier' : 'Soumettre mon dossier'}
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </section>
      )}

      {approved && (
        <section className="grid gap-4 mb-6 xl:grid-cols-2">
          <Link to="/dashboard/conducteur/vehicule" className="flex items-center gap-4 p-5 card card-lift">
            <span className="flex items-center justify-center w-12 h-12 shrink-0 rounded-2xl bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-fixed"><span className="material-symbols-outlined">directions_car</span></span>
            <span className="flex-1 min-w-0">
              <span className="block tracking-wide uppercase font-label-sm text-slate-500 dark:text-slate-400">Mon véhicule</span>
              <strong className="block mt-1 truncate font-title-md text-slate-dark dark:text-white">{user.vehicles?.[0]?.brandModel || user.vehicle || 'Véhicule enregistré'}</strong>
              <span className="inline-flex mt-1 badge badge-green">Habilité & vérifié</span>
            </span>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>
          <Link to="/dashboard/conducteur/trajets" className="flex items-center gap-4 p-5 card card-lift">
            <span className="flex items-center justify-center w-12 h-12 shrink-0 rounded-2xl bg-vip-yellow/20 text-amber-700 dark:text-vip-yellow"><span className="material-symbols-outlined">route</span></span>
            <span className="flex-1 min-w-0">
              <span className="block tracking-wide uppercase font-label-sm text-slate-500 dark:text-slate-400">Trajet actif conducteur</span>
              <strong className="block mt-1 truncate font-title-md text-slate-dark dark:text-white">{activeDriverTrip ? `${activeDriverTrip.departureCity} → ${activeDriverTrip.arrivalCity}` : 'Aucun trajet actif'}</strong>
              <span className="block mt-1 font-body-sm text-slate-500 dark:text-slate-400">{activeDriverTrip ? `${activeDriverTrip.totalSeats - activeDriverTrip.availableSeats} place(s) réservée(s) · ${activeDriverBookings.length} passager(s)` : 'Vos trajets publiés apparaîtront ici'}</span>
            </span>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>
        </section>
      )}

      <section className="grid gap-4 mb-7 md:grid-cols-3">
        {cards.map((card) => (
          <article key={card.label} className="flex items-start gap-4 p-5 card">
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
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-headline-sm text-slate-dark dark:text-white">Mes trajets & réservations</h2>
            <p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Accédez rapidement à vos prochains échanges.</p>
          </div>
          <Link to="/dashboard/trajets" className="font-label-md text-primary hover:underline dark:text-primary-fixed">Tout afficher <span aria-hidden="true">→</span></Link>
        </div>
        {approved && (
          <div className="inline-flex p-1 mb-4 bg-white border rounded-xl border-slate-border dark:border-slate-700 dark:bg-slate-900" role="tablist" aria-label="Filtrer les trajets par rôle">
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
          <span className="absolute -translate-y-1/2 material-symbols-outlined left-3 top-1/2 text-slate-400">search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ville, destination, date…" className="pl-10 field h-11" />
        </label>
        <label className="flex items-center gap-2">
          <span className="font-label-sm text-slate-500 dark:text-slate-400">Statut</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="py-2 field h-11 min-w-36">
            <option value="ALL">Tous</option><option value="IN_PROGRESS">En cours</option><option value="UPCOMING">À venir</option><option value="COMPLETED">Terminés</option><option value="CANCELLED">Annulés</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="font-label-sm text-slate-500 dark:text-slate-400">Type</span>
          <select value={type} onChange={(event) => setType(event.target.value)} className="py-2 field h-11 min-w-36">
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
    return <EmptyState icon="confirmation_number" title="Billet introuvable" description="Cette réservation n’est pas présente dans votre session." action={<Link to="/dashboard/trajets" className="mt-4 btn btn-primary">Retour à mes trajets</Link>} />;
  }
  if (booking.status !== 'ACCEPTED') {
    return <EmptyState icon="hourglass_top" title="Billet non disponible" description="Le billet sera disponible une fois la réservation confirmée." action={<Link to="/dashboard/trajets" className="mt-4 btn btn-primary">Voir la réservation</Link>} />;
  }
  return (
    <>
      <PageHeading eyebrow="Réservation confirmée" title="Mon billet" description="Présentez les informations de réservation au point de départ." action={<button type="button" onClick={() => window.print()} className="btn btn-ghost"><span className="material-symbols-outlined">print</span>Imprimer</button>} />
      <article className="max-w-2xl mx-auto overflow-hidden card">
        <div className="p-6 text-white bg-brand-gradient"><p className="tracking-wider uppercase font-label-sm text-white/75">Billet Babana Go</p><h2 className="mt-2 font-headline-sm">{booking.trip?.departureCity} → {booking.trip?.arrivalCity}</h2><p className="mt-1 font-body-md text-white/80">{booking.trip?.departureDate} · {booking.trip?.departureTime}</p></div>
        <div className="grid gap-4 p-6 sm:grid-cols-2"><div><p className="uppercase font-label-sm text-slate-400">Voyageur</p><p className="mt-1 font-label-lg text-slate-dark dark:text-white">{booking.passengerName || booking.passenger?.fullName || 'Voyageur'}</p></div><div><p className="uppercase font-label-sm text-slate-400">Conducteur</p><p className="mt-1 font-label-lg text-slate-dark dark:text-white">{booking.trip?.driver?.fullName || 'Conducteur Babana Go'}</p></div><div><p className="uppercase font-label-sm text-slate-400">Places</p><p className="mt-1 font-label-lg text-slate-dark dark:text-white">{booking.seatsBooked || 1}</p></div><div><p className="uppercase font-label-sm text-slate-400">Référence</p><p className="mt-1 font-label-lg tabular-nums text-slate-dark dark:text-white">#{booking.id.slice(-8).toUpperCase()}</p></div><div className="sm:col-span-2"><p className="uppercase font-label-sm text-slate-400">Acompte enregistré</p><p className="mt-1 font-headline-sm tabular-nums text-primary dark:text-primary-fixed">{formatMoney(booking.depositFcfa)} · {booking.paymentMethod || 'Paiement à confirmer'}</p><p className="mt-2 font-body-sm text-slate-500 dark:text-slate-400">Le statut du paiement Mobile Money n’est pas fourni par l’API ; vérifiez votre reçu auprès de votre opérateur.</p></div></div>
        <div className="mx-6 perforation" />
        <div className="flex flex-wrap items-center justify-between gap-3 p-6"><StatusBadge status={booking.status} /><Link to="/dashboard/messagerie" className="btn btn-ghost btn-sm"><span className="material-symbols-outlined text-[17px]">chat</span>Contacter le conducteur</Link></div>
      </article>
    </>
  );
}

function MessagesPage({ bookings, user, sendBookingMessage, initialBookingId, fileReport }) {
  const conversations = bookings.filter((booking) => isPassengerBooking(booking, user) || isDriverBooking(booking, user));
  const [selectedId, setSelectedId] = useState(initialBookingId || conversations[0]?.id || null);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [proposal, setProposal] = useState({ price: '', seats: 1 });
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Retard ou absence au départ');
  const [reportDescription, setReportDescription] = useState('');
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

  const reportIssue = async (event) => {
    event.preventDefault();
    if (!active) return;

    const reportedId = isDriverBooking(active, user)
      ? active.passengerId || active.passenger?.id
      : active.trip?.driver?.id || active.trip?.driverId;
    const reportedName = isDriverBooking(active, user)
      ? active.passengerName || active.passenger?.fullName || 'Passager'
      : active.trip?.driver?.fullName || 'Conducteur';

    if (!reportedId) {
      setFeedback('Impossible d’identifier la personne concernée par ce litige.');
      return;
    }

    try {
      await fileReport({
        bookingId: active.id,
        reportedId,
        reportedName,
        tripRoute: `${active.trip?.departureCity || 'Départ'} → ${active.trip?.arrivalCity || 'Arrivée'}`,
        reason: reportReason,
        description: reportDescription,
      });
      setFeedback('Votre signalement a été transmis directement à l’administration.');
      setReportDescription('');
      setReportOpen(false);
    } catch (error) {
      setFeedback(error.response?.data?.message || 'Impossible d’envoyer le signalement.');
    }
  };

  return (
    <>
      <PageHeading eyebrow="Échanges" title="Messagerie & négociations" description="Retrouvez les conversations liées à vos réservations et coordonnez votre départ." />
      {feedback && <div role="status" className="p-3 mb-4 border rounded-xl border-primary/20 bg-primary/5 font-body-sm text-slate-700 dark:text-slate-200">{feedback}<button type="button" onClick={() => setFeedback('')} className="ml-3 font-bold underline text-primary dark:text-primary-fixed">Fermer</button></div>}
      {!conversations.length ? (
        <EmptyState icon="forum" title="Aucune conversation" description="La messagerie s’ouvrira ici lorsqu’une réservation sera créée." action={<Link to="/" className="mt-4 btn btn-primary">Trouver un trajet</Link>} />
      ) : (
        <div className="grid min-h-[620px] overflow-hidden rounded-2xl border border-slate-border bg-white shadow-md dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[300px_minmax(0,1fr)_260px]">
          <aside className="border-b border-slate-border dark:border-slate-800 lg:border-b-0 lg:border-r">
            <div className="p-4 border-b border-slate-border dark:border-slate-800"><h2 className="font-title-md text-slate-dark dark:text-white">Conversations</h2><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">{conversations.length} réservation(s)</p></div>
            <div className="max-h-64 overflow-y-auto lg:max-h-[540px]">
              {conversations.map((booking) => (
                <button key={booking.id} type="button" onClick={() => setSelectedId(booking.id)} className={`w-full border-b border-slate-border/60 p-4 text-left transition-colors dark:border-slate-800 ${active?.id === booking.id ? 'bg-primary/5 dark:bg-primary/10' : 'hover:bg-surface-container-low dark:hover:bg-slate-800'}`}>
                  <span className="flex items-center justify-between gap-2"><strong className="truncate font-label-lg text-slate-dark dark:text-white">{booking.trip?.departureCity} → {booking.trip?.arrivalCity}</strong><StatusBadge status={booking.status} /></span>
                  <span className="block mt-1 truncate font-body-sm text-slate-500 dark:text-slate-400">{booking.messages?.at(-1)?.content || `Échange avec ${isDriverBooking(booking, user) ? booking.passengerName || 'le passager' : booking.trip?.driver?.fullName || 'le conducteur'}`}</span>
                </button>
              ))}
            </div>
          </aside>
          {active && (
            <>
              <section className="flex min-h-[440px] flex-col">
                <div className="px-4 py-3 border-b border-slate-border dark:border-slate-800">
                  <p className="font-title-md text-slate-dark dark:text-white">{counterpart}</p>
                  <p className="font-body-sm text-slate-500 dark:text-slate-400">{active.trip?.departureCity} → {active.trip?.arrivalCity} · Réservation {active.id.slice(-6)}</p>
                </div>
                <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-surface-container-low/50 dark:bg-slate-950/40">
                  {(active.messages || []).length === 0 && <p className="p-4 text-center bg-white rounded-xl font-body-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">Commencez la conversation pour convenir du point de rendez-vous.</p>}
                  {(active.messages || []).map((item) => {
                    const mine = item.senderId === user.id;
                    return <div key={item.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}><span className="mb-1 font-label-sm text-slate-400">{item.senderName} · {item.time}</span><p className={`max-w-[85%] rounded-2xl px-4 py-2.5 font-body-md ${mine ? 'bg-primary text-white' : 'bg-white text-slate-dark shadow-sm dark:bg-slate-800 dark:text-slate-100'}`}>{item.content}</p></div>;
                  })}
                </div>
                <form onSubmit={send} className="flex gap-2 p-3 border-t border-slate-border dark:border-slate-800">
                  <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Écrire un message…" className="flex-1 field h-11" aria-label="Votre message" />
                  <button type="submit" className="px-3 btn btn-primary" aria-label="Envoyer"><span className="material-symbols-outlined">send</span></button>
                  <button type="button" onClick={() => setReportOpen(true)} className="px-3 btn btn-ghost text-alert-red" aria-label="Signaler un litige"><span className="material-symbols-outlined text-[18px]">flag</span></button>
                </form>
              </section>
              <aside className="p-4 border-t border-slate-border bg-surface-container-low/60 dark:border-slate-800 dark:bg-slate-950/40 lg:border-l lg:border-t-0">
                <h3 className="font-title-md text-slate-dark dark:text-white">Négociation</h3>
                <p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Tarif actuel : {formatMoney(active.trip?.priceFcfa)} · {active.seatsBooked || 1} place(s)</p>
                <form onSubmit={submitProposal} className="mt-4 space-y-3">
                  <label className="block"><span className="label">Proposer un tarif (FCFA)</span><input type="number" min="0" value={proposal.price} onChange={(event) => setProposal({ ...proposal, price: event.target.value })} placeholder={active.trip?.priceFcfa || 'Tarif'} className="field" /></label>
                  <label className="block"><span className="label">Places souhaitées</span><input type="number" min="1" max="8" value={proposal.seats} onChange={(event) => setProposal({ ...proposal, seats: event.target.value })} className="field" /></label>
                  <button type="submit" className="w-full btn btn-ghost">Proposer</button>
                  <p className="rounded-lg bg-vip-yellow/15 p-2.5 font-body-sm text-slate-600 dark:text-slate-300">Les négociations tarifaires ne sont pas encore reliées à une API : cette proposition n’engage pas l’autre partie.</p>
                </form>
              </aside>
            </>
          )}
        </div>
      )}
      {reportOpen && active && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <form onSubmit={reportIssue} className="w-full max-w-md modal-panel">
            <div className="flex items-start justify-between gap-3">
              <div><p className="eyebrow text-alert-red">Sécurité du trajet</p><h2 className="mt-2 font-headline-sm text-slate-dark dark:text-white">Signaler un litige</h2></div>
              <button type="button" onClick={() => setReportOpen(false)} className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-surface-container dark:hover:bg-slate-800" aria-label="Fermer"><span className="material-symbols-outlined">close</span></button>
            </div>
            <label className="mt-5 label">Motif</label>
            <select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="field"><option>Retard ou absence au départ</option><option>Désaccord sur l’acompte ou le tarif</option><option>Comportement inapproprié</option><option>Véhicule non conforme</option><option>Autre problème</option></select>
            <label className="mt-4 label" htmlFor="report-description">Description</label>
            <textarea id="report-description" required rows="4" value={reportDescription} onChange={(event) => setReportDescription(event.target.value)} className="resize-none field" placeholder="Décrivez précisément le problème rencontré" />
            <div className="flex justify-end gap-3 mt-6"><button type="button" onClick={() => setReportOpen(false)} className="btn btn-ghost btn-sm">Annuler</button><button type="submit" className="btn btn-danger btn-sm"><span className="material-symbols-outlined text-[18px]">report</span>Envoyer</button></div>
          </form>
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
      <div className="p-3 mb-5 border rounded-xl border-vip-yellow/40 bg-vip-yellow/10 font-body-sm text-slate-700 dark:text-slate-200"><strong>Mode démonstration :</strong> le dépôt, le rechargement et le remboursement ne sont pas encore connectés à un prestataire de paiement.</div>
      {feedback && <div role="status" className="p-3 mb-4 rounded-xl bg-primary/5 font-body-sm text-slate-700 dark:text-slate-200">{feedback}<button type="button" onClick={() => setFeedback('')} className="ml-3 font-bold underline text-primary dark:text-primary-fixed">Fermer</button></div>}
      <section className="grid gap-4 mb-6 md:grid-cols-3">
        {[['Solde disponible', '0 FCFA', 'account_balance_wallet'], ['Acomptes réservés', formatMoney(held), 'lock_clock'], ['Moyens de paiement', 'Mobile Money', 'payments']].map(([label, value, icon]) => (
          <article key={label} className="flex items-center gap-4 p-5 card"><span className="flex items-center justify-center h-11 w-11 rounded-xl bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-fixed"><span className="material-symbols-outlined">{icon}</span></span><div><p className="font-label-md text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 font-title-md text-slate-dark dark:text-white">{value}</p></div></article>
        ))}
      </section>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)]">
        <section className="p-5 card">
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Acomptes liés aux réservations</h2>
          {reservations.length ? <div className="mt-4 divide-y divide-slate-border dark:divide-slate-800">{reservations.map((booking) => <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-label-lg text-slate-dark dark:text-white">{booking.trip?.departureCity} → {booking.trip?.arrivalCity}</p><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Réservation {booking.id.slice(-6)} · {booking.trip?.departureDate || 'Date à confirmer'}</p></div><div className="text-right"><p className="font-title-md tabular-nums text-slate-dark dark:text-white">{formatMoney(booking.depositFcfa)}</p><StatusBadge status={booking.status} /></div></div>)}</div> : <p className="mt-3 font-body-md text-slate-500 dark:text-slate-400">Aucun acompte bloqué pour l’instant.</p>}
        </section>
        <section className="p-5 card">
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Actions portefeuille</h2>
          <label className="block mt-4"><span className="label">Montant (FCFA)</span><input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className="field" placeholder="Ex. 5 000" /></label>
          <label className="block mt-3"><span className="label">Moyen de paiement</span><select value={method} onChange={(event) => setMethod(event.target.value)} className="field"><option>Orange Money</option><option>MTN Mobile Money</option><option>Espèces au départ</option></select></label>
          <div className="grid grid-cols-2 gap-2 mt-4"><button type="button" onClick={() => saveRequest('RECHARGE')} className="px-3 btn btn-primary">Recharger</button><button type="button" onClick={() => saveRequest('REFUND')} className="px-3 btn btn-ghost">Demander un remboursement</button></div>
        </section>
      </div>
      <section className="mt-6">
        <h2 className="mb-3 font-headline-sm text-slate-dark dark:text-white">Historique des demandes</h2>
        {wallet.transactions.length ? <div className="px-5 divide-y card divide-slate-border dark:divide-slate-800">{wallet.transactions.map((transaction) => <div key={transaction.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-label-lg text-slate-dark dark:text-white">{transaction.kind === 'RECHARGE' ? 'Recharge demandée' : 'Remboursement demandé'} · {transaction.method}</p><p className="font-body-sm text-slate-500 dark:text-slate-400">{new Date(transaction.date).toLocaleString('fr-FR')}</p></div><div className="text-right"><p className="font-title-md tabular-nums text-slate-dark dark:text-white">{formatMoney(transaction.amount)}</p><StatusBadge status={transaction.status} /></div></div>)}</div> : <p className="p-5 card font-body-md text-slate-500 dark:text-slate-400">Aucune demande de transaction.</p>}
      </section>
    </>
  );
}

function DriverApplicationPage({ user, loginUser }) {
  const draftKey = `babana_driver_draft_${user.id}`;
  const initialDraft = (() => {
    try { return JSON.parse(localStorage.getItem(draftKey) || '{}'); } catch { return {}; }
  })();

  const [step, setStep] = useState(Number(initialDraft.step) || 1);
  const [cni, setCni] = useState(initialDraft.cni ?? user.cniNumber ?? '');
  const [cniIssueDate, setCniIssueDate] = useState(initialDraft.cniIssueDate ?? '');
  const [cniExpiryDate, setCniExpiryDate] = useState(initialDraft.cniExpiryDate ?? '');
  const [license, setLicense] = useState(initialDraft.license ?? user.licenseNumber ?? '');
  const [licenseIssueDate, setLicenseIssueDate] = useState(initialDraft.licenseIssueDate ?? '');
  const [licenseExpiryDate, setLicenseExpiryDate] = useState(initialDraft.licenseExpiryDate ?? '');
  const [vehicle, setVehicle] = useState(initialDraft.vehicle ?? user.vehicles?.[0]?.brandModel ?? '');
  const [plate, setPlate] = useState(initialDraft.plate ?? user.vehicles?.[0]?.plateNumber ?? '');
  const [color, setColor] = useState(initialDraft.color ?? user.vehicles?.[0]?.color ?? '');
  const [seats, setSeats] = useState(initialDraft.seats ?? String(user.vehicles?.[0]?.seats || 4));
  const [hasAC, setHasAC] = useState(initialDraft.hasAC ?? user.vehicles?.[0]?.hasAC ?? false);
  const [hasTrunk, setHasTrunk] = useState(initialDraft.hasTrunk ?? user.vehicles?.[0]?.hasTrunk ?? true);
  const [bio, setBio] = useState(initialDraft.bio ?? user.driverBio ?? '');
  const [documents, setDocuments] = useState({});
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify({
      step, cni, cniIssueDate, cniExpiryDate, license, licenseIssueDate, licenseExpiryDate, vehicle, plate, color, seats, hasAC, hasTrunk, bio,
    }));
  }, [draftKey, step, cni, cniIssueDate, cniExpiryDate, license, licenseIssueDate, licenseExpiryDate, vehicle, plate, color, seats, hasAC, hasTrunk, bio]);

  const steps = [
    { title: 'Identité CNI', icon: 'badge' },
    { title: 'Permis de conduire', icon: 'directions_car' },
    { title: 'Véhicule', icon: 'garage' },
    { title: 'Récapitulatif', icon: 'task_alt' },
  ];

  const documentFields = {
    cniDocument: 'Photo ou PDF de la CNI',
    licenseDocument: 'Photo ou PDF du permis',
    registrationDocument: 'Carte grise',
    insuranceDocument: 'Attestation d’assurance',
    technicalInspection: 'Contrôle technique',
  };

  const setDocument = (field, file) => {
    setDocuments((current) => ({ ...current, [field]: file || null }));
  };

  const validateStep = () => {
    if (step === 1 && (!cni.trim() || !cniIssueDate || !cniExpiryDate)) {
      setFeedback('Complétez le numéro, la date d’émission et la date de validité de la CNI.');
      return false;
    }
    if (step === 1 && !documents.cniDocument && !user.cniDocumentUrl) {
      setFeedback('Ajoutez une photo ou un PDF de votre CNI.');
      return false;
    }
    if (step === 2 && (!license.trim() || !licenseIssueDate || !licenseExpiryDate)) {
      setFeedback('Complétez les informations et les dates de validité du permis.');
      return false;
    }
    if (step === 2 && !documents.licenseDocument && !user.licenseDocumentUrl) {
      setFeedback('Ajoutez une photo ou un PDF de votre permis.');
      return false;
    }
    if (step === 3 && (!vehicle.trim() || !plate.trim() || Number(seats) < 1)) {
      setFeedback('Renseignez la marque, l’immatriculation et le nombre de places.');
      return false;
    }
    setFeedback('');
    return true;
  };

  const nextStep = () => {
    if (validateStep()) setStep((current) => Math.min(4, current + 1));
  };

  const submit = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    setFeedback('');
    setBusy(true);
    try {
      const form = new FormData();
      form.append('cniNumber', cni.trim());
      form.append('cniIssueDate', cniIssueDate);
      form.append('cniExpiryDate', cniExpiryDate);
      form.append('licenseNumber', license.trim());
      form.append('licenseIssueDate', licenseIssueDate);
      form.append('licenseExpiryDate', licenseExpiryDate);
      form.append('brandModel', vehicle.trim());
      form.append('plateNumber', plate.trim());
      form.append('color', color.trim() || 'Non renseignée');
      form.append('seats', String(seats));
      form.append('hasAC', String(hasAC));
      form.append('hasTrunk', String(hasTrunk));
      form.append('driverBio', bio.trim());
      Object.entries(documents).forEach(([field, file]) => {
        if (file) form.append(field, file);
      });

      const { data } = await api.post('/auth/apply-driver', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      loginUser(data.user, localStorage.getItem('token') || 'demo-jwt-token');
      localStorage.removeItem(draftKey);
      setDocuments({});
      setSubmissionSuccess(true);
      setFeedback(data.message || 'Dossier soumis. En attente de validation.');
    } catch (error) {
      setFeedback(error.response?.data?.message || 'La soumission du dossier a échoué. Vérifiez votre connexion et réessayez.');
    } finally {
      setBusy(false);
    }
  };

  const progress = (step / steps.length) * 100;
  const canEdit = user.driverStatus !== 'APPROVED';

  const DocumentPicker = ({ field, label, existingUrl }) => {
    const file = documents[field];
    const previewUrl = file ? URL.createObjectURL(file) : null;
    return (
      <div className="p-4 border rounded-xl border-slate-border/80 dark:border-slate-700">
        <div className="flex items-start justify-between gap-3">
          <div><p className="font-label-lg text-slate-dark dark:text-white">{label}</p><p className="mt-1 text-xs text-slate-500">PDF, JPG, PNG ou WEBP, 8 Mo maximum.</p></div>
          {file && <button type="button" onClick={() => setDocument(field, null)} className="btn btn-ghost btn-sm"><span className="material-symbols-outlined text-[17px]">delete</span>Supprimer</button>}
        </div>
        <input
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          onChange={(event) => setDocument(field, event.target.files?.[0] || null)}
          className="block w-full mt-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:font-semibold file:text-on-primary"
        />
        {(previewUrl || existingUrl) && (
          <a href={previewUrl || resolveUploadUrl(existingUrl)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-3 py-2 mt-3 text-sm font-semibold rounded-lg bg-primary/5 text-primary dark:text-primary-fixed"><span className="material-symbols-outlined text-[18px]">visibility</span>Aperçu du document</a>
        )}
      </div>
    );
  };

  return (
    <>
      <PageHeading eyebrow="Parcours conducteur" title="Devenir conducteur" description="Complétez les quatre étapes et transmettez les pièces demandées." />
      {feedback && <div role="status" className="p-3 mb-4 rounded-xl bg-primary/5 font-body-sm text-slate-700 dark:text-slate-200">{feedback}</div>}

      {user.driverStatus === 'PENDING' && <div className="flex items-start gap-3 p-5 mb-5 card border-vip-yellow/40 bg-vip-yellow/10"><span className="material-symbols-outlined text-amber-700 dark:text-vip-yellow">pending</span><div><h2 className="font-title-md text-slate-dark dark:text-white">Dossier en cours d’examen</h2><p className="mt-1 font-body-md text-slate-600 dark:text-slate-300">Vous pouvez encore mettre à jour les informations puis transmettre une nouvelle version.</p></div></div>}
      {user.driverStatus === 'APPROVED' && <div className="flex flex-wrap items-center justify-between gap-4 p-5 mb-5 card"><div><h2 className="font-title-md text-slate-dark dark:text-white">Votre habilitation est validée</h2><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Vos outils conducteur sont disponibles.</p></div><Link to="/dashboard/conducteur/trajets" className="btn btn-primary">Accéder à l’espace conducteur</Link></div>}

      {canEdit && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,.65fr)]">
          <form onSubmit={submit} className="p-5 card sm:p-6">
            <div className="mb-6">
              <div className="flex items-center justify-between gap-3"><p className="font-label-lg text-slate-dark dark:text-white">Étape {step} sur {steps.length}</p><p className="font-title-md text-primary dark:text-primary-fixed">{Math.round(progress)}%</p></div>
              <div className="h-2 mt-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full transition-all duration-500 rounded-full bg-primary" style={{ width: `${progress}%` }} /></div>
              <ol className="mt-4 space-y-3">
                {steps.map((item, index) => {
                  const number = index + 1;
                  const state = number < step ? 'Terminée' : number === step ? 'En cours' : 'À venir';
                  return <li key={item.title} className={`rounded-xl border p-2 text-center ${number === step ? 'border-primary bg-primary/5 dark:bg-primary/10' : number < step ? 'border-primary/30 bg-primary/5' : 'border-slate-border/70 dark:border-slate-700'}`}><span className="material-symbols-outlined text-[18px] text-primary dark:text-primary-fixed">{item.icon}</span><p className="mt-1 text-xs font-bold truncate">{item.title}</p><p className="mt-0.5 text-[10px] text-slate-500">{state}</p></li>;
                })}
              </ol>
            </div>

            {step === 1 && <section className="space-y-4"><h2 className="font-headline-sm text-slate-dark dark:text-white">Identité et CNI</h2><div className="grid gap-4 sm:grid-cols-3"><label><span className="label">Numéro CNI</span><input required value={cni} onChange={(event) => setCni(event.target.value)} className="field" placeholder="Numéro figurant sur la CNI" /></label><label><span className="label">Date d’émission</span><input required type="date" value={cniIssueDate} onChange={(event) => setCniIssueDate(event.target.value)} className="field" /></label><label><span className="label">Date de validité</span><input required type="date" value={cniExpiryDate} onChange={(event) => setCniExpiryDate(event.target.value)} className="field" /></label></div><DocumentPicker field="cniDocument" label={documentFields.cniDocument} existingUrl={user.cniDocumentUrl} /></section>}

            {step === 2 && <section className="space-y-4"><h2 className="font-headline-sm text-slate-dark dark:text-white">Permis de conduire</h2><div className="grid gap-4 sm:grid-cols-3"><label><span className="label">Numéro de permis</span><input required value={license} onChange={(event) => setLicense(event.target.value)} className="field" /></label><label><span className="label">Date d’émission</span><input required type="date" value={licenseIssueDate} onChange={(event) => setLicenseIssueDate(event.target.value)} className="field" /></label><label><span className="label">Date de validité</span><input required type="date" value={licenseExpiryDate} onChange={(event) => setLicenseExpiryDate(event.target.value)} className="field" /></label></div><DocumentPicker field="licenseDocument" label={documentFields.licenseDocument} existingUrl={user.licenseDocumentUrl} /></section>}

            {step === 3 && <section className="space-y-4"><h2 className="font-headline-sm text-slate-dark dark:text-white">Véhicule et pièces</h2><div className="grid gap-4 sm:grid-cols-2"><label><span className="label">Marque & modèle</span><input required value={vehicle} onChange={(event) => setVehicle(event.target.value)} className="field" placeholder="Ex. Toyota Corolla" /></label><label><span className="label">Immatriculation</span><input required value={plate} onChange={(event) => setPlate(event.target.value)} className="field" placeholder="Ex. LT 4521 AB" /></label><label><span className="label">Couleur</span><input value={color} onChange={(event) => setColor(event.target.value)} className="field" /></label><label><span className="label">Places passagers</span><input type="number" min="1" max="8" required value={seats} onChange={(event) => setSeats(event.target.value)} className="field" /></label></div><div className="grid gap-3 sm:grid-cols-2"><label className="flex items-center gap-3 p-3 border rounded-xl border-slate-border dark:border-slate-700"><input type="checkbox" checked={hasAC} onChange={(event) => setHasAC(event.target.checked)} className="accent-primary" />Climatisation</label><label className="flex items-center gap-3 p-3 border rounded-xl border-slate-border dark:border-slate-700"><input type="checkbox" checked={hasTrunk} onChange={(event) => setHasTrunk(event.target.checked)} className="accent-primary" />Grand coffre</label></div><label className="block"><span className="label">Présentation (facultatif)</span><textarea rows="3" value={bio} onChange={(event) => setBio(event.target.value)} className="field" placeholder="Votre expérience et les axes habituels" /></label><div className="grid gap-4 sm:grid-cols-2"><DocumentPicker field="registrationDocument" label={documentFields.registrationDocument} existingUrl={user.vehicles?.[0]?.registrationDocumentUrl} /><DocumentPicker field="insuranceDocument" label={documentFields.insuranceDocument} existingUrl={user.vehicles?.[0]?.insuranceDocumentUrl} /><DocumentPicker field="technicalInspection" label={documentFields.technicalInspection} existingUrl={user.vehicles?.[0]?.technicalInspectionUrl} /></div></section>}

            {step === 4 && <section className="space-y-4"><h2 className="font-headline-sm text-slate-dark dark:text-white">Récapitulatif</h2><div className="grid gap-3 sm:grid-cols-2"><div className="p-4 rounded-xl bg-surface-container-low dark:bg-slate-800"><p className="text-xs text-slate-500">CNI</p><p className="mt-1 font-label-lg">{cni}</p><p className="mt-1 text-xs text-slate-500">Valable jusqu’au {cniExpiryDate || 'non renseignée'}</p></div><div className="p-4 rounded-xl bg-surface-container-low dark:bg-slate-800"><p className="text-xs text-slate-500">Permis</p><p className="mt-1 font-label-lg">{license}</p><p className="mt-1 text-xs text-slate-500">Valable jusqu’au {licenseExpiryDate || 'non renseignée'}</p></div><div className="p-4 sm:col-span-2 rounded-xl bg-surface-container-low dark:bg-slate-800"><p className="text-xs text-slate-500">Véhicule</p><p className="mt-1 font-label-lg">{vehicle} • {plate} • {seats} places</p><p className="mt-1 text-xs text-slate-500">{color || 'Couleur non renseignée'} • {hasAC ? 'Climatisation' : 'Sans climatisation'}</p></div></div><p className="p-4 border font-body-sm text-slate-600 rounded-xl border-primary/20 bg-primary/5 dark:text-slate-300">Votre dossier sera immédiatement visible par l’administration. Les pièces remplacées seront mises à jour lors de cette soumission.</p></section>}

            <div className="flex flex-wrap justify-between gap-3 mt-6"><button type="button" disabled={step === 1} onClick={() => setStep((current) => Math.max(1, current - 1))} className="btn btn-ghost"><span className="material-symbols-outlined text-[18px]">arrow_back</span>Précédent</button>{step < 4 ? <button type="button" onClick={nextStep} className="btn btn-primary">Suivant<span className="material-symbols-outlined text-[18px]">arrow_forward</span></button> : <button disabled={busy} type="submit" className="btn btn-primary">{busy ? 'Transmission en cours...' : 'Soumettre le dossier'}<span className="material-symbols-outlined text-[18px]">send</span></button>}</div>
          </form>
          <aside className="p-5 h-fit card"><h2 className="font-headline-sm text-slate-dark dark:text-white">Progression du dossier</h2><ol class="mt-4 space-y-3">{steps.map((item, index) => <li key={item.title} className="flex items-center gap-3"><span className={`flex h-8 w-8 items-center justify-center rounded-full ${index + 1 <= step ? 'bg-primary text-on-primary' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}><span className="material-symbols-outlined text-[18px]">{index + 1 < step ? 'check' : item.icon}</span></span><span className="font-label-md text-slate-700 dark:text-slate-300">{item.title}</span></li>)}</ol></aside>
        </div>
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
      {feedback && <div role="status" className="p-3 mb-4 rounded-xl bg-primary/5 font-body-sm text-slate-700 dark:text-slate-200">{feedback}</div>}
      <form onSubmit={save} className="max-w-3xl space-y-5">
        <section className="p-5 card">
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Informations personnelles</h2>
          <p className="mt-2 font-body-sm text-slate-500 dark:text-slate-400">L’API actuelle ne permet pas encore de synchroniser les modifications de profil avec le serveur.</p>
          <div className="grid gap-4 mt-4 sm:grid-cols-2">
            <label><span className="label">Nom complet</span><input required value={name} onChange={(event) => setName(event.target.value)} className="field" /></label>
            <label><span className="label">Téléphone</span><input value={phone} onChange={(event) => setPhone(event.target.value)} className="field" /></label>
            <label className="sm:col-span-2"><span className="label">Adresse e-mail</span><input disabled value={user.email || ''} className="field opacity-70" /><span className="block mt-1 font-body-sm text-slate-500">La modification de l’adresse e-mail n’est pas disponible.</span></label>
          </div>
        </section>
        <section className="p-5 card">
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Préférences</h2>
          <label className="flex items-center justify-between gap-4 mt-4"><span><strong className="block font-label-md text-slate-dark dark:text-white">Mode sombre / nuit</strong><small className="font-body-sm text-slate-500 dark:text-slate-400">Enregistré automatiquement pour cet appareil</small></span><button type="button" role="switch" aria-checked={darkMode} onClick={() => setDarkMode(!darkMode)} className={`relative h-7 w-12 rounded-full transition-colors ${darkMode ? 'bg-primary' : 'bg-slate-300'}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${darkMode ? 'translate-x-6' : 'translate-x-1'}`} /></button></label>
          <label className="flex items-center gap-3 mt-5"><input type="checkbox" checked={notifications} onChange={(event) => setNotifications(event.target.checked)} className="w-4 h-4 accent-primary" /><span className="font-label-md text-slate-700 dark:text-slate-200">Recevoir les notifications dans l’application</span></label>
        </section>
        <section className="flex flex-wrap items-center justify-between gap-4 p-5 card">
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
    return <DriverSpacePage />;
  }
  if (path.endsWith('/vehicule')) {
    return <DriverPages path={path} user={user} bookings={bookings} trips={trips} />;
  }
  if (path.endsWith('/habilitation')) {
    return <DriverPages path={path} user={user} bookings={bookings} trips={trips} />;
  }
  return (
    <>
      <PageHeading eyebrow="Espace conducteur" title="Mes trajets publiés" description="Gérez vos départs et suivez les réservations de vos passagers." action={<Link to="/dashboard/conducteur/publier" className="btn btn-primary"><span className="material-symbols-outlined">add</span>Publier un trajet</Link>} />
      {feedback && <div role="status" className="p-3 mb-4 rounded-xl bg-primary/5 font-body-sm">{feedback}</div>}
      {ownTrips.length ? <div className="grid gap-4 lg:grid-cols-2">{ownTrips.map((trip) => {
        const passengers = bookings.filter((booking) => booking.trip?.id === trip.id);
        return <article key={trip.id} className="p-5 card"><div className="flex items-start justify-between gap-3"><div><h2 className="font-title-md text-slate-dark dark:text-white">{trip.departureCity} → {trip.arrivalCity}</h2><p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">{trip.departureDate} · {trip.departureTime} · {formatMoney(trip.priceFcfa)}</p></div><span className={`badge ${trip.isActive === false ? 'badge-slate' : 'badge-green'}`}>{trip.isActive === false ? 'Archivé' : 'Publié'}</span></div><div className="flex items-center justify-between pt-3 mt-4 border-t border-slate-border dark:border-slate-800"><span className="font-body-sm text-slate-600 dark:text-slate-300">{trip.availableSeats ?? 'Non renseigné'} place(s) libres · {passengers.length} réservation(s)</span><button type="button" onClick={() => setFeedback('La modification et l’annulation de trajets ne sont pas encore prises en charge par l’API.')} className="btn btn-ghost btn-sm">Gérer</button></div></article>;
      })}</div> : <EmptyState icon="route" title="Aucun trajet publié" description="Publiez votre premier trajet pour le proposer aux passagers." action={<Link to="/dashboard/conducteur/publier" className="mt-4 btn btn-primary">Publier un trajet</Link>} />}
    </>
  );
}

const resolveUploadUrl = (url) => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const apiBase = api.defaults.baseURL || '';
  const backendBase = apiBase.replace(/\/api\/?$/, '');
  return `${backendBase}${url}`;
};

export default function UserDashboardPage() {
  const { user, bookings = [], trips = [], sendBookingMessage, fileReport, loginUser, darkMode, setDarkMode } = useApp();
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
    return <MessagesPage bookings={bookings} user={user} sendBookingMessage={sendBookingMessage} fileReport={fileReport} initialBookingId={initialBookingId} />;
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
      return <><PageHeading eyebrow="Espace conducteur" title="Options conducteur verrouillées" description="L’accès sera disponible après validation de votre dossier." /><div className="max-w-xl p-5 card"><StatusBadge status={user?.driverStatus || 'NONE'} /><p className="mt-3 font-body-md text-slate-600 dark:text-slate-300">Les options conducteur sont réservées aux comptes dont le statut est APPROVED.</p></div></>;
    }
    if (path.endsWith('/publier')) return <DriverSpacePage />;
    if (path.endsWith('/paiements')) return <WalletPage bookings={bookings} user={user} driverView />;
    return <DriverPages path={path} user={user} bookings={bookings} trips={trips} />;
  }
  return <DashboardOverview user={user} bookings={bookings} trips={trips} approved={approved} onContact={contactBooking} walletBalance={walletBalance} />;
}
