import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";

import { ENV_CONSTANTS } from "./constants.config";

const useEmulators = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

const firebaseConfig = useEmulators
  ? {
      apiKey: "demo-api-key",
      authDomain: "demo-tasklink.firebaseapp.com",
      projectId: "demo-tasklink",
      appId: "demo-tasklink-app",
    }
  : {
      apiKey: ENV_CONSTANTS.FIREBASE.API_KEY,
      authDomain: ENV_CONSTANTS.FIREBASE.AUTH_DOMAIN,
      projectId: ENV_CONSTANTS.FIREBASE.PROJECT_ID,
      storageBucket: ENV_CONSTANTS.FIREBASE.STORAGE_BUCKET,
      messagingSenderId: ENV_CONSTANTS.FIREBASE.MESSAGING_SENDER_ID,
      appId: ENV_CONSTANTS.FIREBASE.APP_ID,
    };

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

if (useEmulators && typeof window !== "undefined") {
  if (!auth.emulatorConfig) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });

    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
}
