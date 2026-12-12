import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import profileOne from '../assets/Gemini_Generated_Image_9xffsf9xffsf9xff.jpeg';
import profileTwo from '../assets/Gemini_Generated_Image_i7woq6i7woq6i7wo.jpeg';
import profileThree from '../assets/Gemini_Generated_Image_y7tu6ky7tu6ky7tu.jpeg';
import profileFour from '../assets/Gemini_Generated_Image_g7xucg7xucg7xucg.jpeg';

const AppContext = createContext(null);

export const INITIAL_TRIPS = [
  {
    id: 'trip-1',
    badgeType: 'VIP',
    badgeLabel: 'VIP Super Conducteur',
    secondaryTag: 'Réservation instantanée',
    instantBooking: true,
    priceFcfa: 3500,
    depositPercent: 20,
    departureTime: '07:30',
    departureCity: 'Douala',
    departurePoint: 'Rond-point Deïdo',
    arrivalTime: '11:15',
    arrivalCity: 'Yaoundé',
    arrivalPoint: 'Gare routière de Mvan',
    durationLabel: '3h45 direct',
    vehicleLabel: 'Toyota Avensis • Climatisation',
    totalSeats: 4,
    availableSeats: 3,
    departureDate: "Aujourd'hui",
    driver: {
      id: 'drv-1',
      fullName: 'Jean-Pierre T.',
      initials: 'JP',
      avatarUrl: profileThree,
      ratingAvg: 4.9,
      ratingCount: 142,
      subtitle: '99% ponctuel',
      subscriptionTier: 'VIP',
      driverStatus: 'APPROVED',
      phone: '+237 699 12 34 56',
      driverBio: 'Conducteur expérimenté sur l’axe Douala - Yaoundé depuis 5 ans. Véhicule climatisé et ponctualité garantie.',
    },
  },
  {
    id: 'trip-2',
    badgeType: 'POPULAR',
    badgeLabel: 'Trajet Populaire',
    secondaryTag: 'Grand coffre',
    instantBooking: false,
    priceFcfa: 4500,
    depositPercent: 20,
    departureTime: '08:45',
    departureCity: 'Yaoundé',
    departurePoint: 'Poste Centrale',
    arrivalTime: '13:30',
    arrivalCity: 'Bafoussam',
    arrivalPoint: 'Carrefour Total',
    durationLabel: '4h45 • Nationale N4',
    vehicleLabel: 'Toyota Prado • Climatisé',
    totalSeats: 4,
    availableSeats: 2,
    departureDate: "Aujourd'hui",
    driver: {
      id: 'drv-2',
      fullName: 'Samuel E.',
      initials: 'SE',
      avatarUrl: profileOne,
      ratingAvg: 4.8,
      ratingCount: 78,
      subtitle: 'Conducteur régulier',
      subscriptionTier: 'PREMIUM',
      driverStatus: 'APPROVED',
      phone: '+237 677 45 89 10',
      driverBio: 'Trajets hebdomadaires Yaoundé - Bafoussam en toute sérénité avec arrêt pause café.',
    },
  },
  {
    id: 'trip-3',
    badgeType: 'BEACH',
    badgeLabel: 'Départ Plage & Week-end',
    secondaryTag: 'Score Parfait 5.0',
    instantBooking: true,
    priceFcfa: 3000,
    depositPercent: 25,
    departureTime: '14:00',
    departureCity: 'Douala',
    departurePoint: 'Bonanjo (Face Port)',
    arrivalTime: '17:00',
    arrivalCity: 'Kribi',
    arrivalPoint: 'Plage / Débarcadère',
    durationLabel: '3h00 direct',
    vehicleLabel: 'Suzuki Vitara • Climatisation',
    totalSeats: 4,
    availableSeats: 1,
    departureDate: "Aujourd'hui",
    driver: {
      id: 'drv-3',
      fullName: 'Nadine M.',
      initials: 'NM',
      avatarUrl: profileTwo,
      ratingAvg: 5.0,
      ratingCount: 54,
      subtitle: 'Super Conductrice',
      subscriptionTier: 'VIP',
      driverStatus: 'APPROVED',
      phone: '+237 655 78 90 12',
      driverBio: 'Départs rapides vers Kribi le week-end. Ambiance conviviale et conduite souple.',
    },
  },
  {
    id: 'trip-4',
    badgeType: 'EST',
    badgeLabel: 'Axe Est Cameroun',
    secondaryTag: 'Confortable',
    instantBooking: true,
    priceFcfa: 5000,
    depositPercent: 20,
    departureTime: '09:00',
    departureCity: 'Yaoundé',
    departurePoint: 'Gare de Mvan',
    arrivalTime: '14:00',
    arrivalCity: 'Bertoua',
    arrivalPoint: 'Place des Fêtes',
    durationLabel: '5h00',
    vehicleLabel: 'Renault Duster • Grand Coffre',
    totalSeats: 4,
    availableSeats: 4,
    departureDate: "Aujourd'hui",
    driver: {
      id: 'drv-4',
      fullName: 'Pauline N.',
      initials: 'PN',
      ratingAvg: 4.7,
      ratingCount: 96,
      subtitle: 'Conduite prudente',
      subscriptionTier: 'FREE',
      driverStatus: 'APPROVED',
      phone: '+237 690 33 21 44',
      driverBio: 'Liaison régulière Yaoundé - Bertoua. Espace bagages généreux.',
    },
  },
];

export function AppProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('babana_theme') === 'dark');
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('babana_user')) || null;
    } catch {
      return null;
    }
  });
  const [trips, setTrips] = useState(INITIAL_TRIPS);
  const [bookings, setBookings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('babana_bookings')) || [];
    } catch {
      return [];
    }
  });
  const [reports, setReports] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('babana_reports')) || [
        {
          id: 'rep-101',
          reporterName: 'Clarisse B.',
          reportedName: 'Marc K.',
          tripRoute: 'Douala → Yaoundé',
          reason: 'Retard au point relais',
          description: 'Le conducteur avait 35 minutes de retard au Rond-point Deïdo sans prévenir dans le chat.',
          status: 'OPEN',
          createdAt: '2026-11-28',
        },
      ];
    } catch {
      return [];
    }
  });
  const [usersAdmin, setUsersAdmin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('babana_users_admin')) || [
        {
          id: 'usr-drv-pending',
          fullName: 'Brice Kamga',
          email: 'brice.kamga@example.cm',
          phone: '+237 691 44 55 66',
          role: 'PASSENGER',
          driverStatus: 'PENDING',
          accountStatus: 'ACTIVE',
          cniNumber: 'CNI-11458920',
          licenseNumber: 'PERM-CM-88412',
          vehicle: 'Toyota Corolla • LT 4521 AB',
          subscriptionTier: 'FREE',
        },
        {
          id: 'drv-1',
          fullName: 'Jean-Pierre T.',
          email: 'jp.t@example.cm',
          phone: '+237 699 12 34 56',
          role: 'DRIVER',
          driverStatus: 'APPROVED',
          accountStatus: 'ACTIVE',
          cniNumber: 'CNI-99812034',
          licenseNumber: 'PERM-CM-10293',
          vehicle: 'Toyota Avensis • LT 8890 CD',
          subscriptionTier: 'VIP',
        },
        {
          id: 'usr-pass-1',
          fullName: 'Amina Bello',
          email: 'amina.bello@example.cm',
          phone: '+237 670 11 22 33',
          role: 'PASSENGER',
          driverStatus: 'NONE',
          accountStatus: 'ACTIVE',
          subscriptionTier: 'FREE',
        },
      ];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('babana_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('babana_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('babana_bookings', JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    localStorage.setItem('babana_reports', JSON.stringify(reports));
  }, [reports]);

  useEffect(() => {
    localStorage.setItem('babana_users_admin', JSON.stringify(usersAdmin));
  }, [usersAdmin]);

  // Restaurer la session utilisateur depuis l’API quand un token JWT est enregistré.
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api
      .get('/auth/me')
      .then((res) => {
        const me = res.data?.user;
        if (me) {
          setUser(me);
          localStorage.setItem('babana_user', JSON.stringify(me));
        }
      })
      .catch(() => {});
  }, []);

  // Charger les réservations si une session utilisateur est restaurée
  useEffect(() => {
    if (localStorage.getItem('token')) refreshBookings();
  }, []);

  // Synchroniser avec le backend PostgreSQL si démarré
  useEffect(() => {
    api
      .get('/trips')
      .then((res) => {
        if (Array.isArray(res.data?.trips) && res.data.trips.length > 0) {
          setTrips(res.data.trips.map(normalizeTrip));
        }
      })
      .catch(() => {
        // Mode démo local fluide tant que PostgreSQL n'est pas lancé
      });
  }, []);

  const loginUser = (userData, token = 'demo-jwt-token') => {
    const index = (userData?.email || userData?.fullName || 'babana').split('').reduce((total, character) => total + character.charCodeAt(0), 0) % PROFILE_IMAGES.length;
    const hasAvatar = Object.prototype.hasOwnProperty.call(userData || {}, 'avatarUrl');
    const userWithAvatar = { ...userData, avatarUrl: hasAvatar ? userData.avatarUrl : PROFILE_IMAGES[index] };
    setUser(userWithAvatar);
    localStorage.setItem('babana_user', JSON.stringify(userWithAvatar));
    localStorage.setItem('token', token);
  };

  const updateUserAvatar = async (avatarDataUrl) => {
    if (!user?.id) throw new Error('Connectez-vous pour modifier votre photo de profil.');
    const applyAvatar = (avatarUrl, userData = {}) => {
      const updatedUser = { ...user, ...userData, avatarUrl };
      setUser(updatedUser);
      setTrips((currentTrips) => currentTrips.map((trip) => {
        if (trip.driverId !== user.id && trip.driver?.id !== user.id) return trip;
        return { ...trip, driver: { ...trip.driver, avatarUrl } };
      }));
      setBookings((currentBookings) => currentBookings.map((booking) => {
        if (booking.trip?.driver?.id !== user.id) return booking;
        return {
          ...booking,
          trip: { ...booking.trip, driver: { ...booking.trip.driver, avatarUrl } },
        };
      }));
      return updatedUser;
    };

    try {
      const { data } = await api.patch('/auth/avatar', { avatarDataUrl });
      if (!data.user) throw new Error('Le serveur n’a pas confirmé la mise à jour de la photo.');

      const avatarUrl = data.user.avatarUrl ?? null;
      const updatedUser = applyAvatar(avatarUrl, data.user);
      localStorage.setItem('babana_user', JSON.stringify(updatedUser));
      return { user: updatedUser, persisted: true };
    } catch (error) {
      if (error.response?.status !== 404) throw error;
      return { user: applyAvatar(avatarDataUrl), persisted: false };
    }
  };

  const logoutUser = () => {
    setUser(null);
    localStorage.removeItem('babana_user');
    localStorage.removeItem('token');
  };

  const addBooking = async (trip, seatsBooked, paymentMethod, pickupNote) => {
    try {
      const { data } = await api.post('/bookings', {
        tripId: trip.id,
        seatsBooked,
        paymentMethod,
        pickupNote,
      });
      await refreshBookings();
      return data.booking;
    } catch (error) {
      throw error;
    }
  };

  const updateBookingStatus = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      await refreshBookings();
    } catch (error) {
      throw error;
    }
  };

  const sendBookingMessage = async (bookingId, content) => {
    if (!content.trim()) return;
    try {
      await api.post(`/bookings/${bookingId}/messages`, { content });
      await refreshBookings();
    } catch (error) {
      throw error;
    }
  };

  const rateDriver = async (tripId, driverId, rating, comment = '') => {
    try {
      await api.post('/reviews', { tripId, driverId, rating, comment });
    } catch (error) {
      throw error;
    }
  };

  const publishTrip = async (tripData) => {
    try {
      const { data } = await api.post('/trips', {
        departureCity: tripData.departureCity,
        departurePoint: tripData.departurePoint,
        arrivalCity: tripData.arrivalCity,
        arrivalPoint: tripData.arrivalPoint,
        departureDate: tripData.departureDate || "Aujourd'hui",
        departureTime: tripData.departureTime,
        durationLabel: tripData.durationLabel || 'Direct',
        priceFcfa: Number(tripData.priceFcfa),
        depositPercent: Number(tripData.depositPercent) || 20,
        totalSeats: Number(tripData.totalSeats),
        instantBooking: Boolean(tripData.instantBooking),
      });
      const created = normalizeTrip({
        ...data.trip,
        arrivalTime: tripData.arrivalTime,
        vehicleLabel: tripData.vehicleLabel,
        driver: user,
      });
      setTrips((prev) => [created, ...prev]);
      return created;
    } catch (error) {
      throw error;
    }
  };

  const fileReport = (reportData) => {
    const item = {
      id: 'rep-' + Date.now(),
      reporterName: user?.fullName || 'Utilisateur',
      reportedName: reportData.reportedName,
      tripRoute: reportData.tripRoute,
      reason: reportData.reason,
      description: reportData.description,
      status: 'OPEN',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setReports((prev) => [item, ...prev]);
    return item;
  };

  const refreshBookings = async () => {
    if (!localStorage.getItem('token')) return;
    try {
      const { data } = await api.get('/bookings/me');
      const normalized = (data.bookings || []).map((booking) => ({
        ...booking,
        trip: normalizeTrip(booking.trip),
        passengerName: booking.passenger?.fullName,
        messages: (booking.messages || []).map((message) => ({
          id: message.id,
          senderId: message.senderId,
          senderName: message.sender?.fullName,
          content: message.content,
          time: new Date(message.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        })),
      }));
      setBookings(normalized);
    } catch (_error) {}
  };

  const normalizeTrip = (trip) => {
    const driver = trip.driver || {};
    const vehicle = trip.vehicle || {};
    const fullName = driver.fullName || 'Conducteur Babana Go';
    return {
      ...trip,
      badgeType: driver.subscriptionTier === 'VIP' ? 'VIP' : 'POPULAR',
      badgeLabel: driver.subscriptionTier === 'VIP' ? 'VIP Super Conducteur' : 'Trajet vérifié',
      secondaryTag: trip.instantBooking ? 'Réservation instantanée' : 'Sur validation',
      arrivalTime: trip.arrivalTime || 'À confirmer',
      vehicleLabel: trip.vehicleLabel || [vehicle.brandModel, vehicle.hasAC ? 'Climatisation' : null].filter(Boolean).join(' • '),
      driver: {
        ...driver,
        initials: fullName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
        subtitle: 'Conducteur vérifié',
        avatarUrl: driver.avatarUrl || null,
      },
    };
  };

  return (
    <AppContext.Provider
      value={{
        darkMode,
        setDarkMode,
        user,
        loginUser,
        updateUserAvatar,
        logoutUser,
        trips,
        bookings,
        addBooking,
        updateBookingStatus,
        sendBookingMessage,
        rateDriver,
        publishTrip,
        reports,
        setReports,
        fileReport,
        usersAdmin,
        setUsersAdmin,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
export const PROFILE_IMAGES = [profileOne, profileTwo, profileThree, profileFour];
