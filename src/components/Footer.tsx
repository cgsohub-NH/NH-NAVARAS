import {
  ArrowUp,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAppearance } from '../contexts/AppearanceContext';
import { useAuth } from '../contexts/AuthContext';
import { safeUrl } from '../lib/constants';
import type { PageRoute, SiteStats } from '../types';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
  stats: SiteStats;
}

const CONTACT_EMAIL = 'cgsohub@gmail.com';
const WHATSAPP_URL = 'https://chat.whatsapp.com/JPUK3EQcZCSCjavCYwwyt4?s=cl&p=a&iam=2';
const LINKEDIN_PROFILE_URL = 'https://www.linkedin.com/in/cgso-hub-a16367458';
const DEFAULT_FOOTER_DESCRIPTION =
  'A collaborative campus innovation ecosystem connecting students, hiring partners, and live paid opportunities with verifiable CGSO-HUB certification.';

function XIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117Z" />
    </svg>
  );
}

function DiscordIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  );
}

function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.6 5.96L.05 24l6.3-1.65a11.89 11.89 0 0 0 5.71 1.46h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.41ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.88 9.88 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.88-9.9 9.88Zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function Footer({ onNavigate, stats }: FooterProps) {
  const { appearance } = useAppearance();
  const { isAdmin } = useAuth();

  const xHref = safeUrl(stats.xUrl) || 'https://x.com';
  const discordHref = safeUrl(stats.discordUrl) || 'https://discord.com';
  const rawLinkedin = safeUrl(stats.linkedinUrl);
  const linkedinHref =
    rawLinkedin && rawLinkedin !== 'https://linkedin.com' && rawLinkedin !== 'https://www.linkedin.com'
      ? rawLinkedin
      : LINKEDIN_PROFILE_URL;
  const instagramHref = safeUrl(stats.instagramUrl) || 'https://instagram.com';

  const footerDescription =
    stats.footerDescription && stats.footerDescription.trim()
      ? stats.footerDescription.trim()
      : DEFAULT_FOOTER_DESCRIPTION;

  const contactEmail =
    stats.officialEmail && stats.officialEmail.trim() && stats.officialEmail !== 'hello@navaras.campus.edu'
      ? stats.officialEmail.trim()
      : CONTACT_EMAIL;

  const realCampusAddress =
    stats.campusAddress &&
    stats.campusAddress.trim() &&
    !stats.campusAddress.toLowerCase().includes('sample address')
      ? stats.campusAddress.trim()
      : '';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="nv-section-surface relative overflow-hidden bg-[#080B16] text-white border-t border-white/10">
      <div className="nv-accent-bar w-full" aria-hidden="true" />
      {appearance.showTricolorAnimation && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(520px circle at 10% 18%, rgba(255, 153, 51, 0.065), transparent 65%), radial-gradient(460px circle at 50% 0%, rgba(226, 232, 240, 0.03), transparent 68%), radial-gradient(520px circle at 90% 82%, rgba(19, 136, 8, 0.07), transparent 65%)',
          }}
        />
      )}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand & Mission Column */}
          <div className={`${isAdmin ? 'lg:col-span-4' : 'lg:col-span-7'} space-y-4`}>
            <button onClick={() => onNavigate('/')} className="inline-flex focus:outline-none">
              <BrandLogo
                size={40}
                logoUrl={appearance.logoUrl}
                subtitle="Campus Innovators"
                onDark
              />
            </button>
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#FF9933]">
              One Platform. Multiple Opportunities. Unlimited Growth.
            </p>
            <p className={`text-sm text-slate-300 leading-relaxed ${isAdmin ? 'max-w-sm' : 'max-w-md'}`}>
              {footerDescription}
            </p>

            {/* Social Media Links */}
            <div className="flex items-center gap-2.5 pt-2">
              {[
                { href: xHref, label: 'NAVARAS X (Twitter)', icon: XIcon },
                { href: discordHref, label: 'NAVARAS Discord', icon: DiscordIcon },
                { href: linkedinHref, label: 'NAVARAS LinkedIn', icon: Linkedin },
                { href: instagramHref, label: 'NAVARAS Instagram', icon: Instagram },
              ].map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="btn-icon !bg-white/10 !border-white/20 !text-slate-200 hover:!text-white hover:!border-[#FF9933]/80"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
              <button
                onClick={() => onNavigate('/innovation')}
                aria-label="Innovation Hub"
                className="btn-icon !bg-white/10 !border-white/20 !text-slate-200 hover:!text-white hover:!border-[#138808]/80"
              >
                <Globe className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Admin-only Platform Column */}
          {isAdmin && (
            <div className="lg:col-span-2">
              <h3 className="text-sm font-semibold text-white mb-4">Platform</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                {[
                  { label: 'Learning Hub', route: '/learn' as PageRoute },
                  { label: 'Career & Resume', route: '/career' as PageRoute },
                  { label: 'Ventures & Startups', route: '/ventures' as PageRoute },
                  { label: 'Competitions', route: '/competitions' as PageRoute },
                  { label: 'Innovation Hub', route: '/innovation' as PageRoute },
                  { label: 'Project Showcase', route: '/projects' as PageRoute },
                  { label: 'Events & Hackathons', route: '/events' as PageRoute },
                  { label: 'Plans & Memberships', route: '/plans' as PageRoute },
                ].map((link) => (
                  <li key={link.route}>
                    <button
                      onClick={() => onNavigate(link.route)}
                      className="hover:text-[#FF9933] transition-colors inline-flex items-center gap-1 group"
                    >
                      <span className="transition-transform duration-150 group-hover:translate-x-0.5">
                        {link.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Admin-only Growth & Community Column */}
          {isAdmin && (
            <div className="lg:col-span-3">
              <h3 className="text-sm font-semibold text-white mb-4">Growth &amp; Community</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                {[
                  { label: 'Network & Direct Chat', route: '/network' as PageRoute },
                  { label: 'About Us & Mission', route: '/about' as PageRoute },
                  { label: 'Our Team & Leadership', route: '/team' as PageRoute },
                  { label: 'Member Directory', route: '/community' as PageRoute },
                  { label: 'Student Teams', route: '/teams' as PageRoute },
                  { label: 'Leaderboard & Badges', route: '/leaderboard' as PageRoute },
                  { label: 'Certificates & Verify', route: '/certificates' as PageRoute },
                  { label: 'Business Hub', route: '/business' as PageRoute },
                ].map((link) => (
                  <li key={link.route}>
                    <button
                      onClick={() => onNavigate(link.route)}
                      className="hover:text-[#FF9933] transition-colors inline-flex items-center gap-1 group"
                    >
                      <span className="transition-transform duration-150 group-hover:translate-x-0.5">
                        {link.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Contact Column */}
          <div className={`${isAdmin ? 'lg:col-span-3' : 'lg:col-span-5'} space-y-4`}>
            <h3 className="text-sm font-semibold text-white mb-4">Campus Contact</h3>
            {realCampusAddress && (
              <ul className="space-y-3.5 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 mt-0.5 text-[#FF9933] shrink-0" />
                  <span className="leading-snug">{realCampusAddress}</span>
                </li>
              </ul>
            )}

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <a
                href={`mailto:${contactEmail}`}
                aria-label="Email"
                title="Email"
                className="btn-icon !bg-white/10 !border-white/20 !text-[#FF9933] hover:!text-white hover:!border-[#FF9933]/80"
              >
                <Mail className="w-4 h-4" />
              </a>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                title="WhatsApp"
                className="btn-icon !bg-white/10 !border-white/20 !text-[#22C55E] hover:!text-white hover:!border-[#22C55E]/80"
              >
                <WhatsAppIcon className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="btn-primary rounded-full px-5 py-2 text-xs"
              >
                Contact Us
              </button>
              <button
                onClick={scrollToTop}
                className="btn-secondary rounded-full px-4 py-2 text-xs"
                aria-label="Scroll back to top"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                Top
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Copyright Bar */}
        <div className="mt-14 pt-6 border-t border-white/12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} NAVARAS – Campus Innovators. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button onClick={() => onNavigate('/privacy')} className="hover:text-white transition-colors">
              Privacy Policy
            </button>
            <button onClick={() => onNavigate('/terms')} className="hover:text-white transition-colors">
              Terms and Conditions
            </button>
            <button onClick={() => onNavigate('/verify')} className="hover:text-[#FF9933] transition-colors">
              Verify Certificate
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
