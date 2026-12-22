import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const platformUsers = pgTable(
  'platform_users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    displayName: text('display_name').notNull().default('NAVARAS Member'),
    memberId: text('member_id').default(''),
    branch: text('branch').default(''),
    yearOfStudy: text('year_of_study').default(''),
    photoDataUrl: text('photo_data_url').default(''),
    roleKey: text('role_key').notNull().default('general_student'),
    accountStatus: text('account_status').notNull().default('active'), // 'active' | 'suspended'
    verified: boolean('verified').notNull().default(false),
    xpTotal: integer('xp_total').notNull().default(0),
    collegeId: integer('college_id'),
    collegeName: text('college_name').default(''),
    state: text('state').default(''),
    city: text('city').default(''),
    rollNumber: text('roll_number').default(''),
    phone: text('phone').default(''),
    bio: text('bio').default(''),
    skillsJson: text('skills_json').default('[]'),
    linkedinUrl: text('linkedin_url').default(''),
    githubUrl: text('github_url').default(''),
    portfolioUrl: text('portfolio_url').default(''),
    consentPrivacyAccepted: boolean('consent_privacy_accepted').notNull().default(false),
    consentAcceptedAt: timestamp('consent_accepted_at'),
    consentPublicProfile: boolean('consent_public_profile').notNull().default(true),
    consentMentorContact: boolean('consent_mentor_contact').notNull().default(true),
    consentAnalytics: boolean('consent_analytics').notNull().default(true),
    consentVersion: text('consent_version').default('1.0'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    roleKeyIdx: index('platform_users_role_key_idx').on(table.roleKey),
    collegeIdIdx: index('platform_users_college_id_idx').on(table.collegeId),
    stateIdx: index('platform_users_state_idx').on(table.state),
    branchIdx: index('platform_users_branch_idx').on(table.branch),
    accountStatusIdx: index('platform_users_account_status_idx').on(table.accountStatus),
    xpTotalIdx: index('platform_users_xp_total_idx').on(table.xpTotal),
    createdAtIdx: index('platform_users_created_at_idx').on(table.createdAt),
  })
);

export const roleDefinitions = pgTable('role_definitions', {
  roleKey: text('role_key').primaryKey(),
  label: text('label').notNull(),
  shortLabel: text('short_label').notNull(),
  description: text('description').notNull(),
  badgeColor: text('badge_color').notNull(),
  hierarchyLevel: integer('hierarchy_level').notNull().default(10),
  isSystemProtected: boolean('is_system_protected').notNull().default(false),
  permissionsJson: text('permissions_json').notNull().default('[]'),
  updatedByUid: text('updated_by_uid').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const appearanceSettings = pgTable('appearance_settings', {
  id: text('id').primaryKey(),
  primaryColor: text('primary_color').notNull().default('#FF9933'),
  secondaryColor: text('secondary_color').notNull().default('#8B5CF6'),
  accentColor: text('accent_color').notNull().default('#06B6D4'),
  backgroundColor: text('background_color').notNull().default('#080B16'),
  headingFont: text('heading_font').notNull().default('Space Grotesk'),
  bodyFont: text('body_font').notNull().default('Inter'),
  logoUrl: text('logo_url').notNull().default(''),
  faviconUrl: text('favicon_url').notNull().default('/favicon.svg'),
  heroBackground: text('hero_background').notNull().default('tricolor-wave'),
  showTricolorAnimation: boolean('show_tricolor_animation').notNull().default(true),
  animationIntensity: text('animation_intensity').notNull().default('balanced'),
  defaultTheme: text('default_theme').notNull().default('dark'),
  tagline: text('tagline')
    .notNull()
    .default('NAVARAS – ONE CAMPUS. MANY MINDS. ONE INNOVATIVE INDIA.'),
  updatedByUid: text('updated_by_uid').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adminAuditLogs = pgTable('admin_audit_logs', {
  id: serial('id').primaryKey(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  summary: text('summary').notNull(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull().default(''),
  actorName: text('actor_name').notNull().default(''),
  previousValue: text('previous_value').default(''),
  nextValue: text('next_value').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const analyticsSnapshots = pgTable('analytics_snapshots', {
  id: serial('id').primaryKey(),
  totalStudents: integer('total_students').notNull().default(0),
  verifiedStudents: integer('verified_students').notNull().default(0),
  activeTeamMembers: integer('active_team_members').notNull().default(0),
  totalProjects: integer('total_projects').notNull().default(0),
  totalIdeas: integer('total_ideas').notNull().default(0),
  totalEvents: integer('total_events').notNull().default(0),
  totalCertificates: integer('total_certificates').notNull().default(0),
  totalCommunityMembers: integer('total_community_members').notNull().default(0),
  capturedByUid: text('captured_by_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ---- NAVARAS Business Hub (ONLY 4 authorized revenue modules) ----

export const sponsors = pgTable('sponsors', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  packageTier: text('package_tier').notNull().default('Silver'), // 'Title' | 'Platinum' | 'Gold' | 'Silver' | 'Partner'
  industry: text('industry').default(''),
  contactName: text('contact_name').default(''),
  contactEmail: text('contact_email').default(''),
  websiteUrl: text('website_url').default(''),
  logoUrl: text('logo_url').default(''),
  bannerUrl: text('banner_url').default(''),
  amountInr: integer('amount_inr').notNull().default(0),
  paymentStatus: text('payment_status').notNull().default('pending'), // 'pending' | 'verified' | 'overdue' | 'cancelled'
  status: text('status').notNull().default('active'), // 'active' | 'negotiating' | 'expired' | 'archived'
  startDate: text('start_date').default(''),
  endDate: text('end_date').default(''),
  notes: text('notes').default(''),
  createdByUid: text('created_by_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const sponsorshipAgreements = pgTable('sponsorship_agreements', {
  id: serial('id').primaryKey(),
  sponsorId: integer('sponsor_id').notNull(),
  title: text('title').notNull(),
  referenceCode: text('reference_code').default(''),
  agreementUrl: text('agreement_url').default(''),
  signedDate: text('signed_date').default(''),
  validUntil: text('valid_until').default(''),
  status: text('status').notNull().default('draft'), // 'draft' | 'signed' | 'expired'
  deliverables: text('deliverables').default(''),
  createdByUid: text('created_by_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const partnerCompanies = pgTable('partner_companies', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  industry: text('industry').default(''),
  websiteUrl: text('website_url').default(''),
  logoUrl: text('logo_url').default(''),
  contactName: text('contact_name').default(''),
  contactEmail: text('contact_email').default(''),
  partnershipTier: text('partnership_tier').notNull().default('Standard'), // 'Enterprise' | 'Hiring Partner' | 'Standard'
  partnershipStatus: text('partnership_status').notNull().default('pending'), // 'pending' | 'active' | 'paused' | 'ended'
  partnershipFeeInr: integer('partnership_fee_inr').notNull().default(0),
  verified: boolean('verified').notNull().default(false),
  description: text('description').default(''),
  createdByUid: text('created_by_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const partnerOpportunities = pgTable('partner_opportunities', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').notNull(),
  title: text('title').notNull(),
  opportunityType: text('opportunity_type').notNull().default('internship'), // 'internship' | 'job'
  location: text('location').default('Remote'),
  compensation: text('compensation').default(''),
  applicationUrl: text('application_url').default(''),
  deadline: text('deadline').default(''),
  description: text('description').default(''),
  verified: boolean('verified').notNull().default(false),
  status: text('status').notNull().default('open'), // 'open' | 'closed' | 'draft'
  createdByUid: text('created_by_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const opportunityApplications = pgTable('opportunity_applications', {
  id: serial('id').primaryKey(),
  opportunityId: integer('opportunity_id').notNull(),
  companyId: integer('company_id').notNull(),
  applicantUid: text('applicant_uid').notNull(),
  applicantName: text('applicant_name').notNull(),
  applicantEmail: text('applicant_email').notNull(),
  branch: text('branch').default(''),
  resumeUrl: text('resume_url').default(''),
  referralCode: text('referral_code').default(''),
  note: text('note').default(''),
  status: text('status').notNull().default('submitted'), // 'submitted' | 'shortlisted' | 'referred' | 'hired' | 'rejected'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const partnerColleges = pgTable('partner_colleges', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').default(''),
  state: text('state').default(''),
  chapterName: text('chapter_name').default(''),
  coordinatorName: text('coordinator_name').default(''),
  coordinatorEmail: text('coordinator_email').default(''),
  coordinatorPhone: text('coordinator_phone').default(''),
  partnershipStatus: text('partnership_status').notNull().default('pending'), // 'pending' | 'active' | 'mou_signed' | 'inactive'
  agreementRef: text('agreement_ref').default(''),
  agreementUrl: text('agreement_url').default(''),
  annualFeeInr: integer('annual_fee_inr').notNull().default(0),
  activeStudentsCount: integer('active_students_count').notNull().default(0),
  eventsHostedCount: integer('events_hosted_count').notNull().default(0),
  projectsSubmittedCount: integer('projects_submitted_count').notNull().default(0),
  createdByUid: text('created_by_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adCampaigns = pgTable('ad_campaigns', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  advertiserName: text('advertiser_name').notNull(),
  placement: text('placement').notNull().default('business_hub_top'), // 'homepage_partner_strip' | 'business_hub_top' | 'projects_banner' | 'events_banner'
  bannerUrl: text('banner_url').default(''),
  targetUrl: text('target_url').default(''),
  startDate: text('start_date').notNull().default(''),
  endDate: text('end_date').notNull().default(''),
  budgetInr: integer('budget_inr').notNull().default(0),
  status: text('status').notNull().default('scheduled'), // 'scheduled' | 'active' | 'paused' | 'ended'
  impressions: integer('impressions').notNull().default(0),
  clicks: integer('clicks').notNull().default(0),
  createdByUid: text('created_by_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessTransactions = pgTable('business_transactions', {
  id: serial('id').primaryKey(),
  category: text('category').notNull(), // 'sponsorship' | 'job_partnership' | 'college_partnership' | 'advertising'
  entityId: integer('entity_id').notNull().default(0),
  entityName: text('entity_name').notNull(),
  description: text('description').default(''),
  amountInr: integer('amount_inr').notNull().default(0),
  paymentStatus: text('payment_status').notNull().default('pending'), // 'pending' | 'verified' | 'rejected'
  paymentReference: text('payment_reference').default(''),
  paidDate: text('paid_date').default(''),
  recordedByUid: text('recorded_by_uid').notNull(),
  verifiedByUid: text('verified_by_uid').default(''),
  verifiedAt: timestamp('verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ---- Six-Module Student Innovation Platform (Indexed for 100,000+ Students) ----

export const studentProjects = pgTable(
  'student_projects',
  {
    id: serial('id').primaryKey(),
    projectCode: text('project_code').notNull().unique(),
    ownerUid: text('owner_uid').notNull(),
    ownerName: text('owner_name').notNull().default('Student Innovator'),
    collegeId: integer('college_id'),
    collegeName: text('college_name').default(''),
    title: text('title').notNull(),
    summary: text('summary').notNull().default(''),
    problemStatement: text('problem_statement').default(''),
    solutionOverview: text('solution_overview').default(''),
    category: text('category').notNull().default('AI & ML'),
    techStackJson: text('tech_stack_json').default('[]'),
    repositoryUrl: text('repository_url').default(''),
    demoUrl: text('demo_url').default(''),
    mediaUrlsJson: text('media_urls_json').default('[]'),
    status: text('status').notNull().default('draft'), // 'draft' | 'submitted' | 'under_review' | 'approved' | 'featured' | 'revision_requested' | 'rejected'
    mentorUid: text('mentor_uid').default(''),
    mentorName: text('mentor_name').default(''),
    mentorFeedback: text('mentor_feedback').default(''),
    reviewScore: integer('review_score').notNull().default(0),
    likesCount: integer('likes_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    ownerUidIdx: index('student_projects_owner_uid_idx').on(table.ownerUid),
    collegeIdIdx: index('student_projects_college_id_idx').on(table.collegeId),
    statusIdx: index('student_projects_status_idx').on(table.status),
    categoryIdx: index('student_projects_category_idx').on(table.category),
    createdAtIdx: index('student_projects_created_at_idx').on(table.createdAt),
  })
);

export const projectMentorReviews = pgTable(
  'project_mentor_reviews',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id').notNull(),
    mentorUid: text('mentor_uid').notNull(),
    mentorName: text('mentor_name').notNull(),
    innovationScore: integer('innovation_score').notNull().default(0), // 0-10
    feasibilityScore: integer('feasibility_score').notNull().default(0), // 0-10
    designScore: integer('design_score').notNull().default(0), // 0-10
    totalScore: integer('total_score').notNull().default(0), // 0-30
    feedback: text('feedback').notNull().default(''),
    recommendation: text('recommendation').notNull().default('under_review'), // 'approved' | 'featured' | 'revision_requested' | 'rejected'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    projectIdIdx: index('project_mentor_reviews_project_id_idx').on(table.projectId),
    mentorUidIdx: index('project_mentor_reviews_mentor_uid_idx').on(table.mentorUid),
  })
);

export const studentTeams = pgTable(
  'student_teams',
  {
    id: serial('id').primaryKey(),
    teamCode: text('team_code').notNull().unique(),
    name: text('name').notNull(),
    projectId: integer('project_id'),
    collegeId: integer('college_id'),
    collegeName: text('college_name').default(''),
    creatorUid: text('creator_uid').notNull(),
    creatorName: text('creator_name').notNull().default('Team Lead'),
    description: text('description').notNull().default(''),
    domain: text('domain').notNull().default('AI & ML'),
    maxMembers: integer('max_members').notNull().default(5),
    lookingForSkillsJson: text('looking_for_skills_json').default('[]'),
    status: text('status').notNull().default('open'), // 'open' | 'full' | 'archived'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    creatorUidIdx: index('student_teams_creator_uid_idx').on(table.creatorUid),
    collegeIdIdx: index('student_teams_college_id_idx').on(table.collegeId),
    statusIdx: index('student_teams_status_idx').on(table.status),
    domainIdx: index('student_teams_domain_idx').on(table.domain),
  })
);

export const teamMembers = pgTable(
  'team_members',
  {
    id: serial('id').primaryKey(),
    teamId: integer('team_id').notNull(),
    userUid: text('user_uid').notNull(),
    userName: text('user_name').notNull().default('Member'),
    userBranch: text('user_branch').default(''),
    roleInTeam: text('role_in_team').notNull().default('Contributor'),
    status: text('status').notNull().default('requested'), // 'requested' | 'invited' | 'accepted' | 'rejected' | 'left'
    message: text('message').default(''),
    joinedAt: timestamp('joined_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    teamUserUnique: uniqueIndex('team_members_team_user_uidx').on(table.teamId, table.userUid),
    userUidIdx: index('team_members_user_uid_idx').on(table.userUid),
    statusIdx: index('team_members_status_idx').on(table.status),
  })
);

export const teamMessages = pgTable(
  'team_messages',
  {
    id: serial('id').primaryKey(),
    teamId: integer('team_id').notNull(),
    authorUid: text('author_uid').notNull(),
    authorName: text('author_name').notNull(),
    body: text('body').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    teamCreatedIdx: index('team_messages_team_created_idx').on(table.teamId, table.createdAt),
  })
);

export const digitalBadges = pgTable(
  'digital_badges',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    category: text('category').notNull().default('Innovation'),
    iconKey: text('icon_key').notNull().default('award'),
    colorHex: text('color_hex').notNull().default('#FF9933'),
    xpBonus: integer('xp_bonus').notNull().default(100),
    criteriaText: text('criteria_text').default(''),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    categoryIdx: index('digital_badges_category_idx').on(table.category),
  })
);

export const userBadges = pgTable(
  'user_badges',
  {
    id: serial('id').primaryKey(),
    badgeId: integer('badge_id').notNull(),
    userUid: text('user_uid').notNull(),
    awardedByUid: text('awarded_by_uid').notNull(),
    awardedByName: text('awarded_by_name').default('NAVARAS Admin'),
    reason: text('reason').default(''),
    evidenceUrl: text('evidence_url').default(''),
    awardedAt: timestamp('awarded_at').defaultNow().notNull(),
  },
  (table) => ({
    userBadgeUnique: uniqueIndex('user_badges_user_badge_uidx').on(table.userUid, table.badgeId),
    userUidIdx: index('user_badges_user_uid_idx').on(table.userUid),
  })
);

export const verifiedCertificates = pgTable(
  'verified_certificates',
  {
    id: serial('id').primaryKey(),
    certCode: text('cert_code').notNull().unique(),
    userUid: text('user_uid').notNull(),
    recipientName: text('recipient_name').notNull(),
    collegeId: integer('college_id'),
    collegeName: text('college_name').default(''),
    title: text('title').notNull(),
    category: text('category').notNull().default('Innovation'),
    rankTitle: text('rank_title').default('Verified Achiever'),
    issuedByUid: text('issued_by_uid').notNull(),
    issuedByName: text('issued_by_name').notNull().default('NAVARAS Board'),
    periodLabel: text('period_label').default('2025–26'),
    scorePoints: integer('score_points').notNull().default(0),
    status: text('status').notNull().default('issued'), // 'issued' | 'revoked'
    verificationHash: text('verification_hash').notNull(),
    issuedAt: timestamp('issued_at').defaultNow().notNull(),
    revokedAt: timestamp('revoked_at'),
  },
  (table) => ({
    userUidIdx: index('verified_certificates_user_uid_idx').on(table.userUid),
    collegeIdIdx: index('verified_certificates_college_id_idx').on(table.collegeId),
    statusIdx: index('verified_certificates_status_idx').on(table.status),
  })
);


