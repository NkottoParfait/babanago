import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import useReveal from '../hooks/useReveal';
import backImage from '../assets/back.png';
import screenImage from '../assets/screen.png';

const STEPS = [
  { icon: 'travel_explore', title: 'Cherchez', text: 'Indiquez votre départ, votre destination et la date : les trajets disponibles s’affichent en direct.' },
  { icon: 'payments', title: 'Réservez', text: 'Versez un petit acompte par Orange Money ou MTN MoMo pour bloquer définitivement votre place.' },
  { icon: 'celebration', title: 'Voyagez', text: 'Retrouvez votre conducteur vérifié au point relais, discutez dans le chat et profitez de la route.' },
];

const PILLARS = [
  {
    icon: 'verified_user',
    tone: 'bg-secondary-container text-primary dark:bg-primary/25 dark:text-primary-fixed',
    title: 'Profils & Permis 100% Vérifiés',
    text: "Chaque conducteur transmet sa CNI et son permis de conduire validés par l'équipe. Le système de Badges VIP valorise les conducteurs les plus ponctuels et bienveillants.",
    foot: 'Vérification CNI & avis récents',
    footIcon: 'check_circle',
  },
  {
    icon: 'payments',
    tone: 'bg-vip-yellow/25 text-amber-600 dark:text-vip-yellow',
    title: 'Acompte Orange Money & MTN MoMo',
    text: 'Versez un acompte modéré (15% à 25% en FCFA) via OM ou MoMo pour bloquer définitivement votre place. Le solde est remis au départ en toute confiance.',
    foot: 'Remboursement garanti si imprévu',
    footIcon: 'lock',
  },
  {
    icon: 'energy_savings_leaf',
    tone: 'bg-primary-fixed/60 text-primary dark:bg-primary/25 dark:text-primary-fixed',
    title: 'Éco-mobilité & Pouvoir d’achat',
    text: "Divisez vos dépenses de carburant et de péages par 4 sur l'axe Douala-Yaoundé ou vers l'Ouest. Moins d'embouteillages et des voyages conviviaux entre Camerounais.",
    foot: "Jusqu'à 60 000 FCFA d'économies par mois",
    footIcon: 'trending_up',
  },
];

export default function HomePage() {
  const { trips } = useApp();
  const navigate = useNavigate();
  const dateInputRef = useRef(null);

  const [depInput, setDepInput] = useState('');
  const [arrInput, setArrInput] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [seatsSelect, setSeatsSelect] = useState(1);
  const [maxPriceFilter, setMaxPriceFilter] = useState(null);
  const [onlyHighRated, setOnlyHighRated] = useState(false);
  const [onlyInstant, setOnlyInstant] = useState(false);
  const [activeSearch, setActiveSearch] = useState(false);

  const formattedDate = dateInput
    ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${dateInput}T12:00:00`))
    : 'Choisir une date';

  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      if (maxPriceFilter && t.priceFcfa > maxPriceFilter) return false;
      if (onlyHighRated && t.driver.ratingAvg < 4.8) return false;
      if (onlyInstant && !t.instantBooking) return false;
      if (activeSearch) {
        const depTerm = depInput.split('(')[0].trim().toLowerCase();
        const arrTerm = arrInput.split('(')[0].trim().toLowerCase();
        if (depTerm && !t.departureCity.toLowerCase().includes(depTerm)) return false;
        if (arrTerm && !t.arrivalCity.toLowerCase().includes(arrTerm)) return false;
      }
      if (t.availableSeats < seatsSelect) return false;
      return true;
    });
  }, [trips, maxPriceFilter, onlyHighRated, onlyInstant, activeSearch, depInput, arrInput, seatsSelect]);

  useReveal([filteredTrips.length]);

  const cell =
    'group flex items-center gap-3 rounded-2xl px-4 py-3 transition-all duration-300 hover:bg-primary/5 focus-within:bg-primary/5 focus-within:ring-2 focus-within:ring-primary/30 dark:hover:bg-slate-800';
  const cellLabel = 'font-label-sm uppercase tracking-wider text-outline dark:text-slate-400';
  const cellInput = 'w-full min-w-0 border-0 bg-transparent p-0 font-title-md text-on-surface outline-none placeholder:text-outline-variant dark:text-white';
  const chip = 'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label-md transition-all duration-300 hover:-translate-y-0.5';

  return (
    <div className="flex w-full flex-col">
      {/* ================= HERO ================= */}
      <section className="relative isolate overflow-hidden bg-ink pb-24 pt-10 lg:pb-32 lg:pt-16">
        <img
          alt="Voyageurs au départ d’une gare routière au Cameroun"
          className="absolute inset-0 -z-10 h-full w-full animate-slow-zoom object-cover object-[center_58%]"
          src={backImage}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/85 via-primary-container/60 to-ink/95" />
        <div className="absolute inset-0 -z-10 bg-hero-glow" />
        <div className="absolute inset-0 -z-10 bg-dots opacity-40 [background-size:24px_24px]" />

        <svg className="pointer-events-none absolute right-[-3%] top-20 -z-10 hidden w-[640px] opacity-70 lg:block" viewBox="0 0 600 400" fill="none" aria-hidden="true">
          <path d="M20 340 C 140 250, 210 370, 300 240 S 480 150, 580 60" stroke="#9ff4cc" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 10" className="animate-dash-flow" />
          <circle cx="20" cy="340" r="7" fill="#9ff4cc" />
          <circle cx="580" cy="60" r="18" fill="#FACC15" className="animate-ping-soft [transform-box:fill-box] [transform-origin:center]" opacity="0.5" />
          <circle cx="580" cy="60" r="9" fill="#FACC15" />
        </svg>

        <div className="page relative z-10 flex flex-col items-center">
          <div className="mb-space-md inline-flex animate-fade-up items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-label-md text-white shadow-lg backdrop-blur-md">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping-soft rounded-full bg-primary-fixed" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary-fixed" />
            </span>
            <span>Covoiturage nouvelle génération au Cameroun • Fiable, humain et économique</span>
          </div>

          <h1 className="max-w-4xl animate-fade-up text-center font-display-lg text-display-lg-mobile text-white drop-shadow-lg md:text-display-lg" style={{ animationDelay: '0.1s' }}>
            Voyagez partout au Cameroun, <em className="text-gradient italic">simplement</em> et en toute sécurité.
          </h1>
          <p className="mb-space-xl mt-space-md max-w-2xl animate-fade-up text-center font-body-lg text-body-lg text-white/85" style={{ animationDelay: '0.2s' }}>
            Partagez la route en toute confiance entre Douala, Yaoundé, Bafoussam, Kribi et toutes les régions. Départs garantis, badges VIP et acompte sécurisé par Mobile Money.
          </p>

          {/* Recherche */}
          <div className="mb-space-lg w-full animate-fade-up rounded-3xl border border-white/40 bg-white/90 p-2.5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/90 lg:p-3" style={{ animationDelay: '0.3s' }}>
            <form
              className="grid grid-cols-1 items-center gap-1 md:grid-cols-2 lg:grid-cols-12"
              onSubmit={(e) => {
                e.preventDefault();
                setActiveSearch(true);
              }}
            >
              <div className={`lg:col-span-3 ${cell}`}>
                <span className="material-symbols-outlined text-[22px] text-primary transition-transform duration-300 group-hover:scale-110 dark:text-primary-fixed">trip_origin</span>
                <div className="flex w-full min-w-0 flex-col">
                  <label className={cellLabel} htmlFor="dep-input">Départ</label>
                  <input
                    className={cellInput}
                    id="dep-input"
                    placeholder="Ville de départ"
                    type="text"
                    value={depInput}
                    onChange={(e) => {
                      setDepInput(e.target.value);
                      if (activeSearch) setActiveSearch(false);
                    }}
                  />
                </div>
              </div>

              <div className={`lg:col-span-3 ${cell}`}>
                <span className="material-symbols-outlined text-[22px] text-alert-red transition-transform duration-300 group-hover:scale-110" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                <div className="flex w-full min-w-0 flex-col">
                  <label className={cellLabel} htmlFor="arr-input">Destination</label>
                  <input
                    className={cellInput}
                    id="arr-input"
                    placeholder="Ville d’arrivée"
                    type="text"
                    value={arrInput}
                    onChange={(e) => {
                      setArrInput(e.target.value);
                      if (activeSearch) setActiveSearch(false);
                    }}
                  />
                </div>
              </div>

              <div className={`lg:col-span-2 ${cell}`}>
                <span className="material-symbols-outlined text-[22px] text-secondary transition-transform duration-300 group-hover:scale-110 dark:text-primary-fixed">calendar_today</span>
                <div className="relative flex w-full min-w-0 flex-col">
                  <label className={cellLabel} htmlFor="date-input">Date</label>
                  <div
                    className="relative h-7 w-full cursor-pointer"
                    onClick={() => {
                      if (dateInputRef.current?.showPicker) dateInputRef.current.showPicker();
                      else dateInputRef.current?.click();
                    }}
                  >
                    <span className={`font-label-lg ${dateInput ? 'text-on-surface dark:text-white' : 'text-outline-variant'}`}>{formattedDate}</span>
                    <input
                      ref={dateInputRef}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      id="date-input"
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      aria-label="Choisir la date du voyage"
                    />
                  </div>
                </div>
              </div>

              <div className={`lg:col-span-2 ${cell}`}>
                <span className="material-symbols-outlined text-[22px] text-secondary dark:text-primary-fixed">person</span>
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className={cellLabel}>Places</span>
                    <span className="font-label-lg text-on-surface dark:text-white">{seatsSelect} {seatsSelect > 1 ? 'passagers' : 'passager'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setSeatsSelect((count) => Math.max(1, count - 1))} disabled={seatsSelect <= 1} className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-border bg-white text-slate-dark transition hover:border-primary hover:text-primary disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-white" aria-label="Réduire le nombre de passagers">
                      <span className="material-symbols-outlined text-[18px]">remove</span>
                    </button>
                    <button type="button" onClick={() => setSeatsSelect((count) => Math.min(8, count + 1))} disabled={seatsSelect >= 8} className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary transition hover:scale-110 disabled:opacity-40" aria-label="Ajouter un passager">
                      <span className="material-symbols-outlined text-[18px]">add</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex h-full lg:col-span-2">
                <button className="btn btn-primary h-14 w-full rounded-2xl font-headline-sm" type="submit">
                  <span className="material-symbols-outlined text-[20px]">search</span>
                  <span>Rechercher</span>
                </button>
              </div>
            </form>

            <div className="mx-2 mt-2 flex flex-wrap items-center justify-between gap-space-sm border-t border-slate-border/60 px-2 pb-1 pt-space-md dark:border-slate-700">
              <div className="flex flex-wrap items-center gap-space-xs">
                <span className="mr-1 flex items-center gap-1 font-body-sm text-on-surface-variant dark:text-slate-400">
                  <span className="material-symbols-outlined text-[16px]">tune</span> Filtres :
                </span>
                <div className="flex min-w-[220px] flex-1 items-center gap-3 rounded-full bg-surface-container px-3.5 py-2 dark:bg-slate-800 sm:min-w-[280px] sm:max-w-[620px] md:min-w-[360px]">
                  <span className="material-symbols-outlined text-[16px] text-primary dark:text-primary-fixed">payments</span>
                  <input type="range" min="0" max="15000" step="500" value={maxPriceFilter || 15000} onChange={(event) => { const value = Number(event.target.value); setMaxPriceFilter(value >= 15000 ? null : value); }} className="h-2 w-full min-w-[120px] cursor-pointer accent-primary" aria-label="Prix maximum du trajet" />
                  <span className="whitespace-nowrap text-xs font-bold tabular-nums text-slate-dark dark:text-white">{maxPriceFilter ? `${maxPriceFilter.toLocaleString('fr-FR')} FCFA` : 'Tous prix'}</span>
                </div>
                <button onClick={() => setActiveSearch(false)} className={`${chip} bg-surface-container text-slate-dark hover:bg-surface-container-high dark:bg-slate-800 dark:text-slate-200`} type="button">
                  <span>Tous les départs</span>
                </button>
                <button onClick={() => setOnlyHighRated(!onlyHighRated)} className={`${chip} ${onlyHighRated ? 'bg-vip-yellow font-bold text-slate-dark shadow-glow-yellow' : 'bg-surface-container text-slate-dark dark:bg-slate-800 dark:text-slate-200'}`} type="button">
                  <span className="material-symbols-outlined text-[14px] text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span>Conducteurs 4.8+</span>
                </button>
                <button onClick={() => setOnlyInstant(!onlyInstant)} className={`${chip} ${onlyInstant ? 'bg-primary text-on-primary shadow-glow' : 'bg-primary-fixed/50 text-primary dark:bg-primary/25 dark:text-primary-fixed'}`} type="button">
                  <span className="material-symbols-outlined text-[14px]">bolt</span>
                  <span>Réservation instantanée</span>
                </button>
              </div>
              <div className="flex items-center gap-1 font-body-sm text-on-surface-variant dark:text-slate-400">
                <span>Trier par :</span>
                <span className="cursor-pointer font-label-md text-slate-dark underline decoration-primary/40 underline-offset-4 dark:text-white">Heure de départ ↓</span>
              </div>
            </div>
          </div>

          {/* Indicateurs de confiance */}
          <div className="grid w-full max-w-4xl animate-fade-up grid-cols-2 gap-space-md rounded-2xl border border-white/20 bg-white/10 p-space-md text-center backdrop-blur-xl md:grid-cols-4" style={{ animationDelay: '0.45s' }}>
            {[
              ['35 000+', 'Trajets partagés au Cameroun', 'text-white'],
              ['4.9 / 5', 'Avis vérifiés', 'text-vip-yellow'],
              ['Orange & MTN', 'Acompte MoMo garanti', 'text-white'],
              ['0 frais cachés', 'Tarification claire', 'text-primary-fixed'],
            ].map(([value, label, tone]) => (
              <div key={value} className="flex flex-col items-center">
                <span className={`font-display text-2xl font-semibold tabular-nums ${tone}`}>{value}</span>
                <span className="font-body-sm text-white/70">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= SCÈNE DE VOYAGE ================= */}
      <section className="car-journey-section" aria-label="Voiture avec conducteur et passagers en mouvement">
        <div className="car-panorama" aria-hidden="true">
          <div className="car-cloud car-cloud-one" />
          <div className="car-cloud car-cloud-two" />
          <div className="car-sun" />
          <div className="car-skyline" />
          <div className="car-road-line car-road-line-one" />
          <div className="car-road-line car-road-line-two" />
        </div>

        <div className="car-lottie-wrap" role="img" aria-label="Voiture jaune avec conducteur et passagers en mouvement">
          <svg className="car-lottie" viewBox="0 0 520 250" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="yellowCarPaint" x1="70" y1="90" x2="478" y2="195" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFF17A" />
                <stop offset="0.42" stopColor="#FACC15" />
                <stop offset="1" stopColor="#D6A400" />
              </linearGradient>
              <linearGradient id="yellowCarGlass" x1="190" y1="72" x2="400" y2="132" gradientUnits="userSpaceOnUse">
                <stop stopColor="#DDF8FC" />
                <stop offset="0.58" stopColor="#88BCC9" />
                <stop offset="1" stopColor="#456B73" />
              </linearGradient>
            </defs>

            <ellipse cx="260" cy="220" rx="205" ry="16" fill="#111827" fillOpacity="0.38" />

            <path d="M67 169C75 146 91 128 118 114L178 94C210 82 232 71 258 71H326C356 71 382 83 402 103L447 128C465 137 478 153 482 172L474 194H57L63 184C65 178 61 173 67 169Z" fill="url(#yellowCarPaint)" stroke="#064E3B" strokeWidth="8" strokeLinejoin="round" />

            <path d="M178 94L214 76C230 68 246 64 267 64H326C350 64 369 73 386 89L409 112H169L178 94Z" fill="#B9D9DE" stroke="#064E3B" strokeWidth="7" strokeLinejoin="round" />

            <path d="M192 98L222 77C233 70 246 67 268 67V112H183L192 98Z" fill="url(#yellowCarGlass)" stroke="#173D3A" strokeWidth="5" />
            <path d="M275 67H326C347 67 363 74 379 90L399 112H275V67Z" fill="url(#yellowCarGlass)" stroke="#173D3A" strokeWidth="5" />
            <path d="M272 67V112" stroke="#173D3A" strokeWidth="6" />

            <g className="car-driver">
              <circle cx="242" cy="94" r="16" fill="#805039" />
              <path d="M226 94C228 80 236 73 247 73C258 73 265 82 262 96H226Z" fill="#17251E" />
              <path d="M228 108C235 101 251 101 258 108V112H220L228 108Z" fill="#F7FAF8" />
              <path d="M246 108L267 119" stroke="#805039" strokeWidth="7" strokeLinecap="round" />
            </g>

            <g className="car-passenger">
              <circle cx="310" cy="94" r="15" fill="#91624A" />
              <path d="M295 94C297 80 304 74 313 74C325 74 331 83 328 96H295Z" fill="#F7FAF8" />
              <path d="M297 107C303 101 317 101 325 107V112H292L297 107Z" fill="#CBD5D1" />
            </g>

            <g className="car-passenger">
              <circle cx="352" cy="96" r="14" fill="#60432F" />
              <path d="M338 96C339 82 346 76 354 76C365 76 371 85 368 98H338Z" fill="#17251E" />
              <path d="M338 109C345 102 357 102 365 109V112H334L338 109Z" fill="#D62828" />
            </g>

            <path d="M184 112V193M274 112V193M404 112L426 193" stroke="#B68B00" strokeWidth="4" />
            <path d="M238 139H263M286 139H311M381 139H397" stroke="#FFF5A8" strokeWidth="5" strokeLinecap="round" />

            <path d="M448 123C464 131 477 140 483 153L467 159L442 147L448 123Z" fill="#FFF8C4" stroke="#064E3B" strokeWidth="5" />
            <path d="M48 164L74 157L91 174L62 181L48 164Z" fill="#D62828" />
            <path d="M184 116L164 123C158 125 155 130 157 136L184 132V116Z" fill="#064E3B" stroke="#043D2E" strokeWidth="5" />
            <path d="M408 116L429 123C435 125 438 130 436 136L407 132V116Z" fill="#064E3B" stroke="#043D2E" strokeWidth="5" />

            <g className="car-wheel car-wheel-back">
              <circle cx="143" cy="192" r="44" fill="#0D1512" stroke="#AEB9B4" strokeWidth="8" />
              <circle cx="143" cy="192" r="25" fill="#DCE5E1" stroke="#4B5A55" strokeWidth="5" />
              <circle cx="143" cy="192" r="8" fill="#7F8D88" />
              <path d="M143 168V216M119 192H167M126 175L160 209M160 175L126 209" stroke="#68756F" strokeWidth="4" strokeLinecap="round" />
            </g>

            <g className="car-wheel car-wheel-front">
              <circle cx="408" cy="192" r="44" fill="#0D1512" stroke="#AEB9B4" strokeWidth="8" />
              <circle cx="408" cy="192" r="25" fill="#DCE5E1" stroke="#4B5A55" strokeWidth="5" />
              <circle cx="408" cy="192" r="8" fill="#7F8D88" />
              <path d="M408 168V216M384 192H432M391 175L425 209M425 175L391 209" stroke="#68756F" strokeWidth="4" strokeLinecap="round" />
            </g>

            <path d="M95 145C119 136 145 128 174 119" stroke="#FFFFFF" strokeOpacity="0.58" strokeWidth="7" strokeLinecap="round" />
          </svg>
        </div>
      </section>

      <section className="car-cta page py-8 sm:py-10">
        <div className="flex flex-col items-center justify-between gap-5 text-center md:flex-row md:text-left">
          <div>
            <p className="eyebrow">Partez en toute sérénité</p>
            <h2 className="mt-2 font-headline-lg text-slate-dark dark:text-white">Votre voyage commence ici</h2>
          </div>
          <Link to="/reservations" className="btn btn-primary px-7">
            <span className="material-symbols-outlined text-[20px]">confirmation_number</span>
            Réserver maintenant
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-border/70 pt-5 text-center dark:border-slate-800 md:grid-cols-4">
          {['35 000+ trajets', 'Conducteurs vérifiés', 'Paiement Mobile Money', 'Voyages sûrs'].map((info) => (
            <p key={info} className="flex items-center justify-center gap-2 font-label-md text-on-surface-variant dark:text-slate-300">
              <span className="material-symbols-outlined text-[18px] text-primary dark:text-primary-fixed">verified</span>
              {info}
            </p>
          ))}
        </div>
      </section>

      {/* ================= TRAJETS ================= */}
      <section className="page py-space-xl lg:py-20">
        <div className="reveal mb-space-lg flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
          <div>
            <div className="eyebrow">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping-soft rounded-full bg-primary" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
              </span>
              <span>Disponibilités en direct • Cameroun</span>
            </div>
            <h2 className="mt-2 font-headline-lg text-headline-lg-mobile text-slate-dark dark:text-white md:text-headline-lg">
              Trajets disponibles aujourd'hui <span className="text-primary dark:text-primary-fixed">({filteredTrips.length})</span>
            </h2>
          </div>
          {activeSearch && (
            <button onClick={() => setActiveSearch(false)} className="flex items-center gap-1 font-label-lg text-primary transition-colors hover:text-primary-container dark:text-primary-fixed" type="button">
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
              Réinitialiser le filtre de recherche
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-space-lg lg:grid-cols-2">
          {filteredTrips.map((trip, index) => {
            const depositAmount = Math.round((trip.priceFcfa * trip.depositPercent) / 100);
            const isVip = trip.driver.subscriptionTier === 'VIP';
            return (
              <div key={trip.id} className="reveal" style={{ '--d': `${(index % 2) * 110}ms` }}>
                <article className="card card-lift group relative flex h-full flex-col justify-between overflow-hidden">
                  {isVip && <div className="absolute inset-x-0 top-0 h-1.5 animate-gradient-pan bg-gradient-to-r from-vip-yellow via-amber-200 to-vip-yellow bg-[length:200%_100%]" />}

                  <div className="p-space-lg pb-space-md">
                    <div className="mb-space-md flex items-start justify-between gap-space-sm">
                      <div className="flex flex-wrap items-center gap-space-xs">
                        {isVip ? (
                          <span className="badge bg-vip-yellow font-bold text-slate-dark shadow-glow-yellow">
                            <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
                            {trip.badgeLabel}
                          </span>
                        ) : (
                          <span className="badge bg-primary text-on-primary">
                            <span className="material-symbols-outlined text-[14px]">local_fire_department</span>
                            {trip.badgeLabel}
                          </span>
                        )}
                        <span className="badge badge-green">
                          <span className="material-symbols-outlined text-[14px]">bolt</span>
                          {trip.secondaryTag}
                        </span>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-display text-[30px] font-semibold leading-none tracking-tight text-primary dark:text-primary-fixed">
                          {trip.priceFcfa.toLocaleString('fr-FR')} <span className="font-sans text-sm font-bold">FCFA</span>
                        </div>
                        <div className="mt-1 font-label-sm text-on-surface-variant dark:text-slate-400">par voyageur</div>
                      </div>
                    </div>

                    {/* Itinéraire */}
                    <div className="panel-soft p-space-md">
                      <div className="grid grid-cols-[auto_1fr] gap-x-4">
                        <div className="flex flex-col items-center py-1.5">
                          <span className="h-3.5 w-3.5 rounded-full border-[3px] border-primary bg-white dark:bg-slate-900" />
                          <span className="my-1 min-h-[38px] flex-1 border-l-2 border-dashed border-primary/40" />
                          <span className="relative h-3.5 w-3.5 rounded-full bg-primary">
                            <span className="absolute inset-0 animate-ping-soft rounded-full bg-primary/50" />
                          </span>
                        </div>
                        <div className="flex flex-col justify-between gap-5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-title-md font-semibold tabular-nums text-slate-dark dark:text-white">{trip.departureTime} • {trip.departureCity}</span>
                            <span className="text-right font-body-sm text-on-surface-variant dark:text-slate-400">{trip.departurePoint}</span>
                          </div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-title-md font-semibold tabular-nums text-slate-dark dark:text-white">{trip.arrivalTime} • {trip.arrivalCity}</span>
                            <span className="text-right font-body-sm text-on-surface-variant dark:text-slate-400">{trip.arrivalPoint}</span>
                          </div>
                        </div>
                      </div>
                      <div className="perforation mt-space-sm flex flex-wrap items-center gap-space-md pt-space-sm font-body-sm text-on-surface-variant dark:text-slate-400">
                        <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">schedule</span> {trip.durationLabel}</span>
                        <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">directions_car</span> {trip.vehicleLabel}</span>
                      </div>
                    </div>

                    {/* Conducteur */}
                    <div className="mt-space-md flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-space-sm">
                        <div className="relative">
                          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-secondary-container font-headline-sm text-on-secondary-container shadow-md ring-2 ring-white dark:ring-slate-800">
                            {trip.driver.avatarUrl ? <img src={trip.driver.avatarUrl} alt={trip.driver.fullName} className="h-full w-full object-cover" /> : trip.driver.initials}
                          </div>
                          <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-primary dark:border-slate-900" title="Profil vérifié" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1">
                            <span className="font-title-md text-slate-dark dark:text-white">{trip.driver.fullName}</span>
                            <span className="material-symbols-outlined text-[18px] text-primary dark:text-primary-fixed" style={{ fontVariationSettings: "'FILL' 1" }} title="Identité & Permis vérifiés">verified</span>
                          </div>
                          <div className="flex items-center gap-1 font-label-md text-on-surface-variant dark:text-slate-400">
                            <span className="material-symbols-outlined text-[16px] text-vip-yellow" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                            <span className="font-bold text-slate-dark dark:text-white">{trip.driver.ratingAvg}</span>
                            <span>({trip.driver.ratingCount} avis • {trip.driver.subtitle})</span>
                          </div>
                        </div>
                      </div>
                      <span className="badge badge-slate font-semibold tabular-nums">
                        Acompte requis : {trip.depositPercent}% ({depositAmount.toLocaleString('fr-FR')} FCFA)
                      </span>
                    </div>
                  </div>

                  <div className="perforation mx-space-lg" />
                  <div className="flex items-center justify-between gap-space-md p-space-lg pt-space-md">
                    <div className={`flex items-center gap-space-xs font-label-md ${trip.availableSeats === 1 ? 'font-semibold text-alert-red' : 'text-primary dark:text-primary-fixed'}`}>
                      <span className="material-symbols-outlined text-[18px]">{trip.availableSeats === 1 ? 'warning' : 'airline_seat_recline_normal'}</span>
                      <span className="font-bold">{trip.availableSeats === 1 ? 'Dernière place disponible !' : `${trip.availableSeats} places disponibles`}</span>
                    </div>
                    <button onClick={() => navigate(`/trajets/${trip.id}`)} className="btn btn-primary" type="button">
                      <span>Réserver ce trajet</span>
                      <span className="material-symbols-outlined text-[16px] transition-transform duration-300 group-hover:translate-x-1">chevron_right</span>
                    </button>
                  </div>
                </article>
              </div>
            );
          })}
        </div>

        {filteredTrips.length === 0 && (
          <div className="card animate-fade-up px-6 py-12 text-center">
            <span className="mx-auto flex h-20 w-20 animate-float items-center justify-center rounded-full bg-primary/10 text-primary dark:text-primary-fixed">
              <span className="material-symbols-outlined text-[40px]">search_off</span>
            </span>
            <h3 className="mt-4 font-headline-sm text-slate-dark dark:text-white">Aucun trajet trouvé</h3>
            <p className="mt-1 font-body-md text-on-surface-variant dark:text-slate-400">Modifiez les villes ou réinitialisez les filtres.</p>
            <button
              type="button"
              onClick={() => {
                setActiveSearch(false);
                setDepInput('');
                setArrInput('');
                setDateInput('');
                setSeatsSelect(1);
                setMaxPriceFilter(null);
                setOnlyHighRated(false);
                setOnlyInstant(false);
              }}
              className="btn btn-primary mt-5"
            >
              Réinitialiser la recherche
            </button>
          </div>
        )}
      </section>

      {/* ================= COMMENT ÇA MARCHE ================= */}
      <section className="relative overflow-hidden bg-slate-950 py-space-xl text-white lg:py-24">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-70" />
        <div className="page relative">
          <div className="reveal mx-auto mb-14 max-w-2xl text-center">
            <p className="eyebrow !text-primary-fixed">Simple comme bonjour</p>
            <h2 className="mt-3 font-headline-lg text-headline-lg-mobile md:text-headline-lg">Trois étapes, et la route est à vous</h2>
          </div>
          <div className="relative grid gap-space-lg md:grid-cols-3">
            <div className="pointer-events-none absolute left-[16%] right-[16%] top-10 hidden border-t-2 border-dashed border-primary-fixed/30 md:block" />
            {STEPS.map((step, index) => (
              <div key={step.title} className="reveal text-center" style={{ '--d': `${index * 120}ms` }}>
                <div className="group relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-white/15 bg-white/5 shadow-xl backdrop-blur transition-all duration-500 hover:-translate-y-1 hover:rotate-3 hover:bg-primary">
                  <span className="material-symbols-outlined text-[34px] text-primary-fixed transition-colors group-hover:text-white">{step.icon}</span>
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-vip-yellow font-label-md text-slate-dark">{index + 1}</span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-semibold">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs font-body-md text-white/65">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CARTE ================= */}
      <section className="w-full py-space-xl lg:py-20">
        <div className="page">
          <div className="flex flex-col items-center gap-space-xl lg:flex-row">
            <div className="reveal w-full space-y-space-md lg:w-1/2">
              <span className="badge badge-green uppercase tracking-wider">Trajets intelligents au Cameroun</span>
              <h2 className="font-headline-lg text-headline-lg-mobile text-slate-dark dark:text-white md:text-headline-lg">
                Une cartographie précise des points de rendez-vous
              </h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant dark:text-slate-300">
                Plus d'hésitation au moment du départ : chaque trajet Babana Go propose des lieux de prise en charge optimisés et sécurisés à Douala, Yaoundé et dans les grandes métropoles.
              </p>
              <div className="space-y-space-sm pt-space-xs">
                {[
                  ['pin_drop', 'Points relais certifiés (Douala & Yaoundé)', "Carrefour Ndokoti, Rond-point Deïdo, Gare de Mvan, Poste Centrale : arrêts sécurisés, éclairés et faciles d'accès."],
                  ['near_me', 'Suivi GPS et contact direct', "Partagez l'avancée de votre voyage en direct avec vos proches et échangez dans le chat intégré."],
                ].map(([icon, title, text]) => (
                  <div key={title} className="card card-lift flex items-start gap-space-sm p-space-md">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:text-primary-fixed">
                      <span className="material-symbols-outlined text-[24px]">{icon}</span>
                    </span>
                    <div>
                      <h4 className="font-title-md text-slate-dark dark:text-white">{title}</h4>
                      <p className="font-body-sm text-on-surface-variant dark:text-slate-400">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="reveal w-full lg:w-1/2" style={{ '--d': '150ms' }}>
              <div className="group relative h-80 w-full overflow-hidden rounded-3xl bg-surface-container-high shadow-xl ring-1 ring-slate-border/60 dark:ring-slate-700 lg:h-[26rem]">
                <img alt="Carte routière du Cameroun avec les principaux axes de transport" className="h-full w-full object-cover object-[center_48%] transition-transform duration-[1200ms] group-hover:scale-110" src={screenImage} />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
                <div className="glass absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl p-space-sm shadow-lg">
                  <div className="flex items-center gap-space-sm">
                    <span className="material-symbols-outlined text-[22px] text-primary dark:text-primary-fixed">alt_route</span>
                    <div>
                      <div className="font-label-lg text-slate-dark dark:text-white">Axe lourd : Douala - Yaoundé (Nationale 3)</div>
                      <div className="font-body-sm text-on-surface-variant dark:text-slate-400">240 km • Durée moyenne : 3h30 - 4h00</div>
                    </div>
                  </div>
                  <span className="font-label-md font-bold text-primary dark:text-primary-fixed">18 départs/jour</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PILIERS ================= */}
      <section className="page py-space-xl lg:py-20">
        <div className="reveal mx-auto mb-space-xl max-w-2xl text-center">
          <span className="eyebrow">Fiabilité & Confiance</span>
          <h2 className="mt-2 font-headline-lg text-headline-lg-mobile text-slate-dark dark:text-white md:text-headline-lg">
            Pourquoi choisir Babana Go au Cameroun ?
          </h2>
          <p className="mt-2 font-body-md text-on-surface-variant dark:text-slate-400">
            Nous avons repensé le voyage partagé pour en éliminer les aléas et offrir une expérience 100% sereine à chaque kilomètre.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-space-lg md:grid-cols-3">
          {PILLARS.map((pillar, index) => (
            <div key={pillar.title} className="reveal" style={{ '--d': `${index * 110}ms` }}>
              <div className="card card-lift group flex h-full flex-col items-start p-space-lg">
                <div className={`mb-space-md flex h-14 w-14 items-center justify-center rounded-2xl shadow-inner transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110 ${pillar.tone}`}>
                  <span className="material-symbols-outlined text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>{pillar.icon}</span>
                </div>
                <h3 className="mb-space-xs font-headline-sm text-slate-dark dark:text-white">{pillar.title}</h3>
                <p className="mb-space-md flex-grow font-body-md text-on-surface-variant dark:text-slate-300">{pillar.text}</p>
                <div className="flex items-center gap-1 font-label-md text-primary dark:text-primary-fixed">
                  <span className="material-symbols-outlined text-[16px]">{pillar.footIcon}</span>
                  <span>{pillar.foot}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= APPEL CONDUCTEUR ================= */}
      <section className="page py-space-xl">
        <div className="reveal relative overflow-hidden rounded-3xl bg-brand-gradient p-space-xl text-on-primary shadow-2xl lg:p-16">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-40 [background-size:22px_22px]" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-fixed/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 -right-6 animate-float opacity-10">
            <span className="material-symbols-outlined text-[280px]">local_taxi</span>
          </div>
          <div className="relative z-10 max-w-2xl space-y-space-md">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-label-md text-primary-fixed backdrop-blur-md">
              <span className="material-symbols-outlined text-[16px]">currency_exchange</span>
              <span>Conducteurs réguliers ou occasionnels au Cameroun</span>
            </span>
            <h2 className="font-display-lg text-display-lg-mobile leading-tight md:text-display-lg">
              Publiez votre trajet et <em className="text-gradient italic">amortissez</em> le carburant
            </h2>
            <p className="font-body-lg text-body-lg text-on-primary/90">
              Vous prenez la route ce week-end ou pour vos trajets professionnels entre villes ? Remplissez vos sièges vides, partagez des moments conviviaux et{' '}
              <strong>gagnez en moyenne 60 000 FCFA par mois</strong>.
            </p>
            <div className="flex flex-col items-stretch gap-space-md pt-space-sm sm:flex-row sm:items-center">
              <Link className="btn bg-white px-8 py-4 font-headline-sm text-primary shadow-xl hover:-translate-y-0.5 hover:bg-mint" to="/conducteur">
                <span className="material-symbols-outlined text-[22px]">add_circle</span>
                <span>Publier un trajet</span>
              </Link>
              <Link className="group inline-flex items-center justify-center gap-2 rounded-xl px-space-lg py-space-md font-label-lg text-on-primary transition-colors hover:bg-white/10" to="/conducteur">
                <span>Découvrir les offres VIP & Premium</span>
                <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-1">east</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}