import { useEffect, useState } from 'react';
import {
  LogIn,
  LogOut,
  Save,
  Trash2,
  ShieldAlert,
  Check,
  Mail,
  UserPlus,
  KeyRound,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import type { RecommendationSession, UserProfile, WishlistItem } from '../types.ts';

interface AccountSettingsPageProps {
  profile: UserProfile;
  authReady: boolean;
  wishlist: WishlistItem[];
  history: RecommendationSession[];
  migrationNotice: string;
  onEmailSignUp: (email: string, password: string, displayName: string) => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onSendPasswordReset: (email: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  onLogout: () => Promise<void>;
  onSaveProfile: (next: { name: string; profileImage: string; bio: string }) => Promise<void>;
  onClearHistory: () => Promise<void>;
  onClearPersonalInfo: () => Promise<void>;
  onDeleteAllAccountData: () => Promise<void>;
}

type AuthTab = 'login' | 'signup' | 'reset';

export function AccountSettingsPage({
  profile,
  authReady,
  wishlist,
  history,
  migrationNotice,
  onEmailSignUp,
  onEmailSignIn,
  onGoogleSignIn,
  onSendPasswordReset,
  onResendVerification,
  onRefreshVerification,
  onLogout,
  onSaveProfile,
  onClearHistory,
  onClearPersonalInfo,
  onDeleteAllAccountData,
}: AccountSettingsPageProps) {
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPasswordConfirm, setAuthPasswordConfirm] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const [nameInput, setNameInput] = useState(profile.name);
  const [photoInput, setPhotoInput] = useState(profile.photoURL || '');
  const [bioInput, setBioInput] = useState(profile.bio);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    setNameInput(profile.name);
    setPhotoInput(profile.photoURL || '');
    setBioInput(profile.bio);
  }, [profile]);

  const showSuccess = (msg: string) => {
    setAuthError('');
    setAuthSuccess(msg);
    setTimeout(() => setAuthSuccess(''), 4500);
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await onEmailSignIn(authEmail.trim(), authPassword);
      setAuthPassword('');
      showSuccess('이메일 계정으로 로그인되었습니다.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authPassword !== authPasswordConfirm) {
      setAuthError('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }
    setAuthBusy(true);
    try {
      await onEmailSignUp(authEmail.trim(), authPassword, authDisplayName.trim() || '독서가');
      setAuthPassword('');
      setAuthPasswordConfirm('');
      showSuccess('회원가입이 완료되었습니다. 입력하신 이메일로 인증 메일을 발송했습니다.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '회원가입에 실패했습니다.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await onSendPasswordReset(authEmail.trim());
      showSuccess('비밀번호 재설정 안내 메일을 발송했습니다. 메일함을 확인해 주세요.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '비밀번호 재설정 요청에 실패했습니다.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleClick = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await onGoogleSignIn();
      showSuccess('Google 계정으로 로그인되었습니다.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google 로그인에 실패했습니다.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await onSaveProfile({
        name: nameInput.trim() || '독서가',
        profileImage: photoInput.trim(),
        bio: bioInput.trim(),
      });
      showSuccess('회원 프로필이 저장되었습니다.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '프로필 저장 중 오류가 발생했습니다.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await onDeleteAllAccountData();
      setConfirmDeleteOpen(false);
      showSuccess('회원 탈퇴 및 모든 계정 데이터가 삭제되었습니다.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '회원 탈퇴 처리 중 오류가 발생했습니다.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="border-b border-[#3A2E26]/12 pb-6 space-y-2">
        <p className="text-xs font-medium text-[#4A6352]">Firebase Authentication & Cloud Firestore</p>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#3A2E26]">
          회원 정보 및 설정
        </h1>
        <p className="text-sm text-[#6E5D52]">
          이메일·비밀번호 또는 Google 계정으로 로그인하면 취향 설정, 나의 서재, 추천 기록이 개인 계정에 안전하게 분리 저장됩니다.
        </p>
      </div>

      {migrationNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#4A6352]/30 bg-[#EEF2EE] px-4 py-3 text-xs sm:text-sm font-medium text-[#3A5041]">
          <Check className="h-4 w-4 shrink-0" />
          <span>{migrationNotice}</span>
        </div>
      )}

      {authSuccess && (
        <div className="flex items-center gap-2 rounded-xl border border-[#4A6352]/30 bg-[#EEF2EE] px-4 py-3 text-xs sm:text-sm font-medium text-[#3A5041]">
          <Check className="h-4 w-4 shrink-0" />
          <span>{authSuccess}</span>
        </div>
      )}

      {authError && (
        <div className="rounded-xl border border-red-800/25 bg-red-50/85 px-4 py-3.5 text-xs sm:text-sm text-red-900">
          {authError}
        </div>
      )}

      {/* Account Status & Auth Section */}
      {!authReady ? (
        <div className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-8 text-sm text-[#6E5D52]">
          로그인 상태를 확인하고 있습니다...
        </div>
      ) : !profile.isLoggedIn ? (
        <section className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#3A2E26]/10 pb-5">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[#3A2E26]">
                로그인 또는 회원가입
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#6E5D52]">
                로그인하시면 비회원 상태에서 저장한 취향 선택과 찜한 도서({wishlist.length}권)가 계정에 자동 저장됩니다.
              </p>
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleClick}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-5 py-2.5 text-sm font-semibold text-[#3A2E26] hover:bg-[#F4EFE6] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="h-4 w-4 text-[#4A6352]" />
              Google 계정으로 로그인
            </button>
          </div>

          <p className="text-xs text-[#6E5D52]">
            Google 로그인은 바로 이용할 수 있으며, 이메일 회원가입·로그인은 Firebase Console의 Authentication → Sign-in method에서 ‘이메일/비밀번호’ 제공업체를 사용 설정해야 정상 동작합니다.
          </p>

          {/* Segmented Auth Mode Tabs */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#F4EFE6] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setAuthError('');
              }}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                authTab === 'login'
                  ? 'bg-[#FFFDF9] text-[#3A2E26] shadow-xs'
                  : 'text-[#6E5D52] hover:text-[#3A2E26]'
              }`}
            >
              이메일 로그인
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setAuthError('');
              }}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                authTab === 'signup'
                  ? 'bg-[#FFFDF9] text-[#3A2E26] shadow-xs'
                  : 'text-[#6E5D52] hover:text-[#3A2E26]'
              }`}
            >
              이메일 회원가입
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('reset');
                setAuthError('');
              }}
              className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                authTab === 'reset'
                  ? 'bg-[#FFFDF9] text-[#3A2E26] shadow-xs'
                  : 'text-[#6E5D52] hover:text-[#3A2E26]'
              }`}
            >
              비밀번호 재설정
            </button>
          </div>

          {authTab === 'login' && (
            <form onSubmit={handleSignInSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-medium text-[#6E5D52]">
                <span>이메일</span>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-[#6E5D52]">
                <span>비밀번호</span>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                />
              </label>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={authBusy}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] disabled:opacity-50 cursor-pointer"
                >
                  <Mail className="h-4 w-4" />
                  이메일로 로그인
                </button>
              </div>
            </form>
          )}

          {authTab === 'signup' && (
            <form onSubmit={handleSignUpSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-medium text-[#6E5D52]">
                <span>닉네임</span>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={authDisplayName}
                  onChange={(e) => setAuthDisplayName(e.target.value)}
                  placeholder="예: 산책하는 독서가"
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-[#6E5D52]">
                <span>이메일</span>
                <input
                  type="email"
                  required
                  maxLength={160}
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-[#6E5D52]">
                <span>비밀번호 (6자 이상)</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="6자 이상 입력"
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                />
              </label>
              <label className="space-y-1.5 text-xs font-medium text-[#6E5D52]">
                <span>비밀번호 확인</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPasswordConfirm}
                  onChange={(e) => setAuthPasswordConfirm(e.target.value)}
                  placeholder="비밀번호 다시 입력"
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                />
              </label>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={authBusy}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] disabled:opacity-50 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  이메일로 회원가입
                </button>
              </div>
            </form>
          )}

          {authTab === 'reset' && (
            <form onSubmit={handleResetSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex-1 space-y-1.5 text-xs font-medium text-[#6E5D52]">
                <span>가입한 이메일 주소</span>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={authBusy}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <KeyRound className="h-4 w-4" />
                재설정 메일 보내기
              </button>
            </form>
          )}
        </section>
      ) : (
        <>
          {/* Logged-in User Info Card */}
          <section className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8 space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                {profile.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={`${profile.name} 프로필 사진`}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-full border border-[#3A2E26]/15 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#4A6352]/30 bg-[#EEF2EE] font-serif-display text-xl font-bold text-[#3A5041]">
                    {profile.name.slice(0, 1)}
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif-display text-lg font-bold text-[#3A2E26]">
                      {profile.name}
                    </h2>
                    <span className="text-xs font-medium text-[#4A6352]">
                      {profile.emailVerified ? '클라우드 동기화 활성' : '이메일 인증 대기'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#6E5D52]">{profile.email}</p>
                  {profile.uid && (
                    <p className="mt-0.5 font-tabular text-[11px] text-[#6E5D52]/80">
                      UID: {profile.uid}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthBusy(true);
                  try {
                    await onLogout();
                    showSuccess('로그아웃되었습니다.');
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-4 py-2 text-xs sm:text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                로그아웃
              </button>
            </div>

            {!profile.emailVerified && (
              <div className="rounded-xl border border-amber-800/25 bg-amber-50/75 p-4 space-y-3">
                <p className="text-xs sm:text-sm font-medium text-amber-950">
                  보안 규칙에 따라 이메일 인증이 완료되어야 Cloud Firestore에 서재와 추천 기록이 영구 저장됩니다. 메일함에서 인증 링크를 클릭한 뒤 아래 확인 버튼을 눌러주세요.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={async () => {
                      setAuthBusy(true);
                      try {
                        await onRefreshVerification();
                        showSuccess('인증 상태를 확인했습니다.');
                      } catch (err) {
                        setAuthError(
                          err instanceof Error ? err.message : '인증 상태 확인에 실패했습니다.'
                        );
                      } finally {
                        setAuthBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A6352] px-3.5 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    인증 완료 확인
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={async () => {
                      setAuthBusy(true);
                      try {
                        await onResendVerification();
                        showSuccess('인증 메일을 다시 발송했습니다.');
                      } catch (err) {
                        setAuthError(
                          err instanceof Error ? err.message : '인증 메일 발송에 실패했습니다.'
                        );
                      } finally {
                        setAuthBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    인증 메일 다시 보내기
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Profile Editor */}
          <section className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
              프로필 수정
            </h2>

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-[#6E5D52]">
                  <span>표시 이름</span>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-[#6E5D52]">
                  <span>프로필 이미지 URL (선택 사항)</span>
                  <input
                    type="url"
                    maxLength={500}
                    value={photoInput}
                    onChange={(e) => setPhotoInput(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-medium text-[#6E5D52]">
                <span>독서 소개 메모</span>
                <input
                  type="text"
                  maxLength={120}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] focus:border-[#4A6352] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={authBusy}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                프로필 저장
              </button>
            </form>
          </section>
        </>
      )}

      {/* Data & Privacy Management */}
      <section className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8 space-y-5">
        <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
          추천 기록 · 개인정보 관리
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#3A2E26]/12 bg-[#FBF8F3] p-4 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#3A2E26]">추천 기록 관리</p>
              <p className="mt-1 text-xs text-[#6E5D52]">
                현재 저장된 추천 기록 <span className="font-tabular font-semibold">{history.length}건</span>을 삭제합니다.
              </p>
            </div>
            <button
              type="button"
              disabled={history.length === 0 || authBusy}
              onClick={async () => {
                setAuthBusy(true);
                try {
                  await onClearHistory();
                  showSuccess('모든 추천 기록이 삭제되었습니다.');
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#3A2E26] hover:bg-[#F4EFE6] disabled:opacity-45 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              추천 기록 전체 삭제
            </button>
          </div>

          <div className="rounded-xl border border-[#3A2E26]/12 bg-[#FBF8F3] p-4 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#3A2E26]">개인정보 관리</p>
              <p className="mt-1 text-xs text-[#6E5D52]">
                저장된 연령대, MBTI, 혈액형 등 선택적 개인 취향 정보를 초기화합니다.
              </p>
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={async () => {
                setAuthBusy(true);
                try {
                  await onClearPersonalInfo();
                  showSuccess('연령대·MBTI·혈액형 등 선택적 개인정보가 초기화되었습니다.');
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#3A2E26] hover:bg-[#F4EFE6] disabled:opacity-45 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              개인 취향 정보 초기화
            </button>
          </div>
        </div>
      </section>

      {/* Account Deletion */}
      <section className="rounded-2xl border border-red-800/20 bg-red-50/40 p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-800" />
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-red-950">
              {profile.isLoggedIn ? '회원 탈퇴 및 클라우드 데이터 영구 삭제' : '브라우저 임시 데이터 삭제'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-red-900/80">
              {profile.isLoggedIn
                ? `Firebase 계정과 Firestore에 저장된 찜한 도서(${wishlist.length}권), 추천 기록(${history.length}건), 취향 프로필이 모두 영구 삭제됩니다.`
                : `현재 브라우저에 임시 저장된 찜한 도서(${wishlist.length}권)와 추천 기록(${history.length}건)을 삭제합니다.`}
            </p>
          </div>
        </div>

        {!confirmDeleteOpen ? (
          <button
            type="button"
            disabled={authBusy}
            onClick={() => setConfirmDeleteOpen(true)}
            className="rounded-lg border border-red-800/30 bg-[#FFFDF9] px-4 py-2 text-xs sm:text-sm font-semibold text-red-800 hover:bg-red-100/70 cursor-pointer"
          >
            {profile.isLoggedIn ? '회원 탈퇴 및 데이터 삭제 진행' : '임시 데이터 전체 삭제'}
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-800/25 bg-[#FFFDF9] p-4">
            <span className="text-xs sm:text-sm font-medium text-red-950">
              정말로 모든 데이터를 영구 삭제하시겠습니까?
            </span>
            <button
              type="button"
              disabled={authBusy}
              onClick={handleDeleteAccount}
              className="rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white hover:bg-red-900 disabled:opacity-50 cursor-pointer"
            >
              예, 영구 삭제합니다
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => setConfirmDeleteOpen(false)}
              className="rounded-lg border border-[#3A2E26]/20 px-4 py-2 text-xs font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
            >
              취소
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
