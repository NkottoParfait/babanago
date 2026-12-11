import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import useReveal from '../hooks/useReveal';

export default function TripDetailsPage() {
  const { id } = useParams();
  const { trips, user, addBooking } = useApp();
  const navigate = useNavigate();

  const trip = trips.find((t) => t.id === id) || trips[0];
  const [seats, setSeats] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('MTN MoMo');
  const [pickupNote, setPickupNote] = useState('');
  const [guestPrompt, setGuestPrompt] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useReveal([trip?.id]);

  if (!trip) return null;

  const totalFcfa = trip.priceFcfa * seats;
  const depositFcfa = Math.round((totalFcfa * trip.depositPercent) / 100);
  const remainingFcfa = totalFcfa - depositFcfa;

  const handleBook = async (e) => {
    e.preventDefault();
    setBookingError('');
    if (!user) {
      setGuestPrompt(true);
      return;
    }
    setIsBooking(true);
    try {
      await addBooking(trip, seats, paymentMethod, pickupNote);
      setBookingSuccess(true);
    } catch (error) {
      setBookingError(error.response?.data?.message || 'Impossible d’effectuer la réservation.');
    } finally {
      setIsBooking(false);
    }
  };

  const stepper = 'flex h-9 w-9 items-center justify-center rounded-lg transition-all duration-200 disabled:opacity-40';

  return (
    <>
      {bookingSuccess && (
        <div className="modal-backdrop z-[80]" role="dialog" aria-modal="true" aria-labelledby="booking-success-title">
          <div className="modal-panel text-center">
            <span className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary dark:text-primary-fixed">
              <span className="absolute inset-0 animate-ping-soft rounded-full bg-primary/20" />
              <span className="material-symbols-outlined animate-pop text-[44px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
            </span>
            <p className="eyebrow mt-4 justify-center">Réservation enregistrée</p>
            <h2 id="booking-success-title" className="mt-1 font-headline-lg text-[28px] leading-tight">Votre place est réservée</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{seats} place{seats > 1 ? 's' : ''} pour {trip.departureCity} → {trip.arrivalCity}. Le conducteur peut maintenant confirmer les détails.</p>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => setBookingSuccess(false)} className="btn btn-ghost">Continuer</button>
              <button type="button" onClick={() => navigate('/reservations')} className="btn btn-primary">Voir ma réservation</button>
            </div>
          </div>
        </div>
      )}

      {/* Bandeau d'en-tête */}
      <section className="relative overflow-hidden bg-ink pb-24 pt-8 text-white lg:pb-28 lg:pt-12">
        <div className="pointer-events-none absolute inset-0 bg-brand-gradient opacity-60" />
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" />
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-30 [background-size:22px_22px]" />
        <div className="page relative">
          <div className="mb-space-lg flex animate-fade-up items-center gap-2 font-body-sm text-white/70">
            <Link className="group flex items-center gap-1 transition-colors hover:text-primary-fixed" to="/">
              <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:-translate-x-1">arrow_back</span>
              Retour aux trajets
            </Link>
            <span>/</span>
            <span className="font-semibold text-white">{trip.departureCity} → {trip.arrivalCity}</span>
          </div>

          <div className="flex animate-fade-up flex-wrap items-center gap-2" style={{ animationDelay: '0.08s' }}>
            {trip.driver.subscriptionTier === 'VIP' && (
              <span className="badge bg-vip-yellow font-bold text-slate-dark shadow-glow-yellow">
                <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
                VIP Super Conducteur
              </span>
            )}
            <span className="badge border border-white/20 bg-white/10 text-white backdrop-blur">{trip.departureDate} • {trip.durationLabel}</span>
            <span className="badge bg-primary-fixed text-on-primary-fixed">{trip.availableSeats} place(s) disponible(s)</span>
          </div>

          <h1 className="mt-4 animate-fade-up font-headline-lg text-headline-lg-mobile md:text-[52px] md:leading-[56px]" style={{ animationDelay: '0.16s' }}>
            {trip.departureCity} <span className="mx-2 text-primary-fixed">→</span> {trip.arrivalCity}
          </h1>
        </div>
      </section>

      <div className="page relative -mt-16 pb-space-xl lg:-mt-20">
        <div className="grid grid-cols-1 items-start gap-space-lg lg:grid-cols-12">
          {/* Colonne gauche */}
          <div className="space-y-space-lg lg:col-span-8">
            <div className="reveal card p-space-lg">
              <div className="grid grid-cols-[auto_1fr] gap-x-5">
                <div className="flex flex-col items-center py-1.5">
                  <span className="material-symbols-outlined text-primary dark:text-primary-fixed">trip_origin</span>
                  <span className="my-1 min-h-[64px] flex-1 border-l-2 border-dashed border-primary/40" />
                  <span className="material-symbols-outlined text-alert-red" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                </div>
                <div className="flex flex-col justify-between gap-6">
                  <div>
                    <div className="font-display text-2xl font-semibold tabular-nums text-slate-dark dark:text-white">{trip.departureTime} — {trip.departureCity}</div>
                    <div className="font-body-sm text-on-surface-variant dark:text-slate-400">Point relais : {trip.departurePoint}</div>
                  </div>
                  <div>
                    <div className="font-display text-2xl font-semibold tabular-nums text-slate-dark dark:text-white">{trip.arrivalTime} — {trip.arrivalCity}</div>
                    <div className="font-body-sm text-on-surface-variant dark:text-slate-400">Point d'arrivée : {trip.arrivalPoint}</div>
                  </div>
                </div>
              </div>
              <div className="perforation mt-space-md flex flex-wrap gap-3 pt-space-md font-body-sm text-on-surface-variant dark:text-slate-300">
                <span className="badge badge-slate"><span className="material-symbols-outlined text-[16px]">directions_car</span>{trip.vehicleLabel}</span>
                <span className="badge badge-green"><span className="material-symbols-outlined text-[16px]">bolt</span>{trip.instantBooking ? 'Confirmation instantanée' : 'Validation par le conducteur'}</span>
              </div>
            </div>

            <div className="reveal card p-space-lg" style={{ '--d': '100ms' }}>
              <h2 className="mb-space-md font-headline-sm text-slate-dark dark:text-white">À propos du conducteur</h2>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-space-md">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-secondary-container font-headline-md text-on-secondary-container shadow-lg ring-4 ring-primary/15">
                    {trip.driver.avatarUrl ? <img src={trip.driver.avatarUrl} alt={trip.driver.fullName} className="h-full w-full object-cover" /> : trip.driver.initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-title-md text-slate-dark dark:text-white">{trip.driver.fullName}</span>
                      <span className="material-symbols-outlined text-[20px] text-primary dark:text-primary-fixed" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                    </div>
                    <div className="flex items-center gap-1 font-label-md text-on-surface-variant dark:text-slate-400">
                      <span className="material-symbols-outlined text-[18px] text-vip-yellow" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      <span className="font-bold text-slate-dark dark:text-white">{trip.driver.ratingAvg}</span>
                      <span>({trip.driver.ratingCount} avis vérifiés)</span>
                    </div>
                  </div>
                </div>
                <span className="badge badge-green px-3 py-1.5">
                  <span className="material-symbols-outlined text-[16px]">shield_person</span>
                  CNI & Permis vérifiés
                </span>
              </div>
              <p className="mt-space-md font-body-md text-on-surface-variant dark:text-slate-300">{trip.driver.driverBio}</p>
            </div>

            <div className="reveal grid gap-space-md sm:grid-cols-3" style={{ '--d': '160ms' }}>
              {[
                ['lock', 'Acompte sécurisé', 'Orange Money ou MTN MoMo'],
                ['support_agent', 'Support 7j/7', 'Une équipe à votre écoute'],
                ['undo', 'Remboursement garanti', 'En cas d’imprévu'],
              ].map(([icon, title, text]) => (
                <div key={title} className="card card-lift flex items-center gap-3 p-space-md">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:text-primary-fixed">
                    <span className="material-symbols-outlined">{icon}</span>
                  </span>
                  <div>
                    <p className="font-label-lg text-slate-dark dark:text-white">{title}</p>
                    <p className="font-body-sm text-on-surface-variant dark:text-slate-400">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Colonne droite : réservation */}
          <div className="reveal card sticky top-24 overflow-hidden shadow-xl lg:col-span-4" style={{ '--d': '120ms' }}>
            <div className="bg-brand-gradient p-space-lg text-white">
              <p className="font-label-md uppercase tracking-wider text-primary-fixed">Tarif par place</p>
              <p className="mt-1 font-display text-4xl font-semibold tabular-nums">
                {trip.priceFcfa.toLocaleString('fr-FR')} <span className="font-sans text-base font-bold">FCFA</span>
              </p>
            </div>

            <form onSubmit={handleBook} className="space-y-space-md p-space-lg">
              {bookingError && (
                <div className="badge badge-red w-full animate-scale-in rounded-xl p-3 normal-case" role="alert">
                  {bookingError}
                </div>
              )}

              <div>
                <label className="label">Nombre de places</label>
                <div className="flex h-12 items-center justify-between rounded-xl border border-slate-border bg-surface-container-low px-2 dark:border-slate-700 dark:bg-slate-900">
                  <button type="button" onClick={() => setSeats((count) => Math.max(1, count - 1))} disabled={seats <= 1} className={`${stepper} border border-slate-border hover:border-primary hover:text-primary dark:border-slate-700`} aria-label="Retirer une place"><span className="material-symbols-outlined text-[18px]">remove</span></button>
                  <strong key={seats} className="animate-pop tabular-nums text-slate-dark dark:text-white">{seats} place{seats > 1 ? 's' : ''}</strong>
                  <button type="button" onClick={() => setSeats((count) => Math.min(trip.availableSeats, count + 1))} disabled={seats >= trip.availableSeats} className={`${stepper} bg-primary text-on-primary hover:scale-110`} aria-label="Ajouter une place"><span className="material-symbols-outlined text-[18px]">add</span></button>
                </div>
              </div>

              <div>
                <label className="label">Moyen de paiement de l'acompte</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="field">
                  <option value="MTN MoMo">MTN Mobile Money (MoMo)</option>
                  <option value="Orange Money">Orange Money (OM)</option>
                </select>
              </div>

              <div>
                <label className="label">Précision lieu de rendez-vous (optionnel)</label>
                <input type="text" value={pickupNote} onChange={(e) => setPickupNote(e.target.value)} placeholder="Ex. Devant la station Total Deïdo" className="field" />
              </div>

              <div className="panel-soft space-y-2 p-space-md tabular-nums">
                <div className="flex justify-between font-body-sm text-on-surface-variant dark:text-slate-400">
                  <span>Montant total ({seats} place{seats > 1 ? 's' : ''})</span>
                  <span className="font-semibold text-slate-dark dark:text-white">{totalFcfa.toLocaleString('fr-FR')} FCFA</span>
                </div>
                <div className="flex justify-between font-label-md text-primary dark:text-primary-fixed">
                  <span>Acompte requis ({trip.depositPercent}%)</span>
                  <span className="font-bold">{depositFcfa.toLocaleString('fr-FR')} FCFA</span>
                </div>
                <div className="perforation flex justify-between pt-2 font-body-sm text-on-surface-variant dark:text-slate-400">
                  <span>Solde au départ</span>
                  <span>{remainingFcfa.toLocaleString('fr-FR')} FCFA</span>
                </div>
              </div>

              {guestPrompt && !user && (
                <div className="animate-scale-in space-y-2 rounded-xl border border-vip-yellow bg-vip-yellow/15 p-space-md text-slate-dark dark:text-white">
                  <div className="flex items-center gap-1 font-label-lg">
                    <span className="material-symbols-outlined text-[18px]">info</span>
                    Compte requis pour réserver
                  </div>
                  <p className="font-body-sm">
                    Créez gratuitement un compte (rôle <strong>Passager</strong> par défaut) ou connectez-vous pour valider votre acompte et discuter avec le conducteur.
                  </p>
                  <div className="flex gap-2 pt-1">
                    <Link to="/auth?mode=register" className="btn btn-primary btn-sm flex-1">Créer mon compte</Link>
                    <Link to="/auth?mode=login" className="btn btn-ghost btn-sm flex-1">Connexion</Link>
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary w-full py-3 font-headline-sm" disabled={isBooking}>
                {isBooking ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[20px]">loop</span>
                    Traitement de la réservation...
                  </>
                ) : (
                  <>
                    <span>Réserver ce trajet</span>
                    <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}