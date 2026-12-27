export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 200;
}

export function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function parseCsvList(input: string, maxItems: number): string[] {
  return input
    .split(',')
    .map((item) => item.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function formatFriendlyAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Please allow popups for this site.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is currently unavailable. Please continue with Google instead.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export function isPermissionError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('insufficient permissions') || msg.toLowerCase().includes('permission-denied');
}

export function formatTimestamp(value: unknown): string {
  if (!value) return 'Recently';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    const d = (value as { toDate: () => Date }).toDate();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  if (typeof value === 'string') return value;
  return 'Recently';
}

export const MAX_PROJECT_IMAGE_URL_LEN = 45000;

export function sanitizeProjectImageUrl(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  if (val.length > MAX_PROJECT_IMAGE_URL_LEN) {
    throw new Error('Image data exceeds the allowed size limit. Please upload a smaller image or use an HTTPS URL.');
  }
  if (/^https:\/\/\S+$/i.test(val)) return val;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) return val;
  throw new Error('Project image must be a valid https:// URL or an uploaded PNG, JPG, or WebP image.');
}

