import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import TripDetailsPage from './pages/TripDetailsPage';
import AuthPage from './pages/AuthPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import DriverSpacePage from './pages/DriverSpacePage';
import AdminDashboardPage from './pages/AdminDashboardNewPage';
import AdminLoginPage from './pages/AdminLoginPage';
import DashboardLayout from './components/user/DashboardLayout';
import UserDashboardPage from './pages/UserDashboardPage';
import { useApp } from './context/AppContext';

function ProtectedAdminRoute({ children }) {
  const { user } = useApp();
  return user?.role === 'ADMIN' ? children : <Navigate to="/admin-login" replace />;
}

function ApprovedDriverRoute({ children }) {
  const { user } = useApp();
  return user?.driverStatus === 'APPROVED'
    ? children
    : <Navigate to="/dashboard/devenir-conducteur" replace />;
}

function LegacyDashboardRedirect({ driver = false }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/auth?mode=login" replace />;
  if (driver) {
    return <Navigate to={user.driverStatus === 'APPROVED' ? '/dashboard/conducteur/publier' : '/dashboard/devenir-conducteur'} replace />;
  }
  return <Navigate to="/dashboard/trajets" replace />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}

function AppShell() {
  const location = useLocation();
  const isAdminArea = location.pathname === '/admin' || location.pathname === '/admin-login';
  const isHomePage = location.pathname === '/';
  const isUserDashboard = location.pathname.startsWith('/dashboard');

  return (
    <div className="min-h-screen flex flex-col bg-surface dark:bg-slate-950 text-on-surface dark:text-slate-100 transition-colors duration-300">
      {!isAdminArea && !isUserDashboard && <Navbar />}
      <a href="#main-content" className="sr-only fixed left-3 top-3 z-[100] rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white focus:not-sr-only">Aller au contenu</a>
      <main id="main-content" className={`flex-1 w-full ${isAdminArea || isUserDashboard ? '' : 'pt-16 pb-[72px] lg:pt-20 lg:pb-0'}`}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/trajets/:id" element={<TripDetailsPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/reservations" element={<LegacyDashboardRedirect />} />
          <Route path="/conducteur" element={<LegacyDashboardRedirect driver />} />
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<UserDashboardPage />} />
            <Route path="trajets" element={<UserDashboardPage />} />
            <Route path="messagerie" element={<UserDashboardPage />} />
            <Route path="portefeuille" element={<Navigate to="/dashboard" replace />} />
            <Route path="billet/:bookingId" element={<UserDashboardPage />} />
            <Route path="devenir-conducteur" element={<UserDashboardPage />} />
            <Route path="parametres" element={<UserDashboardPage />} />
            <Route path="conducteur/publier" element={<ApprovedDriverRoute><DriverSpacePage /></ApprovedDriverRoute>} />
            <Route path="conducteur/paiements" element={<Navigate to="/dashboard/conducteur/trajets" replace />} />
            <Route path="conducteur/*" element={<UserDashboardPage />} />
          </Route>
          <Route path="/admin-login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminDashboardPage />
              </ProtectedAdminRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {isHomePage && <Footer />}
    </div>
  );
}

function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 text-center">
      <div className="w-full">
        <span className="material-symbols-outlined text-7xl text-slate-300 dark:text-slate-700">map_search</span>
        <p className="mt-4 text-sm font-bold uppercase tracking-wider text-primary">Erreur 404</p>
        <h1 className="mt-2 text-3xl font-bold">Cette page est introuvable</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">Le lien est peut-être ancien ou la page a été déplacée.</p>
        <Link className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 font-bold text-on-primary" to="/">Retour à l’accueil</Link>
      </div>
    </section>
  );
}
