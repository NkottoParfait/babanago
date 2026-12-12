import { useEffect, useState } from 'react';

export function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  return parts.length > 1
    ? `${parts[0][0]}${parts[1][0]}`.toLocaleUpperCase()
    : parts[0].slice(0, 2).toLocaleUpperCase();
}

export default function ProfileAvatar({ name, avatarUrl, className = 'h-10 w-10 rounded-full' }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => setImageFailed(false), [avatarUrl]);

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-brand-gradient font-title-md text-on-primary shadow-sm ${className}`}>
      {avatarUrl && !imageFailed ? (
        <img
          src={avatarUrl}
          alt={name ? `Photo de profil de ${name}` : ''}
          onError={() => setImageFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <span aria-label={name ? `Initiales de ${name}` : undefined}>{getInitials(name)}</span>
      )}
    </span>
  );
}
