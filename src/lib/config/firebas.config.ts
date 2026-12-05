import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

import { ENV_CONSTANTS } from "./constants.config";

const firebaseConfig = {
  apiKey: ENV_CONSTANTS.FIREBASE.API_KEY,
  authDomain: ENV_CONSTANTS.FIREBASE.AUTH_DOMAIN,
  projectId: ENV_CONSTANTS.FIREBASE.PROJECT_ID,
  storageBucket: ENV_CONSTANTS.FIREBASE.STORAGE_BUCKET,
  messagingSenderId: ENV_CONSTANTS.FIREBASE.MESSAGING_SENDER_ID,
  appId: ENV_CONSTANTS.FIREBASE.APP_ID,
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
