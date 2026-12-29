import { getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import appletConfig from '../../firebase-applet-config.json';

function readEnv(key: string): string {
  const meta = import.meta as ImportMeta & { env?: Record<string, string | undefined> };
  const val = meta?.env?.[key];
  return typeof val === 'string' ? val.trim() : '';
}

export const firebaseConfig: FirebaseOptions = {
  apiKey: readEnv('VITE_FIREBASE_API_KEY') || appletConfig.apiKey,
  authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN') || appletConfig.authDomain,
  projectId: readEnv('VITE_FIREBASE_PROJECT_ID') || appletConfig.projectId,
  storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET') || appletConfig.storageBucket,
  messagingSenderId:
    readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') || appletConfig.messagingSenderId,
  appId: readEnv('VITE_FIREBASE_APP_ID') || appletConfig.appId,
  ...(readEnv('VITE_FIREBASE_MEASUREMENT_ID') || appletConfig.measurementId
    ? { measurementId: readEnv('VITE_FIREBASE_MEASUREMENT_ID') || appletConfig.measurementId }
    : {}),
};

export const firestoreDatabaseId: string =
  readEnv('VITE_FIREBASE_DATABASE_ID') || appletConfig.firestoreDatabaseId || '(default)';

export const firebaseApp: FirebaseApp =
  getApps().length > 0 ? getApps()[0]! : initializeApp(firebaseConfig);

function createFirestore(): Firestore {
  try {
    return initializeFirestore(
      firebaseApp,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firestoreDatabaseId
    );
  } catch {
    return getFirestore(firebaseApp, firestoreDatabaseId);
  }
}

export const db: Firestore = createFirestore();
export const auth: Auth = getAuth(firebaseApp);
