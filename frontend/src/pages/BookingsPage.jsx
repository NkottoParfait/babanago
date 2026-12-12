import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function BookingsPage() {
  const { bookings, user, sendBookingMessage, rateDriver, fileReport } = useApp();
  const [selectedId, setSelectedId] = useState(bookings[0]?.id || null);
  const [msgInput, setMsgInput] = useState('');
  const [ratingModal, setRatingModal] = useState(null);
  const [stars, setStars] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reportModal, setReportModal] = useState(null);
  const [reportReason, setReportReason] = useState('Retard ou absence au départ');
  const [reportDesc, setReportDesc] = useState('');
  const [feedback, setFeedback] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredBookings = statusFilter === 'ALL'
    ? bookings
    : bookings.filter((booking) => booking.status === statusFilter);

  const activeBooking = filteredBookings.find((b) => b.id === selectedId) || filteredBookings[0];

  const handleSend = (e) => {
    e.preventDefault();
    if (!activeBooking || !msgInput.trim()) return;
    sendBookingMessage(activeBooking.id, msgInput);
    setMsgInput('');
  };

  const submitRating = (e) => {
    e.preventDefault();
    if (!ratingModal) return;
    rateDriver(ratingModal.trip.id, ratingModal.trip.driver.id, stars, reviewComment);
    setFeedback(`Merci ! Votre note de ${stars}/5 a été ajoutée au profil de ${ratingModal.trip.driver.fullName}.`);
    setRatingModal(null);
    setReviewComment('');
  };

  const submitReport = async (e) => {
    e.preventDefault();
    if (!reportModal) return;
    try {
      const isDriver = reportModal.trip?.driver?.id === user?.id;
      const reportedId = isDriver
        ? reportModal.passengerId || reportModal.passenger?.id
        : reportModal.trip.driver.id;
      const reportedName = isDriver
        ? reportModal.passengerName || reportModal.passenger?.fullName || 'Passager'
        : reportModal.trip.driver.fullName;
      await fileReport({
        bookingId: reportModal.id,
        reportedId,
        reportedName,
        tripRoute: `${reportModal.trip.departureCity} → ${reportModal.trip.arrivalCity}`,
        reason: reportReason,
        description: reportDesc,
      });
      setFeedback('Votre signalement a été transmis à l’administrateur Babana Go.');
      setReportModal(null);
      setReportDesc('');
    } catch (error) {
      setFeedback(error.response?.data?.message || 'Impossible d’envoyer le signalement.');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-margin-mobile sm:px-margin py-space-xl">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-space-lg">
        <div>
          <span className="font-label-md text-primary dark:text-primary-fixed uppercase">Espace Passager</span>
          <h1 className="font-headline-lg text-slate-dark dark:text-white">Mes réservations & Échanges</h1>
        </div>
        <Link to="/" className="px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg">
          + Réserver un nouveau trajet
        </Link>
      </div>

      {feedback && (
        <div className="mb-space-md p-3 rounded-lg bg-secondary-container text-on-secondary-fixed font-label-md flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback('')} type="button" className="text-xs underline">
            Fermer
          </button>
        </div>
      )}

      <div className="mb-space-lg">
        <label className="block font-label-md mb-2">Filtrer par état de réservation</label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
        >
          <option value="ALL">Tous les états</option>
          <option value="ACCEPTED">Acceptées</option>
          <option value="PENDING">En attente</option>
          <option value="CANCELLED">Annulées</option>
        </select>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl p-space-xl text-center shadow-md border border-slate-border/60 dark:border-slate-700">
          <span className="material-symbols-outlined text-[48px] text-primary dark:text-primary-fixed mb-2">commute</span>
          <h2 className="font-headline-sm text-slate-dark dark:text-white mb-1">Aucune réservation pour le moment</h2>
          <p className="font-body-md text-on-surface-variant dark:text-slate-400 mb-space-md">
            Parcourez les départs disponibles et réservez votre place avec un acompte sécurisé.
          </p>
          <Link to="/" className="inline-flex px-5 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg">
            Rechercher un trajet
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
          {/* Bookings List */}
          <div className="lg:col-span-6 space-y-space-md">
            {filteredBookings.map((b) => {
              const selected = activeBooking?.id === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedId(b.id)}
                  className={`cursor-pointer bg-surface-container-lowest dark:bg-slate-800 rounded-xl p-space-lg shadow-md border transition-all ${
                    selected
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-slate-border/60 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="font-title-md text-slate-dark dark:text-white">
                        {b.trip.departureCity} → {b.trip.arrivalCity}
                      </div>
                      <div className="font-body-sm text-on-surface-variant dark:text-slate-400">
                        {b.trip.departureDate} à {b.trip.departureTime} • Conducteur : {b.trip.driver.fullName}
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full font-label-sm ${
                        b.status === 'ACCEPTED'
                          ? 'bg-primary-fixed text-on-primary-fixed'
                          : b.status === 'PENDING'
                          ? 'bg-vip-yellow/30 text-slate-dark dark:text-vip-yellow'
                          : 'bg-error-container text-on-error-container'
                      }`}
                    >
                      {b.status === 'ACCEPTED' ? 'Acceptée' : b.status === 'PENDING' ? 'En attente' : b.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-border/40 dark:border-slate-700 tabular-nums font-body-sm">
                    <span>
                      Total : <strong>{b.totalPriceFcfa.toLocaleString('fr-FR')} FCFA</strong> ({b.seatsBooked} pl.)
                    </span>
                    <span className="text-primary dark:text-primary-fixed font-semibold">
                      Acompte ({b.trip.depositPercent}%) : {b.depositFcfa.toLocaleString('fr-FR')} FCFA ({b.paymentMethod})
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-3 mt-3 border-t border-slate-border/40 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRatingModal(b);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-vip-yellow text-slate-dark font-label-md flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        star
                      </span>
                      Noter le conducteur
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReportModal(b);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-alert-red/10 text-alert-red font-label-md flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[16px]">flag</span>
                      Signaler un problème
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Integrated Booking Chat Panel */}
          {activeBooking && (
            <div className="lg:col-span-6 bg-surface-container-lowest dark:bg-slate-800 rounded-xl shadow-md border border-slate-border/60 dark:border-slate-700 flex flex-col h-[500px]">
              <div className="p-space-md border-b border-slate-border/50 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <div className="font-title-md text-slate-dark dark:text-white">
                    Chat avec {activeBooking.trip.driver.fullName}
                  </div>
                  <div className="font-body-sm text-on-surface-variant dark:text-slate-400">
                    Convenez du point exact de départ ({activeBooking.trip.departurePoint})
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-sm">
                  Réservation #{activeBooking.id.slice(-4)}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-space-md space-y-3">
                {activeBooking.messages.map((m) => {
                  const isMine = m.senderId === (user?.id || 'me');
                  return (
                    <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <span className="font-label-sm text-outline dark:text-slate-400 mb-0.5">
                        {m.senderName} • {m.time}
                      </span>
                      <div
                        className={`max-w-[80%] px-4 py-2.5 rounded-xl font-body-md ${
                          isMine
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-low dark:bg-slate-900 text-slate-dark dark:text-slate-100'
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="p-space-md border-t border-slate-border/50 dark:border-slate-700 flex gap-2">
                <input
                  type="text"
                  value={msgInput}
                  onChange={(e) => setMsgInput(e.target.value)}
                  placeholder="Écrire au conducteur (ex. Je serai devant la station)..."
                  className="flex-1 rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 px-3 py-2 text-slate-dark dark:text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-lg flex items-center gap-1"
                >
                  <span>Envoyer</span>
                  <span className="material-symbols-outlined text-[18px]">send</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Rating Modal */}
      {ratingModal && (
        <div className="fixed inset-0 z-50 bg-slate-dark/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={submitRating}
            className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl p-space-lg max-w-md w-full shadow-2xl space-y-4"
          >
            <h3 className="font-headline-sm text-slate-dark dark:text-white">
              Noter {ratingModal.trip.driver.fullName}
            </h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  className={`w-10 h-10 rounded-lg font-bold flex items-center justify-center ${
                    stars >= n ? 'bg-vip-yellow text-slate-dark' : 'bg-surface-container dark:bg-slate-700'
                  }`}
                >
                  {n}★
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Partagez votre expérience de voyage..."
              className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRatingModal(null)} className="px-4 py-2 rounded-lg border">
                Annuler
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-lg">
                Publier la note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {reportModal && (
        <div className="fixed inset-0 z-50 bg-slate-dark/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={submitReport}
            className="bg-surface-container-lowest dark:bg-slate-800 rounded-xl p-space-lg max-w-md w-full shadow-2xl space-y-4"
          >
            <h3 className="font-headline-sm text-alert-red flex items-center gap-1">
              <span className="material-symbols-outlined">report</span>
              Signaler un litige à l'administration
            </h3>
            <div>
              <label className="block font-label-md mb-1">Motif du signalement</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
              >
                <option>Retard ou absence au départ</option>
                <option>Désaccord sur l'acompte ou le tarif</option>
                <option>Comportement inapproprié</option>
                <option>Véhicule non conforme</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
              placeholder="Décrivez précisément le problème rencontré..."
              className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-900 p-2.5"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReportModal(null)} className="px-4 py-2 rounded-lg border">
                Annuler
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-alert-red text-white font-label-lg">
                Envoyer le signalement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
