import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import api from '../services/api';
import logoSvg from '../assets/logo.svg';

const maskEmail = (email) => {
  if (!email || !email.includes('@')) return 'votre adresse e-mail';
  const [name, domain] = email.split('@');
  const visible = name.slice(0, Math.min(2, name.length));
  return `${visible}${name.length > 2 ? '***' : ''}@${domain}`;
};

export default function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { loginUser } = useApp();
  const initialEmail = location.state?.email || localStorage.getItem('babana_pending_email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState(Array(6).fill(''));
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(location.state?.retryAfter || 60);
  const inputs = useRef([]);

  useEffect(() => {
    if (!initialEmail) return;
    localStorage.setItem('babana_pending_email', initialEmail);
  }, [initialEmail]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  const updateDigit = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    setError('');
    setDigits((current) => {
      const next = [...current];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (event, index) => {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        setDigits((current) => current.map((value, i) => i === index ? '' : value));
      } else if (index > 0) {
        inputs.current[index - 1]?.focus();
        setDigits((current) => current.map((value, i) => i === index - 1 ? '' : value));
      }
    }
    if (event.key === 'ArrowLeft' && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < 5) inputs.current[index + 1]?.focus();
  };

  const submitCode = async (code) => {
    if (!email) {
      setError('Adresse e-mail requise.');
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError('Saisissez les 6 chiffres du code.');
      return;
    }

    setIsVerifying(true);
    setError('');
    try {
      const { data } = await api.post('/auth/verify-email', { email: email.trim(), code });
      localStorage.removeItem('babana_pending_email');
      loginUser(data.user, data.token);
      setSuccess(true);
      window.setTimeout(() => {
        navigate(data.user.role === 'ADMIN' ? '/admin' : '/dashboard/trajets', { replace: true });
      }, 900);
    } catch (requestError) {
      const response = requestError.response?.data;
      setError(response?.message || 'Impossible de vérifier le code.');
      setDigits(Array(6).fill(''));
      inputs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = Array(6).fill('').map((_, index) => pasted[index] || '');
    setDigits(next);
    setError('');
    if (pasted.length === 6) {
      inputs.current[5]?.focus();
      submitCode(pasted);
    } else {
      inputs.current[pasted.length]?.focus();
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || isResending) return;
    if (!email) {
      setError('Adresse e-mail requise.');
      return;
    }

    setIsResending(true);
    setError('');
    try {
      const { data } = await api.post('/auth/resend-code', { email: email.trim() });
      setCountdown(data.retryAfter || 60);
      setDigits(Array(6).fill(''));
      inputs.current[0]?.focus();
    } catch (requestError) {
      const response = requestError.response?.data;
      if (response?.retryAfter) setCountdown(response.retryAfter);
      setError(response?.message || 'Impossible de renvoyer le code.');
    } finally {
      setIsResending(false);
    }
  };

  const completeCode = digits.join('');

  return (
    <div className="min-h-[calc(100vh-80px)] bg-surface px-4 py-8 dark:bg-slate-950 sm:px-6 lg:flex lg:items-center lg:justify-center">
      <div className="mx-auto w-full max-w-[520px]">
        <section className="card relative overflow-hidden p-5 shadow-xl sm:p-8">
          <div className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />

          <div className="flex justify-center">
            <img src={logoSvg} alt="Babana Go" className="h-14 w-20 object-contain" />
          </div>

          {success ? (
            <div className="py-8 text-center animate-scale-in">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-fixed/60 text-primary dark:bg-primary/25 dark:text-primary-fixed">
                <span className="material-symbols-outlined text-[34px]">verified</span>
              </span>
              <h1 className="mt-5 font-headline-sm text-slate-dark dark:text-white">Adresse vérifiée</h1>
              <p className="mt-2 font-body-md text-on-surface-variant dark:text-slate-400">Votre compte est prêt. Redirection en cours…</p>
            </div>
          ) : (
            <>
              <div className="mt-4 text-center">
                <p className="eyebrow justify-center">Sécurité du compte</p>
                <h1 className="mt-3 font-headline-sm text-slate-dark dark:text-white">Vérifiez votre adresse e-mail</h1>
                <p className="mx-auto mt-2 max-w-sm font-body-md text-on-surface-variant dark:text-slate-400">
                  Un code à 6 chiffres a été envoyé à <strong className="text-slate-dark dark:text-white">{maskEmail(email)}</strong>
                </p>
              </div>

              {!initialEmail && (
                <div className="mt-5">
                  <label htmlFor="verification-email" className="label">Adresse e-mail</label>
                  <input id="verification-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field" placeholder="vous@exemple.cm" />
                </div>
              )}

              <div className="mt-6 flex justify-center gap-2">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => { inputs.current[index] = element; }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={1}
                    value={digit}
                    onChange={(event) => updateDigit(index, event.target.value)}
                    onKeyDown={(event) => handleKeyDown(event, index)}
                    className={`h-14 w-12 rounded-xl border text-center font-headline-sm tabular-nums outline-none transition-all sm:h-16 sm:w-14 ${error ? 'border-alert-red bg-alert-red/5 text-alert-red ring-2 ring-alert-red/15 otp-error-shake' : 'border-slate-border bg-surface-container-lowest text-slate-dark focus:border-primary focus:ring-4 focus:ring-primary/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white'}`}
                    aria-label={`Chiffre ${index + 1} du code`}
                  />
                ))}
              </div>

              {error && <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-alert-red/10 px-3 py-2 text-center font-label-md text-alert-red" role="alert"><span className="material-symbols-outlined text-[18px]">error</span>{error}</div>}

              <button
                type="button"
                onClick={() => submitCode(completeCode)}
                disabled={isVerifying || completeCode.length !== 6}
                className="btn btn-primary mt-6 w-full"
              >
                {isVerifying ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Vérification…</> : <><span className="material-symbols-outlined text-[20px]">verified</span>Vérifier mon adresse</>}
              </button>

              <div className="mt-5 text-center">
                <p className="font-body-sm text-on-surface-variant dark:text-slate-400">Vous n’avez pas reçu le code ?</p>
                <button type="button" onClick={handleResend} disabled={countdown > 0 || isResending} className="mt-2 min-h-11 rounded-lg px-4 font-label-md text-primary disabled:cursor-not-allowed disabled:text-slate-400 dark:text-primary-fixed">
                  {isResending ? 'Envoi en cours…' : countdown > 0 ? `Renvoyer le code dans ${countdown}s` : 'Renvoyer le code'}
                </button>
              </div>

              <button type="button" onClick={() => navigate('/auth?mode=login')} className="mt-2 w-full text-center font-label-md text-on-surface-variant underline-offset-4 hover:underline dark:text-slate-400">Retour à la connexion</button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
