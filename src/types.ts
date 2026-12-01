export const BOOK_GENRES = [
  '문학',
  '비문학',
  '자기계발',
  '경제·경영',
  '인문·사회',
  '과학',
  '역사',
  '예술',
  '여행',
  '에세이',
  '소설',
  '시집',
  '철학',
  '심리학',
  '건강',
  '취미',
] as const;

export type BookGenre = (typeof BOOK_GENRES)[number];

export const MBTI_TYPES = [
  'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
  'ISTP', 'ISFP', 'INFP', 'INTP',
  'ESTP', 'ESFP', 'ENFP', 'ENTP',
  'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ',
] as const;

export const BLOOD_TYPES = ['A형', 'B형', 'O형', 'AB형'] as const;

export const AGE_GROUPS = [
  '선택 안 함',
  '10대',
  '20대 초반',
  '20대 후반',
  '30대 초반',
  '30대 후반',
  '40대',
  '50대',
  '60대 이상',
] as const;

export type PageId =
  | 'home'
  | 'genres'
  | 'preferences'
  | 'analyzing'
  | 'recommendations'
  | 'book-detail'
  | 'taste-type'
  | 'library'
  | 'history'
  | 'settings';

export interface BookItem {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviewCount?: number;
  pubDate: string;
  coverUrl: string;
  coverTone?: 'sage' | 'walnut' | 'cream' | 'ochre' | 'slate' | 'moss';
  description: string;
  toc: string[];
  yes24Url: string;
  genres: string[];
  keywords: string[];
  moodTags: string[];
  rank?: number;
  rankUpdatedAt?: string;
  isSample?: boolean;
}

export interface RecommendedBook extends BookItem {
  reason: string;
  relevance: string;
  matchHighlight: string;
}

export interface ReadingTasteProfile {
  genres: string[];
  keywords: string[];
  ageGroup?: string;
  mbti?: string;
  bloodType?: string;
  purpose?: string;
  mood?: string;
  skippedPersonalInfo?: boolean;
}

export interface TasteAnalysisSummary {
  preferredGenres: string[];
  keywords: string[];
  purpose: string;
  mood: string;
  preliminaryTypeName: string;
  searchKeywords: string[];
}

export interface TasteTypeResult {
  typeName: string;
  tagline: string;
  description: string;
  characteristics: string[];
  recommendedGenres: string[];
  recommendedKeywords: string[];
  readingDirection: string;
  matchingBooks: BookItem[];
}

export interface RecommendationSession {
  id: string;
  createdAt: string;
  preferences: ReadingTasteProfile;
  tasteAnalysisSummary: TasteAnalysisSummary;
  tasteType: TasteTypeResult;
  books: RecommendedBook[];
  shortageReason?: string;
  satisfaction?: number;
  fitRating?: number;
  bookRatings?: Record<string, number>;
  isSampleCatalog: boolean;
  catalogNotice?: string;
}

export interface WishlistItem {
  book: BookItem;
  savedAt: string;
  note?: string;
}

export interface UserProfile {
  uid?: string;
  isLoggedIn: boolean;
  emailVerified?: boolean;
  name: string;
  email: string;
  photoURL?: string;
  bio: string;
  storageMode: 'cloud' | 'local' | 'unverified';
}

export interface BestsellersResponse {
  books: BookItem[];
  fetchedAt: string;
  isSample: boolean;
  dataSource: 'yes24' | 'sample';
  yes24KeyRegistered?: boolean;
  yes24BaseUrlConfigured?: boolean;
  notice?: string;
  apiError?: string;
}

export interface BookSearchResponse {
  books: BookItem[];
  fetchedAt: string;
  isSample: boolean;
  dataSource: 'yes24' | 'sample';
  yes24KeyRegistered?: boolean;
  yes24BaseUrlConfigured?: boolean;
  notice?: string;
  apiError?: string;
}
