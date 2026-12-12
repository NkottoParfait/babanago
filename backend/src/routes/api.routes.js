import express from 'express';
import { register, login, adminLogin, getMe, applyDriver, upgradeSubscription, verifyEmail, resendVerificationCode, getNotifications, markNotificationsRead } from '../controllers/auth.controller.js';
import { listTrips, getTripById, createTrip } from '../controllers/trip.controller.js';
import { createBooking, myBookings, updateBookingStatus, sendMessage, createReview } from '../controllers/booking.controller.js';
import {
  getDashboardStats,
  listUsers,
  validateDriverApplication,
  toggleUserSuspension,
  createReport,
  listReports,
  resolveReport,
} from '../controllers/admin.controller.js';
import { protect, requireApprovedDriver, requireAdmin } from '../middleware/auth.middleware.js';
import { uploadDriverDocuments } from '../middleware/upload.middleware.js';

const router = express.Router();

// Auth & profil
router.post('/auth/register', register);
router.post('/auth/login', login);
router.post('/auth/admin/login', adminLogin);
router.get('/auth/me', protect, getMe);
router.post('/auth/apply-driver', protect, uploadDriverDocuments, applyDriver);
router.post('/auth/subscription', protect, requireApprovedDriver, upgradeSubscription);
router.post('/auth/verify-email', verifyEmail);
router.post('/auth/resend-code', resendVerificationCode);
router.get('/auth/notifications', protect, getNotifications);
router.patch('/auth/notifications/mark-as-read', protect, markNotificationsRead);
router.patch('/auth/notifications/read', protect, markNotificationsRead);

// Trajets (consultation publique visiteur + publication conducteur validé)
router.get('/trips', listTrips);
router.get('/trips/:id', getTripById);
router.post('/trips', protect, requireApprovedDriver, createTrip);

// Réservations, Chat & Notation
router.post('/bookings', protect, createBooking);
router.get('/bookings/me', protect, myBookings);
router.patch('/bookings/:id/status', protect, updateBookingStatus);
router.post('/bookings/:id/messages', protect, sendMessage);
router.post('/reviews', protect, createReview);

// Signalements & Administration
router.post('/reports', protect, createReport);
router.get('/admin/stats', protect, requireAdmin, getDashboardStats);
router.get('/admin/users', protect, requireAdmin, listUsers);
router.patch('/admin/drivers/:userId/validate', protect, requireAdmin, validateDriverApplication);
router.patch('/admin/users/:userId/status', protect, requireAdmin, toggleUserSuspension);
router.get('/admin/reports', protect, requireAdmin, listReports);
router.patch('/admin/reports/:reportId', protect, requireAdmin, resolveReport);

export default router;
