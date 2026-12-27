import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_SITE_STATS,
  getInitials,
  SAMPLE_TEAM,
  SAMPLE_TESTIMONIALS,
} from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';
import { clampStr, sanitizeProjectImageUrl } from './validation';
import type {
  Announcement,
  CmsSectionConfig,
  CommunityGroup,
  ConnectionRequest,
  ContactMessage,
  DiscussionPost,
  DiscussionReply,
  EventItem,
  HiringPayoutStatus,
  HiringRoleRequest,
  HiringRoleStatus,
  HiringRoleType,
  NotificationItem,
  ProjectComment,
  ProjectCommentReply,
  ProjectItem,
  ProjectRating,
  RegistrationItem,
  SiteStats,
  TeamMember,
  Testimonial,
  UserProfile,
} from '../types';

function mapDocs<T extends { id: string }>(snap: { docs: Array<{ id: string; data: () => Record<string, unknown> }> }): T[] {
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
}

// ---- Site Settings & Editable Stats ----
export async function fetchSiteStats(): Promise<SiteStats> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'main'));
    if (snap.exists()) {
      const d = snap.data();
      return {
        totalMembers: typeof d.totalMembers === 'number' ? d.totalMembers : DEFAULT_SITE_STATS.totalMembers,
        innovativeProjects: typeof d.innovativeProjects === 'number' ? d.innovativeProjects : DEFAULT_SITE_STATS.innovativeProjects,
        eventsOrganized: typeof d.eventsOrganized === 'number' ? d.eventsOrganized : DEFAULT_SITE_STATS.eventsOrganized,
        studentCollaborations: typeof d.studentCollaborations === 'number' ? d.studentCollaborations : DEFAULT_SITE_STATS.studentCollaborations,
        officialEmail: typeof d.officialEmail === 'string' ? d.officialEmail : DEFAULT_SITE_STATS.officialEmail,
        campusAddress: typeof d.campusAddress === 'string' ? d.campusAddress : DEFAULT_SITE_STATS.campusAddress,
        tagline: typeof d.tagline === 'string' ? d.tagline : 'Where Ideas Connect, Innovation Begins.',
        footerDescription: typeof d.footerDescription === 'string' ? d.footerDescription : '',
        introVideoUrl: typeof d.introVideoUrl === 'string' ? d.introVideoUrl : '',
        githubUrl: typeof d.githubUrl === 'string' ? d.githubUrl : '',
        xUrl: typeof d.xUrl === 'string' ? d.xUrl : '',
        discordUrl: typeof d.discordUrl === 'string' ? d.discordUrl : '',
        linkedinUrl: typeof d.linkedinUrl === 'string' ? d.linkedinUrl : '',
        instagramUrl: typeof d.instagramUrl === 'string' ? d.instagramUrl : '',
        youtubeUrl: typeof d.youtubeUrl === 'string' ? d.youtubeUrl : '',
        seeded: Boolean(d.seeded),
      };
    }
    return DEFAULT_SITE_STATS;
  } catch (error) {
    console.warn('Using default stats:', error);
    return DEFAULT_SITE_STATS;
  }
}

function clampSiteInt(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.min(1000000, Math.max(0, Math.floor(n)));
}

export async function saveSiteStats(stats: SiteStats, adminUid: string): Promise<void> {
  const path = 'site_settings/main';
  try {
    await setDoc(doc(db, 'site_settings', 'main'), {
      totalMembers: clampSiteInt(stats.totalMembers),
      innovativeProjects: clampSiteInt(stats.innovativeProjects),
      eventsOrganized: clampSiteInt(stats.eventsOrganized),
      studentCollaborations: clampSiteInt(stats.studentCollaborations),
      officialEmail: clampStr(stats.officialEmail || '', 200),
      campusAddress: clampStr(stats.campusAddress || '', 300),
      tagline: clampStr(stats.tagline || 'Where Ideas Connect, Innovation Begins.', 160),
      footerDescription: clampStr(stats.footerDescription || '', 360),
      introVideoUrl: clampStr(stats.introVideoUrl || '', 300),
      githubUrl: clampStr(stats.githubUrl || '', 300),
      xUrl: clampStr(stats.xUrl || '', 300),
      discordUrl: clampStr(stats.discordUrl || '', 300),
      linkedinUrl: clampStr(stats.linkedinUrl || '', 300),
      instagramUrl: clampStr(stats.instagramUrl || '', 300),
      youtubeUrl: clampStr(stats.youtubeUrl || '', 300),
      seeded: Boolean(stats.seeded),
      updatedAt: serverTimestamp(),
      updatedBy: clampStr(adminUid, 128),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Events ----
export function sortEventsByDisplayOrder(items: EventItem[]): EventItem[] {
  return [...items].sort((a, b) => {
    const orderA = typeof a.displayOrder === 'number' ? a.displayOrder : 9999;
    const orderB = typeof b.displayOrder === 'number' ? b.displayOrder : 9999;
    if (orderA !== orderB) return orderA - orderB;
    return toMillis(b.createdAt) - toMillis(a.createdAt);
  });
}

/**
 * Fetches published events for authenticated students only.
 * Firestore security rules block unauthenticated reads and Draft events.
 */
export async function fetchEvents(): Promise<{ items: EventItem[]; isSample: boolean }> {
  try {
    const q = query(
      collection(db, 'events'),
      where('published', '==', true),
      where('status', 'in', ['upcoming', 'ongoing', 'past']),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) return { items: [], isSample: false };
    return { items: sortEventsByDisplayOrder(mapDocs<EventItem>(snap)), isSample: false };
  } catch (error) {
    console.warn('Unable to load published events:', error);
    return { items: [], isSample: false };
  }
}

export async function fetchAllEventsForAdmin(): Promise<EventItem[]> {
  const path = 'events';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return sortEventsByDisplayOrder(mapDocs<EventItem>(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createEvent(
  data: Omit<EventItem, 'id' | 'createdAt' | 'updatedAt' | 'registeredCount' | 'createdBy'>,
  uid: string
): Promise<string> {
  const path = 'events';
  try {
    const safeImageUrl = sanitizeProjectImageUrl(data.imageUrl);
    const safeOrder =
      typeof data.displayOrder === 'number' && Number.isFinite(data.displayOrder)
        ? Math.min(10000, Math.max(0, Math.floor(data.displayOrder)))
        : 0;
    const docRef = await addDoc(collection(db, path), {
      title: clampStr(data.title, 160),
      category: data.category,
      status: data.status,
      date: clampStr(data.date, 60),
      time: clampStr(data.time, 60),
      venue: clampStr(data.venue, 160),
      description: clampStr(data.description, 2500),
      bannerKey: clampStr(data.bannerKey || '', 80),
      imageUrl: safeImageUrl,
      displayOrder: safeOrder,
      published: data.published !== undefined ? Boolean(data.published) : false,
      capacity: Math.min(10000, Math.max(1, Math.floor(data.capacity))),
      registeredCount: 0,
      organizer: clampStr(data.organizer || 'NAVARAS Campus Team', 120),
      featured: Boolean(data.featured),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEvent(id: string, data: Partial<EventItem>): Promise<void> {
  const path = `events/${id}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.title !== undefined) payload.title = clampStr(data.title, 160);
    if (data.category !== undefined) payload.category = data.category;
    if (data.status !== undefined) payload.status = data.status;
    if (data.date !== undefined) payload.date = clampStr(data.date, 60);
    if (data.time !== undefined) payload.time = clampStr(data.time, 60);
    if (data.venue !== undefined) payload.venue = clampStr(data.venue, 160);
    if (data.description !== undefined) payload.description = clampStr(data.description, 2500);
    if (data.bannerKey !== undefined) payload.bannerKey = clampStr(data.bannerKey, 80);
    if (data.imageUrl !== undefined) payload.imageUrl = sanitizeProjectImageUrl(data.imageUrl);
    if (data.displayOrder !== undefined && Number.isFinite(data.displayOrder)) {
      payload.displayOrder = Math.min(10000, Math.max(0, Math.floor(data.displayOrder)));
    }
    if (data.published !== undefined) payload.published = Boolean(data.published);
    if (data.capacity !== undefined) {
      payload.capacity = Math.min(10000, Math.max(1, Math.floor(data.capacity)));
    }
    if (data.organizer !== undefined) payload.organizer = clampStr(data.organizer, 120);
    if (data.featured !== undefined) payload.featured = Boolean(data.featured);
    await updateDoc(doc(db, 'events', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderEvents(orderedIds: string[]): Promise<void> {
  const path = 'events';
  try {
    const batch = writeBatch(db);
    orderedIds.slice(0, 100).forEach((id, index) => {
      batch.update(doc(db, 'events', id), {
        displayOrder: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEvent(id: string): Promise<void> {
  const path = `events/${id}`;
  try {
    await deleteDoc(doc(db, 'events', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function registerForEvent(
  event: EventItem,
  uid: string,
  userName: string,
  userDepartment?: string
): Promise<void> {
  const regId = `${event.id}_${uid}`;
  const path = `registrations/${regId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'registrations', regId), {
      eventId: event.id,
      eventTitle: clampStr(event.title, 160),
      userId: uid,
      userName: clampStr(userName, 120),
      userDepartment: clampStr(userDepartment || 'General', 120),
      status: 'confirmed',
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'events', event.id), {
      registeredCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'notifications')), {
      userId: uid,
      title: 'Event Registration Confirmed',
      message: `You are registered for ${clampStr(event.title, 120)} on ${event.date}.`,
      type: 'event',
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cancelEventRegistration(eventId: string, uid: string): Promise<void> {
  const regId = `${eventId}_${uid}`;
  const path = `registrations/${regId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'registrations', regId));
    batch.update(doc(db, 'events', eventId), {
      registeredCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserRegistrations(uid: string): Promise<RegistrationItem[]> {
  const path = 'registrations';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return mapDocs<RegistrationItem>(snap);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRegistrations(): Promise<RegistrationItem[]> {
  const path = 'registrations';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return mapDocs<RegistrationItem>(snap);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---- Projects ----
function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export function sortProjectsByDisplayOrder(items: ProjectItem[]): ProjectItem[] {
  return [...items].sort((a, b) => {
    const orderA = typeof a.displayOrder === 'number' ? a.displayOrder : 9999;
    const orderB = typeof b.displayOrder === 'number' ? b.displayOrder : 9999;
    if (orderA !== orderB) return orderA - orderB;
    return toMillis(b.createdAt) - toMillis(a.createdAt);
  });
}

export async function fetchApprovedProjects(): Promise<{ items: ProjectItem[]; isSample: boolean }> {
  try {
    const q = query(
      collection(db, 'projects'),
      where('status', '==', 'approved'),
      limit(60)
    );
    const snap = await getDocs(q);
    if (snap.empty) return { items: [], isSample: false };
    return { items: sortProjectsByDisplayOrder(mapDocs<ProjectItem>(snap)), isSample: false };
  } catch (error) {
    console.warn('Unable to load approved projects:', error);
    return { items: [], isSample: false };
  }
}

export async function fetchUserProjects(uid: string): Promise<ProjectItem[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return sortProjectsByDisplayOrder(mapDocs<ProjectItem>(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllProjectsForAdmin(): Promise<ProjectItem[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return sortProjectsByDisplayOrder(mapDocs<ProjectItem>(snap));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProject(
  input: {
    title: string;
    shortDescription: string;
    problemStatement: string;
    proposedSolution: string;
    technologies: string[];
    category: string;
    teamMembers: string[];
    leaderName: string;
    githubUrl: string;
    demoUrl: string;
    thumbnailKey?: string;
    imageUrl?: string;
    status?: ProjectItem['status'];
    featured?: boolean;
    displayOrder?: number;
  },
  ownerId: string,
  isAdminUser: boolean
): Promise<string> {
  const path = 'projects';
  try {
    const safeImageUrl = sanitizeProjectImageUrl(input.imageUrl);
    const safeOrder =
      isAdminUser && typeof input.displayOrder === 'number' && Number.isFinite(input.displayOrder)
        ? Math.min(10000, Math.max(0, Math.floor(input.displayOrder)))
        : 0;
    const docRef = await addDoc(collection(db, path), {
      title: clampStr(input.title, 140),
      shortDescription: clampStr(input.shortDescription, 360),
      problemStatement: clampStr(input.problemStatement, 2000),
      proposedSolution: clampStr(input.proposedSolution, 2500),
      technologies: input.technologies.slice(0, 12),
      category: clampStr(input.category, 80),
      teamMembers: input.teamMembers.slice(0, 12),
      leaderName: clampStr(input.leaderName, 100),
      ownerId,
      githubUrl: clampStr(input.githubUrl, 300),
      demoUrl: clampStr(input.demoUrl, 300),
      thumbnailKey: clampStr(input.thumbnailKey || '', 80),
      imageUrl: safeImageUrl,
      displayOrder: safeOrder,
      status: isAdminUser ? input.status || 'approved' : 'pending',
      featured: isAdminUser ? Boolean(input.featured) : false,
      likesCount: 0,
      commentsCount: 0,
      ratingCount: 0,
      innovationSum: 0,
      feasibilitySum: 0,
      designSum: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProject(id: string, data: Partial<ProjectItem>): Promise<void> {
  const path = `projects/${id}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.title !== undefined) payload.title = clampStr(data.title, 140);
    if (data.shortDescription !== undefined) payload.shortDescription = clampStr(data.shortDescription, 360);
    if (data.problemStatement !== undefined) payload.problemStatement = clampStr(data.problemStatement, 2000);
    if (data.proposedSolution !== undefined) payload.proposedSolution = clampStr(data.proposedSolution, 2500);
    if (data.technologies !== undefined) payload.technologies = data.technologies.slice(0, 12);
    if (data.category !== undefined) payload.category = clampStr(data.category, 80);
    if (data.teamMembers !== undefined) payload.teamMembers = data.teamMembers.slice(0, 12);
    if (data.leaderName !== undefined) payload.leaderName = clampStr(data.leaderName, 100);
    if (data.githubUrl !== undefined) payload.githubUrl = clampStr(data.githubUrl, 300);
    if (data.demoUrl !== undefined) payload.demoUrl = clampStr(data.demoUrl, 300);
    if (data.thumbnailKey !== undefined) payload.thumbnailKey = clampStr(data.thumbnailKey, 80);
    if (data.imageUrl !== undefined) payload.imageUrl = sanitizeProjectImageUrl(data.imageUrl);
    if (data.displayOrder !== undefined && Number.isFinite(data.displayOrder)) {
      payload.displayOrder = Math.min(10000, Math.max(0, Math.floor(data.displayOrder)));
    }
    if (data.status !== undefined) payload.status = data.status;
    if (data.featured !== undefined) payload.featured = Boolean(data.featured);
    await updateDoc(doc(db, 'projects', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderProjects(orderedIds: string[]): Promise<void> {
  const path = 'projects';
  try {
    const batch = writeBatch(db);
    orderedIds.slice(0, 100).forEach((id, index) => {
      batch.update(doc(db, 'projects', id), {
        displayOrder: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProject(id: string): Promise<void> {
  const path = `projects/${id}`;
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkProjectLiked(projectId: string, uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'projects', projectId, 'likes', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function toggleProjectLike(projectId: string, uid: string, currentlyLiked: boolean): Promise<boolean> {
  const path = `projects/${projectId}/likes/${uid}`;
  try {
    const batch = writeBatch(db);
    const likeRef = doc(db, 'projects', projectId, 'likes', uid);
    const projectRef = doc(db, 'projects', projectId);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(projectRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
      await batch.commit();
      return false;
    } else {
      batch.set(likeRef, { userId: uid, createdAt: serverTimestamp() });
      batch.update(projectRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
      await batch.commit();
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchProjectComments(projectId: string): Promise<ProjectComment[]> {
  const path = `projects/${projectId}/comments`;
  try {
    const q = query(collection(db, 'projects', projectId, 'comments'), limit(50));
    const snap = await getDocs(q);
    return mapDocs<ProjectComment>(snap);
  } catch (error) {
    console.warn('Could not load comments:', error);
    return [];
  }
}

export async function addProjectComment(
  projectId: string,
  uid: string,
  authorName: string,
  authorDepartment: string,
  text: string
): Promise<void> {
  const path = `projects/${projectId}/comments`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(collection(db, 'projects', projectId, 'comments')), {
      userId: uid,
      authorName: clampStr(authorName, 100),
      authorDepartment: clampStr(authorDepartment || 'Student', 100),
      text: clampStr(text, 1000),
      repliesCount: 0,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'projects', projectId), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteProjectComment(projectId: string, commentId: string): Promise<void> {
  const path = `projects/${projectId}/comments/${commentId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'projects', projectId, 'comments', commentId));
    batch.update(doc(db, 'projects', projectId), {
      commentsCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchProjectCommentReplies(
  projectId: string,
  commentId: string
): Promise<ProjectCommentReply[]> {
  try {
    const q = query(collection(db, 'projects', projectId, 'comments', commentId, 'replies'), limit(50));
    const snap = await getDocs(q);
    return mapDocs<ProjectCommentReply>(snap);
  } catch (error) {
    console.warn('Could not load replies:', error);
    return [];
  }
}

export async function addProjectCommentReply(
  projectId: string,
  commentId: string,
  uid: string,
  authorName: string,
  authorDepartment: string,
  text: string
): Promise<void> {
  const path = `projects/${projectId}/comments/${commentId}/replies`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(collection(db, 'projects', projectId, 'comments', commentId, 'replies')), {
      userId: uid,
      authorName: clampStr(authorName, 100),
      authorDepartment: clampStr(authorDepartment || 'Student', 100),
      text: clampStr(text, 1000),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'projects', projectId, 'comments', commentId), {
      repliesCount: increment(1),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteProjectCommentReply(
  projectId: string,
  commentId: string,
  replyId: string
): Promise<void> {
  const path = `projects/${projectId}/comments/${commentId}/replies/${replyId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'projects', projectId, 'comments', commentId, 'replies', replyId));
    batch.update(doc(db, 'projects', projectId, 'comments', commentId), {
      repliesCount: increment(-1),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserProjectRating(
  projectId: string,
  uid: string
): Promise<ProjectRating | null> {
  try {
    const snap = await getDoc(doc(db, 'projects', projectId, 'ratings', uid));
    return snap.exists() ? (snap.data() as ProjectRating) : null;
  } catch {
    return null;
  }
}

export async function submitProjectRating(
  projectId: string,
  uid: string,
  scores: { innovation: number; feasibility: number; design: number },
  previous: ProjectRating | null,
  currentTotals: { ratingCount: number; innovationSum: number; feasibilitySum: number; designSum: number }
): Promise<{ ratingCount: number; innovationSum: number; feasibilitySum: number; designSum: number }> {
  const path = `projects/${projectId}/ratings/${uid}`;
  const clampScore = (n: number) => Math.min(5, Math.max(1, Math.round(n)));
  const innovation = clampScore(scores.innovation);
  const feasibility = clampScore(scores.feasibility);
  const design = clampScore(scores.design);

  const nextTotals = previous
    ? {
        ratingCount: currentTotals.ratingCount,
        innovationSum: currentTotals.innovationSum - previous.innovation + innovation,
        feasibilitySum: currentTotals.feasibilitySum - previous.feasibility + feasibility,
        designSum: currentTotals.designSum - previous.design + design,
      }
    : {
        ratingCount: currentTotals.ratingCount + 1,
        innovationSum: currentTotals.innovationSum + innovation,
        feasibilitySum: currentTotals.feasibilitySum + feasibility,
        designSum: currentTotals.designSum + design,
      };

  try {
    const batch = writeBatch(db);
    const ratingRef = doc(db, 'projects', projectId, 'ratings', uid);
    if (previous) {
      batch.update(ratingRef, {
        innovation,
        feasibility,
        design,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ratingRef, {
        userId: uid,
        innovation,
        feasibility,
        design,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'projects', projectId), {
      ratingCount: nextTotals.ratingCount,
      innovationSum: nextTotals.innovationSum,
      feasibilitySum: nextTotals.feasibilitySum,
      designSum: nextTotals.designSum,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return nextTotals;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Saved Projects ----
export async function fetchSavedProjectIds(uid: string): Promise<string[]> {
  try {
    const q = query(collection(db, 'saved_projects'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().projectId));
  } catch {
    return [];
  }
}

export async function toggleSavedProject(uid: string, projectId: string, saved: boolean): Promise<boolean> {
  const docId = `${uid}_${projectId}`;
  const path = `saved_projects/${docId}`;
  try {
    if (saved) {
      await deleteDoc(doc(db, 'saved_projects', docId));
      return false;
    } else {
      await setDoc(doc(db, 'saved_projects', docId), {
        userId: uid,
        projectId,
        createdAt: serverTimestamp(),
      });
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Public Members & Connections ----
export async function fetchPublicMembers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), where('isPublic', '==', true), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch {
    return [];
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserRoleByAdmin(uid: string, role: 'student' | 'admin', email?: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      updatedAt: serverTimestamp(),
    });
    if (role === 'admin' && email) {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: clampStr(email, 200),
        grantedAt: serverTimestamp(),
      });
    } else if (role === 'student') {
      await deleteDoc(doc(db, 'admins', uid)).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendConnectionRequest(
  fromUid: string,
  fromName: string,
  toUid: string,
  toName: string,
  message: string
): Promise<void> {
  const docId = `${fromUid}_${toUid}`;
  const path = `connection_requests/${docId}`;
  try {
    await setDoc(doc(db, 'connection_requests', docId), {
      fromUid,
      fromName: clampStr(fromName, 120),
      toUid,
      toName: clampStr(toName, 120),
      message: clampStr(message, 400),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyConnections(uid: string): Promise<ConnectionRequest[]> {
  try {
    const [outSnap, inSnap] = await Promise.all([
      getDocs(query(collection(db, 'connection_requests'), where('fromUid', '==', uid), limit(30))),
      getDocs(query(collection(db, 'connection_requests'), where('toUid', '==', uid), limit(30))),
    ]);
    return [...mapDocs<ConnectionRequest>(outSnap), ...mapDocs<ConnectionRequest>(inSnap)];
  } catch {
    return [];
  }
}

export async function respondConnectionRequest(docId: string, status: 'accepted' | 'declined'): Promise<void> {
  const path = `connection_requests/${docId}`;
  try {
    await updateDoc(doc(db, 'connection_requests', docId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Team ----
export async function fetchTeam(): Promise<{ items: TeamMember[]; isSample: boolean }> {
  try {
    const q = query(collection(db, 'team'), where('order', '>=', 0), limit(80));
    const snap = await getDocs(q);
    if (snap.empty) return { items: SAMPLE_TEAM, isSample: true };
    const list = mapDocs<TeamMember>(snap).sort((a, b) => a.order - b.order);
    return { items: list, isSample: false };
  } catch {
    return { items: SAMPLE_TEAM, isSample: true };
  }
}

export async function createTeamMember(data: Omit<TeamMember, 'id' | 'createdAt'>): Promise<string> {
  const path = 'team';
  try {
    const ref = await addDoc(collection(db, path), {
      name: clampStr(data.name, 120),
      designation: clampStr(data.designation, 120),
      group: data.group,
      department: clampStr(data.department, 120),
      bio: clampStr(data.bio || '', 500),
      linkedin: clampStr(data.linkedin || '', 240),
      github: clampStr(data.github || '', 240),
      initials: getInitials(data.name),
      order: Math.max(0, Math.floor(data.order)),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTeamMember(id: string): Promise<void> {
  const path = `team/${id}`;
  try {
    await deleteDoc(doc(db, 'team', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Announcements ----
export async function fetchAnnouncements(): Promise<{ items: Announcement[]; isSample: boolean }> {
  try {
    const q = query(collection(db, 'announcements'), limit(40));
    const snap = await getDocs(q);
    if (snap.empty) return { items: [], isSample: false };
    const items = mapDocs<Announcement>(snap).sort((a, b) => Number(b.pinned) - Number(a.pinned));
    return { items, isSample: false };
  } catch {
    return { items: [], isSample: false };
  }
}

export async function createAnnouncement(data: {
  title: string;
  content: string;
  category: string;
  authorName: string;
  authorId: string;
  pinned: boolean;
}): Promise<string> {
  const path = 'announcements';
  try {
    const ref = await addDoc(collection(db, path), {
      title: clampStr(data.title, 160),
      content: clampStr(data.content, 2000),
      category: clampStr(data.category, 60),
      authorName: clampStr(data.authorName, 100),
      authorId: data.authorId,
      pinned: Boolean(data.pinned),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Discussions ----
export async function fetchDiscussions(): Promise<{ items: DiscussionPost[]; isSample: boolean }> {
  try {
    const q = query(collection(db, 'discussions'), limit(40));
    const snap = await getDocs(q);
    if (snap.empty) return { items: [], isSample: false };
    return { items: mapDocs<DiscussionPost>(snap), isSample: false };
  } catch {
    return { items: [], isSample: false };
  }
}

export async function createDiscussion(data: {
  title: string;
  body: string;
  topic: string;
  authorId: string;
  authorName: string;
  authorDepartment: string;
}): Promise<string> {
  const path = 'discussions';
  try {
    const ref = await addDoc(collection(db, path), {
      title: clampStr(data.title, 160),
      body: clampStr(data.body, 2000),
      topic: clampStr(data.topic, 60),
      authorId: data.authorId,
      authorName: clampStr(data.authorName, 100),
      authorDepartment: clampStr(data.authorDepartment, 100),
      repliesCount: 0,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchDiscussionReplies(postId: string): Promise<DiscussionReply[]> {
  try {
    const snap = await getDocs(query(collection(db, 'discussions', postId, 'replies'), limit(50)));
    return mapDocs<DiscussionReply>(snap);
  } catch {
    return [];
  }
}

export async function addDiscussionReply(
  postId: string,
  authorId: string,
  authorName: string,
  text: string
): Promise<void> {
  const path = `discussions/${postId}/replies`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(collection(db, 'discussions', postId, 'replies')), {
      authorId,
      authorName: clampStr(authorName, 100),
      text: clampStr(text, 1000),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'discussions', postId), {
      repliesCount: increment(1),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDiscussion(id: string): Promise<void> {
  const path = `discussions/${id}`;
  try {
    await deleteDoc(doc(db, 'discussions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Testimonials ----
export async function fetchTestimonials(): Promise<{ items: Testimonial[]; isSample: boolean }> {
  try {
    const q = query(collection(db, 'testimonials'), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) return { items: SAMPLE_TESTIMONIALS, isSample: true };
    return { items: mapDocs<Testimonial>(snap), isSample: false };
  } catch {
    return { items: SAMPLE_TESTIMONIALS, isSample: true };
  }
}

export async function createTestimonial(data: Omit<Testimonial, 'id' | 'createdAt'>): Promise<string> {
  const path = 'testimonials';
  try {
    const ref = await addDoc(collection(db, path), {
      name: clampStr(data.name, 100),
      department: clampStr(data.department, 120),
      year: clampStr(data.year || '', 40),
      role: clampStr(data.role || 'Member', 100),
      quote: clampStr(data.quote, 600),
      initials: getInitials(data.name),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTestimonial(id: string): Promise<void> {
  const path = `testimonials/${id}`;
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Contact Messages ----
export async function submitContactMessage(data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const path = 'contact_messages';
  try {
    await addDoc(collection(db, path), {
      name: clampStr(data.name, 120),
      email: clampStr(data.email, 200),
      subject: clampStr(data.subject, 180),
      message: clampStr(data.message, 2500),
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  const path = 'contact_messages';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return mapDocs<ContactMessage>(snap);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateContactMessageStatus(id: string, status: 'new' | 'reviewed' | 'resolved'): Promise<void> {
  const path = `contact_messages/${id}`;
  try {
    await updateDoc(doc(db, 'contact_messages', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  const path = `contact_messages/${id}`;
  try {
    await deleteDoc(doc(db, 'contact_messages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Notifications ----
export async function fetchNotifications(uid: string): Promise<NotificationItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'notifications'), where('userId', '==', uid), limit(40)));
    return mapDocs<NotificationItem>(snap);
  } catch {
    return [];
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Community Groups (Admin-managed, signed-in student view) ----
export async function fetchCommunityGroups(includeInactive = false): Promise<CommunityGroup[]> {
  try {
    const q = includeInactive
      ? query(collection(db, 'community_groups'), limit(100))
      : query(collection(db, 'community_groups'), where('active', '==', true), limit(100));
    const snap = await getDocs(q);
    const items = mapDocs<CommunityGroup>(snap);
    return items.sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
  } catch {
    return [];
  }
}

export async function saveCommunityGroup(input: {
  id?: string;
  name: string;
  cadence: string;
  focus: string;
  memberCount: number;
  displayOrder: number;
  active: boolean;
  createdBy: string;
}): Promise<string> {
  const path = input.id ? `community_groups/${input.id}` : 'community_groups';
  const basePayload = {
    name: clampStr(input.name, 120),
    cadence: clampStr(input.cadence || 'Weekly', 80),
    focus: clampStr(input.focus, 400),
    memberCount: Math.max(0, Math.min(100000, Math.floor(Number(input.memberCount) || 0))),
    active: Boolean(input.active),
    displayOrder: Math.max(0, Math.min(10000, Math.floor(Number(input.displayOrder) || 0))),
    updatedAt: serverTimestamp(),
  };
  try {
    if (input.id) {
      await updateDoc(doc(db, 'community_groups', input.id), basePayload);
      return input.id;
    }
    const ref = await addDoc(collection(db, 'community_groups'), {
      ...basePayload,
      createdBy: input.createdBy,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCommunityGroup(id: string): Promise<void> {
  const path = `community_groups/${id}`;
  try {
    await deleteDoc(doc(db, 'community_groups', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Hiring Partner Role Requests & Directory (Admin-moderated) ----
function sanitizeOptionalHttpUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed.slice(0, 300);
  }
  return '';
}

export async function fetchApprovedHiringRoles(): Promise<HiringRoleRequest[]> {
  try {
    const q = query(
      collection(db, 'hiring_role_requests'),
      where('status', '==', 'approved'),
      limit(100)
    );
    const snap = await getDocs(q);
    return mapDocs<HiringRoleRequest>(snap).sort(
      (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || toMillis(b.createdAt) - toMillis(a.createdAt)
    );
  } catch {
    return [];
  }
}

export async function fetchHiringRoleRequestsForUser(uid: string): Promise<HiringRoleRequest[]> {
  if (!uid) return [];
  try {
    const q = query(
      collection(db, 'hiring_role_requests'),
      where('submittedByUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return mapDocs<HiringRoleRequest>(snap).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch {
    return [];
  }
}

export async function fetchHiringRoleRequestsForAdmin(): Promise<HiringRoleRequest[]> {
  const path = 'hiring_role_requests';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return mapDocs<HiringRoleRequest>(snap).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createHiringRoleRequest(
  input: {
    title: string;
    organization: string;
    roleType: HiringRoleType;
    workMode: HiringRoleRequest['workMode'];
    compensationLabel?: string;
    skills?: string[];
    description: string;
    applyUrl?: string;
  },
  submitter: { uid: string; name: string },
  asAdmin?: {
    status: HiringRoleStatus;
    featured: boolean;
    payoutStatus: HiringPayoutStatus;
    adminNote?: string;
  }
): Promise<string> {
  const path = 'hiring_role_requests';
  const cleanComp = clampStr(input.compensationLabel || '', 80);
  const cleanUrl = sanitizeOptionalHttpUrl(input.applyUrl);
  const cleanSkills = (input.skills || []).map((s) => clampStr(s, 40)).filter(Boolean).slice(0, 12);
  const cleanNote = clampStr(asAdmin?.adminNote || '', 400);
  try {
    const ref = await addDoc(collection(db, path), {
      title: clampStr(input.title, 140),
      organization: clampStr(input.organization, 120),
      roleType: input.roleType,
      workMode: input.workMode,
      ...(cleanComp ? { compensationLabel: cleanComp } : {}),
      payoutStatus: asAdmin ? asAdmin.payoutStatus : 'unverified',
      ...(cleanSkills.length > 0 ? { skills: cleanSkills } : {}),
      description: clampStr(input.description, 2000),
      ...(cleanUrl ? { applyUrl: cleanUrl } : {}),
      submittedByUid: submitter.uid,
      submittedByName: clampStr(submitter.name || 'Partner', 100),
      status: asAdmin ? asAdmin.status : 'pending',
      featured: asAdmin ? Boolean(asAdmin.featured) : false,
      ...(cleanNote ? { adminNote: cleanNote } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHiringRoleRequestByOwner(
  id: string,
  input: {
    title: string;
    organization: string;
    roleType: HiringRoleType;
    workMode: HiringRoleRequest['workMode'];
    compensationLabel?: string;
    skills?: string[];
    description: string;
    applyUrl?: string;
  }
): Promise<void> {
  const path = `hiring_role_requests/${id}`;
  const cleanComp = clampStr(input.compensationLabel || '', 80);
  const cleanUrl = sanitizeOptionalHttpUrl(input.applyUrl);
  const cleanSkills = (input.skills || []).map((s) => clampStr(s, 40)).filter(Boolean).slice(0, 12);
  try {
    await updateDoc(doc(db, 'hiring_role_requests', id), {
      title: clampStr(input.title, 140),
      organization: clampStr(input.organization, 120),
      roleType: input.roleType,
      workMode: input.workMode,
      compensationLabel: cleanComp || deleteField(),
      skills: cleanSkills.length > 0 ? cleanSkills : deleteField(),
      description: clampStr(input.description, 2000),
      applyUrl: cleanUrl || deleteField(),
      status: 'pending',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function moderateHiringRoleRequestAdmin(
  id: string,
  patch: {
    title?: string;
    organization?: string;
    roleType?: HiringRoleType;
    workMode?: HiringRoleRequest['workMode'];
    compensationLabel?: string;
    payoutStatus?: HiringPayoutStatus;
    skills?: string[];
    description?: string;
    applyUrl?: string;
    status?: HiringRoleStatus;
    featured?: boolean;
    adminNote?: string;
  }
): Promise<void> {
  const path = `hiring_role_requests/${id}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.title !== undefined) payload.title = clampStr(patch.title, 140);
    if (patch.organization !== undefined) payload.organization = clampStr(patch.organization, 120);
    if (patch.roleType !== undefined) payload.roleType = patch.roleType;
    if (patch.workMode !== undefined) payload.workMode = patch.workMode;
    if (patch.compensationLabel !== undefined) {
      const cleanComp = clampStr(patch.compensationLabel, 80);
      payload.compensationLabel = cleanComp || deleteField();
    }
    if (patch.payoutStatus !== undefined) payload.payoutStatus = patch.payoutStatus;
    if (patch.skills !== undefined) {
      const cleanSkills = patch.skills.map((s) => clampStr(s, 40)).filter(Boolean).slice(0, 12);
      payload.skills = cleanSkills.length > 0 ? cleanSkills : deleteField();
    }
    if (patch.description !== undefined) payload.description = clampStr(patch.description, 2000);
    if (patch.applyUrl !== undefined) {
      const cleanUrl = sanitizeOptionalHttpUrl(patch.applyUrl);
      payload.applyUrl = cleanUrl || deleteField();
    }
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.featured !== undefined) payload.featured = Boolean(patch.featured);
    if (patch.adminNote !== undefined) {
      const cleanNote = clampStr(patch.adminNote, 400);
      payload.adminNote = cleanNote || deleteField();
    }
    await updateDoc(doc(db, 'hiring_role_requests', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHiringRoleRequest(id: string): Promise<void> {
  const path = `hiring_role_requests/${id}`;
  try {
    await deleteDoc(doc(db, 'hiring_role_requests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- One-Click Admin Seed (<= 10 core items per batch, guarded by sentinel) ----
export async function seedSampleDatabase(adminUid: string, _adminName: string): Promise<void> {
  const path = 'site_settings/main';
  try {
    const teamCandidates = SAMPLE_TEAM.slice(0, 6);
    const testimonialCandidates = SAMPLE_TESTIMONIALS;

    const [teamSnaps, testimonialSnaps, currentStats] = await Promise.all([
      Promise.all(teamCandidates.map((tm) => getDoc(doc(db, 'team', tm.id)))),
      Promise.all(testimonialCandidates.map((ts) => getDoc(doc(db, 'testimonials', ts.id)))),
      fetchSiteStats(),
    ]);

    const batch = writeBatch(db);

    teamCandidates.forEach((tm, idx) => {
      if (teamSnaps[idx]?.exists()) return;
      batch.set(doc(db, 'team', tm.id), {
        name: clampStr(tm.name, 120),
        designation: clampStr(tm.designation, 120),
        group: tm.group,
        department: clampStr(tm.department, 120),
        bio: clampStr(tm.bio || '', 500),
        linkedin: clampStr(tm.linkedin || '', 240),
        github: clampStr(tm.github || '', 240),
        initials: clampStr(tm.initials || getInitials(tm.name), 4),
        order: clampSiteInt(tm.order),
        createdAt: serverTimestamp(),
      });
    });

    testimonialCandidates.forEach((ts, idx) => {
      if (testimonialSnaps[idx]?.exists()) return;
      batch.set(doc(db, 'testimonials', ts.id), {
        name: clampStr(ts.name, 100),
        department: clampStr(ts.department, 120),
        year: clampStr(ts.year || '', 40),
        role: clampStr(ts.role || 'Member', 100),
        quote: clampStr(ts.quote, 600),
        initials: clampStr(ts.initials || getInitials(ts.name), 4),
        createdAt: serverTimestamp(),
      });
    });

    batch.set(doc(db, 'site_settings', 'main'), {
      totalMembers: clampSiteInt(currentStats.totalMembers),
      innovativeProjects: clampSiteInt(currentStats.innovativeProjects),
      eventsOrganized: clampSiteInt(currentStats.eventsOrganized),
      studentCollaborations: clampSiteInt(currentStats.studentCollaborations),
      officialEmail: clampStr(currentStats.officialEmail || DEFAULT_SITE_STATS.officialEmail, 200),
      campusAddress: clampStr(currentStats.campusAddress || '', 300),
      tagline: clampStr(currentStats.tagline || 'Where Ideas Connect, Innovation Begins.', 160),
      footerDescription: clampStr(currentStats.footerDescription || '', 360),
      introVideoUrl: clampStr(currentStats.introVideoUrl || '', 300),
      githubUrl: clampStr(currentStats.githubUrl || '', 300),
      xUrl: clampStr(currentStats.xUrl || '', 300),
      discordUrl: clampStr(currentStats.discordUrl || '', 300),
      linkedinUrl: clampStr(currentStats.linkedinUrl || DEFAULT_SITE_STATS.linkedinUrl || '', 300),
      instagramUrl: clampStr(currentStats.instagramUrl || '', 300),
      youtubeUrl: clampStr(currentStats.youtubeUrl || '', 300),
      seeded: true,
      updatedAt: serverTimestamp(),
      updatedBy: clampStr(adminUid, 128),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- CMS Sections (Admin-Managed Content & Visibility Gates) ----
export function sanitizeSectionKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

/**
 * Fetches only visible, non-removed CMS sections for signed-in students.
 * Firestore security rules block unauthenticated reads and hidden/removed docs.
 */
export async function fetchVisibleCmsSectionsForStudent(): Promise<Record<string, CmsSectionConfig>> {
  const path = 'cms_sections';
  try {
    const q = query(
      collection(db, 'cms_sections'),
      where('isVisible', '==', true),
      where('isRemoved', '==', false)
    );
    const snap = await getDocs(q);
    const map: Record<string, CmsSectionConfig> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      // Strip internal admin/CMS metadata fields before returning to student view.
      map[d.id] = {
        sectionKey: d.id,
        isVisible: Boolean(data.isVisible),
        isRemoved: Boolean(data.isRemoved),
        eyebrowText: typeof data.eyebrowText === 'string' ? data.eyebrowText : '',
        headingText: typeof data.headingText === 'string' ? data.headingText : '',
        descriptionText: typeof data.descriptionText === 'string' ? data.descriptionText : '',
        primaryCtaLabel: typeof data.primaryCtaLabel === 'string' ? data.primaryCtaLabel : '',
        secondaryCtaLabel: typeof data.secondaryCtaLabel === 'string' ? data.secondaryCtaLabel : '',
        requireStudentLogin: Boolean(data.requireStudentLogin),
      };
    });
    return map;
  } catch (error) {
    console.warn('Unable to load visible CMS sections:', error);
    return {};
  }
}

export async function fetchAllCmsSectionsForAdmin(): Promise<CmsSectionConfig[]> {
  const path = 'cms_sections';
  try {
    const snap = await getDocs(collection(db, 'cms_sections'));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          sectionKey: typeof data.sectionKey === 'string' ? data.sectionKey : d.id,
          isVisible: Boolean(data.isVisible),
          isRemoved: Boolean(data.isRemoved),
          eyebrowText: typeof data.eyebrowText === 'string' ? data.eyebrowText : '',
          headingText: typeof data.headingText === 'string' ? data.headingText : '',
          descriptionText: typeof data.descriptionText === 'string' ? data.descriptionText : '',
          primaryCtaLabel: typeof data.primaryCtaLabel === 'string' ? data.primaryCtaLabel : '',
          secondaryCtaLabel: typeof data.secondaryCtaLabel === 'string' ? data.secondaryCtaLabel : '',
          requireStudentLogin: Boolean(data.requireStudentLogin),
          updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
          updatedAt: data.updatedAt,
        } satisfies CmsSectionConfig;
      })
      .sort((a, b) => a.sectionKey.localeCompare(b.sectionKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function upsertCmsSection(
  section: Omit<CmsSectionConfig, 'updatedAt' | 'updatedBy'>,
  adminUid: string
): Promise<void> {
  const key = sanitizeSectionKey(section.sectionKey);
  if (key.length < 2) {
    throw new Error('Section key must be at least 2 characters (letters, numbers, _, -).');
  }
  const path = `cms_sections/${key}`;
  try {
    await setDoc(doc(db, 'cms_sections', key), {
      sectionKey: key,
      isVisible: Boolean(section.isVisible),
      isRemoved: Boolean(section.isRemoved),
      eyebrowText: clampStr(section.eyebrowText || '', 120),
      headingText: clampStr(section.headingText || '', 200),
      descriptionText: clampStr(section.descriptionText || '', 1200),
      primaryCtaLabel: clampStr(section.primaryCtaLabel || '', 80),
      secondaryCtaLabel: clampStr(section.secondaryCtaLabel || '', 80),
      requireStudentLogin: Boolean(section.requireStudentLogin),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function setCmsSectionVisibility(
  sectionKey: string,
  isVisible: boolean,
  adminUid: string
): Promise<void> {
  const key = sanitizeSectionKey(sectionKey);
  const path = `cms_sections/${key}`;
  try {
    await updateDoc(doc(db, 'cms_sections', key), {
      isVisible: Boolean(isVisible),
      isRemoved: false,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function softRemoveCmsSection(
  sectionKey: string,
  adminUid: string
): Promise<void> {
  const key = sanitizeSectionKey(sectionKey);
  const path = `cms_sections/${key}`;
  try {
    await updateDoc(doc(db, 'cms_sections', key), {
      isVisible: false,
      isRemoved: true,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCmsSectionPermanently(sectionKey: string): Promise<void> {
  const key = sanitizeSectionKey(sectionKey);
  const path = `cms_sections/${key}`;
  try {
    await deleteDoc(doc(db, 'cms_sections', key));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
