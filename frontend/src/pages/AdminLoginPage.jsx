import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useApp } from '../context/AppContext';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginUser, user } = useApp();
  const navigate = useNavigate();

  if (user?.role === 'ADMIN') {
    navigate('/admin', { replace: true });
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/admin/login', { email, password });
      loginUser(data.user, data.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de contacter le serveur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] w-full px-margin-mobile sm:px-margin py-space-xl flex justify-center bg-slate-100/70 dark:bg-slate-950">
      <form onSubmit={handleSubmit} className="w-full max-w-md self-center bg-surface-container-lowest dark:bg-slate-900 rounded-2xl shadow-xl p-space-lg border border-slate-border/60 dark:border-slate-700 space-y-space-md">
        <div>
          <span className="font-label-md text-primary dark:text-primary-fixed uppercase">Accès sécurisé</span>
          <h1 className="font-headline-lg text-slate-dark dark:text-white">Connexion Administrateur</h1>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-alert-red/10 text-alert-red font-label-md" role="alert">
            {error}
          </div>
        )}

        <div>
          <label className="block font-label-md text-slate-dark dark:text-slate-200 mb-1" htmlFor="admin-email">Adresse e-mail</label>
          <input id="admin-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2.5" />
        </div>

        <div>
          <label className="block font-label-md text-slate-dark dark:text-slate-200 mb-1" htmlFor="admin-password">Mot de passe</label>
          <input id="admin-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-slate-border dark:border-slate-700 bg-surface-container-low dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2.5" />
        </div>

        <button disabled={loading} type="submit" className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary font-headline-sm rounded-lg shadow-md disabled:opacity-60">
          {loading ? 'Connexion...' : 'Se connecter à l’administration'}
        </button>
      </form>
    </div>
  );
}
