import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import api from '../services/api';

export default function DriverSpacePage() {
  const { user, loginUser, publishTrip, bookings, updateBookingStatus, usersAdmin, setUsersAdmin } = useApp();
  const navigate = useNavigate();

  // Formulaire candidature conducteur
  const [cniNumber, setCniNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [plateNumber, setPlateNumber] = useState('');

  // Formulaire publication trajet
  const [departureCity, setDepartureCity] = useState('');
  const [departurePoint, setDeparturePoint] = useState('');
  const [arrivalCity, setArrivalCity] = useState('');
  const [arrivalPoint, setArrivalPoint] = useState('');
  const [departureTime, setDepartureTime] = useState('08:00');
  const [priceFcfa, setPriceFcfa] = useState('');
  const [depositPercent, setDepositPercent] = useState(20);
  const [totalSeats, setTotalSeats] = useState(1);
  const [instantBooking, setInstantBooking] = useState(true);
  const [banner, setBanner] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedTrip, setPublishedTrip] = useState(null);

  const isApprovedDriver = user?.driverStatus === 'APPROVED' || user?.role === 'DRIVER';

  const handleApplyDriver = async (e) => {
    e.preventDefault();
    setBanner('');

    if (!cniNumber.trim() || !licenseNumber.trim() || !vehicleModel.trim() || !plateNumber.trim()) {
      setBanner('Veuillez renseigner la CNI, le permis, le véhicule et l’immatriculation.');
      return;
    }

    try {
      const { data } = await api.post('/auth/apply-driver', {
        cniNumber: cniNumber.trim(),
        licenseNumber: licenseNumber.trim(),
        brandModel: vehicleModel.trim(),
        plateNumber: plateNumber.trim(),
        color: 'Gris',
        seats: 4,
        hasAC: true,
        hasTrunk: true,
      });

      loginUser(data.user, localStorage.getItem('token') || 'demo-jwt-token');
      setUsersAdmin((prev) => [{
        id: data.user.id,
        fullName: data.user.fullName,
        email: data.user.email,
        phone: data.user.phone,
        role: data.user.role,
        driverStatus: data.user.driverStatus,
        accountStatus: data.user.accountStatus,
        cniNumber: data.user.cniNumber,
        licenseNumber: data.user.licenseNumber,
        vehicle: `${vehicleModel.trim()} • ${plateNumber.trim()}`,
        subscriptionTier: data.user.subscriptionTier,
      }, ...prev.filter((u) => u.id !== data.user.id)]);
      setBanner('Votre dossier conducteur a été soumis. L’administration a été notifiée.');
    } catch (error) {
      setBanner(error.response?.data?.message || 'Erreur lors de la soumission du dossier.');
    }
  };

  const handlePublishTrip = async (e) => {
    e.preventDefault();
    setBanner('');

    if (!departureCity.trim() || !departurePoint.trim() || !arrivalCity.trim() || !arrivalPoint.trim() || !departureTime) {
      setBanner('Veuillez compléter toutes les informations du trajet.');
      return;
    }

    setIsPublishing(true);
    try {
      const createdTrip = await publishTrip({
        departureCity: departureCity.trim(),
        departurePoint: departurePoint.trim(),
        arrivalCity: arrivalCity.trim(),
        arrivalPoint: arrivalPoint.trim(),
        departureTime,
        priceFcfa,
        depositPercent,
        totalSeats,
        instantBooking,
        vehicleLabel: `${vehicleModel || 'Véhicule vérifié'} • Climatisation`,
      });

      setPublishedTrip({
        departureCity: departureCity.trim(),
        arrivalCity: arrivalCity.trim(),
        departureTime,
        priceFcfa,
        totalSeats,
      });

      setDepartureCity('');
      setDeparturePoint('');
      setArrivalCity('');
      setArrivalPoint('');
      setDepartureTime('08:00');
      setPriceFcfa('');
      setDepositPercent(20);
      setTotalSeats(1);
      setInstantBooking(true);
      return createdTrip;
    } catch (error) {
      setBanner(error.response?.data?.message || 'Impossible de publier le trajet sur le serveur.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSubscribe = (tier) => {
    if (!user) return;
    loginUser({ ...user, subscriptionTier: tier });
    setBanner(`Offre ${tier} activée ! Vos trajets bénéficient désormais du badge et de la mise en avant prioritaire.`);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-margin-mobile sm:px-margin py-space-xl space-y-space-xl">
      {publishedTrip && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="trip-published-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <span className="material-symbols-outlined text-[38px]">check_circle</span>
            </div>
            <div className="mt-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Publication réussie</p>
              <h2 id="trip-published-title" className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Trajet bien ajouté !</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Votre nouveau trajet est visible par les passagers sur la page d’accueil.</p>
            </div>
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
              <p className="font-bold text-slate-900 dark:text-white">{publishedTrip.departureCity} → {publishedTrip.arrivalCity}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500 dark:text-slate-400"><span>Départ : {publishedTrip.departureTime}</span><span>{publishedTrip.priceFcfa} FCFA</span><span>{publishedTrip.totalSeats} place{Number(publishedTrip.totalSeats) > 1 ? 's' : ''}</span></div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => setPublishedTrip(null)} className="h-11 rounded-lg border border-slate-200 text-sm font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200">Publier un autre</button>
              <button type="button" onClick={() => navigate('/')} className="h-11 rounded-lg bg-primary text-sm font-bold text-on-primary">Voir à l’accueil</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-label-md text-primary dark:text-primary-fixed uppercase">Espace Conducteur</span>
          <h1 className="font-headline-lg text-slate-dark dark:text-white">
            Proposer un trajet & Gérer mon activité
          </h1>
        </div>
        {!isApprovedDriver && (
          <button
            type="button"
            onClick={() =>
              loginUser({
                ...(user || { id: 'drv-demo', fullName: 'Jean-Pierre T.', email: 'conducteur@babana.cm' }),
                role: 'DRIVER',
                driverStatus: 'APPROVED',
                subscriptionTier: 'VIP',
              })
            }
            className="px-4 py-2 rounded-lg bg-secondary-container text-on-secondary-container font-label-md"
          >
            Simuler un compte Conducteur validé
          </button>
        )}
      </div>

      {banner && (
        <div className="p-4 rounded-xl bg-primary-fixed text-on-primary-fixed font-label-lg flex items-center justify-between">
          <span>{banner}</span>
          <button onClick={() => navigate('/')} type="button" className="underline text-sm">
            Voir sur l'accueil
          </button>
        </div>
      )}

      {/* Section 1: Devenir Conducteur (si pas encore validé) */}
      {!isApprovedDriver ? (
        <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl p-space-lg shadow-md border border-slate-border/60 dark:border-slate-700 max-w-2xl">
          <div className="flex items-center justify-between mb-space-md">
            <h2 className="font-headline-sm text-slate-dark dark:text-white">Devenir Conducteur vérifié</h2>
            <span className="px-3 py-1 rounded-full bg-vip-yellow/30 text-slate-dark dark:text-vip-yellow font-label-sm">
              Statut : {user?.driverStatus === 'PENDING' ? 'En attente de validation Admin' : 'Non soumis'}
            </span>
          </div>
          <p className="font-body-md text-on-surface-variant dark:text-slate-300 mb-space-md">
            Tout utilisateur démarre en tant que <strong>Passager</strong>. Renseignez votre CNI, votre permis de conduire et votre véhicule pour soumettre votre dossier à l'administrateur.
          </p>
          <form onSubmit={handleApplyDriver} className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
            <div>
              <label className="block font-label-md mb-1">Numéro CNI</label>
              <input
                required
                value={cniNumber}
                onChange={(e) => setCniNumber(e.target.value)}
                placeholder="Ex. 114589203"
                className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
              />
            </div>
            <div>
              <label className="block font-label-md mb-1">Numéro Permis de conduire</label>
              <input
                required
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="Ex. PERM-CM-8841"
                className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
              />
            </div>
            <div>
              <label className="block font-label-md mb-1">Modèle du véhicule</label>
              <input
                required
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                placeholder="Ex. Toyota Avensis"
                className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
              />
            </div>
            <div>
              <label className="block font-label-md mb-1">Immatriculation</label>
              <input
                required
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="Ex. LT 4521 AB"
                className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="px-6 py-3 rounded-lg bg-primary text-on-primary font-headline-sm">
                Soumettre mon dossier Conducteur
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
          {/* Publish Trip Form */}
          <div className="lg:col-span-7 bg-surface-container-lowest dark:bg-slate-800 rounded-xl p-space-lg shadow-md border border-slate-border/60 dark:border-slate-700">
            <h2 className="font-headline-sm text-slate-dark dark:text-white mb-space-md">Publier un nouveau trajet</h2>
            <form onSubmit={handlePublishTrip} className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
              <div>
                <label className="block font-label-md mb-1">Ville de départ</label>
                <input
                  required
                  value={departureCity}
                  onChange={(e) => setDepartureCity(e.target.value)}
                  placeholder="Ex. Douala"
                  className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
                />
              </div>
              <div>
                <label className="block font-label-md mb-1">Point relais départ</label>
                <input
                  required
                  value={departurePoint}
                  onChange={(e) => setDeparturePoint(e.target.value)}
                  placeholder="Ex. Rond-point Deïdo"
                  className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
                />
              </div>
              <div>
                <label className="block font-label-md mb-1">Ville d'arrivée</label>
                <input
                  required
                  value={arrivalCity}
                  onChange={(e) => setArrivalCity(e.target.value)}
                  placeholder="Ex. Yaoundé"
                  className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
                />
              </div>
              <div>
                <label className="block font-label-md mb-1">Point relais arrivée</label>
                <input
                  required
                  value={arrivalPoint}
                  onChange={(e) => setArrivalPoint(e.target.value)}
                  placeholder="Ex. Gare de Mvan"
                  className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
                />
              </div>
              <div>
                <label className="block font-label-md mb-1">Heure de départ</label>
                <input
                  type="time"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
                />
              </div>
              <div>
                <label className="block font-label-md mb-1">Places disponibles</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(e.target.value)}
                  className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
                />
              </div>
              <div>
                <label className="block font-label-md mb-1">Prix par passager (FCFA)</label>
                <input
                  required
                  type="number"
                  min={500}
                  step={100}
                  value={priceFcfa}
                  onChange={(e) => setPriceFcfa(e.target.value)}
                  placeholder="Ex. 3500"
                  className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
                />
              </div>
              <div>
                <label className="block font-label-md mb-1">Acompte requis (%)</label>
                <input
                  type="number"
                  min={10}
                  max={50}
                  value={depositPercent}
                  onChange={(e) => setDepositPercent(e.target.value)}
                  className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
                />
              </div>
              <div className="sm:col-span-2 flex items-center gap-2">
                <input
                  id="instant-chk"
                  type="checkbox"
                  checked={instantBooking}
                  onChange={(e) => setInstantBooking(e.target.checked)}
                />
                <label htmlFor="instant-chk" className="font-body-md">
                  Activer la réservation instantanée
                </label>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className={`w-full py-3 rounded-lg ${isPublishing ? 'bg-gray-400' : 'bg-primary hover:bg-primary-container'} text-on-primary font-headline-sm`}
                  disabled={isPublishing}
                >
                  {isPublishing ? 'Publication en cours...' : 'Publier ce trajet'}
                </button>
              </div>
            </form>
          </div>

          {/* VIP & Premium Offers + Pending Requests */}
          <div className="lg:col-span-5 space-y-space-lg">
            <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl p-space-lg shadow-md border-2 border-vip-yellow">
              <div className="flex items-center justify-between mb-2">
                <span className="px-3 py-1 rounded-full bg-vip-yellow text-slate-dark font-label-md font-bold">
                  Offres de visibilité VIP & Premium
                </span>
                <span className="font-label-sm text-primary dark:text-primary-fixed">
                  Actuel : {user?.subscriptionTier || 'FREE'}
                </span>
              </div>
              <p className="font-body-sm text-on-surface-variant dark:text-slate-300 mb-space-md">
                Mettez vos trajets en tête des résultats de recherche avec un badge doré distinctif.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-surface-container-low dark:bg-slate-900 border border-slate-border dark:border-slate-700">
                  <div className="font-title-md text-slate-dark dark:text-white">Premium</div>
                  <div className="font-headline-sm text-primary dark:text-primary-fixed my-1">2 500 FCFA/mois</div>
                  <button
                    type="button"
                    onClick={() => handleSubscribe('PREMIUM')}
                    className="w-full mt-2 py-1.5 rounded-lg bg-primary text-on-primary font-label-md"
                  >
                    Choisir Premium
                  </button>
                </div>
                <div className="p-3 rounded-lg bg-vip-yellow/15 border border-vip-yellow">
                  <div className="font-title-md text-slate-dark dark:text-white">VIP Super</div>
                  <div className="font-headline-sm text-slate-dark dark:text-vip-yellow my-1">5 000 FCFA/mois</div>
                  <button
                    type="button"
                    onClick={() => handleSubscribe('VIP')}
                    className="w-full mt-2 py-1.5 rounded-lg bg-vip-yellow text-slate-dark font-label-md font-bold"
                  >
                    Passer VIP
                  </button>
                </div>
              </div>
            </div>

            {/* Incoming Booking Requests */}
            <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl p-space-lg shadow-md border border-slate-border/60 dark:border-slate-700">
              <h3 className="font-headline-sm text-slate-dark dark:text-white mb-space-md">
                Demandes de réservation ({bookings.length})
              </h3>
              {bookings.length === 0 ? (
                <p className="font-body-sm text-on-surface-variant dark:text-slate-400">
                  Aucune demande en attente pour l'instant.
                </p>
              ) : (
                <div className="space-y-3">
                  {bookings.map((b) => (
                    <div key={b.id} className="p-3 rounded-lg bg-surface-container-low dark:bg-slate-900 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-label-lg">{b.passengerName} • {b.seatsBooked} place(s)</div>
                        <div className="font-body-sm text-on-surface-variant dark:text-slate-400">
                          {b.trip.departureCity} → {b.trip.arrivalCity} ({b.status})
                        </div>
                      </div>
                      {b.status === 'PENDING' && (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(b.id, 'ACCEPTED')}
                            className="px-2.5 py-1 rounded bg-primary text-on-primary font-label-sm"
                          >
                            Accepter
                          </button>
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(b.id, 'REJECTED')}
                            className="px-2.5 py-1 rounded bg-alert-red text-white font-label-sm"
                          >
                            Refuser
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
