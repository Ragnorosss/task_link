import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
  sendEmailVerification,
} from "firebase/auth";
import { auth } from "../config/firebas.config";

export const authService = {
  register(email: string, password: string) {
    return createUserWithEmailAndPassword(auth, email, password);
  },
  async sendVerificationEmail() {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("User is not authenticated");
    }

    if (user.emailVerified) {
      return;
    }

    await sendEmailVerification(user);
  },

  async checkEmailVerification(): Promise<boolean> {
    const user = auth.currentUser;

    if (!user) {
      return false;
    }

    await user.reload();

    if (auth.currentUser?.uid !== user.uid) {
      return false;
    }

    if (user.emailVerified) {
      await user.getIdToken(true);
    }

    return user.emailVerified;
  },
  async login(email: string, password: string, rememberMe = true) {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

    return signInWithEmailAndPassword(auth, email, password);
  },

  logout() {
    return signOut(auth);
  },

  resetPassword(email: string) {
    return sendPasswordResetEmail(auth, email);
  },
};
