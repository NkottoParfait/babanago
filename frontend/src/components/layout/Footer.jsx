import { Link } from 'react-router-dom';
import logoSvg from '../../assets/logo.svg';

const linkClass =
  'group inline-flex items-center gap-1 text-white/70 transition-all duration-300 hover:translate-x-1 hover:text-primary-fixed';

export default function Footer() {
  return (
    <footer className="relative mt-space-xl w-full overflow-hidden bg-ink text-white">
      <div className="flag-bar" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-60" />
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-30 [background-size:22px_22px]" />

      <div className="page relative py-14 lg:py-20">
        {/* Bandeau d'appel */}
        <div className="mb-14 flex flex-col items-start justify-between gap-6 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="eyebrow !text-primary-fixed">Prêt à prendre la route ?</p>
            <h3 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">
              Votre prochain voyage commence <em className="text-primary-fixed">ici</em>.
            </h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/" className="btn btn-yellow">
              <span className="material-symbols-outlined text-[20px]">search</span>
              Rechercher un trajet
            </Link>
            <Link to="/conducteur" className="btn border border-white/25 text-white hover:bg-white/10">
              Publier une annonce
            </Link>
          </div>
        </div>

        <div className="mb-12 grid grid-cols-1 gap-10 md:grid-cols-4 md:gap-gutter">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg ring-1 ring-white/20">
                <img alt="Logo Babana Go" className="h-9 w-9 object-contain" src={logoSvg} />
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight">
                Babana <em className="not-italic text-primary-fixed">Go</em>
              </span>
            </div>
            <p className="font-body-sm text-white/65">
              La solution de covoiturage solidaire, économique et fiable partout au Cameroun pour vos trajets quotidiens et interurbains.
            </p>
            <div className="flex items-center gap-2 font-label-sm text-primary-fixed">
              <span className="material-symbols-outlined text-[16px]">eco</span>
              <span>Engagé pour une mobilité sûre et accessible</span>
            </div>
          </div>

          <div>
            <h4 className="mb-4 font-title-md text-white">Plateforme</h4>
            <ul className="space-y-3 font-body-md">
              <li><Link className={linkClass} to="/">Rechercher un trajet</Link></li>
              <li><Link className={linkClass} to="/conducteur">Publier une annonce</Link></li>
              <li><Link className={linkClass} to="/reservations">Tarifs & Réservations (FCFA)</Link></li>
              <li><Link className={linkClass} to="/conducteur">Offres VIP & Premium</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-title-md text-white">Communauté</h4>
            <ul className="space-y-3 font-body-md">
              <li><Link className={linkClass} to="/">Comment ça marche</Link></li>
              <li><Link className={linkClass} to="/">Avis vérifiés & Badges VIP</Link></li>
              <li><Link className={linkClass} to="/reservations">Signaler un litige</Link></li>
              <li><Link className={linkClass} to="/admin">Espace Administration</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-title-md text-white">Légal</h4>
            <ul className="space-y-3 font-body-md">
              <li><a className={linkClass} href="#mentions">Mentions légales</a></li>
              <li><a className={linkClass} href="#cgu">Conditions Générales (CGU)</a></li>
              <li><a className={linkClass} href="#confidentialite">Politique de confidentialité</a></li>
              <li><a className={linkClass} href="#cookies">Gestion des cookies</a></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 font-body-sm text-white/60 sm:flex-row">
          <span>© 2026 Babana Go Cameroun. Tous droits réservés. Mobilité partagée et durable.</span>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-primary-fixed">verified_user</span>
              Orange Money & MTN MoMo
            </span>
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-primary-fixed">support_agent</span>
              Support 7j/7
            </span>
          </div>
        </div>
      </div>

      <div className="pointer-events-none select-none overflow-hidden text-center font-display text-[22vw] font-semibold leading-[0.7] tracking-tighter text-white/[0.04]" aria-hidden="true">
        Babana
      </div>
    </footer>
  );
}