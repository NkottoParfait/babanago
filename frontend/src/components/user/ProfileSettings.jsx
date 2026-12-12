import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import api from '../../services/api';
import ProfileAvatar from './ProfileAvatar';

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const passwordIsSecure = (password) =>
  password.length >= 8 &&
  password.length <= 128 &&
  /[a-z]/.test(password) &&
  /[A-Z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

function Feedback({ message, error = false }) {
  if (!message) return null;
  return (
    <p role={error ? 'alert' : 'status'} className={`rounded-xl p-3 font-body-sm ${error ? 'bg-alert-red/10 text-alert-red' : 'bg-primary/5 text-primary dark:text-primary-fixed'}`}>
      {message}
    </p>
  );
}

function ProfileSettings() {
  const { user, updateUser } = useApp();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [selectedFile, setSelectedFile] = useState(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState('');
  const [profileError, setProfileError] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState('');
  const [passwordError, setPasswordError] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const previewUrl = useMemo(
    () => (selectedFile ? URL.createObjectURL(selectedFile) : null),
    [selectedFile]
  );

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    setFullName(user?.fullName || '');
    setFirstName(user?.firstName || '');
    setPhone(user?.phone || '');
    setAddress(user?.address || '');
  }, [user?.id, user?.fullName, user?.firstName, user?.phone, user?.address]);

  const showProfileError = (message) => {
    setProfileFeedback(message);
    setProfileError(true);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      showProfileError('Format non accepté. Choisissez une image JPG, PNG, WEBP ou GIF.');
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      showProfileError('La photo dépasse la taille maximale de 5 Mo.');
      return;
    }
    setSelectedFile(file);
    setRemoveAvatar(false);
    setProfileFeedback('');
    setProfileError(false);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileFeedback('');
    setProfileError(false);
    const normalizedPhone = phone.replace(/[\s().-]/g, '');
    if (!/^\+?\d{8,15}$/.test(normalizedPhone)) {
      showProfileError('Entrez un numéro valide avec son indicatif, par exemple +237 6XX XX XX XX.');
      return;
    }
    if (!fullName.trim()) {
      showProfileError('Le nom / pseudo est obligatoire.');
      return;
    }

    const formData = new FormData();
    formData.append('fullName', fullName.trim());
    formData.append('firstName', firstName.trim());
    formData.append('phone', normalizedPhone);
    formData.append('address', address.trim());
    formData.append('removeAvatar', String(removeAvatar));
    if (selectedFile) formData.append('avatar', selectedFile);

    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 30000,
      });
      updateUser(data.user);
      setSelectedFile(null);
      setRemoveAvatar(false);
      setProfileFeedback(data.message || 'Profil enregistré.');
    } catch (error) {
      showProfileError(error.response?.data?.message || 'Impossible d’enregistrer le profil. Réessayez.');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordFeedback('');
    setPasswordError(false);
    if (!passwordIsSecure(newPassword)) {
      setPasswordFeedback('Utilisez 8 à 128 caractères avec une minuscule, une majuscule, un chiffre et un symbole.');
      setPasswordError(true);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback('La confirmation ne correspond pas au nouveau mot de passe.');
      setPasswordError(true);
      return;
    }

    setSavingPassword(true);
    try {
      const { data } = await api.patch('/auth/password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback(data.message || 'Mot de passe modifié.');
    } catch (error) {
      setPasswordFeedback(error.response?.data?.message || 'Impossible de modifier le mot de passe. Réessayez.');
      setPasswordError(true);
    } finally {
      setSavingPassword(false);
    }
  };

  const visibleAvatar = previewUrl || (removeAvatar ? null : user?.avatarUrl);

  return (
    <div className="space-y-5">
      <form onSubmit={saveProfile} className="card space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Profil personnel</h2>
          <p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Vos informations sont synchronisées avec votre compte.</p>
        </div>
        <Feedback message={profileFeedback} error={profileError} />

        <div className="flex flex-col gap-4 rounded-xl bg-surface-container-low p-4 dark:bg-slate-900 sm:flex-row sm:items-center">
          <ProfileAvatar name={fullName || user?.fullName} avatarUrl={visibleAvatar} className="h-20 w-20 rounded-full text-xl" />
          <div className="flex flex-wrap gap-2">
            <label className="btn btn-ghost btn-sm cursor-pointer">
              <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              Choisir une photo
              <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
            </label>
            {(user?.avatarUrl || selectedFile) && !removeAvatar && (
              <button
                type="button"
                onClick={() => { setSelectedFile(null); setRemoveAvatar(true); setProfileFeedback(''); setProfileError(false); }}
                className="btn btn-ghost btn-sm text-alert-red hover:bg-alert-red/10"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
                Retirer la photo
              </button>
            )}
            {removeAvatar && (
              <button type="button" onClick={() => setRemoveAvatar(false)} className="btn btn-ghost btn-sm">
                Annuler le retrait
              </button>
            )}
            <p className="basis-full font-body-sm text-slate-500 dark:text-slate-400">JPG, PNG, WEBP ou GIF · 5 Mo maximum. Sans photo, vos initiales s’affichent.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Nom / pseudo</span>
            <input required maxLength="100" value={fullName} onChange={(event) => setFullName(event.target.value)} className="field" autoComplete="nickname" />
          </label>
          <label>
            <span className="label">Prénom</span>
            <input maxLength="100" value={firstName} onChange={(event) => setFirstName(event.target.value)} className="field" autoComplete="given-name" />
          </label>
          <label>
            <span className="label">Numéro de téléphone</span>
            <input required type="tel" inputMode="tel" maxLength="20" value={phone} onChange={(event) => setPhone(event.target.value)} className="field" autoComplete="tel" placeholder="+237 6XX XX XX XX" />
          </label>
          <label>
            <span className="label">Adresse / localisation</span>
            <input maxLength="250" value={address} onChange={(event) => setAddress(event.target.value)} className="field" autoComplete="street-address" placeholder="Ville, quartier…" />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Adresse e-mail</span>
            <input readOnly value={user?.email || ''} className="field cursor-not-allowed opacity-70" autoComplete="email" />
            <span className="mt-1 block font-body-sm text-slate-500 dark:text-slate-400">La modification de l’adresse e-mail n’est pas disponible.</span>
          </label>
        </div>
        <button type="submit" disabled={savingProfile} className="btn btn-primary disabled:cursor-wait disabled:opacity-70">
          <span className={`material-symbols-outlined text-[19px] ${savingProfile ? 'animate-spin' : ''}`}>{savingProfile ? 'progress_activity' : 'save'}</span>
          {savingProfile ? 'Enregistrement…' : 'Enregistrer le profil'}
        </button>
      </form>

      <form onSubmit={changePassword} className="card space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-headline-sm text-slate-dark dark:text-white">Changer le mot de passe</h2>
          <p className="mt-1 font-body-sm text-slate-500 dark:text-slate-400">Choisissez un mot de passe robuste pour sécuriser votre compte.</p>
        </div>
        <Feedback message={passwordFeedback} error={passwordError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="label">Ancien mot de passe</span>
            <input required type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="field" />
          </label>
          <label>
            <span className="label">Nouveau mot de passe</span>
            <input required type="password" minLength="8" maxLength="128" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="field" />
          </label>
          <label>
            <span className="label">Confirmer le nouveau mot de passe</span>
            <input required type="password" minLength="8" maxLength="128" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="field" />
          </label>
        </div>
        <p className="font-body-sm text-slate-500 dark:text-slate-400">8 à 128 caractères, avec une minuscule, une majuscule, un chiffre et un symbole.</p>
        <button type="submit" disabled={savingPassword} className="btn btn-primary disabled:cursor-wait disabled:opacity-70">
          <span className={`material-symbols-outlined text-[19px] ${savingPassword ? 'animate-spin' : ''}`}>{savingPassword ? 'progress_activity' : 'lock_reset'}</span>
          {savingPassword ? 'Mise à jour…' : 'Modifier le mot de passe'}
        </button>
      </form>
    </div>
  );
}

export default ProfileSettings;
