import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Code2,
  Compass,
  Eye,
  FlaskConical,
  HeartHandshake,
  Lightbulb,
  Lock,
  LogIn,
  MapPin,
  Network,
  Rocket,
  Sparkles,
  Target,
  UserPlus,
  Users,
} from 'lucide-react';
import { CmsSectionGate } from '../components/CmsSectionGate';
import { MediaFrame } from '../components/MediaFrame';
import { StudentVoicesSection } from '../components/spotlight/StudentVoicesSection';
import { TricolorWaveBg } from '../components/TricolorWaveBg';
import { useAppearance } from '../contexts/AppearanceContext';
import {
  fetchLiveSupabaseCounts,
  subscribeToSupabaseLiveCounts,
  type LiveSiteCounts,
} from '../lib/supabaseIdeaService';
import type {
  CmsSectionConfig,
  EventItem,
  PageRoute,
  ProjectItem,
  SiteStats,
  StudentStory,
} from '../types';

interface HomePageProps {
  stats: SiteStats;
  projects: ProjectItem[];
  projectsLoading?: boolean;
  events: EventItem[];
  eventsLoading?: boolean;
  isAuthenticated?: boolean;
  cmsSections?: Record<string, CmsSectionConfig>;
  studentStories: StudentStory[];
  onNavigate: (route: PageRoute, query?: string) => void;
  onSelectProject: (project: ProjectItem) => void;
  onSelectEvent: (event: EventItem) => void;
  onOpenProfile?: (uid: string) => void;
}

function AnimatedCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let raf = 0;
    const duration = 900;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="tabular-nums font-mono">{display.toLocaleString()}</span>;
}

const ABOUT_PILLARS = [
  {
    id: 'mission',
    index: '01',
    title: 'Our Mission',
    icon: Target,
    accent: 'from-[#FF9933] to-[#F57C00]',
    text: 'To provide students from every discipline with a collaborative environment, mentorship, and practical tools to transform raw curiosity into working solutions.',
  },
  {
    id: 'vision',
    index: '02',
    title: 'Our Vision',
    icon: Eye,
    accent: 'from-[#000080] to-[#1E3A8A]',
    text: 'To nurture a generation of ethical thinkers, builders, and creative problem-solvers who drive meaningful technological and social progress across India.',
  },
  {
    id: 'purpose',
    index: '03',
    title: 'Our Purpose',
    icon: Compass,
    accent: 'from-[#138808] to-[#0D6B05]',
    text: 'To bridge classroom learning with real-world execution through open teamwork, peer review, verified recognition, and lasting campus-industry partnerships.',
  },
];

const STUDENT_ROLES = [
  {
    id: 'participation',
    label: 'Participation',
    title: 'Student Participation',
    icon: Users,
    summary: 'Open entry for every student regardless of branch or academic year. Join weekly build sessions, pitch early ideas, vote on proposals, and contribute feedback.',
    highlights: [
      'Weekly campus innovation clinics and open brainstorming tables',
      'Share problems and upvote high-impact student proposals',
      'Earn XP and public recognition on the campus leaderboard',
    ],
    ctaLabel: 'Explore Community',
    route: '/community' as PageRoute,
  },
  {
    id: 'leadership',
    label: 'Leadership',
    title: 'Leadership Opportunities',
    icon: Award,
    summary: 'Step forward as a Core Team Member, Innovation Coordinator, Technical Lead, or Event Manager to guide tracks and mentor incoming cohorts.',
    highlights: [
      'Structured campus roles managed transparently by administrators',
      'Lead semester build cohorts, hackathons, and review panels',
      'Receive verified Top 5 certificates with QR validation',
    ],
    ctaLabel: 'Meet Our Team',
    route: '/team' as PageRoute,
  },
  {
    id: 'projects',
    label: 'Contributions',
    title: 'Project Contributions',
    icon: Rocket,
    summary: 'Publish working software, hardware, research, and design prototypes to the permanent NAVARAS showcase with peer ratings and structured critique.',
    highlights: [
      'Document problem statements, architecture, demos, and GitHub links',
      'Get scored on innovation, feasibility, and design by peers',
      'Build a verifiable portfolio visible to mentors and partners',
    ],
    ctaLabel: 'Browse Projects',
    route: '/projects' as PageRoute,
  },
  {
    id: 'teamwork',
    label: 'Teamwork',
    title: 'Teamwork & Collaboration',
    icon: HeartHandshake,
    summary: 'Form interdisciplinary squads combining engineers, designers, researchers, and writers to tackle real campus and community challenges together.',
    highlights: [
      'Send collaboration requests directly on student idea pitches',
      'Connect across departments via discussions and interest groups',
      'Review and ship solutions side by side before semester demo days',
    ],
    ctaLabel: 'Join Discussions',
    route: '/ideas' as PageRoute,
  },
  {
    id: 'skills',
    label: 'Skills',
    title: 'Skill Development',
    icon: BookOpen,
    summary: 'Track what you are learning, plan project sprints, master hands-on tools, and turn practical growth into demonstrable capabilities.',
    highlights: [
      'Log active learning goals and mark mastered capabilities',
      'Manage sprint tasks, checklists, and deadlines in one workspace',
      'Unlock real internship and fellowship opportunities as you grow',
    ],
    ctaLabel: 'Open Skills Tracker',
    route: '/skills' as PageRoute,
  },
];

const WHAT_WE_DO = [
  {
    index: '01',
    title: 'Innovation & Creativity',
    description: 'Turn open-ended campus observations into structured prototypes through weekly studio critiques and design thinking.',
    icon: Lightbulb,
    span: 'lg:col-span-2',
    route: '/innovation' as PageRoute,
  },
  {
    index: '02',
    title: 'Entrepreneurship',
    description: 'Validate early concepts, interview real users, and pitch student ventures at semester demo days.',
    icon: Rocket,
    span: 'lg:col-span-1',
    route: '/business' as PageRoute,
  },
  {
    index: '03',
    title: 'Technology & Development',
    description: 'Build production software, mobile tools, embedded firmware, and edge AI systems with peer code reviews.',
    icon: Code2,
    span: 'lg:col-span-1',
    route: '/projects' as PageRoute,
  },
  {
    index: '04',
    title: 'Research & Development',
    description: 'Partner with faculty labs on interdisciplinary experiments, technical papers, and prototyping grants.',
    icon: FlaskConical,
    span: 'lg:col-span-1',
    route: '/questions' as PageRoute,
  },
  {
    index: '05',
    title: 'Collaboration & Networking',
    description: 'Bridge engineering, design, and business students to form well-rounded teams that actually ship.',
    icon: Network,
    span: 'lg:col-span-1',
    route: '/community' as PageRoute,
  },
  {
    index: '06',
    title: 'Leadership & Growth',
    description: 'Step into track leads, mentor first-year cohorts, and run campus-wide hackathons and workshops.',
    icon: Compass,
    span: 'lg:col-span-3',
    route: '/leaderboard' as PageRoute,
  },
];

export function HomePage({
  stats,
  projects,
  projectsLoading = false,
  events,
  eventsLoading = false,
  isAuthenticated = false,
  cmsSections,
  studentStories,
  onNavigate,
  onSelectProject,
  onSelectEvent,
  onOpenProfile,
}: HomePageProps) {
  const { appearance } = useAppearance();
  const accentsEnabled = appearance.showTricolorAnimation;
  const [activeRoleId, setActiveRoleId] = useState(STUDENT_ROLES[0].id);
  const [liveCounts, setLiveCounts] = useState<LiveSiteCounts | null>(null);
  const [countsLoading, setCountsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadCounts = async (isInitial = false) => {
      if (isInitial && active) setCountsLoading(true);
      const next = await fetchLiveSupabaseCounts();
      if (!active) return;
      setLiveCounts(next);
      setCountsLoading(false);
    };

    void loadCounts(true);

    const unsubscribe = subscribeToSupabaseLiveCounts(() => {
      void loadCounts(false);
    });

    const handleFocus = () => {
      void loadCounts(false);
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const displayStats = liveCounts?.isLive
    ? {
        totalMembers: liveCounts.totalMembers,
        innovativeProjects: liveCounts.innovativeProjects,
        eventsOrganized: liveCounts.eventsOrganized,
        studentCollaborations: liveCounts.studentCollaborations,
      }
    : {
        totalMembers: stats.totalMembers === 420 ? 0 : stats.totalMembers,
        innovativeProjects: stats.innovativeProjects === 68 ? 0 : stats.innovativeProjects,
        eventsOrganized: stats.eventsOrganized === 34 ? 0 : stats.eventsOrganized,
        studentCollaborations: stats.studentCollaborations === 156 ? 0 : stats.studentCollaborations,
      };

  const displayProjects = projects
    .filter((p) => p.status === 'approved' && Boolean(p.featured))
    .slice(0, 6);
  const upcomingEvents = isAuthenticated
    ? events.filter((e) => e.published === true && e.status === 'upcoming').slice(0, 6)
    : [];
  const activeRole = STUDENT_ROLES.find((r) => r.id === activeRoleId) || STUDENT_ROLES[0];
  const ActiveRoleIcon = activeRole.icon;

  return (
    <div className="overflow-x-clip">
      {/* 1. HERO SECTION — clean centered single-column layout controllable via Admin CMS */}
      <CmsSectionGate
        section={cmsSections?.hero_welcome}
        isAuthenticated={isAuthenticated}
        requireLogin={false}
      >
        {(heroCms) => (
          <section className="nv-section-surface relative overflow-hidden border-b border-white/10 bg-[#0B0F19]">
            {/* Hero-only subtle low-opacity saffron / slate / emerald ambient wave */}
            <TricolorWaveBg
              visible={accentsEnabled && appearance.heroBackground === 'tricolor-wave'}
              intensity={appearance.animationIntensity}
              showParticles={false}
            />
            {accentsEnabled && appearance.heroBackground === 'aurora-navy' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'radial-gradient(640px circle at 18% 22%, rgba(255, 153, 51, 0.08), transparent 65%), radial-gradient(640px circle at 50% 50%, rgba(139, 92, 246, 0.09), transparent 65%), radial-gradient(640px circle at 82% 78%, rgba(6, 182, 212, 0.09), transparent 65%)',
                }}
              />
            )}

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-14 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="nv-hero-card relative mx-auto max-w-4xl border overflow-hidden"
              >
                {/* Clean theme-matching top gradient edge synced to active visual variant */}
                <div
                  aria-hidden="true"
                  className="nv-accent-bar w-full"
                />

                {/* Subtle contained tricolor ambient glow */}
                {accentsEnabled && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-70"
                    style={{
                      backgroundImage:
                        'radial-gradient(520px circle at 14% 16%, rgba(255, 153, 51, 0.09), transparent 62%), radial-gradient(460px circle at 50% 42%, rgba(226, 232, 240, 0.045), transparent 62%), radial-gradient(520px circle at 86% 84%, rgba(19, 136, 8, 0.09), transparent 62%)',
                    }}
                  />
                )}

                <div className="relative z-10 px-6 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-16 text-center">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-[#111827] px-4 py-1.5 mb-6">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF9933]" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF9933]">
                      {heroCms?.eyebrowText || 'Campus Innovation Platform'}
                    </span>
                  </div>

                  <h1 className="font-display text-[clamp(2.1rem,4.8vw,3.9rem)] font-black uppercase leading-[1.06] tracking-[-0.025em] mb-4">
                    <span className="bg-gradient-to-r from-[#FFB347] via-[#E879F9] to-[#22D3EE] bg-clip-text text-transparent">
                      {heroCms?.headingText || 'WELCOME BACK TO NAVARAS!'}
                    </span>
                  </h1>

                  <p className="font-display text-lg sm:text-2xl font-bold tracking-[-0.015em] text-white mb-5">
                    Innovate.{' '}
                    <span className="text-[#38BDF8]">Collaborate.</span>{' '}
                    <span className="text-[#34D399]">Grow.</span>
                  </p>

                  <p className="mx-auto text-sm sm:text-base lg:text-[17px] text-slate-300 leading-relaxed max-w-2xl mb-9">
                    {heroCms?.descriptionText ||
                      'NAVARAS is a campus innovation platform where students can share ideas, showcase projects, participate in activities, connect with fellow innovators, and build skills for a brighter future.'}
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4">
                    <motion.button
                      type="button"
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onNavigate('/auth', 'mode=login')}
                      className="group inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#FF8C1A] via-[#FF7A00] to-[#E65C00] px-8 py-3.5 text-sm font-extrabold uppercase tracking-[0.06em] text-white shadow-lg shadow-[#FF7A00]/30 hover:shadow-xl hover:shadow-[#FF7A00]/45 transition-shadow duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9933] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C1224]"
                    >
                      <LogIn className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      <span>{heroCms?.primaryCtaLabel || 'LOGIN NAVARAS'}</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onNavigate('/auth', 'mode=signup')}
                      className="group inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#0052CC] via-[#0284C7] to-[#06B6D4] px-8 py-3.5 text-sm font-extrabold uppercase tracking-[0.06em] text-white shadow-lg shadow-[#0284C7]/30 hover:shadow-xl hover:shadow-[#06B6D4]/45 transition-shadow duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C1224]"
                    >
                      <UserPlus className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
                      <span>{heroCms?.secondaryCtaLabel || 'REGISTER NAVARAS'}</span>
                    </motion.button>
                  </div>

                  <nav
                    aria-label="Homepage section links"
                    className="mt-9 pt-6 border-t border-slate-800/90 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-bold tracking-[0.03em]"
                  >
                    <a
                      href="#about"
                      className="text-slate-300 hover:text-[#FF9933] transition-colors"
                    >
                      Mission &amp; Vision
                    </a>
                    <a
                      href="#roles"
                      className="text-slate-300 hover:text-[#FF9933] transition-colors"
                    >
                      Student Roles
                    </a>
                    <a
                      href={isAuthenticated ? '#join-navaras' : '/auth?mode=signup'}
                      onClick={(e) => {
                        if (!isAuthenticated) {
                          e.preventDefault();
                          onNavigate('/auth', 'mode=signup');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-[#38BDF8] hover:text-[#FF9933] uppercase tracking-[0.06em] transition-colors"
                    >
                      <span>JOIN NAVARAS</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </nav>
                </div>
              </motion.div>

              {/* Full-width Live Impact Statistics Strip (Supabase Realtime) */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.15 }}
                className="nv-stat-strip mt-10 border p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-8"
              >
            {[
              { label: 'Total Members', value: displayStats.totalMembers, color: 'bg-[#FF9933]' },
              { label: 'Innovative Projects', value: displayStats.innovativeProjects, color: 'bg-[#000080] dark:bg-sky-400' },
              { label: 'Events Organized', value: displayStats.eventsOrganized, color: 'bg-[#138808] dark:bg-emerald-400' },
              { label: 'Student Collaborations', value: displayStats.studentCollaborations, color: 'bg-[#FF9933]' },
            ].map((item) => (
              <div key={item.label} className="flex flex-col">
                {countsLoading ? (
                  <div
                    className="h-9 sm:h-10 w-24 rounded-full bg-slate-300/60 dark:bg-white/10 animate-pulse"
                    aria-label={`Loading ${item.label}`}
                  />
                ) : (
                  <div className="flex items-baseline gap-1.5 text-3xl sm:text-4xl font-bold text-[#080B16] dark:text-white tracking-tight">
                    <AnimatedCounter value={item.value} />
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${item.color} shrink-0`}
                      aria-hidden="true"
                    />
                  </div>
                )}
                <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 mt-1.5">
                  {item.label}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>
        )}
      </CmsSectionGate>

      {/* 2. ABOUT US — Mission, Vision & Purpose */}
      <section id="about" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="nv-surface-card flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 border p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C96400] dark:text-[#FF9933] mb-2">
              About Us
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#080B16] dark:text-white max-w-2xl">
              Mission, vision, and purpose behind NAVARAS
            </h2>
          </div>
          <button
            onClick={() => onNavigate('/about')}
            className="btn-navaras btn-navaras-outline px-5 py-2.5 text-xs group"
          >
            Full Story &amp; Objectives
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ABOUT_PILLARS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="nv-surface-card nv-surface-card-interactive navaras-card-interactive border overflow-hidden flex flex-col"
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${item.accent}`} aria-hidden="true" />
                <div className="p-7 sm:p-8 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent} text-white shadow-md`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-400 dark:text-slate-500">
                      {item.index}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-[#080B16] dark:text-white mb-3">
                    {item.title}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed flex-1">
                    {item.text}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* 3. STUDENT ROLES — Participation, Leadership, Contributions, Teamwork & Skill Development */}
      <section id="roles" className="nv-section-surface border-y border-white/10 bg-[#080B16]/45">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="nv-surface-card border p-6 sm:p-8 mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#138808] dark:text-emerald-400 mb-2">
              Student Roles &amp; Growth
            </p>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#080B16] dark:text-white">
                  How every student builds and leads
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
                  Choose a pathway below to explore participation, leadership roles, project contributions, teamwork, and hands-on skill growth inside NAVARAS.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {STUDENT_ROLES.map((role) => {
                  const active = role.id === activeRoleId;
                  return (
                    <button
                      key={role.id}
                      onClick={() => setActiveRoleId(role.id)}
                      data-active={active ? 'true' : undefined}
                      className="btn-chip"
                    >
                      {role.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeRole.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
            >
              <div className="nv-surface-card lg:col-span-7 border p-7 sm:p-10 flex flex-col justify-between">
                <div>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#080B16] dark:bg-[#FF9933] text-white dark:text-[#080B16] mb-6 shadow-md">
                    <ActiveRoleIcon className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-[#080B16] dark:text-white mb-3">
                    {activeRole.title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed mb-6 max-w-2xl">
                    {activeRole.summary}
                  </p>
                  <ul className="space-y-3 border-t border-slate-200/80 dark:border-slate-800 pt-5 mb-8">
                    {activeRole.highlights.map((h, i) => (
                      <li key={h} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                        <span className="font-mono tabular-nums text-xs font-bold text-[#C96400] dark:text-[#FF9933] pt-0.5">
                          0{i + 1}
                        </span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <button
                    onClick={() => onNavigate(activeRole.route)}
                    className="btn-primary px-6 py-3 text-sm group"
                  >
                    {activeRole.ctaLabel}
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 gap-3.5">
                {STUDENT_ROLES.map((role) => {
                  const Icon = role.icon;
                  const active = role.id === activeRoleId;
                  return (
                    <button
                      key={role.id}
                      onClick={() => setActiveRoleId(role.id)}
                      className={`nv-surface-card nv-surface-card-interactive text-left border p-4 sm:p-5 flex items-center gap-4 ${
                        active
                          ? '!border-[#FF9933] scale-[1.01]'
                          : 'opacity-90 hover:opacity-100'
                      }`}
                    >
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl shrink-0 transition-colors ${
                          active
                            ? 'bg-[#FF9933] text-[#080B16]'
                            : 'bg-slate-200/80 dark:bg-white/10 text-[#080B16] dark:text-white'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#080B16] dark:text-white truncate">
                          {role.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {role.summary}
                        </p>
                      </div>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          active ? 'text-[#C96400] dark:text-[#FF9933] translate-x-0.5' : 'text-slate-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 4. Six Pillars Bento Overview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C96400] dark:text-[#FF9933] mb-1">
              What We Do
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#080B16] dark:text-white">
              Six pillars turning curiosity into shipped work
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {WHAT_WE_DO.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.index}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.04 }}
                  className={`${item.span} nv-surface-card nv-surface-card-interactive navaras-card-interactive text-left group border p-7`}
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#080B16]/6 dark:bg-white/10 text-[#000080] dark:text-[#FF9933] transition-transform duration-200 group-hover:scale-105">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                      {item.index}
                    </span>
                  </div>
                  <h4 className="text-lg font-bold text-[#080B16] dark:text-white mb-2 flex items-center justify-between gap-2">
                    <span>{item.title}</span>
                    <ArrowRight className="w-4 h-4 opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-[#C96400] dark:text-[#FF9933]" />
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    {item.description}
                  </p>
                </motion.button>
              );
            })}
        </div>
      </section>

      {/* Featured Projects — Admin CMS controlled, clean dark glass surface with tricolor hover */}
      <CmsSectionGate
        section={cmsSections?.featured_projects}
        isAuthenticated={isAuthenticated}
        requireLogin={false}
      >
        {(projectsCms) => (
          <section
            id="featured-projects"
            className="nv-section-surface relative z-10 overflow-hidden border-y border-white/10 bg-[#0B0F19]"
          >
            {accentsEnabled && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'radial-gradient(560px circle at 10% 18%, rgba(255, 153, 51, 0.07), transparent 65%), radial-gradient(460px circle at 50% 50%, rgba(226, 232, 240, 0.03), transparent 68%), radial-gradient(560px circle at 90% 82%, rgba(19, 136, 8, 0.07), transparent 65%)',
                }}
              />
            )}
            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
              <div className="nv-surface-card nv-tricolor-card-hover flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 border p-6 sm:p-8 overflow-hidden">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FF9933] mb-2">
                    {projectsCms?.eyebrowText || 'Featured Projects'}
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                    {projectsCms?.headingText || 'Built by students across campus'}
                  </h2>
                </div>
                <button
                  onClick={() => onNavigate('/projects')}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-[#111827]/80 hover:border-[#FF9933]/60 hover:text-[#FF9933] px-5 py-2.5 text-xs font-semibold text-slate-200 transition-colors group shrink-0"
                >
                  {projectsCms?.primaryCtaLabel || 'View All Projects'}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>

          {projectsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-label="Loading featured projects">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="rounded-2xl border border-slate-800 bg-[#0C1224] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-slate-800/70" />
                  <div className="p-6 space-y-3">
                    <div className="h-3 w-28 rounded bg-slate-800" />
                    <div className="h-5 w-3/4 rounded bg-slate-800" />
                    <div className="h-3 w-full rounded bg-slate-800/80" />
                    <div className="h-3 w-2/3 rounded bg-slate-800/80" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayProjects.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-12 text-center">
              <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-[#111827] text-slate-400">
                <Code2 className="w-5 h-5" />
              </div>
              <p className="text-base font-semibold text-white">
                No featured projects published yet
              </p>
              <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
                Verified student projects approved by campus administrators will appear here once published.
              </p>
              <button
                onClick={() => onNavigate('/projects')}
                className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-[#111827] hover:border-[#FF9933]/60 hover:text-[#FF9933] px-5 py-2.5 text-xs font-semibold text-slate-200 transition-colors"
              >
                Explore All Projects
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {displayProjects.map((project, idx) => (
                <motion.article
                  key={project.id}
                  onClick={() => onSelectProject(project)}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  className="nv-surface-card nv-surface-card-interactive nv-tricolor-card-hover group cursor-pointer border overflow-hidden flex flex-col"
                >
                  <MediaFrame
                    imageUrl={project.imageUrl}
                    alt={project.title}
                    placeholderLabel={project.category}
                    aspectClass="aspect-[4/3]"
                  />
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                      <span className="font-semibold text-[#FF9933]">{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{project.leaderName}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2 group-hover:text-[#FF9933] transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed line-clamp-2 flex-1">
                      {project.shortDescription}
                    </p>
                    <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-[#FF9933]">
                      <span>{projectsCms?.secondaryCtaLabel || 'View Project'}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
            </div>
          </section>
        )}
      </CmsSectionGate>

      {/* Upcoming Events — completely hidden when logged out or hidden/removed in Admin CMS */}
      <CmsSectionGate
        section={cmsSections?.upcoming_events}
        isAuthenticated={isAuthenticated}
        requireLogin
      >
        {(eventsCms) => (
          <section
            id="upcoming-events"
            className="nv-section-surface relative z-10 overflow-hidden border-b border-white/10 bg-[#0B0F19]"
          >
            {accentsEnabled && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'radial-gradient(560px circle at 12% 24%, rgba(255, 153, 51, 0.06), transparent 65%), radial-gradient(460px circle at 50% 50%, rgba(226, 232, 240, 0.03), transparent 68%), radial-gradient(560px circle at 88% 76%, rgba(19, 136, 8, 0.08), transparent 65%)',
                }}
              />
            )}
            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
              <div className="nv-surface-card nv-tricolor-card-hover flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 border p-6 sm:p-8 overflow-hidden">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-emerald-400 mb-2">
                    {eventsCms?.eyebrowText || 'Upcoming Events'}
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                    {eventsCms?.headingText || 'Hackathons, labs, and speaker nights'}
                  </h2>
                </div>
                <button
                  onClick={() => onNavigate('/events')}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700 bg-[#111827] hover:border-emerald-400/60 hover:text-emerald-400 px-5 py-2.5 text-xs font-semibold text-slate-200 transition-colors group shrink-0"
                >
                  {eventsCms?.primaryCtaLabel || 'Browse Calendar'}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>

              {eventsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-label="Loading upcoming events">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="rounded-2xl border border-slate-800 bg-[#0C1224] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[16/10] bg-slate-800/70" />
                  <div className="p-6 space-y-3">
                    <div className="h-3 w-28 rounded bg-slate-800" />
                    <div className="h-5 w-3/4 rounded bg-slate-800" />
                    <div className="h-3 w-1/2 rounded bg-slate-800/80" />
                    <div className="h-3 w-full rounded bg-slate-800/80" />
                    <div className="h-9 w-full rounded-lg bg-slate-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-12 text-center shadow-xl">
              <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-[#111827] text-slate-400">
                <Calendar className="w-5 h-5" />
              </div>
              <p className="text-base font-semibold text-white">
                No upcoming events published yet
              </p>
              <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
                Upcoming campus workshops, hackathons, and speaker sessions published by administrators will appear here.
              </p>
              <button
                onClick={() => onNavigate('/events')}
                className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-[#111827] hover:border-emerald-400/60 hover:text-emerald-400 px-5 py-2.5 text-xs font-semibold text-slate-200 transition-colors"
              >
                Open Event Calendar
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {upcomingEvents.map((event, idx) => (
                <motion.article
                  key={event.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  className="nv-surface-card nv-surface-card-interactive nv-tricolor-card-hover group border overflow-hidden flex flex-col"
                >
                  <MediaFrame
                    imageUrl={event.imageUrl}
                    alt={event.title}
                    placeholderLabel={event.category}
                    aspectClass="aspect-[16/10]"
                  />
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                      <span className="font-semibold text-emerald-400 truncate">{event.category}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {event.registeredCount}/{event.capacity}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">
                      {event.title}
                    </h3>
                    <div className="space-y-1.5 text-xs text-slate-300 mb-3">
                      <p className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#FF9933] shrink-0" />
                        <span>{event.date} · {event.time}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate">{event.venue}</span>
                      </p>
                      {event.organizer && (
                        <p className="text-slate-400 truncate">
                          Speaker / Host: {event.organizer}
                        </p>
                      )}
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed line-clamp-2 flex-1">
                      {event.description}
                    </p>
                    <button
                      onClick={() => onSelectEvent(event)}
                      className="mt-5 w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 text-xs font-semibold transition-colors"
                    >
                      View &amp; Register
                    </button>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
          </div>
        </section>
        )}
      </CmsSectionGate>

      {/* Community Section — completely hidden when logged out or hidden/removed in Admin CMS */}
      <CmsSectionGate
        section={cmsSections?.community_gate}
        isAuthenticated={isAuthenticated}
        requireLogin
      >
        {(communityCms) => (
          <section
            id="join-navaras"
            className="nv-section-surface relative z-10 overflow-hidden scroll-mt-24 border-t border-white/10 bg-[#0B0F19] py-16 lg:py-20"
          >
            {accentsEnabled && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'radial-gradient(560px circle at 14% 24%, rgba(255, 153, 51, 0.075), transparent 65%), radial-gradient(480px circle at 50% 60%, rgba(226, 232, 240, 0.035), transparent 66%), radial-gradient(560px circle at 86% 28%, rgba(19, 136, 8, 0.08), transparent 65%)',
                }}
              />
            )}
            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="nv-hero-card overflow-hidden border text-white"
              >
                <div className="nv-tricolor-divider" aria-hidden="true" />
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FF9933] mb-3">
                      {communityCms?.eyebrowText || 'Community'}
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
                      {communityCms?.headingText || 'Great Ideas Grow Better Together.'}
                    </h2>
                    <p className="text-slate-300 leading-relaxed max-w-2xl mb-8">
                      {communityCms?.descriptionText ||
                        'Join a collaborative network of students and hiring partners working for NAVARAS. Access student hiring, live paid work, and earning opportunities managed through Admin-approved placements — alongside a merit-based Leaderboard and verifiable certification under the NAVARAS campaign ("CGSO-HUB") built for lasting career value.'}
                    </p>
                    <div className="flex flex-wrap gap-3.5">
                      <button
                        onClick={() => onNavigate('/earning')}
                        className="btn-primary px-6 py-3 text-sm"
                      >
                        {communityCms?.primaryCtaLabel || 'Join Community'}
                      </button>
                      <button
                        onClick={() => onNavigate('/community')}
                        className="btn-secondary px-6 py-3 text-sm"
                      >
                        {communityCms?.secondaryCtaLabel || 'Explore Directory'}
                      </button>
                    </div>
                  </div>
                  <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#080B16]/70 backdrop-blur-md p-8 sm:p-10 flex flex-col justify-center gap-4">
                    <div className="nv-surface-card nv-tricolor-card-hover border p-4 overflow-hidden">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-1">
                        Student &amp; Hiring Partner Network
                      </p>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        Role requests and collaborations reviewed by Admins before going live to students.
                      </p>
                    </div>
                    <div className="nv-surface-card nv-tricolor-card-hover border p-4 overflow-hidden">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
                        Admin-Approved Paid Work
                      </p>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        Student hiring, live paid projects, and earning opportunities with verified placement terms.
                      </p>
                    </div>
                    <div className="nv-surface-card nv-tricolor-card-hover border p-4 overflow-hidden">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#FF9933] mb-1">
                        Leaderboard &amp; CGSO-HUB Certificates
                      </p>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        Merit-based rankings backed by QR-verifiable certificates issued under CGSO-HUB.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>
        )}
      </CmsSectionGate>

      {/* Interactive Student Voices & Spotlight Experience */}
      <StudentVoicesSection
        studentStories={studentStories}
        onOpenFullProfile={onOpenProfile}
      />
    </div>
  );
}
