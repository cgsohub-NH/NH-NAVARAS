import { useState } from 'react';
import {
  ArrowUp,
  Github,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  X,
  Youtube,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { TricolorDivider } from './TricolorDivider';
import { AshokaChakraMotif } from './AshokaChakraMotif';
import { useAppearance } from '../contexts/AppearanceContext';
import { safeUrl } from '../lib/constants';
import type { PageRoute, SiteStats } from '../types';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
  stats: SiteStats;
}

export function Footer({ onNavigate, stats }: FooterProps) {
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const { appearance } = useAppearance();

  const githubHref = safeUrl(stats.githubUrl) || 'https://github.com';
  const linkedinHref = safeUrl(stats.linkedinUrl) || 'https://linkedin.com';
  const instagramHref = safeUrl(stats.instagramUrl) || 'https://instagram.com';
  const youtubeHref = safeUrl(stats.youtubeUrl) || 'https://youtube.com';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative overflow-hidden bg-[#080B16]/94 dark:bg-[#060913]/95 navaras-glass text-white border-t border-white/15">
      <TricolorDivider className="h-[3px]" />
      <AshokaChakraMotif
        size={340}
        opacity={0.045}
        color="#FFFFFF"
        spin
        className="pointer-events-none absolute -right-24 -bottom-24"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand & Mission Column */}
          <div className="lg:col-span-4 space-y-4">
            <button onClick={() => onNavigate('/')} className="inline-flex focus:outline-none">
              <span className="[&_span]:!text-white">
                <BrandLogo size={36} subtitle="Campus Innovators" />
              </span>
            </button>
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#FF9933]">
              {appearance.tagline || 'One Campus. Many Minds. One Innovative India.'}
            </p>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Empowering students across every branch and year to connect ideas, lead collaborative teams, build real-world technology, and shape India’s innovation future.
            </p>

            {/* Social Media Links */}
            <div className="flex items-center gap-2.5 pt-2">
              {[
                { href: githubHref, label: 'NAVARAS GitHub', icon: Github },
                { href: linkedinHref, label: 'NAVARAS LinkedIn', icon: Linkedin },
                { href: instagramHref, label: 'NAVARAS Instagram', icon: Instagram },
                { href: youtubeHref, label: 'NAVARAS YouTube', icon: Youtube },
              ].map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:text-white hover:border-[#FF9933]/70 hover:bg-[#FF9933]/15 transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
              <button
                onClick={() => onNavigate('/innovation')}
                aria-label="Innovation Hub"
                className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:text-white hover:border-[#138808]/80 hover:bg-[#138808]/20 transition-all duration-200 hover:-translate-y-0.5"
              >
                <Globe className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Explore Platform */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-white mb-4">Platform</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {[
                { label: 'Innovation Hub', route: '/innovation' as PageRoute },
                { label: 'Innovation Ideas', route: '/ideas' as PageRoute },
                { label: 'Project Showcase', route: '/projects' as PageRoute },
                { label: 'Events & Hackathons', route: '/events' as PageRoute },
                { label: 'Share Your Idea', route: '/share-idea' as PageRoute },
                { label: 'Opportunities', route: '/opportunities' as PageRoute },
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

          {/* Student Growth */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-white mb-4">Growth &amp; Community</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {[
                { label: 'About Us & Mission', route: '/about' as PageRoute },
                { label: 'Our Team & Leadership', route: '/team' as PageRoute },
                { label: 'Member Directory', route: '/community' as PageRoute },
                { label: 'Task Workspace', route: '/tasks' as PageRoute },
                { label: 'Skills Tracker', route: '/skills' as PageRoute },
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

          {/* Contact Column */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-sm font-semibold text-white mb-4">Campus Contact</h3>
            <ul className="space-y-3.5 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <Mail className="w-4 h-4 mt-0.5 text-[#FF9933] shrink-0" />
                <a
                  href={`mailto:${stats.officialEmail}`}
                  className="hover:text-white transition-colors break-all"
                >
                  {stats.officialEmail}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 mt-0.5 text-[#22C55E] shrink-0" />
                <span className="leading-snug">{stats.campusAddress}</span>
              </li>
            </ul>

            <div className="pt-3 flex flex-wrap gap-2.5">
              <button
                onClick={() => onNavigate('/contact')}
                className="btn-navaras btn-navaras-saffron px-4 py-2 text-xs"
              >
                Contact Us
              </button>
              <button
                onClick={scrollToTop}
                className="btn-navaras border border-white/20 bg-white/5 hover:bg-white/15 text-white px-3.5 py-2 text-xs"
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
            <button onClick={() => setLegalDoc('privacy')} className="hover:text-white transition-colors">
              Privacy Policy
            </button>
            <button onClick={() => setLegalDoc('terms')} className="hover:text-white transition-colors">
              Terms and Conditions
            </button>
            <button onClick={() => onNavigate('/verify')} className="hover:text-[#FF9933] transition-colors">
              Verify Certificate
            </button>
          </div>
        </div>
      </div>

      {legalDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 navaras-glass"
          onClick={() => setLegalDoc(null)}
        >
          <div
            className="max-w-lg w-full rounded-2xl border border-slate-700 bg-[#0D1326] p-6 sm:p-8 shadow-2xl text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">
                {legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms and Conditions'}
              </h3>
              <button
                onClick={() => setLegalDoc(null)}
                className="text-slate-400 hover:text-white transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-slate-300 space-y-3 leading-relaxed">
              {legalDoc === 'privacy' ? (
                <>
                  <p>NAVARAS stores only information required to manage your campus innovator profile, event registrations, and project submissions.</p>
                  <p>Private contact details such as your email address and phone number are stored in an isolated private record accessible only to you and verified platform administrators.</p>
                  <p>You can toggle public directory visibility anytime from your Student Dashboard settings.</p>
                </>
              ) : (
                <>
                  <p>Members agree to collaborate respectfully, submit original student work, and credit all team members accurately when publishing projects.</p>
                  <p>Submitted projects undergo moderation before appearing publicly in the showcase. Administrators reserve the right to remove harmful or plagiarized content.</p>
                  <p>Event capacities are managed on a first-registered basis; please cancel early if your schedule changes.</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
