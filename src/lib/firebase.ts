import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCrTxGo9_sKTvR_JOoyk0fLR_Fkonyos8M",
  authDomain: "sport-ai-24207.firebaseapp.com",
  projectId: "sport-ai-24207",
  storageBucket: "sport-ai-24207.firebasestorage.app",
  messagingSenderId: "258058870161",
  appId: "1:258058870161:web:50eb3d8c0354f5537b4e30",
  measurementId: "G-2BQDZNRRTT"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "(default)");
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Keep user signed in across browser restarts
void setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('Auth persistence initialization notice:', err);
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
    }
  }
}

void testConnection();

export function translateAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');

  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/admin-restricted-operation' ||
    msg.includes('PASSWORD_LOGIN_DISABLED') ||
    msg.includes('OPERATION_NOT_ALLOWED')
  ) {
    return '이메일/비밀번호 로그인 제공업체가 Firebase 콘솔에서 아직 활성화되지 않았습니다. Firebase Console > Authentication > Sign-in method에서 이메일/비밀번호를 활성화해 주세요.';
  }

  switch (code) {
    case 'auth/email-already-in-use':
      return '이미 가입된 이메일 주소입니다. 로그인하거나 비밀번호 재설정을 이용해 주세요.';
    case 'auth/invalid-email':
      return '올바른 이메일 주소 형식을 입력해 주세요.';
    case 'auth/weak-password':
      return '비밀번호는 최소 6자 이상으로 입력해 주세요.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return '이메일 또는 비밀번호가 올바르지 않습니다.';
    case 'auth/popup-closed-by-user':
      return 'Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.';
    case 'auth/popup-blocked':
      return '브라우저에서 로그인 팝업이 차단되었습니다. 팝업 차단을 해제한 뒤 다시 시도해 주세요.';
    case 'auth/unauthorized-domain':
      return '현재 도메인이 Firebase Authentication 승인된 도메인 목록에 등록되지 않았습니다.';
    case 'auth/requires-recent-login':
      return '보안을 위해 회원 탈퇴 전 최근 로그인 확인이 필요합니다. 로그아웃 후 다시 로그인한 뒤 진행해 주세요.';
    case 'auth/too-many-requests':
      return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    default:
      return error instanceof Error
        ? error.message
        : '인증 처리 중 오류가 발생했습니다.';
  }
}
