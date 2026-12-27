import type {User} from 'firebase/auth';
import type {UserProfile} from '../types/echo';

export const TRIAL_DAYS = 7;
export const TRIAL_DURATION_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;

export interface TrialAccessState {
  isSubscribed: boolean;
  isTrialActive: boolean;
  isExpired: boolean;
  trialStartDate: Date;
  trialEndDate: Date;
  daysRemaining: number;
  hoursRemaining: number;
  formattedEndDate: string;
  paypalSubscriptionId?: string;
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object') {
    const maybe = value as {toDate?: () => Date; seconds?: number};
    if (typeof maybe.toDate === 'function') {
      const d = maybe.toDate();
      return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
    }
    if (typeof maybe.seconds === 'number') {
      const d = new Date(maybe.seconds * 1000);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }
  return null;
}

export function formatSpanishDate(date: Date): string {
  try {
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function computeTrialAccessState(
  firebaseUser: User,
  profile: UserProfile | null
): TrialAccessState {
  const isSubscribed = profile?.subscriptionStatus === 'active';

  // Prefer immutable Firestore server createdAt; fall back to Firebase Auth server creationTime.
  const authCreatedAt = toDate(firebaseUser.metadata?.creationTime) || new Date();
  const profileCreatedAt = toDate(profile?.createdAt);
  const trialStartDate = profileCreatedAt || authCreatedAt;

  // Authoritative 7-day deadline always anchored to server createdAt.
  const trialEndDate = new Date(trialStartDate.getTime() + TRIAL_DURATION_MS);

  const nowMs = Date.now();
  const remainingMs = Math.max(0, trialEndDate.getTime() - nowMs);
  const daysRemaining = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
  const hoursRemaining = Math.ceil(remainingMs / (60 * 60 * 1000));

  const isExpired = !isSubscribed && remainingMs <= 0;
  const isTrialActive = !isSubscribed && remainingMs > 0;

  return {
    isSubscribed,
    isTrialActive,
    isExpired,
    trialStartDate,
    trialEndDate,
    daysRemaining,
    hoursRemaining,
    formattedEndDate: formatSpanishDate(trialEndDate),
    paypalSubscriptionId: profile?.paypalSubscriptionId,
  };
}
