import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import TripDetailsPage from './pages/TripDetailsPage';
import AuthPage from './pages/AuthPage';
import BookingsPage from './pages/BookingsPage';
import DriverSpacePage from './pages/DriverSpacePage';
import AdminDashboardPage from './pages/AdminDashboardNewPage';
import AdminLoginPage from './pages/AdminLoginPage';
import { useApp } from './context/AppContext';

function ProtectedAdminRoute({ children }) {
  const { user } = useApp();
  return user?.role === 'ADMIN' ? children : <Navigate to="/admin-login" replace />;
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

  return (
    <div className="min-h-screen flex flex-col bg-surface dark:bg-slate-950 text-on-surface dark:text-slate-100 transition-colors duration-300">
      {!isAdminArea && <Navbar />}
      <a href="#main-content" className="sr-only fixed left-3 top-3 z-[100] rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white focus:not-sr-only">Aller au contenu</a>
      <main id="main-content" className={`flex-1 w-full ${isAdminArea ? '' : 'pt-16 pb-[72px] lg:pt-20 lg:pb-0'}`}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/trajets/:id" element={<TripDetailsPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/reservations" element={<BookingsPage />} />
          <Route path="/conducteur" element={<DriverSpacePage />} />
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
