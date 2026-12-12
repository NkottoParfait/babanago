import { useEffect, useRef, useState } from 'react';

const MAX_FILE_SIZE = 1024 * 1024;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Impossible de lire cette image.'));
    };
    reader.onerror = () => reject(new Error('Impossible de lire cette image.'));
    reader.readAsDataURL(file);
  });
}

export default function ProfilePhotoDialog({ avatarUrl, fullName, onClose, onSave }) {
  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isSaving, onClose]);

  useEffect(() => () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ACCEPTED_TYPES.has(file.type)) {
      setError('Choisissez une image JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('La photo doit faire 1 Mo maximum.');
      return;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setSelectedFile(file);
    setPreviewUrl(objectUrl);
    setError('');
  };

  const savePhoto = async (avatarDataUrl) => {
    setError('');
    setIsSaving(true);
    try {
      await onSave(avatarDataUrl);
    } catch (saveError) {
      setError(saveError?.response?.data?.message || saveError?.message || 'Impossible d’enregistrer la photo. Réessayez.');
      setIsSaving(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!selectedFile) return;
    try {
      await savePhoto(await readAsDataUrl(selectedFile));
    } catch (readError) {
      setError(readError.message || 'Impossible de lire cette image.');
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-photo-title"
        className="card w-full max-w-md animate-scale-in p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Mon compte</p>
            <h2 id="profile-photo-title" className="mt-2 font-headline-sm text-slate-dark dark:text-white">Photo de profil</h2>
          </div>
          <button type="button" onClick={onClose} disabled={isSaving} className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-surface-container-low hover:text-slate-dark focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white" aria-label="Fermer">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="my-6 flex flex-col items-center">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-headline-lg text-primary ring-4 ring-primary/15 dark:bg-primary/20 dark:text-primary-fixed">
              {(previewUrl || avatarUrl) ? (
                <img src={previewUrl || avatarUrl} alt={`Aperçu de la photo de ${fullName || 'profil'}`} className="h-full w-full object-cover" />
              ) : (
                fullName?.trim()?.[0]?.toUpperCase() || 'U'
              )}
            </div>
            <p className="mt-3 font-label-md text-slate-600 dark:text-slate-300">{selectedFile?.name || 'Aperçu de votre photo'}</p>
            <p className="mt-1 text-center font-body-sm text-slate-500 dark:text-slate-400">JPEG, PNG ou WebP · 1 Mo maximum</p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Choisir une photo de profil"
          />
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isSaving} className="btn btn-ghost w-full">
            <span className="material-symbols-outlined">upload</span>
            Choisir une photo
          </button>

          {error && <p role="alert" className="mt-3 rounded-xl bg-alert-red/10 p-3 font-body-sm text-alert-red dark:text-red-300">{error}</p>}

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            {avatarUrl && (
              <button type="button" onClick={() => savePhoto(null)} disabled={isSaving} className="btn btn-ghost text-alert-red hover:border-alert-red/40 hover:bg-alert-red/5">
                Supprimer la photo
              </button>
            )}
            <button type="button" onClick={onClose} disabled={isSaving} className="btn btn-ghost">Annuler</button>
            <button type="submit" disabled={!selectedFile || isSaving} className="btn btn-primary">
              {isSaving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
