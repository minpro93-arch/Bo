# Book Balance (북밸런스)

Gemini AI와 YES24 도서 데이터를 결합해 사용자의 독서 취향을 분석하고 개인 맞춤형 도서 5권을 추천하는 웹 애플리케이션입니다.

## 주요 페이지 구성 (10개 화면)

1. **메인 화면 및 실시간 베스트셀러**: YES24 API 연동 베스트셀러(미연결 시 샘플 데이터 명확 표시), 도서 검색, 카메라 표지 스캔
2. **관심 키워드 및 장르 선택**: 16개 장르 복수 선택(최대 10개) 및 관심 키워드 입력
3. **개인 취향 추가 입력**: 연령대 스크롤 휠, MBTI, 혈액형, 독서 목적·분위기 선택 및 개인정보 건너뛰기 지원
4. **Gemini AI 독서 취향 분석 로딩**: 실제 단계별 취향 분석 및 검색 키워드 도출 진행 안내
5. **개인 맞춤형 추천 도서 5권**: 실존 도서 카탈로그 기반 5권 추천, 추천 이유, 취향 연관성, YES24 구매 링크, 찜하기, 만족도·적합도 평가
6. **도서 상세 정보**: 정가/판매가, ISBN, 목차, 책 소개, YES24 상품 페이지 연결
7. **독서 취향 유형 결과**: Gemini AI가 생성한 독서 취향 유형, 선호 책 특징, 추천 방향 및 잘 맞는 도서 3권
8. **나의 서재 및 찜한 도서**: 찜한 도서 관리, JSON 백업, 브라우저 로컬 저장 안내
9. **추천 기록 및 분석 통계**: 선호 장르 분포, 관심 키워드 빈도, 도서 분야별 통계 그래프·표, 이전/최근 취향 비교표
10. **회원 정보 및 설정**: 프로필 수정, 로그인/로그아웃, 추천 기록 및 개인정보 초기화, 회원 탈퇴 및 전체 데이터 삭제

---

## 아키텍처 구분: 정적 화면(GitHub Pages) vs 별도 API 서버

- **프런트엔드 화면 코드 (`src/`, `dist/`)**:
  - React + TypeScript + Vite로 빌드되는 정적 SPA 파일입니다.
  - Firebase Authentication(이메일/비밀번호, Google 로그인) 및 Cloud Firestore 연동이 포함되어 있으며, `firebase-applet-config.json`의 클라이언트 설정을 사용합니다.
  - GitHub Pages(`https://<사용자명>.github.io/<저장소명>/`)에 그대로 배포할 수 있으며, `vite.config.ts`의 `base` 설정과 해시 라우팅(`#/`) 덕분에 저장소 하위 경로에서도 정상 동작합니다. (GitHub Pages에서 로그인을 사용하려면 Firebase Console → Authentication → Settings → Authorized domains에 `<사용자명>.github.io`를 추가하세요.)
- **별도 배포가 필요한 서버 기능 (`server.ts`, `server/*`)**:
  - **Gemini AI 호출(`/api/recommend/*`, `/api/books/scan-cover`)** 및 **YES24 Developers API 조회(`/api/bestsellers`, `/api/books/search`)**는 `GEMINI_API_KEY`와 `YES24_API_KEY` 보호를 위해 반드시 서버 환경에서 실행되어야 합니다.
  - GitHub Pages는 정적 파일만 호스팅하므로, GitHub Pages에서 AI 추천 및 실시간 API를 사용하려면 `server.ts`를 Google Cloud Run, Render, Railway 등 Node.js 서버 호스팅에 별도로 배포한 뒤 GitHub 저장소 변수(`VITE_API_BASE_URL`)에 백엔드 URL을 입력해야 합니다.

### Firebase Console 추가 설정 안내
- **이메일/비밀번호 로그인 활성화**: Firebase Console → **Authentication** → **Sign-in method**에서 **이메일/비밀번호(Email/Password)** 제공업체를 사용 설정으로 켜야 이메일 회원가입·로그인·비밀번호 재설정이 동작합니다.
- **Firestore 데이터 구조**: `users/{uid}`, `users/{uid}/preferences/current`, `users/{uid}/recommendations/{recommendationId}`, `users/{uid}/favorites/{favoriteId}`, `users/{uid}/readingProfiles/{profileId}` 경로로 UID별 격리 저장되며 `firestore.rules`로 보호됩니다.

---

## 환경 변수 설정 (`.env.example`)

비밀키는 절대 프런트엔드 코드(`VITE_*`)나 GitHub 저장소에 커밋하지 마세요. 백엔드 서버 환경 변수로만 등록합니다.

```env
GEMINI_API_KEY="서버에서 사용할 Gemini API 키"
YES24_API_KEY="선택: YES24 Developers API 키"
YES24_API_BASE_URL="선택: YES24 API 엔드포인트 URL"
ALLOWED_ORIGIN="선택: GitHub Pages 도메인 (예: https://username.github.io)"
```

---

## 로컬 실행 방법

```bash
npm install
npm run dev
```

프로덕션 빌드 및 서버 실행:

```bash
npm run build
npm start
```

---

## GitHub Actions & GitHub Pages 자동 배포

저장소의 `.github/workflows/deploy.yml` 파일이 `main` 브랜치 푸시 시 자동으로 `npm run build`를 실행해 `dist/` 결과물을 GitHub Pages에 배포합니다.

- 별도 백엔드 서버를 배포한 경우 GitHub 저장소 **Settings > Secrets and variables > Actions > Variables** 탭에서 `VITE_API_BASE_URL` 변수(비밀키 아님, 백엔드 공개 주소)를 추가할 수 있습니다.
