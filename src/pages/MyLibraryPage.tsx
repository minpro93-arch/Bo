import { BookmarkX, ExternalLink, Info, Download, Camera, LogIn } from 'lucide-react';
import { assetUrl } from '../lib/api.ts';
import type { BookItem, PageId, UserProfile, WishlistItem } from '../types.ts';
import { BookCoverCard } from '../components/BookCoverCard.tsx';

interface MyLibraryPageProps {
  wishlist: WishlistItem[];
  profile: UserProfile;
  onSelectBook: (book: BookItem) => void;
  onRemoveBook: (bookId: string) => void;
  onNavigate: (page: PageId) => void;
  onOpenCamera: () => void;
}

export function MyLibraryPage({
  wishlist,
  profile,
  onSelectBook,
  onRemoveBook,
  onNavigate,
  onOpenCamera,
}: MyLibraryPageProps) {
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(wishlist, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `book-balance-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isCloudSynced = profile.isLoggedIn && profile.storageMode === 'cloud';

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <section className="grid grid-cols-1 gap-6 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-medium text-[#4A6352]">
            {isCloudSynced
              ? `${profile.name}님의 클라우드 서재`
              : profile.isLoggedIn
                ? `${profile.name}님의 서재 (이메일 인증 대기 중)`
                : '비회원 브라우저 임시 서재'}
          </p>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#3A2E26]">
            나의 서재 및 찜한 도서
          </h1>
          <p className="text-sm text-[#6E5D52]">
            마음에 드는 책을 모아두고 언제든 상세 정보와 구매 페이지로 바로 이동할 수 있습니다.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenCamera}
              className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-4 py-2 text-xs sm:text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
            >
              <Camera className="h-4 w-4 text-[#4A6352]" />
              카메라로 책 추가 찾기
            </button>
            {wishlist.length > 0 && (
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-4 py-2 text-xs sm:text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                서재 목록 백업 (JSON)
              </button>
            )}
            {!isCloudSynced && (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-4 py-2 text-xs sm:text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                로그인하고 계정에 저장
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 overflow-hidden rounded-xl border border-[#3A2E26]/12">
          <img
            src={assetUrl('src/assets/images/library_editorial_shelf_1796109164482.jpg')}
            alt="원목 책장과 크림색 벽면, 세이지 그린 안락의자가 놓인 아늑한 서재"
            referrerPolicy="no-referrer"
            className="h-48 w-full object-cover"
          />
        </div>
      </section>

      {/* Storage Transparency Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#3A2E26]/15 bg-[#F4EFE6] px-4 py-3.5 text-xs sm:text-sm text-[#3A2E26]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4A6352]" />
        {isCloudSynced ? (
          <p className="text-[#6E5D52]">
            <span className="font-semibold text-[#3A2E26]">Cloud Firestore 실시간 동기화 중:</span>{' '}
            찜한 도서 목록이 <span className="font-semibold text-[#3A2E26]">{profile.email}</span> 계정에 안전하게 저장되어 다른 기기에서도 그대로 이어서 볼 수 있습니다.
          </p>
        ) : profile.isLoggedIn ? (
          <p className="text-[#6E5D52]">
            이메일 인증이 완료되면 현재 브라우저의 찜 목록이 Cloud Firestore 계정에 자동으로 동기화됩니다. 회원·설정 페이지에서 이메일 인증을 완료해 주세요.
          </p>
        ) : (
          <p className="text-[#6E5D52]">
            현재는 <span className="font-semibold text-[#3A2E26]">비회원 브라우저 임시 저장 모드</span>입니다. 로그인하시면 지금 찜한 도서와 선택한 취향 정보가 내 계정에 자동으로 저장됩니다.
          </p>
        )}
      </div>

      {wishlist.length === 0 ? (
        <div className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-12 text-center space-y-4">
          <h2 className="font-serif-display text-xl font-semibold text-[#3A2E26]">
            아직 찜한 도서가 없습니다
          </h2>
          <p className="text-sm text-[#6E5D52]">
            베스트셀러나 AI 맞춤 추천 결과에서 마음에 드는 도서의 ‘찜하기’ 버튼을 눌러 서재를 채워보세요.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('genres')}
              className="rounded-lg bg-[#4A6352] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
            >
              맞춤 도서 추천받기
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-5 py-2.5 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
            >
              베스트셀러 둘러보기
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.map((item) => {
            const savedDate = new Date(item.savedAt).toLocaleDateString('ko-KR');
            return (
              <article
                key={item.book.id}
                className="flex flex-col justify-between rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-5"
              >
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectBook(item.book)}
                    className="w-24 shrink-0 cursor-pointer"
                  >
                    <BookCoverCard book={item.book} size="sm" />
                  </button>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="font-tabular text-xs text-[#6E5D52]">
                      찜한 날짜 {savedDate}
                    </p>
                    <h3 className="font-serif-display text-base font-bold text-[#3A2E26] line-clamp-2">
                      <button
                        type="button"
                        onClick={() => onSelectBook(item.book)}
                        className="text-left hover:text-[#4A6352] cursor-pointer"
                      >
                        {item.book.title}
                      </button>
                    </h3>
                    <p className="text-xs text-[#6E5D52] truncate">
                      {item.book.author} · {item.book.publisher}
                    </p>
                    <p className="font-tabular text-sm font-semibold text-[#3A2E26]">
                      {item.book.price > 0
                        ? `${item.book.price.toLocaleString('ko-KR')}원`
                        : '가격 미제공'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#3A2E26]/10 pt-3.5">
                  <button
                    type="button"
                    onClick={() => onRemoveBook(item.book.id)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#6E5D52] hover:bg-red-50 hover:text-red-800 cursor-pointer"
                  >
                    <BookmarkX className="h-3.5 w-3.5" />
                    찜 해제
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectBook(item.book)}
                      className="rounded-lg border border-[#3A2E26]/20 px-3 py-1.5 text-xs font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
                    >
                      상세 보기
                    </button>
                    <a
                      href={item.book.yes24Url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#4A6352] px-3 py-1.5 text-xs font-medium text-[#FFFDF9] hover:bg-[#3A5041]"
                    >
                      구매
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
