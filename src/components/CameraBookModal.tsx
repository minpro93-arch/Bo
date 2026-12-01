import { useEffect, useRef, useState } from 'react';
import { Camera, Upload, X, Loader2, ArrowRight, BookmarkPlus } from 'lucide-react';
import { scanBookCover } from '../lib/api.ts';
import type { BookItem } from '../types.ts';
import { BookCoverCard } from './BookCoverCard.tsx';

interface CameraBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectBook: (book: BookItem) => void;
  onToggleWishlist: (book: BookItem) => void;
  isWishlisted: (bookId: string) => boolean;
}

export function CameraBookModal({
  isOpen,
  onClose,
  onSelectBook,
  onToggleWishlist,
  isWishlisted,
}: CameraBookModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [result, setResult] = useState<{
    identified: { title: string; author: string; isbn: string; searchQuery: string; summary: string };
    matchedBooks: BookItem[];
    isSample: boolean;
  } | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setPreviewDataUrl('');
      setScanError('');
      setCameraError('');
      setResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const startCamera = async () => {
    setCameraError('');
    setScanError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('이 브라우저에서는 카메라 접근을 지원하지 않습니다. 아래 사진 업로드 버튼을 이용해 주세요.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError('카메라 권한이 거부되었거나 장치를 찾을 수 없습니다. 책 표지 사진 파일 업로드를 사용해 보세요.');
    }
  };

  const analyzeImageData = async (dataUrl: string, mimeType: string) => {
    setScanning(true);
    setScanError('');
    setResult(null);
    try {
      const res = await scanBookCover(dataUrl, mimeType);
      setResult(res);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : '책 표지 분석 중 오류가 발생했습니다.');
    } finally {
      setScanning(false);
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setPreviewDataUrl(dataUrl);
    stopCamera();
    void analyzeImageData(dataUrl, 'image/jpeg');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setScanError('이미지 파일(JPG, PNG 등)만 업로드할 수 있습니다.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        stopCamera();
        setPreviewDataUrl(dataUrl);
        void analyzeImageData(dataUrl, file.type);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3A2E26]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#3A2E26]/15 bg-[#FFFDF9] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#3A2E26]/10 pb-4">
          <div>
            <h2 id="camera-modal-title" className="font-serif-display text-xl font-semibold text-[#3A2E26]">
              카메라로 책 표지 · ISBN 스캔
            </h2>
            <p className="mt-1 text-xs text-[#6E5D52]">
              책 표지나 바코드를 촬영하면 Gemini AI가 도서 정보를 인식해 카탈로그에서 찾아드립니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#6E5D52] hover:bg-[#F4EFE6] hover:text-[#3A2E26] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-3">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-4 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[#3A5041] transition-colors cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                카메라 켜기
              </button>
            ) : (
              <button
                type="button"
                onClick={captureFrame}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-4 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[#3A5041] transition-colors cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                현재 화면 촬영하여 인식
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-4 py-2.5 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              사진 파일 선택
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {cameraError && (
            <div className="rounded-xl border border-amber-800/20 bg-amber-50/70 p-3.5 text-xs text-amber-950">
              {cameraError}
            </div>
          )}

          {cameraActive && (
            <div className="overflow-hidden rounded-xl border border-[#3A2E26]/15 bg-[#1F1A17]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-video w-full object-cover"
              />
            </div>
          )}

          {previewDataUrl && !cameraActive && (
            <div className="overflow-hidden rounded-xl border border-[#3A2E26]/15 bg-[#F4EFE6]">
              <img
                src={previewDataUrl}
                alt="촬영된 책 표지 미리보기"
                className="max-h-64 w-full object-contain"
              />
            </div>
          )}

          {scanning && (
            <div className="flex items-center gap-3 rounded-xl border border-[#4A6352]/25 bg-[#EEF2EE] p-4 text-sm text-[#3A5041]">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>Gemini AI가 책 표지의 제목·저자·ISBN을 분석하고 도서를 조회 중입니다...</span>
            </div>
          )}

          {scanError && (
            <div className="rounded-xl border border-red-800/20 bg-red-50/80 p-4 text-xs text-red-900">
              {scanError}
            </div>
          )}

          {result && (
            <div className="space-y-4 rounded-xl border border-[#3A2E26]/12 bg-[#FBF8F3] p-4">
              <div>
                <p className="text-xs font-medium text-[#4A6352]">인식 결과</p>
                <h3 className="mt-1 font-serif-display text-base font-semibold text-[#3A2E26]">
                  {result.identified.title || '도서 제목을 명확히 식별하지 못했습니다'}
                </h3>
                <p className="mt-1 text-xs text-[#6E5D52]">
                  {[
                    result.identified.author && `저자: ${result.identified.author}`,
                    result.identified.isbn && `ISBN: ${result.identified.isbn}`,
                  ]
                    .filter(Boolean)
                    .join(' · ') || result.identified.summary}
                </p>
              </div>

              {result.matchedBooks.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-[#6E5D52]">
                    일치하는 도서 ({result.isSample ? '샘플 카탈로그 기준' : 'YES24 API 검색 결과'})
                  </p>
                  {result.matchedBooks.map((book) => (
                    <div
                      key={book.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 shrink-0">
                          <BookCoverCard book={book} size="sm" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#3A2E26] truncate">{book.title}</p>
                          <p className="text-xs text-[#6E5D52] truncate">
                            {book.author} · {book.publisher}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(book)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#3A2E26]/15 px-2.5 py-1.5 text-xs font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" />
                          {isWishlisted(book.id) ? '찜됨' : '찜하기'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectBook(book);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#4A6352] px-3 py-1.5 text-xs font-medium text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
                        >
                          상세
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6E5D52]">
                  현재 연결된 카탈로그에서 정확히 일치하는 도서를 찾지 못했습니다. YES24에서 직접 검색해 보실 수 있습니다.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
