import type {
  Announcement,
  DiscussionPost,
  EventCategory,
  EventItem,
  ProjectItem,
  SiteStats,
  TeamGroup,
  TeamMember,
  Testimonial,
  UserProfile,
} from '../types';

// Stock/placeholder card media cleared for compliance; all media is admin-uploaded or rendered via clean placeholders.
export const MEDIA_ASSETS = {
  heroLab: '',
  agriRover: '',
  smartGrid: '',
  medVision: '',
  hackathon: '',
  communityCollab: '',
} as const;

export const EVENT_CATEGORIES: EventCategory[] = [
  'Hackathons',
  'Workshops',
  'Seminars',
  'Webinars',
  'Coding Competitions',
  'Innovation Challenges',
  'Guest Lectures',
  'Networking Events',
];

export const TEAM_GROUPS: TeamGroup[] = [
  'Faculty Coordinators',
  'Founders',
  'Core Team',
  'Technical Team',
  'Creative Team',
  'Event Management Team',
  'Marketing Team',
  'Student Coordinators',
];

export const INNOVATION_DOMAINS = [
  {
    id: 'ai',
    name: 'Artificial Intelligence',
    shortDesc: 'Autonomous reasoning, multimodal systems, and applied campus research agents.',
    activities: ['Weekly Paper Reading Group', 'Applied LLM Prototyping Sprint', 'Ethics & Safety Roundtable'],
    iconKey: 'BrainCircuit',
    accent: 'from-[#7657FF]/20 to-[#00D4FF]/10',
  },
  {
    id: 'ml',
    name: 'Machine Learning',
    shortDesc: 'Computer vision, forecasting models, and edge-deployed inference pipelines.',
    activities: ['Dataset Engineering Clinic', 'Kaggle Campus League', 'Edge Vision Lab'],
    iconKey: 'Cpu',
    accent: 'from-[#00D4FF]/20 to-[#7657FF]/10',
  },
  {
    id: 'web',
    name: 'Web Development',
    shortDesc: 'Full-stack TypeScript platforms, scalable cloud APIs, and accessible interfaces.',
    activities: ['Full-Stack Build Nights', 'Open Source Maintainer Club', 'Architecture Reviews'],
    iconKey: 'Globe',
    accent: 'from-indigo-500/20 to-violet-500/10',
  },
  {
    id: 'app',
    name: 'App Development',
    shortDesc: 'Cross-platform mobile tools designed for high-reliability student workflows.',
    activities: ['Mobile UX Teardowns', 'Flutter & React Native Jam', 'App Store Launchpad'],
    iconKey: 'Smartphone',
    accent: 'from-cyan-500/20 to-blue-500/10',
  },
  {
    id: 'robotics',
    name: 'Robotics',
    shortDesc: 'Autonomous rovers, kinematic arms, control systems, and mechatronic prototyping.',
    activities: ['ROS2 Simulation Track', 'Rover Field Trials', 'CAD & Fabrication Clinic'],
    iconKey: 'Bot',
    accent: 'from-violet-500/20 to-fuchsia-500/10',
  },
  {
    id: 'iot',
    name: 'Internet of Things',
    shortDesc: 'Connected sensors, LoRaWAN microgrids, and real-time environmental telemetry.',
    activities: ['PCB Design Bootcamp', 'Campus Sensor Mesh', 'Firmware Debugging Hours'],
    iconKey: 'Radio',
    accent: 'from-sky-500/20 to-cyan-500/10',
  },
  {
    id: 'cyber',
    name: 'Cybersecurity',
    shortDesc: 'Zero-trust engineering, threat modeling, CTFs, and secure software auditing.',
    activities: ['Friday Night CTF Lab', 'Web Security Audits', 'Cryptography Study Circle'],
    iconKey: 'ShieldCheck',
    accent: 'from-emerald-500/20 to-cyan-500/10',
  },
  {
    id: 'entrepreneurship',
    name: 'Entrepreneurship',
    shortDesc: 'Customer discovery, venture architecture, pitch decks, and seed readiness.',
    activities: ['Founder Fireside Chats', 'Zero-to-One Validation Cohort', 'Demo Day Pitch Practice'],
    iconKey: 'Rocket',
    accent: 'from-amber-500/20 to-orange-500/10',
  },
  {
    id: 'design',
    name: 'Design & Creativity',
    shortDesc: 'Product design systems, industrial prototyping, motion craft, and storytelling.',
    activities: ['Design Critique Studios', 'Figma Component Workshop', 'Industrial Model Lab'],
    iconKey: 'Palette',
    accent: 'from-pink-500/20 to-violet-500/10',
  },
  {
    id: 'rd',
    name: 'Research & Development',
    shortDesc: 'Cross-disciplinary publications, patent drafting, and applied grant initiatives.',
    activities: ['Faculty Research Matching', 'Technical Writing Studio', 'Grant Proposal Clinic'],
    iconKey: 'FlaskConical',
    accent: 'from-blue-500/20 to-indigo-500/10',
  },
] as const;

export const PROJECT_CATEGORIES = [
  'Artificial Intelligence',
  'Machine Learning',
  'Web Development',
  'App Development',
  'Robotics',
  'Internet of Things',
  'Cybersecurity',
  'Entrepreneurship',
  'Design & Creativity',
  'Research & Development',
];

export const DEFAULT_SITE_STATS: SiteStats = {
  totalMembers: 0,
  innovativeProjects: 0,
  eventsOrganized: 0,
  studentCollaborations: 0,
  officialEmail: 'cgsohub@gmail.com',
  campusAddress: '',
  linkedinUrl: 'https://www.linkedin.com/in/cgso-hub-a16367458',
};

// Public project listings are 100% admin-managed in Firestore; no hardcoded placeholder projects.
export const SAMPLE_PROJECTS: ProjectItem[] = [];

// Public event listings are 100% admin-managed in Firestore; no hardcoded placeholder events.
export const SAMPLE_EVENTS: EventItem[] = [];

export const SAMPLE_TEAM: TeamMember[] = [
  {
    id: 't1',
    name: 'Dr. Kavita Sundaram',
    designation: 'Chief Faculty Advisor',
    group: 'Faculty Coordinators',
    department: 'Computer Science & Engineering',
    bio: 'Mentoring student research cohorts in distributed systems, hardware-software co-design, and innovation ethics.',
    linkedin: 'https://linkedin.com',
    initials: 'KS',
    order: 1,
  },
  {
    id: 't2',
    name: 'Prof. Rajesh Malhotra',
    designation: 'Innovation Lab Coordinator',
    group: 'Faculty Coordinators',
    department: 'Electronics & Robotics',
    bio: 'Supports rapid prototyping grants, fabrication studio access, and industry mentorship partnerships.',
    linkedin: 'https://linkedin.com',
    initials: 'RM',
    order: 2,
  },
  {
    id: 't3',
    name: 'Aarav Mehta',
    designation: 'Co-Founder & Lead',
    group: 'Founders',
    department: 'Mechanical & Robotics',
    bio: 'Started NAVARAS to give cross-departmental student builders a shared workshop and launchpad.',
    linkedin: 'https://linkedin.com',
    github: 'https://github.com',
    initials: 'AM',
    order: 3,
  },
  {
    id: 't4',
    name: 'Ananya Sharma',
    designation: 'Co-Founder & Strategy',
    group: 'Founders',
    department: 'Artificial Intelligence',
    bio: 'Focuses on community culture, hackathon architecture, and inclusive mentorship across all year levels.',
    linkedin: 'https://linkedin.com',
    github: 'https://github.com',
    initials: 'AS',
    order: 4,
  },
  {
    id: 't5',
    name: 'Sneha Rao',
    designation: 'Core Operations Lead',
    group: 'Core Team',
    department: 'Electrical Engineering',
    bio: 'Coordinates project review cycles, semester roadmaps, and cross-club technical collaborations.',
    linkedin: 'https://linkedin.com',
    initials: 'SR',
    order: 5,
  },
  {
    id: 't6',
    name: 'Siddharth Iyer',
    designation: 'Platform Engineering Lead',
    group: 'Technical Team',
    department: 'Information Technology',
    bio: 'Leads open-source web infrastructure, CI workflows, and cloud workshops for campus teams.',
    linkedin: 'https://linkedin.com',
    github: 'https://github.com',
    initials: 'SI',
    order: 6,
  },
  {
    id: 't7',
    name: 'Meera Krishnan',
    designation: 'Head of Product Design',
    group: 'Creative Team',
    department: 'Industrial & Interaction Design',
    bio: 'Directs brand systems, exhibition visual storytelling, and design critique sessions.',
    linkedin: 'https://linkedin.com',
    initials: 'MK',
    order: 7,
  },
  {
    id: 't8',
    name: 'Rohan Kulkarni',
    designation: 'Hackathon & Logistics Lead',
    group: 'Event Management Team',
    department: 'Civil Engineering',
    bio: 'Runs large-scale buildathons, venue orchestration, and mentor scheduling.',
    linkedin: 'https://linkedin.com',
    initials: 'RK',
    order: 8,
  },
  {
    id: 't9',
    name: 'Ishita Bose',
    designation: 'Outreach & Partnerships',
    group: 'Marketing Team',
    department: 'Management Studies',
    bio: 'Connects NAVARAS cohorts with campus chapters, sponsors, and startup ecosystems.',
    linkedin: 'https://linkedin.com',
    initials: 'IB',
    order: 9,
  },
  {
    id: 't10',
    name: 'Dev Patel',
    designation: 'First-Year Cohort Coordinator',
    group: 'Student Coordinators',
    department: 'Computer Science',
    bio: 'Onboards incoming students into starter tracks, pairing novices with senior project leads.',
    linkedin: 'https://linkedin.com',
    initials: 'DP',
    order: 10,
  },
];

// Community announcements and discussions are database-backed; no hardcoded placeholder records.
export const SAMPLE_ANNOUNCEMENTS: Announcement[] = [];

export const SAMPLE_DISCUSSIONS: DiscussionPost[] = [];

export const SAMPLE_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-1',
    name: 'Priya Nair',
    department: 'Robotics & Automation',
    year: 'Final Year',
    role: 'Project Lead',
    quote: 'Before joining NAVARAS, my sensor project lived inside a single notebook. Within six weeks, two CS students and a designer helped turn it into a working field rover.',
    initials: 'PN',
  },
  {
    id: 'test-2',
    name: 'Karan Verma',
    department: 'Computer Science',
    year: 'Third Year',
    role: 'Open Source Maintainer',
    quote: 'The weekly architecture critiques taught me more about shipping reliable software than any lecture hall. Every event feels focused on real building rather than slides.',
    initials: 'KV',
  },
  {
    id: 'test-3',
    name: 'Tanvi Deshmukh',
    department: 'Industrial Design',
    year: 'Second Year',
    role: 'Creative Track Member',
    quote: 'Engineers and designers actually sit at the same table here. I went from observing hackathons to leading interface prototyping for our award-winning microgrid team.',
    initials: 'TD',
  },
];

// Community directory members and interest groups are database-backed; no hardcoded placeholder arrays.
export const SAMPLE_MEMBERS: UserProfile[] = [];

export const INTEREST_GROUPS: Array<{
  name: string;
  members: number;
  cadence: string;
  focus: string;
}> = [];

export function resolveMediaAsset(key?: string): string | undefined {
  if (!key) return undefined;
  return (MEDIA_ASSETS as Record<string, string>)[key];
}

export function getInitials(name?: string): string {
  if (!name) return 'NV';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'NV';
}

export function safeUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return `https://${trimmed}`;
}

export const OPPORTUNITY_CATEGORIES = [
  'Internship',
  'Hackathon',
  'Scholarship',
  'Workshop',
  'Grant',
  'Research',
] as const;

export const QUESTION_CATEGORIES = [
  'Academics',
  'Projects & Tech',
  'Internships & Careers',
  'Hackathons',
  'Research',
  'Campus Life',
] as const;

export const SKILL_CATEGORIES = [
  'Frontend',
  'Backend',
  'AI & ML',
  'Hardware & IoT',
  'Design',
  'Cybersecurity',
  'Leadership',
  'Other',
] as const;

export const AVATAR_COLOR_PRESETS = [
  { id: 'violet', label: 'Violet', className: 'from-[#8B5CF6] to-[#6D28D9]' },
  { id: 'cyan', label: 'Cyan', className: 'from-[#06B6D4] to-[#0284C7]' },
  { id: 'pink', label: 'Magenta', className: 'from-[#EC4899] to-[#BE185D]' },
  { id: 'aurora', label: 'Aurora', className: 'from-[#8B5CF6] to-[#06B6D4]' },
  { id: 'sunset', label: 'Sunset', className: 'from-[#EC4899] to-[#8B5CF6]' },
] as const;

export function getAvatarGradient(colorId?: string): string {
  const match = AVATAR_COLOR_PRESETS.find((p) => p.id === colorId);
  return match ? match.className : 'from-[#8B5CF6] to-[#06B6D4]';
}

export const SAMPLE_OPPORTUNITIES = [
  {
    id: 'sample-opp-1',
    title: 'Summer Applied AI Research Fellowship',
    organization: 'NAVARAS Partner Labs',
    category: 'Research' as const,
    mode: 'Hybrid' as const,
    deadline: '2027-02-28',
    location: 'Innovation Block B',
    stipendOrPrize: 'Stipend Provided',
    applyUrl: 'https://example.com',
    description: 'Eight-week faculty-mentored fellowship focused on lightweight vision models, edge telemetry, and assistive computing prototypes.',
    submittedBy: 'sample_owner',
    submitterName: 'Dr. Kavita Sundaram',
    status: 'approved' as const,
    featured: true,
  },
  {
    id: 'sample-opp-2',
    title: 'National Campus Sustainability Hackathon',
    organization: 'GreenGrid Alliance',
    category: 'Hackathon' as const,
    mode: 'On-Campus' as const,
    deadline: '2027-02-15',
    location: 'Main Atrium',
    stipendOrPrize: 'Prototyping Grants',
    applyUrl: 'https://example.com',
    description: '48-hour team challenge building solar microgrid monitoring dashboards, water sensors, and zero-waste campus routing tools.',
    submittedBy: 'sample_owner',
    submitterName: 'Sneha Rao',
    status: 'approved' as const,
    featured: true,
  },
  {
    id: 'sample-opp-3',
    title: 'Product Engineering Summer Internship',
    organization: 'Helios Systems (Sample Listing)',
    category: 'Internship' as const,
    mode: 'Remote' as const,
    deadline: '2027-03-10',
    location: 'Remote',
    stipendOrPrize: 'Paid Role',
    applyUrl: 'https://example.com',
    description: 'Full-stack TypeScript and cloud API internship open to second- and third-year students with portfolio projects or hackathon builds.',
    submittedBy: 'sample_owner',
    submitterName: 'Siddharth Iyer',
    status: 'approved' as const,
    featured: false,
  },
  {
    id: 'sample-opp-4',
    title: 'Spring Prototyping Micro-Grant Cohort',
    organization: 'NAVARAS Core Team',
    category: 'Grant' as const,
    mode: 'On-Campus' as const,
    deadline: '2027-02-10',
    location: 'Studio 204',
    stipendOrPrize: 'Hardware Credits',
    applyUrl: 'https://example.com',
    description: 'Non-dilutive component funding and PCB fabrication support for interdisciplinary student teams entering demo day.',
    submittedBy: 'sample_owner',
    submitterName: 'Aarav Mehta',
    status: 'approved' as const,
    featured: true,
  },
];

export const SAMPLE_QUESTIONS = [
  {
    id: 'sample-q-1',
    title: 'How do first-year students join an active hardware or robotics team?',
    body: 'I have basic Python and Arduino experience but have never used ROS2 or CAD yet. Are teams open to beginners shadowing during build nights?',
    category: 'Projects & Tech',
    authorId: 'sample_owner',
    authorName: 'Riya Deshpande',
    authorDepartment: 'Electronics · 1st Year',
    resolved: true,
    pinned: true,
    answersCount: 2,
    upvotesCount: 14,
  },
  {
    id: 'sample-q-2',
    title: 'What should go inside a strong internship portfolio with only campus builds?',
    body: 'Applying for summer software roles and wondering whether 2 deeply documented club projects beat 6 small tutorial repos.',
    category: 'Internships & Careers',
    authorId: 'sample_owner',
    authorName: 'Arjun Nair',
    authorDepartment: 'Computer Science · 2nd Year',
    resolved: false,
    pinned: false,
    answersCount: 1,
    upvotesCount: 19,
  },
  {
    id: 'sample-q-3',
    title: 'Best approach to split roles across a 4-person hackathon team?',
    body: 'In past hackathons our team spent too long debating features before building. How do seniors run the first 3 hours of a buildathon?',
    category: 'Hackathons',
    authorId: 'sample_owner',
    authorName: 'Neha Kapoor',
    authorDepartment: 'Information Tech · 2nd Year',
    resolved: false,
    pinned: false,
    answersCount: 1,
    upvotesCount: 11,
  },
];

// ---- Turn 4: All-Branch Registration, Ideas, Certificates & Leaderboard Constants ----

export const DEFAULT_BRANCHES: { id: string; name: string; shortCode: string; order: number }[] = [
  { id: 'cse', name: 'Computer Science Engineering', shortCode: 'CSE', order: 1 },
  { id: 'it', name: 'Information Technology', shortCode: 'IT', order: 2 },
  { id: 'aids', name: 'Artificial Intelligence & Data Science', shortCode: 'AI-DS', order: 3 },
  { id: 'aiml', name: 'Artificial Intelligence & Machine Learning', shortCode: 'AI-ML', order: 4 },
  { id: 'ece', name: 'Electronics & Communication Engineering', shortCode: 'ECE', order: 5 },
  { id: 'ee', name: 'Electrical Engineering', shortCode: 'EE', order: 6 },
  { id: 'me', name: 'Mechanical Engineering', shortCode: 'ME', order: 7 },
  { id: 'ce', name: 'Civil Engineering', shortCode: 'CE', order: 8 },
  { id: 'che', name: 'Chemical Engineering', shortCode: 'ChE', order: 9 },
  { id: 'bt', name: 'Biotechnology', shortCode: 'BT', order: 10 },
  { id: 'ae', name: 'Aerospace Engineering', shortCode: 'AE', order: 11 },
  { id: 'auto', name: 'Automobile Engineering', shortCode: 'AUTO', order: 12 },
  { id: 'ra', name: 'Robotics & Automation', shortCode: 'R&A', order: 13 },
  { id: 'bca', name: 'BCA / MCA / Computer Applications', shortCode: 'CA', order: 14 },
  { id: 'bsc', name: 'B.Sc / M.Sc Sciences', shortCode: 'SCI', order: 15 },
  { id: 'bba', name: 'BBA / MBA / Management', shortCode: 'MGMT', order: 16 },
  { id: 'bdes', name: 'B.Des / Industrial & Interaction Design', shortCode: 'DES', order: 17 },
  { id: 'other', name: 'Other Branch', shortCode: 'OTH', order: 99 },
];

export const ACADEMIC_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
  'Postgraduate',
] as const;

export const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
  'Semester 9',
  'Semester 10',
] as const;

export const GRADUATION_YEARS = ['2026', '2027', '2028', '2029', '2030', '2031', '2032'] as const;

export const IDEA_CATEGORIES = [
  'Artificial Intelligence',
  'AgriTech & Rural Innovation',
  'Clean Energy & Sustainability',
  'Cybersecurity & Privacy',
  'EdTech & Learning',
  'FinTech & Digital Economy',
  'HealthTech & Assistive Care',
  'IoT & Smart Campus',
  'Mobility & Smart Cities',
  'Open Source & Developer Tools',
  'Robotics & Hardware',
  'Social Impact & Accessibility',
  'SpaceTech & Defence',
  'Other Innovation',
] as const;

export const IDEA_STATUS_META: Record<
  string,
  { label: string; className: string }
> = {
  submitted: {
    label: 'Submitted',
    className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  under_review: {
    label: 'Under Review',
    className: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  },
  approved: {
    label: 'Approved',
    className: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  rejected: {
    label: 'Needs Revision',
    className: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  },
  in_development: {
    label: 'In Development',
    className: 'bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  completed: {
    label: 'Completed',
    className: 'bg-cyan-50 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300',
  },
};

export const RANK_TITLES: Record<number, string> = {
  1: 'Rank 1 – Outstanding Innovator',
  2: 'Rank 2 – Excellence in Innovation',
  3: 'Rank 3 – Emerging Innovator',
  4: 'Rank 4 – Innovation Contributor',
  5: 'Rank 5 – Active Innovator',
};

export const CERT_PERIODS: { id: 'monthly' | 'semester' | 'annual' | 'overall'; label: string }[] = [
  { id: 'overall', label: 'Overall' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'semester', label: 'Semester' },
  { id: 'annual', label: 'Annual' },
];

export function formatMemberIdMask(prefix = 'NHR', year = 2026, suffixLength = 7): string {
  const safePrefix = prefix.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) || 'NHR';
  const safeLen = Math.max(5, Math.min(12, Math.trunc(suffixLength)));
  return `${safePrefix}-${year}-${'*'.repeat(safeLen)}`;
}

export function normalizeEnrollmentKey(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_').slice(0, 80);
}


