import type {
  ReadingTasteProfile,
  RecommendationSession,
  UserProfile,
  WishlistItem,
} from '../types.ts';

const KEYS = {
  wishlist: 'book_balance_wishlist_v1',
  history: 'book_balance_history_v1',
  profile: 'book_balance_profile_v1',
  draft: 'book_balance_draft_prefs_v1',
} as const;

const DEFAULT_PROFILE: UserProfile = {
  isLoggedIn: false,
  name: '게스트 독서가',
  email: '',
  bio: '나만의 독서 균형을 찾아가는 중입니다.',
  storageMode: 'local',
};

const DEFAULT_PREFERENCES: ReadingTasteProfile = {
  genres: [],
  keywords: [],
  ageGroup: '선택 안 함',
  mbti: '',
  bloodType: '',
  purpose: '',
  mood: '',
  skippedPersonalInfo: false,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadWishlist(): WishlistItem[] {
  return safeRead<WishlistItem[]>(KEYS.wishlist, []);
}

export function saveWishlist(items: WishlistItem[]): void {
  safeWrite(KEYS.wishlist, items);
}

export function loadHistory(): RecommendationSession[] {
  return safeRead<RecommendationSession[]>(KEYS.history, []);
}

export function saveHistory(sessions: RecommendationSession[]): void {
  safeWrite(KEYS.history, sessions);
}

export function loadUserProfile(): UserProfile {
  return safeRead<UserProfile>(KEYS.profile, DEFAULT_PROFILE);
}

export function saveUserProfile(profile: UserProfile): void {
  safeWrite(KEYS.profile, profile);
}

export function loadDraftPreferences(): ReadingTasteProfile {
  return safeRead<ReadingTasteProfile>(KEYS.draft, DEFAULT_PREFERENCES);
}

export function saveDraftPreferences(prefs: ReadingTasteProfile): void {
  safeWrite(KEYS.draft, prefs);
}

export function clearPersonalPreferencesData(): ReadingTasteProfile {
  const current = loadDraftPreferences();
  const cleared: ReadingTasteProfile = {
    ...current,
    ageGroup: '선택 안 함',
    mbti: '',
    bloodType: '',
    purpose: '',
    mood: '',
    skippedPersonalInfo: true,
  };
  saveDraftPreferences(cleared);
  return cleared;
}

export function clearAllUserData(): void {
  try {
    window.localStorage.removeItem(KEYS.wishlist);
    window.localStorage.removeItem(KEYS.history);
    window.localStorage.removeItem(KEYS.profile);
    window.localStorage.removeItem(KEYS.draft);
  } catch {
    // ignore
  }
}
