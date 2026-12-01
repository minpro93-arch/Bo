import { deleteUser, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  BookItem,
  ReadingTasteProfile,
  RecommendationSession,
  RecommendedBook,
  WishlistItem,
} from '../types.ts';

export function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || `doc_${Date.now()}`;
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const trimmed = typeof val === 'string' ? val.trim() : '';
  const s = trimmed.length > 0 ? trimmed : fallback;
  return s.slice(0, maxLen);
}

function clampStringArray(arr: unknown, maxItems = 10, maxItemLen = 60): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => clampString(item, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function timestampToIso(ts: any): string {
  if (!ts) return new Date().toISOString();
  if (typeof ts.toDate === 'function') {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

export function formatFirestoreErrorMessage(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.includes('permission-denied') || parsed.error.includes('Missing or insufficient permissions')) {
        return `${fallback} (이메일 인증 및 계정 권한을 확인해 주세요.)`;
      }
      return `${fallback} (${parsed.error})`;
    }
  } catch {
    // non-JSON error
  }
  return raw ? `${fallback} (${raw})` : fallback;
}

export interface CloudUserDoc {
  displayName: string;
  email: string;
  profileImage: string;
  createdAt?: string;
  updatedAt?: string;
}

export async function ensureUserDocument(user: User): Promise<CloudUserDoc> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        displayName: String(data.displayName || user.displayName || '독서가'),
        email: String(data.email || user.email || ''),
        profileImage: String(data.profileImage || user.photoURL || ''),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    }

    const displayName = clampString(
      user.displayName || user.email?.split('@')[0] || '독서가',
      60,
      '독서가'
    );
    const email = clampString(user.email || 'unknown@user.local', 160, 'unknown@user.local');
    const profileImage = clampString(user.photoURL || '', 500, '');

    await setDoc(ref, {
      displayName,
      email,
      profileImage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      displayName,
      email,
      profileImage,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserDocument(
  uid: string,
  fields: { displayName: string; email: string; profileImage: string }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      displayName: clampString(fields.displayName, 60, '독서가'),
      email: clampString(fields.email, 160, 'unknown@user.local'),
      profileImage: clampString(fields.profileImage, 500, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveUserPreferences(
  uid: string,
  prefs: ReadingTasteProfile
): Promise<void> {
  const path = `users/${uid}/preferences/current`;
  const ref = doc(db, 'users', uid, 'preferences', 'current');
  const payload = {
    selectedGenres: clampStringArray(prefs.genres, 10, 40),
    selectedKeywords: clampStringArray(prefs.keywords, 10, 40),
    ageRange: clampString(prefs.ageGroup || '선택 안 함', 40, '선택 안 함'),
    mbti: clampString(prefs.mbti || '', 10, ''),
    bloodType: clampString(prefs.bloodType || '', 10, ''),
    readingPurpose: clampString(prefs.purpose || '', 150, ''),
    readingMood: clampString(prefs.mood || '', 150, ''),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserPreferences(uid: string): Promise<ReadingTasteProfile | null> {
  const path = `users/${uid}/preferences/current`;
  const ref = doc(db, 'users', uid, 'preferences', 'current');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      genres: clampStringArray(data.selectedGenres, 10),
      keywords: clampStringArray(data.selectedKeywords, 10),
      ageGroup: String(data.ageRange || '선택 안 함'),
      mbti: String(data.mbti || ''),
      bloodType: String(data.bloodType || ''),
      purpose: String(data.readingPurpose || ''),
      mood: String(data.readingMood || ''),
      skippedPersonalInfo: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveFavoriteBook(uid: string, book: BookItem): Promise<void> {
  const favId = sanitizeDocId(book.id);
  const path = `users/${uid}/favorites/${favId}`;
  const ref = doc(db, 'users', uid, 'favorites', favId);
  try {
    await setDoc(ref, {
      itemId: favId,
      title: clampString(book.title, 200, '제목 없음'),
      author: clampString(book.author, 120, '저자 미상'),
      publisher: clampString(book.publisher, 120, '출판사 미상'),
      coverImage: clampString(book.coverUrl || '', 500, ''),
      productUrl: clampString(book.yes24Url || 'https://www.yes24.com', 500, 'https://www.yes24.com'),
      price: Number.isFinite(book.price) && book.price >= 0 ? book.price : 0,
      rating:
        Number.isFinite(book.rating) && book.rating >= 0 && book.rating <= 10
          ? book.rating
          : 0,
      genres: clampStringArray(book.genres, 10, 40),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFavoriteBook(uid: string, bookId: string): Promise<void> {
  const favId = sanitizeDocId(bookId);
  const path = `users/${uid}/favorites/${favId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favorites', favId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeFavorites(
  uid: string,
  onData: (items: WishlistItem[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const path = `users/${uid}/favorites`;
  const q = query(collection(db, 'users', uid, 'favorites'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: WishlistItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        const book: BookItem = {
          id: String(data.itemId || d.id),
          isbn: String(data.itemId || d.id),
          title: String(data.title || ''),
          author: String(data.author || ''),
          publisher: String(data.publisher || ''),
          price: Number(data.price || 0),
          originalPrice: Number(data.price || 0),
          rating:
            typeof data.rating === 'number' && Number.isFinite(data.rating)
              ? data.rating
              : 0,
          pubDate: '정보 없음',
          coverUrl: String(data.coverImage || ''),
          coverTone: 'sage',
          description: `${data.title} — ${data.author} 저 (${data.publisher})`,
          toc: ['도서 목차는 YES24 상품 페이지에서 확인하실 수 있습니다.'],
          yes24Url: String(data.productUrl || 'https://www.yes24.com'),
          genres: Array.isArray(data.genres) ? data.genres.map(String) : ['도서'],
          keywords: [],
          moodTags: [],
        };
        return {
          book,
          savedAt: timestampToIso(data.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      console.error(`Firestore Error [${OperationType.LIST} ${path}]:`, error);
      onError?.(formatFirestoreErrorMessage(error, '나의 서재 목록을 동기화하지 못했습니다.'));
    }
  );
}

export async function saveRecommendationRecord(
  uid: string,
  session: RecommendationSession
): Promise<void> {
  const recId = sanitizeDocId(session.id);
  const path = `users/${uid}/recommendations/${recId}`;
  const ref = doc(db, 'users', uid, 'recommendations', recId);

  const booksPayload = session.books.slice(0, 5).map((b) => ({
    id: sanitizeDocId(b.id),
    isbn: clampString(b.isbn, 40),
    title: clampString(b.title, 200),
    author: clampString(b.author, 120),
    publisher: clampString(b.publisher, 120),
    price: Number(b.price || 0),
    originalPrice: Number(b.originalPrice || b.price || 0),
    rating: Number(b.rating || 0),
    pubDate: clampString(b.pubDate, 40),
    coverUrl: clampString(b.coverUrl, 500),
    coverTone: b.coverTone || 'cream',
    description: clampString(b.description, 600),
    toc: clampStringArray(b.toc, 8, 80),
    yes24Url: clampString(b.yes24Url, 500),
    genres: clampStringArray(b.genres, 6, 40),
    keywords: clampStringArray(b.keywords, 6, 40),
    moodTags: clampStringArray(b.moodTags, 6, 40),
    reason: clampString(b.reason, 500),
    relevance: clampString(b.relevance, 400),
    matchHighlight: clampString(b.matchHighlight, 120),
  }));

  try {
    await setDoc(ref, {
      createdAt: serverTimestamp(),
      selectedKeywords: clampStringArray(session.preferences.keywords, 10, 40),
      selectedGenres: clampStringArray(session.preferences.genres, 10, 40),
      readingProfile: {
        ageGroup: clampString(session.preferences.ageGroup || '선택 안 함', 40),
        mbti: clampString(session.preferences.mbti || '', 10),
        bloodType: clampString(session.preferences.bloodType || '', 10),
        purpose: clampString(session.tasteAnalysisSummary.purpose, 150),
        mood: clampString(session.tasteAnalysisSummary.mood, 150),
        preliminaryTypeName: clampString(session.tasteAnalysisSummary.preliminaryTypeName, 100),
        searchKeywords: clampStringArray(session.tasteAnalysisSummary.searchKeywords, 10, 40),
        tasteTypeName: clampString(session.tasteType.typeName, 100),
        tasteTagline: clampString(session.tasteType.tagline, 300),
        tasteDescription: clampString(session.tasteType.description, 1200),
        characteristics: clampStringArray(session.tasteType.characteristics, 6, 120),
        recommendedGenres: clampStringArray(session.tasteType.recommendedGenres, 6, 40),
        recommendedKeywords: clampStringArray(session.tasteType.recommendedKeywords, 8, 40),
        readingDirection: clampString(session.tasteType.readingDirection, 600),
      },
      recommendedBooks: booksPayload,
      recommendationSummary: clampString(
        `${session.tasteType.typeName}: ${session.tasteType.tagline}`,
        2000
      ),
      satisfactionRating: Number(session.satisfaction || 0),
      fitRating: Number(session.fitRating || 0),
      bookRatings: sanitizeBookRatings(session.bookRatings),
      isSampleCatalog: Boolean(session.isSampleCatalog),
    });

    // Also save reading profile in users/{uid}/readingProfiles/{profileId}
    const rpId = sanitizeDocId(`rp-${session.id}`);
    const rpPath = `users/${uid}/readingProfiles/${rpId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'readingProfiles', rpId), {
        profileName: clampString(session.tasteType.typeName, 100, '균형 독서형'),
        profileDescription: clampString(
          session.tasteType.description,
          2000,
          '독서 취향 분석 결과'
        ),
        preferredGenres: clampStringArray(session.tasteType.recommendedGenres, 10, 40),
        preferredKeywords: clampStringArray(session.tasteType.recommendedKeywords, 10, 40),
        tagline: clampString(session.tasteType.tagline, 300),
        readingDirection: clampString(session.tasteType.readingDirection, 1000),
        createdAt: serverTimestamp(),
      });
    } catch (rpErr) {
      handleFirestoreError(rpErr, OperationType.CREATE, rpPath);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRecommendationRating(
  uid: string,
  sessionId: string,
  satisfaction: number,
  fitRating: number
): Promise<void> {
  const recId = sanitizeDocId(sessionId);
  const path = `users/${uid}/recommendations/${recId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'recommendations', recId), {
      satisfactionRating: Math.min(5, Math.max(0, satisfaction)),
      fitRating: Math.min(5, Math.max(0, fitRating)),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function sanitizeBookRatings(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(result).length >= 10) break;
    const num = Number(v);
    if (Number.isFinite(num) && num >= 0 && num <= 5) {
      result[sanitizeDocId(k)] = num;
    }
  }
  return result;
}

export async function updateBookSatisfactionRating(
  uid: string,
  sessionId: string,
  bookRatings: Record<string, number>
): Promise<void> {
  const recId = sanitizeDocId(sessionId);
  const path = `users/${uid}/recommendations/${recId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'recommendations', recId), {
      bookRatings: sanitizeBookRatings(bookRatings),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRecommendationRecord(
  uid: string,
  sessionId: string
): Promise<void> {
  const recId = sanitizeDocId(sessionId);
  const path = `users/${uid}/recommendations/${recId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'recommendations', recId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeRecommendations(
  uid: string,
  onData: (sessions: RecommendationSession[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const path = `users/${uid}/recommendations`;
  const q = query(
    collection(db, 'users', uid, 'recommendations'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const sessions: RecommendationSession[] = snapshot.docs.map((d) => {
        const data = d.data();
        const rp = (data.readingProfile || {}) as Record<string, any>;
        const books = Array.isArray(data.recommendedBooks)
          ? (data.recommendedBooks as RecommendedBook[])
          : [];
        return {
          id: d.id,
          createdAt: timestampToIso(data.createdAt),
          preferences: {
            genres: Array.isArray(data.selectedGenres) ? data.selectedGenres : [],
            keywords: Array.isArray(data.selectedKeywords) ? data.selectedKeywords : [],
            ageGroup: String(rp.ageGroup || '선택 안 함'),
            mbti: String(rp.mbti || ''),
            bloodType: String(rp.bloodType || ''),
            purpose: String(rp.purpose || ''),
            mood: String(rp.mood || ''),
          },
          tasteAnalysisSummary: {
            preferredGenres: Array.isArray(data.selectedGenres) ? data.selectedGenres : [],
            keywords: Array.isArray(data.selectedKeywords) ? data.selectedKeywords : [],
            purpose: String(rp.purpose || ''),
            mood: String(rp.mood || ''),
            preliminaryTypeName: String(rp.preliminaryTypeName || rp.tasteTypeName || ''),
            searchKeywords: Array.isArray(rp.searchKeywords) ? rp.searchKeywords : [],
          },
          tasteType: {
            typeName: String(rp.tasteTypeName || '맞춤 독서 유형'),
            tagline: String(rp.tasteTagline || data.recommendationSummary || ''),
            description: String(rp.tasteDescription || ''),
            characteristics: Array.isArray(rp.characteristics) ? rp.characteristics : [],
            recommendedGenres: Array.isArray(rp.recommendedGenres)
              ? rp.recommendedGenres
              : [],
            recommendedKeywords: Array.isArray(rp.recommendedKeywords)
              ? rp.recommendedKeywords
              : [],
            readingDirection: String(rp.readingDirection || ''),
            matchingBooks: books.slice(0, 3),
          },
          books,
          satisfaction: Number(data.satisfactionRating || 0),
          fitRating: Number(data.fitRating || 0),
          bookRatings: sanitizeBookRatings(data.bookRatings),
          isSampleCatalog: Boolean(data.isSampleCatalog),
        };
      });
      onData(sessions);
    },
    (error) => {
      console.error(`Firestore Error [${OperationType.LIST} ${path}]:`, error);
      onError?.(formatFirestoreErrorMessage(error, '추천 기록 목록을 동기화하지 못했습니다.'));
    }
  );
}

export async function migrateGuestDataToAccount(
  uid: string,
  guestWishlist: WishlistItem[],
  guestPrefs: ReadingTasteProfile,
  guestHistory: RecommendationSession[]
): Promise<{ migratedFavorites: number; migratedHistory: number; migratedPrefs: boolean }> {
  let migratedFavorites = 0;
  let migratedHistory = 0;
  let migratedPrefs = false;

  if (guestPrefs.genres.length > 0 || guestPrefs.keywords.length > 0) {
    await saveUserPreferences(uid, guestPrefs);
    migratedPrefs = true;
  }

  for (const item of guestWishlist) {
    const favId = sanitizeDocId(item.book.id);
    const existingFav = await getDoc(doc(db, 'users', uid, 'favorites', favId));
    if (!existingFav.exists()) {
      await saveFavoriteBook(uid, item.book);
      migratedFavorites += 1;
    }
  }

  for (const session of guestHistory) {
    const recId = sanitizeDocId(session.id);
    const existingRec = await getDoc(doc(db, 'users', uid, 'recommendations', recId));
    if (!existingRec.exists()) {
      await saveRecommendationRecord(uid, session);
      migratedHistory += 1;
    }
  }

  return { migratedFavorites, migratedHistory, migratedPrefs };
}

export async function clearAllCloudRecommendations(uid: string): Promise<void> {
  const path = `users/${uid}/recommendations`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'recommendations'));
    for (const d of snap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteUserCloudDataAndAccount(user: User): Promise<void> {
  const uid = user.uid;
  const subcollections = ['favorites', 'recommendations', 'readingProfiles'];

  for (const sub of subcollections) {
    const path = `users/${uid}/${sub}`;
    try {
      const snap = await getDocs(collection(db, 'users', uid, sub));
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  try {
    await deleteDoc(doc(db, 'users', uid, 'preferences', 'current'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/preferences/current`);
  }

  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }

  await deleteUser(user);
}
