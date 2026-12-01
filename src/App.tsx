import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateAuthProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, translateAuthError } from './lib/firebase.ts';
import {
  clearAllCloudRecommendations,
  deleteRecommendationRecord,
  deleteUserCloudDataAndAccount,
  ensureUserDocument,
  formatFirestoreErrorMessage,
  loadUserPreferences,
  migrateGuestDataToAccount,
  removeFavoriteBook,
  saveFavoriteBook,
  saveRecommendationRecord,
  saveUserPreferences,
  subscribeFavorites,
  subscribeRecommendations,
  updateBookSatisfactionRating,
  updateRecommendationRating,
  updateUserDocument,
} from './lib/firestoreService.ts';
import {
  analyzeTasteStep1,
  fetchBestsellers,
  matchRecommendationsStep2,
} from './lib/api.ts';
import {
  clearAllUserData,
  clearPersonalPreferencesData,
  loadDraftPreferences,
  loadHistory,
  loadUserProfile,
  loadWishlist,
  saveDraftPreferences,
  saveHistory,
  saveUserProfile,
  saveWishlist,
} from './lib/storage.ts';
import type {
  BestsellersResponse,
  BookItem,
  PageId,
  ReadingTasteProfile,
  RecommendationSession,
  TasteAnalysisSummary,
  UserProfile,
  WishlistItem,
} from './types.ts';
import { TopNav } from './components/TopNav.tsx';
import { Footer } from './components/Footer.tsx';
import { CameraBookModal } from './components/CameraBookModal.tsx';
import { HomeBestsellersPage } from './pages/HomeBestsellersPage.tsx';
import { GenreKeywordsPage } from './pages/GenreKeywordsPage.tsx';
import { PersonalPreferencesPage } from './pages/PersonalPreferencesPage.tsx';
import { AnalyzingPage, type AnalysisStage } from './pages/AnalyzingPage.tsx';
import { RecommendationsPage } from './pages/RecommendationsPage.tsx';
import { BookDetailPage } from './pages/BookDetailPage.tsx';
import { TasteTypePage } from './pages/TasteTypePage.tsx';
import { MyLibraryPage } from './pages/MyLibraryPage.tsx';
import { HistoryStatsPage } from './pages/HistoryStatsPage.tsx';
import { AccountSettingsPage } from './pages/AccountSettingsPage.tsx';

const VALID_PAGES: PageId[] = [
  'home',
  'genres',
  'preferences',
  'analyzing',
  'recommendations',
  'book-detail',
  'taste-type',
  'library',
  'history',
  'settings',
];

function getInitialPageFromHash(): PageId {
  const hash = window.location.hash.replace(/^#\/?/, '') as PageId;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(() => getInitialPageFromHash());
  const [prevPage, setPrevPage] = useState<PageId>('home');

  // Firebase Auth readiness and current user
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudReadyUid, setCloudReadyUid] = useState<string | null>(null);
  const [migrationNotice, setMigrationNotice] = useState('');
  const [cloudError, setCloudError] = useState('');
  const migratedUidsRef = useRef<Set<string>>(new Set());

  // Bestsellers state
  const [bestsellers, setBestsellers] = useState<BestsellersResponse | null>(null);
  const [bestsellersLoading, setBestsellersLoading] = useState(false);
  const [bestsellersError, setBestsellersError] = useState('');

  // User data state (guest localStorage or synced Cloud Firestore)
  const [preferences, setPreferences] = useState<ReadingTasteProfile>(() => loadDraftPreferences());
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => loadWishlist());
  const [history, setHistory] = useState<RecommendationSession[]>(() => loadHistory());
  const [profile, setProfile] = useState<UserProfile>(() => loadUserProfile());

  // Active session & detail selection
  const [activeSession, setActiveSession] = useState<RecommendationSession | null>(
    () => loadHistory()[0] || null
  );
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [selectedBookReason, setSelectedBookReason] = useState<string | undefined>(undefined);

  // Analysis pipeline state
  const [analysisStage, setAnalysisStage] = useState<AnalysisStage>('preparing');
  const [analysisPreview, setAnalysisPreview] = useState<TasteAnalysisSummary | null>(null);
  const [analysisError, setAnalysisError] = useState('');

  // Camera modal
  const [cameraOpen, setCameraOpen] = useState(false);

  const isCloudVerified = Boolean(
    firebaseUser && firebaseUser.emailVerified && cloudReadyUid === firebaseUser.uid
  );

  const navigate = useCallback((page: PageId) => {
    setCurrentPage((prev) => {
      if (prev !== page) {
        setPrevPage(prev);
      }
      return page;
    });
    const nextHash = `#/${page}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const target = getInitialPageFromHash();
      setCurrentPage(target);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Listen to Firebase Auth state & migrate guest data when verified
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setCloudReadyUid(null);
      setCloudError('');

      if (!user) {
        migratedUidsRef.current.clear();
        setProfile({
          isLoggedIn: false,
          emailVerified: false,
          name: '게스트 독서가',
          email: '',
          photoURL: '',
          bio: '나만의 독서 균형을 찾아가는 중입니다.',
          storageMode: 'local',
        });
        setWishlist(loadWishlist());
        const localHist = loadHistory();
        setHistory(localHist);
        setPreferences(loadDraftPreferences());
        setActiveSession(localHist[0] || null);
        setAuthReady(true);
        return;
      }

      if (!user.emailVerified) {
        setProfile({
          uid: user.uid,
          isLoggedIn: true,
          emailVerified: false,
          name: user.displayName || user.email?.split('@')[0] || '독서가',
          email: user.email || '',
          photoURL: user.photoURL || '',
          bio: '이메일 인증 완료 후 클라우드 동기화가 활성화됩니다.',
          storageMode: 'unverified',
        });
        setAuthReady(true);
        return;
      }

      // Reset transient state before loading this verified UID's Firestore data
      setWishlist([]);
      setHistory([]);
      setActiveSession(null);

      try {
        const cloudUser = await ensureUserDocument(user);
        setProfile({
          uid: user.uid,
          isLoggedIn: true,
          emailVerified: true,
          name: cloudUser.displayName,
          email: cloudUser.email,
          photoURL: cloudUser.profileImage,
          bio: '나만의 독서 균형을 찾아가는 중입니다.',
          storageMode: 'cloud',
        });

        if (!migratedUidsRef.current.has(user.uid)) {
          migratedUidsRef.current.add(user.uid);
          const guestWishlist = loadWishlist();
          const guestPrefs = loadDraftPreferences();
          const guestHistory = loadHistory();

          if (
            guestWishlist.length > 0 ||
            guestPrefs.genres.length > 0 ||
            guestHistory.length > 0
          ) {
            const migrated = await migrateGuestDataToAccount(
              user.uid,
              guestWishlist,
              guestPrefs,
              guestHistory
            );

            // Clear guest temporary cache after migration so it stays isolated to this UID
            saveWishlist([]);
            saveHistory([]);
            saveDraftPreferences({
              genres: [],
              keywords: [],
              ageGroup: '선택 안 함',
              mbti: '',
              bloodType: '',
              purpose: '',
              mood: '',
              skippedPersonalInfo: false,
            });

            if (
              migrated.migratedFavorites > 0 ||
              migrated.migratedHistory > 0 ||
              migrated.migratedPrefs
            ) {
              setMigrationNotice(
                `비회원 상태에서 저장한 정보(찜 ${migrated.migratedFavorites}권, 추천 기록 ${migrated.migratedHistory}건)가 계정에 안전하게 저장되었습니다.`
              );
              setTimeout(() => setMigrationNotice(''), 6000);
            }
          }
        }

        const cloudPrefs = await loadUserPreferences(user.uid);
        if (cloudPrefs) {
          setPreferences(cloudPrefs);
        }

        setCloudReadyUid(user.uid);
      } catch (err) {
        console.error('Firebase sync initialization error:', err);
        setCloudError('클라우드 데이터를 불러오는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.');
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
    };
  }, []);

  // Reactive Firestore subscriptions keyed strictly on verified UID
  useEffect(() => {
    if (!isCloudVerified || !firebaseUser) {
      return;
    }

    const uid = firebaseUser.uid;
    const unsubFavs = subscribeFavorites(
      uid,
      (items) => {
        setWishlist(items);
      },
      (errMsg) => {
        setCloudError(errMsg);
      }
    );
    const unsubHistory = subscribeRecommendations(
      uid,
      (sessions) => {
        setHistory(sessions);
        setActiveSession((prev) => {
          if (prev && sessions.some((s) => s.id === prev.id)) {
            return sessions.find((s) => s.id === prev.id) || prev;
          }
          return sessions[0] || null;
        });
      },
      (errMsg) => {
        setCloudError(errMsg);
      }
    );

    return () => {
      unsubFavs();
      unsubHistory();
    };
  }, [isCloudVerified, firebaseUser]);

  const loadBestsellersData = useCallback(async (refresh = false) => {
    setBestsellersLoading(true);
    setBestsellersError('');
    try {
      const res = await fetchBestsellers(refresh);
      setBestsellers(res);
    } catch (err) {
      setBestsellersError(
        err instanceof Error ? err.message : '베스트셀러 데이터를 불러오지 못했습니다.'
      );
    } finally {
      setBestsellersLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBestsellersData(false);
  }, [loadBestsellersData]);

  const handleUpdatePreferences = (next: ReadingTasteProfile) => {
    setPreferences(next);
    if (isCloudVerified && firebaseUser) {
      void saveUserPreferences(firebaseUser.uid, next).catch((err) => {
        setCloudError(formatFirestoreErrorMessage(err, '취향 설정을 클라우드에 저장하지 못했습니다.'));
      });
    } else {
      saveDraftPreferences(next);
    }
  };

  const handleToggleWishlist = (book: BookItem) => {
    const exists = wishlist.some((item) => item.book.id === book.id);
    if (isCloudVerified && firebaseUser) {
      const uid = firebaseUser.uid;
      const op = exists
        ? removeFavoriteBook(uid, book.id)
        : saveFavoriteBook(uid, book);
      void op.catch(() => {
        setCloudError('나의 서재 저장 상태를 업데이트하지 못했습니다. 로그인 상태를 확인해 주세요.');
      });
      return;
    }

    setWishlist((prev) => {
      const next = exists
        ? prev.filter((item) => item.book.id !== book.id)
        : [{ book, savedAt: new Date().toISOString() }, ...prev];
      saveWishlist(next);
      return next;
    });
  };

  const isWishlisted = (bookId: string) =>
    wishlist.some((item) => item.book.id === bookId);

  const runAnalysisPipeline = async (
    prefsToUse: ReadingTasteProfile,
    excludeIds: string[] = []
  ) => {
    setAnalysisError('');
    setAnalysisPreview(null);
    setAnalysisStage('analyzing_taste');
    navigate('analyzing');

    try {
      const step1 = await analyzeTasteStep1(prefsToUse);
      setAnalysisPreview(step1.analysis);
      setAnalysisStage('searching_books');

      await new Promise((resolve) => setTimeout(resolve, 250));
      setAnalysisStage('matching_books');

      const step2 = await matchRecommendationsStep2(
        prefsToUse,
        step1.analysis,
        excludeIds
      );

      const newSession: RecommendationSession = {
        id: `rec-${Date.now()}`,
        createdAt: new Date().toISOString(),
        preferences: prefsToUse,
        tasteAnalysisSummary: step1.analysis,
        tasteType: step2.tasteType,
        books: step2.books,
        shortageReason: step2.shortageReason,
        isSampleCatalog: step2.isSampleCatalog,
        catalogNotice: step2.catalogNotice,
      };

      setActiveSession(newSession);

      if (isCloudVerified && firebaseUser) {
        try {
          await saveRecommendationRecord(firebaseUser.uid, newSession);
        } catch (cloudErr) {
          console.error('Failed to persist recommendation to Firestore:', cloudErr);
          setCloudError(
            formatFirestoreErrorMessage(
              cloudErr,
              '추천 결과는 생성되었으나 클라우드 기록 저장 중 오류가 발생했습니다.'
            )
          );
          setHistory((prev) => [newSession, ...prev]);
        }
      } else {
        setHistory((prev) => {
          const next = [newSession, ...prev];
          saveHistory(next);
          return next;
        });
      }

      setAnalysisStage('completed');
      navigate('recommendations');
    } catch (err) {
      setAnalysisStage('error');
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'AI 분석 중 일시적인 오류가 발생했습니다. 다시 시도해 주세요.'
      );
    }
  };

  const handleStartAnalysis = (skippedPersonal: boolean) => {
    const cleanPrefs: ReadingTasteProfile = skippedPersonal
      ? {
          ...preferences,
          ageGroup: '선택 안 함',
          mbti: '',
          bloodType: '',
          skippedPersonalInfo: true,
        }
      : { ...preferences, skippedPersonalInfo: false };

    handleUpdatePreferences(cleanPrefs);
    void runAnalysisPipeline(cleanPrefs, []);
  };

  const handleRecommendOtherBooks = () => {
    if (!activeSession) return;
    const currentIds = activeSession.books.map((b) => b.id);
    void runAnalysisPipeline(activeSession.preferences, currentIds);
  };

  const handleRefreshSamePrefs = () => {
    const prefs = activeSession?.preferences || preferences;
    void runAnalysisPipeline(prefs, []);
  };

  const handleSelectBook = (book: BookItem, reason?: string) => {
    setSelectedBook(book);
    setSelectedBookReason(reason);
    navigate('book-detail');
  };

  const handleRateSession = (
    sessionId: string,
    satisfaction: number,
    fitRating: number
  ) => {
    setActiveSession((prev) =>
      prev && prev.id === sessionId ? { ...prev, satisfaction, fitRating } : prev
    );

    if (isCloudVerified && firebaseUser) {
      void updateRecommendationRating(
        firebaseUser.uid,
        sessionId,
        satisfaction,
        fitRating
      ).catch(() => {
        setCloudError('추천 만족도를 클라우드에 저장하지 못했습니다.');
      });
      return;
    }

    setHistory((prev) => {
      const next = prev.map((s) =>
        s.id === sessionId ? { ...s, satisfaction, fitRating } : s
      );
      saveHistory(next);
      return next;
    });
  };

  const handleRateBook = (sessionId: string, bookId: string, rating: number) => {
    const targetSession =
      (activeSession?.id === sessionId ? activeSession : null) ||
      history.find((s) => s.id === sessionId);
    const nextBookRatings = {
      ...(targetSession?.bookRatings || {}),
      [bookId]: rating,
    };

    setActiveSession((prev) =>
      prev && prev.id === sessionId ? { ...prev, bookRatings: nextBookRatings } : prev
    );

    if (isCloudVerified && firebaseUser) {
      void updateBookSatisfactionRating(
        firebaseUser.uid,
        sessionId,
        nextBookRatings
      ).catch(() => {
        setCloudError('도서별 만족도 평가를 클라우드에 저장하지 못했습니다.');
      });
      return;
    }

    setHistory((prev) => {
      const next = prev.map((s) =>
        s.id === sessionId ? { ...s, bookRatings: nextBookRatings } : s
      );
      saveHistory(next);
      return next;
    });
  };

  const handleDeleteSession = (sessionId: string) => {
    if (activeSession?.id === sessionId) {
      setActiveSession(null);
    }
    if (isCloudVerified && firebaseUser) {
      void deleteRecommendationRecord(firebaseUser.uid, sessionId).catch((err) => {
        setCloudError(formatFirestoreErrorMessage(err, '추천 기록을 삭제하지 못했습니다.'));
      });
      return;
    }
    setHistory((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      saveHistory(next);
      return next;
    });
  };

  // Firebase Authentication handlers
  const handleEmailSignUp = async (email: string, password: string, displayName: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateAuthProfile(cred.user, { displayName });
      await sendEmailVerification(cred.user);
      setProfile((prev) => ({
        ...prev,
        uid: cred.user.uid,
        isLoggedIn: true,
        emailVerified: cred.user.emailVerified,
        name: displayName,
        email: cred.user.email || email,
        storageMode: cred.user.emailVerified ? 'cloud' : 'unverified',
      }));
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const handleSendPasswordReset = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    if (!refreshed.emailVerified) {
      throw new Error('아직 이메일 인증이 확인되지 않았습니다. 메일함의 인증 링크를 먼저 클릭해 주세요.');
    }

    const cloudUser = await ensureUserDocument(refreshed);
    if (!migratedUidsRef.current.has(refreshed.uid)) {
      migratedUidsRef.current.add(refreshed.uid);
      const guestWishlist = loadWishlist();
      const guestPrefs = loadDraftPreferences();
      const guestHistory = loadHistory();
      if (guestWishlist.length > 0 || guestPrefs.genres.length > 0 || guestHistory.length > 0) {
        const migrated = await migrateGuestDataToAccount(
          refreshed.uid,
          guestWishlist,
          guestPrefs,
          guestHistory
        );
        saveWishlist([]);
        saveHistory([]);
        saveDraftPreferences({
          genres: [],
          keywords: [],
          ageGroup: '선택 안 함',
          mbti: '',
          bloodType: '',
          purpose: '',
          mood: '',
          skippedPersonalInfo: false,
        });
        if (
          migrated.migratedFavorites > 0 ||
          migrated.migratedHistory > 0 ||
          migrated.migratedPrefs
        ) {
          setMigrationNotice(
            `비회원 상태에서 저장한 정보(찜 ${migrated.migratedFavorites}권, 추천 기록 ${migrated.migratedHistory}건)가 계정에 안전하게 저장되었습니다.`
          );
          setTimeout(() => setMigrationNotice(''), 6000);
        }
      }
    }

    const cloudPrefs = await loadUserPreferences(refreshed.uid);
    if (cloudPrefs) {
      setPreferences(cloudPrefs);
    }

    setProfile({
      uid: refreshed.uid,
      isLoggedIn: true,
      emailVerified: true,
      name: cloudUser.displayName,
      email: cloudUser.email,
      photoURL: cloudUser.profileImage,
      bio: profile.bio,
      storageMode: 'cloud',
    });
    setFirebaseUser(refreshed);
    setCloudReadyUid(refreshed.uid);
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleSaveProfile = async (next: {
    name: string;
    profileImage: string;
    bio: string;
  }) => {
    const updated: UserProfile = {
      ...profile,
      name: next.name,
      photoURL: next.profileImage,
      bio: next.bio,
    };
    setProfile(updated);
    saveUserProfile(updated);

    if (auth.currentUser) {
      await updateAuthProfile(auth.currentUser, {
        displayName: next.name,
        photoURL: next.profileImage || undefined,
      });
      if (isCloudVerified) {
        await updateUserDocument(auth.currentUser.uid, {
          displayName: next.name,
          email: auth.currentUser.email || profile.email,
          profileImage: next.profileImage,
        });
      }
    }
  };

  const handleClearHistory = async () => {
    setActiveSession(null);
    if (isCloudVerified && firebaseUser) {
      await clearAllCloudRecommendations(firebaseUser.uid);
    } else {
      setHistory([]);
      saveHistory([]);
    }
  };

  const handleClearPersonalInfo = async () => {
    const cleared = clearPersonalPreferencesData();
    setPreferences(cleared);
    if (isCloudVerified && firebaseUser) {
      await saveUserPreferences(firebaseUser.uid, cleared);
    }
  };

  const handleDeleteAllAccountData = async () => {
    if (auth.currentUser) {
      try {
        if (isCloudVerified) {
          await deleteUserCloudDataAndAccount(auth.currentUser);
        } else {
          await auth.currentUser.delete();
        }
      } catch (err) {
        throw new Error(translateAuthError(err));
      }
    }
    clearAllUserData();
    setWishlist([]);
    setHistory([]);
    setActiveSession(null);
    setPreferences(loadDraftPreferences());
    setProfile(loadUserProfile());
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF8F3] text-[#3A2E26]">
      <TopNav
        currentPage={currentPage}
        onNavigate={navigate}
        wishlistCount={wishlist.length}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {cloudError && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-800/20 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900">
            <span>{cloudError}</span>
            <button
              type="button"
              onClick={() => setCloudError('')}
              className="shrink-0 font-semibold underline cursor-pointer"
            >
              닫기
            </button>
          </div>
        )}
        {currentPage === 'home' && (
          <HomeBestsellersPage
            bestsellers={bestsellers}
            loading={bestsellersLoading}
            error={bestsellersError}
            onRefresh={() => void loadBestsellersData(true)}
            onSelectBook={(book) => handleSelectBook(book)}
            onNavigate={navigate}
            onOpenCamera={() => setCameraOpen(true)}
          />
        )}

        {currentPage === 'genres' && (
          <GenreKeywordsPage
            preferences={preferences}
            onChange={handleUpdatePreferences}
            onNext={() => navigate('preferences')}
            onBack={() => navigate('home')}
          />
        )}

        {currentPage === 'preferences' && (
          <PersonalPreferencesPage
            preferences={preferences}
            onChange={handleUpdatePreferences}
            onAnalyze={handleStartAnalysis}
            onBack={() => navigate('genres')}
          />
        )}

        {currentPage === 'analyzing' && (
          <AnalyzingPage
            stage={analysisStage}
            preferences={preferences}
            analysisPreview={analysisPreview}
            error={analysisError}
            onRetry={() => void runAnalysisPipeline(preferences, [])}
            onBack={() => navigate('preferences')}
          />
        )}

        {currentPage === 'recommendations' && (
          <RecommendationsPage
            session={activeSession}
            onSelectBook={handleSelectBook}
            onToggleWishlist={handleToggleWishlist}
            isWishlisted={isWishlisted}
            onRefreshSamePrefs={handleRefreshSamePrefs}
            onRecommendOtherBooks={handleRecommendOtherBooks}
            onRateSession={handleRateSession}
            onRateBook={handleRateBook}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'book-detail' && (
          <BookDetailPage
            book={selectedBook}
            recommendationReason={selectedBookReason}
            isWishlisted={selectedBook ? isWishlisted(selectedBook.id) : false}
            onToggleWishlist={handleToggleWishlist}
            onBack={() => navigate(prevPage === 'book-detail' ? 'home' : prevPage)}
          />
        )}

        {currentPage === 'taste-type' && (
          <TasteTypePage
            tasteType={activeSession?.tasteType || null}
            session={activeSession}
            history={history}
            isCloudSynced={isCloudVerified}
            onSelectBook={(book) => handleSelectBook(book)}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'library' && (
          <MyLibraryPage
            wishlist={wishlist}
            profile={profile}
            onSelectBook={(book) => handleSelectBook(book)}
            onRemoveBook={(bookId) => {
              if (isCloudVerified && firebaseUser) {
                void removeFavoriteBook(firebaseUser.uid, bookId).catch((err) => {
                  setCloudError(formatFirestoreErrorMessage(err, '나의 서재에서 도서를 제거하지 못했습니다.'));
                });
              } else {
                setWishlist((prev) => {
                  const next = prev.filter((item) => item.book.id !== bookId);
                  saveWishlist(next);
                  return next;
                });
              }
            }}
            onNavigate={navigate}
            onOpenCamera={() => setCameraOpen(true)}
          />
        )}

        {currentPage === 'history' && (
          <HistoryStatsPage
            history={history}
            onSelectSession={(session) => {
              setActiveSession(session);
              navigate('recommendations');
            }}
            onRateSession={handleRateSession}
            onDeleteSession={handleDeleteSession}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'settings' && (
          <AccountSettingsPage
            profile={profile}
            authReady={authReady}
            wishlist={wishlist}
            history={history}
            migrationNotice={migrationNotice}
            onEmailSignUp={handleEmailSignUp}
            onEmailSignIn={handleEmailSignIn}
            onGoogleSignIn={handleGoogleSignIn}
            onSendPasswordReset={handleSendPasswordReset}
            onResendVerification={handleResendVerification}
            onRefreshVerification={handleRefreshVerification}
            onLogout={handleLogout}
            onSaveProfile={handleSaveProfile}
            onClearHistory={handleClearHistory}
            onClearPersonalInfo={handleClearPersonalInfo}
            onDeleteAllAccountData={handleDeleteAllAccountData}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />

      <CameraBookModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onSelectBook={(book) => handleSelectBook(book)}
        onToggleWishlist={handleToggleWishlist}
        isWishlisted={isWishlisted}
      />
    </div>
  );
}
