import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { useApp } from '../context/AppContext';
import api from '../services/api';
import googleLogo from '../assets/images.png';
import profileOne from '../assets/Gemini_Generated_Image_9xffsf9xffsf9xff.jpeg';
import profileTwo from '../assets/Gemini_Generated_Image_i7woq6i7woq6i7wo.jpeg';
import profileThree from '../assets/Gemini_Generated_Image_y7tu6ky7tu6ky7tu.jpeg';
import profileFour from '../assets/Gemini_Generated_Image_g7xucg7xucg7xucg.jpeg';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get('mode') === 'register' ? 'register' : 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { loginUser } = useApp();
  const navigate = useNavigate();

  const getPasswordStrength = (value) => {
    if (!value) return { level: 0, label: 'Faible' };
    const hasUppercase = /[A-Z]/.test(value);
    const hasDigit = /[0-9]/.test(value);
    const hasSpecial = /[^A-Za-z0-9]/.test(value);
    if (value.length >= 8 && hasUppercase && hasDigit) {
      if (value.length >= 12 && hasSpecial) return { level: 4, label: 'Très fort' };
      if (value.length >= 12 || hasSpecial) return { level: 3, label: 'Fort' };
      return { level: 2, label: 'Moyen' };
    }
    return { level: 1, label: 'Faible' };
  };

  const passwordStrength = getPasswordStrength(password);

  const getFieldError = (field) => {
    if (field === 'fullName' && !fullName.trim()) return 'Nom complet requis.';
    if (field === 'phone') {
      const cleanedPhone = phone.replace(/[\s().-]/g, '');
      if (!/^(?:(?:\+|00)?237\s?)?6[0-9]{8}$/.test(cleanedPhone)) {
        return 'Numéro invalide : 9 chiffres commençant par 6.';
      }
    }
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      return 'E-mail invalide : exemple@domaine.com.';
    }
    if (field === 'password') {
      if (!password) return 'Mot de passe requis.';
      if (mode === 'register' && passwordStrength.level < 2) {
        return 'Minimum : 8 caractères, 1 majuscule et 1 chiffre.';
      }
    }
    if (field === 'confirmPassword') {
      if (!confirmPassword) return 'Confirmez le mot de passe.';
      if (confirmPassword !== password) return 'Les mots de passe ne correspondent pas.';
    }
    return '';
  };

  const shouldShowError = (field) => submitted || touched[field];
  const handleBlur = (field) => setTouched((current) => ({ ...current, [field]: true }));
  const handleChange = (setter, field) => (event) => {
    setter(event.target.value);
    if (touched[field] || submitted) setTouched((current) => ({ ...current, [field]: true }));
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setTouched({});
    setSubmitted(false);
    setError('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setConfirmPassword('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    setError('');

    const fieldsToValidate = mode === 'register'
      ? ['fullName', 'phone', 'email', 'password', 'confirmPassword']
      : ['email', 'password'];

    if (fieldsToValidate.some((field) => getFieldError(field))) {
      setTouched((current) => {
        const next = { ...current };
        fieldsToValidate.forEach((field) => { next[field] = true; });
        return next;
      });
      return;
    }

    try {
      setIsSubmitting(true);
      const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';
      const payload = mode === 'register'
        ? { fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), password }
        : { email: email.trim(), password };
      const { data } = await api.post(endpoint, payload);
      loginUser(data.user, data.token);
      const role = data.user.role;
      navigate(role === 'ADMIN' ? '/admin' : role === 'DRIVER' ? '/conducteur' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de contacter le serveur.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldClass = (field) => {
    const invalid = shouldShowError(field) && getFieldError(field);
    const value = field === 'fullName' ? fullName : field === 'phone' ? phone : field === 'email' ? email : field === 'password' ? password : confirmPassword;
    const valid = value && !getFieldError(field);
    return `h-[50px] w-full rounded-xl border pl-11 pr-11 text-[15px] outline-none transition-all duration-200 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-primary/25 dark:placeholder:text-slate-500 ${
      invalid
        ? 'border-alert-red bg-red-50/70 text-slate-900 ring-1 ring-alert-red/20 dark:bg-red-950/30 dark:text-white'
        : valid
          ? 'border-green-600/60 bg-green-50/40 text-slate-900 ring-1 ring-green-600/10 dark:bg-emerald-950/20 dark:text-white'
          : 'border-transparent bg-slate-100/90 text-slate-900 focus:border-[#044A2D] focus:ring-2 focus:ring-[#044A2D]/10 dark:bg-slate-800 dark:text-white dark:focus:border-primary-fixed'
    }`;
  };

  const FieldError = ({ field }) => {
    const message = shouldShowError(field) ? getFieldError(field) : '';
    if (!message) return null;
    return (
      <p id={`${field}-error`} className="mt-0.5 flex h-4 items-start gap-1 overflow-hidden whitespace-nowrap text-[11px] text-alert-red" role="alert">
        <span className="material-symbols-outlined shrink-0 text-[14px]">error</span>
        <span className="truncate">{message}</span>
      </p>
    );
  };

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') navigate('/');
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [navigate]);

  return (
    <div className="mx-auto min-h-[calc(100vh-80px)] w-full px-4 py-5 dark:bg-slate-950 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="relative mx-auto grid min-h-[680px] w-full max-w-[1180px] grid-cols-1 gap-5 lg:grid-cols-[42%_58%] xl:gap-6">
        <button type="button" onClick={() => navigate('/')} className="absolute z-20 flex h-11 w-11 items-center justify-center rounded-full border border-slate-border/70 bg-white text-slate-700 shadow-lg right-4 top-4 transition hover:-translate-y-0.5 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700" aria-label="Fermer">
          <span className="material-symbols-outlined text-[21px]">close</span>
        </button>

        <aside className="hidden min-h-[680px] flex-col justify-between rounded-3xl bg-[#033F27] p-7 text-white lg:flex">
          <div>
            <div className="mt-5">
              <span className="inline-flex rounded-full bg-[#FACC15] px-3 py-1 text-[11px] font-bold tracking-wide text-slate-900">Voyagez, partagez, économisez</span>
            </div>
            <h1 className="mt-6 max-w-md font-headline-lg text-[36px] leading-[1.12] tracking-tight">Voyagez partout au Cameroun, simplement et en confiance.</h1>
            <p className="max-w-md mt-3 text-sm leading-6 text-white/75">Retrouvez des conducteurs vérifiés, partagez la route et voyagez sereinement entre Douala, Yaoundé et les villes du pays.</p>

            <div className="mt-5 overflow-hidden border rounded-2xl border-white/10 bg-white/10 ring-1 ring-white/10">
              <div className="flex items-start justify-between gap-3 p-4 pb-2">
                <div>
                  <p className="text-xs text-white/65">Axe le plus populaire</p>
                  <p className="mt-1 text-sm font-bold">Douala <span className="text-[#FACC15]">→</span> Yaoundé</p>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-[#FACC15]">N3 • 242 km</span>
              </div>

              <div className="relative h-[96px] w-full bg-gradient-to-b from-sky-400/20 to-transparent" role="img" aria-label="Voyage animé sur l’axe Douala–Yaoundé">
                <DotLottieReact
                  src="https://lottie.host/58960fa5-c674-4745-9d73-84a606d76856/KB11YCRYdi.lottie"
                  loop
                  autoplay
                  className="w-full h-full"
                />
              </div>

              <div className="flex items-center px-4 pb-4">
                <span className="h-3 w-3 rounded-full border-2 border-[#FACC15] bg-[#044A2D]" />
                <span className="h-px flex-1 bg-gradient-to-r from-[#FACC15] to-[#9ff4cc]" />
                <span className="px-2 py-1 text-xs rounded-lg bg-white/10">~ 3h30</span>
                <span className="h-px flex-1 bg-gradient-to-r from-[#9ff4cc] to-[#9ff4cc]" />
                <span className="h-3 w-3 rounded-full border-2 border-[#9ff4cc] bg-[#044A2D]" />
              </div>
              <div className="flex justify-between px-4 pb-4 text-xs font-semibold"><span className="text-[#FACC15]">Douala</span><span className="text-[#9ff4cc]">Yaoundé</span></div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <div className="flex -space-x-2">{[profileOne, profileTwo, profileThree].map((photo, index) => <img key={photo} src={photo} alt={`Membre vérifié ${index + 1}`} className="h-9 w-9 rounded-full border-2 border-[#044A2D] object-cover" />)}</div>
              <div><div className="flex items-center gap-1 text-[#FACC15]">{[1,2,3,4,5].map((star) => <span key={star} className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>)}<span className="ml-1 text-sm font-bold text-white">4.9/5</span></div><p className="mt-0.5 text-xs text-white/65">+12 400 trajets réalisés</p></div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-5 text-xs border-t border-white/10"><button type="button" className="text-white/70">Besoin d'aide ?</button><a href="https://wa.me/237" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold text-[#9ff4cc]">Support WhatsApp<span className="material-symbols-outlined text-[15px]">open_in_new</span></a></div>
        </aside>

        <section className="relative w-full p-5 bg-white border shadow-xl rounded-3xl border-slate-border/60 sm:p-6 lg:p-8 dark:border-slate-700 dark:bg-slate-900">
          <div className="grid grid-cols-2 p-1 mb-4 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button type="button" onClick={() => switchMode('register')} className={`min-h-12 rounded-lg px-3 font-label-lg transition-all ${mode === 'register' ? 'bg-white text-[#044A2D] shadow-sm dark:bg-slate-700 dark:text-primary-fixed' : 'text-slate-500 hover:text-[#044A2D] dark:text-slate-400'}`}>Créer un compte</button>
            <button type="button" onClick={() => switchMode('login')} className={`min-h-12 rounded-lg px-3 font-label-lg transition-all ${mode === 'login' ? 'bg-white text-[#044A2D] shadow-sm dark:bg-slate-700 dark:text-primary-fixed' : 'text-slate-500 hover:text-[#044A2D] dark:text-slate-400'}`}>Se connecter</button>
          </div>

          <div className="mb-4 flex h-[68px] items-center overflow-hidden rounded-xl bg-[#033F27] px-3 text-white lg:hidden">
            <div className="w-[34%] min-w-[110px]">
              <p className="font-label-sm text-[#9ff4cc]">Axe populaire</p>
              <p className="mt-1 font-label-lg">Douala → Yaoundé</p>
            </div>
            <div className="flex-1 h-full min-w-0" role="img" aria-label="Animation de voyage Douala–Yaoundé">
              <DotLottieReact src="https://lottie.host/58960fa5-c674-4745-9d73-84a606d76856/KB11YCRYdi.lottie" loop autoplay className="w-full h-full" />
            </div>
          </div>

          {mode === 'register' && <div className="flex items-center gap-2 px-4 py-3 mb-3 rounded-xl bg-slate-100/80 dark:bg-slate-800">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#044A2D] text-white"><span className="material-symbols-outlined text-[16px]">verified_user</span></span>
            <p className="text-xs leading-4 text-slate-600 dark:text-slate-300"><strong className="text-slate-900 dark:text-white">Bienvenue sur Babana Go !</strong> Compte Passager par défaut.</p>
          </div>}

          {mode === 'register' && <><button type="button" className="flex items-center justify-center w-full gap-2 px-4 py-3 mb-3 text-sm font-semibold rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"><img src={googleLogo} alt="Google" className="object-contain w-5 h-5" />Continuer avec Google</button><div className="mb-2 flex items-center gap-3 text-[10px] font-semibold tracking-wider text-slate-400"><span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />OU PAR TÉLÉPHONE<span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" /></div></>}

          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            {error && <div className="p-3 text-xs rounded-lg bg-red-50 text-alert-red" role="alert">{error}</div>}

            {mode === 'register' && <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div><label htmlFor="fullName" className="block mb-1 text-sm font-semibold text-slate-800 dark:text-slate-200">Nom complet</label><div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">person</span><input id="fullName" required type="text" value={fullName} onChange={handleChange(setFullName, 'fullName')} onBlur={() => handleBlur('fullName')} placeholder="Ex. Paul Biya Emmanuel" autoComplete="name" aria-invalid={Boolean(shouldShowError('fullName') && getFieldError('fullName'))} aria-describedby={shouldShowError('fullName') && getFieldError('fullName') ? 'fullName-error' : undefined} className={fieldClass('fullName')} /></div>{shouldShowError('fullName') && getFieldError('fullName') ? <FieldError field="fullName" /> : null}</div>

                <div><label htmlFor="phone" className="block mb-1 text-sm font-semibold text-slate-800 dark:text-slate-200">Numéro de téléphone</label><div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">call</span><input id="phone" required type="tel" inputMode="tel" value={phone} onChange={handleChange(setPhone, 'phone')} onBlur={() => handleBlur('phone')} placeholder="699 12 34 56" autoComplete="tel" aria-invalid={Boolean(shouldShowError('phone') && getFieldError('phone'))} aria-describedby={shouldShowError('phone') && getFieldError('phone') ? 'phone-error' : undefined} className={fieldClass('phone')} /></div>{shouldShowError('phone') && getFieldError('phone') ? <FieldError field="phone" /> : null}</div>
              </div>
            </>}

            <div><label htmlFor="email" className="block mb-1 text-sm font-semibold text-slate-800 dark:text-slate-200">Adresse e-mail</label><div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">mail</span><input id="email" required type="email" inputMode="email" value={email} onChange={handleChange(setEmail, 'email')} onBlur={() => handleBlur('email')} placeholder="vous@exemple.cm" autoComplete="email" aria-invalid={Boolean(shouldShowError('email') && getFieldError('email'))} aria-describedby={shouldShowError('email') && getFieldError('email') ? 'email-error' : undefined} className={fieldClass('email')} /></div>{shouldShowError('email') && getFieldError('email') ? <FieldError field="email" /> : null}</div>

            {mode === 'register' ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between mb-1"><label htmlFor="password" className="text-sm font-semibold text-slate-800 dark:text-slate-200">Mot de passe</label><button type="button" onClick={() => setShowPassword((visible) => !visible)} className="flex items-center gap-1 text-xs font-semibold text-slate-500"><span className="material-symbols-outlined text-[17px]">{showPassword ? 'visibility_off' : 'visibility'}</span>{showPassword ? 'Masquer' : 'Afficher'}</button></div>
                  <div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">lock</span><input id="password" required type={showPassword ? 'text' : 'password'} value={password} onChange={handleChange(setPassword, 'password')} onBlur={() => handleBlur('password')} placeholder="8 caractères minimum" autoComplete="new-password" aria-invalid={Boolean(shouldShowError('password') && getFieldError('password'))} aria-describedby={shouldShowError('password') && getFieldError('password') ? 'password-error' : undefined} className={fieldClass('password')} /></div>
                  {password.length > 0 && <div className="p-2 mt-1 rounded-lg bg-slate-50 dark:bg-slate-800"><div className="flex items-center justify-between text-[11px]"><span className="font-semibold text-slate-600 dark:text-slate-300">{passwordStrength.label}</span><span className="font-bold text-[#044A2D] dark:text-primary-fixed">{passwordStrength.level * 25}%</span></div><div className="grid grid-cols-4 gap-1 mt-1">{[1,2,3,4].map((segment) => <span key={segment} className={`h-1 rounded-full ${segment <= passwordStrength.level ? passwordStrength.level === 1 ? 'bg-alert-red' : passwordStrength.level === 2 ? 'bg-amber-500' : 'bg-green-600' : 'bg-slate-200 dark:bg-slate-700'}`} />)}</div></div>}
                  {shouldShowError('password') && getFieldError('password') && <FieldError field="password" />}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1"><label htmlFor="confirmPassword" className="text-sm font-semibold text-slate-800 dark:text-slate-200">Confirmer</label><button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} className="flex items-center gap-1 text-xs font-semibold text-slate-500"><span className="material-symbols-outlined text-[17px]">{showConfirmPassword ? 'visibility_off' : 'visibility'}</span>{showConfirmPassword ? 'Masquer' : 'Afficher'}</button></div>
                  <div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">lock_reset</span><input id="confirmPassword" required type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={handleChange(setConfirmPassword, 'confirmPassword')} onBlur={() => handleBlur('confirmPassword')} placeholder="Retapez" autoComplete="new-password" aria-invalid={Boolean(shouldShowError('confirmPassword') && getFieldError('confirmPassword'))} aria-describedby={shouldShowError('confirmPassword') && getFieldError('confirmPassword') ? 'confirmPassword-error' : undefined} className={fieldClass('confirmPassword')} /></div>
                  {shouldShowError('confirmPassword') && getFieldError('confirmPassword') ? <FieldError field="confirmPassword" /> : confirmPassword && confirmPassword === password ? <p className="mt-0.5 flex h-4 items-center gap-1 text-[11px] text-green-700"><span className="material-symbols-outlined text-[14px]">check_circle</span>Identique</p> : null}
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-1"><label htmlFor="password" className="text-sm font-semibold text-slate-800 dark:text-slate-200">Mot de passe</label><button type="button" onClick={() => setShowPassword((visible) => !visible)} className="flex items-center gap-1 text-xs font-semibold text-slate-500"><span className="material-symbols-outlined text-[17px]">{showPassword ? 'visibility_off' : 'visibility'}</span>{showPassword ? 'Masquer' : 'Afficher'}</button></div>
                <div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400">lock</span><input id="password" required type={showPassword ? 'text' : 'password'} value={password} onChange={handleChange(setPassword, 'password')} onBlur={() => handleBlur('password')} placeholder="••••••••" autoComplete="current-password" aria-invalid={Boolean(shouldShowError('password') && getFieldError('password'))} aria-describedby={shouldShowError('password') && getFieldError('password') ? 'password-error' : undefined} className={fieldClass('password')} /></div>
                {shouldShowError('password') && getFieldError('password') && <FieldError field="password" />}
              </div>
            )}

            <button type="submit" disabled={isSubmitting} className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#044A2D] px-4 text-[15px] font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#033822] hover:shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#044A2D]/20 disabled:cursor-not-allowed disabled:opacity-60">
              {isSubmitting ? <><span className="w-4 h-4 border-2 rounded-full animate-spin border-white/40 border-t-white" /><span>Traitement en cours...</span></> : <>{mode === 'login' ? 'Se connecter' : 'Créer mon compte Passager'}<span className="material-symbols-outlined text-[18px]">arrow_forward</span></>}
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin-login')}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#044A2D] hover:bg-green-50 hover:text-[#044A2D] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-primary-fixed dark:hover:bg-slate-700 dark:hover:text-primary-fixed"
            >
              <span className="material-symbols-outlined text-[19px]">admin_panel_settings</span>
              Connexion en tant qu’administrateur
            </button>

            <p className="text-center text-[11px] leading-4 text-slate-400">En continuant, vous confirmez avoir au moins 18 ans et accepter les <button type="button" className="font-semibold underline text-slate-600 dark:text-slate-300">Conditions Générales d’Utilisation</button>.</p>
          </form>

        </section>
      </div>
    </div>
  );
}
