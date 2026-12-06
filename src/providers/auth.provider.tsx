"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { onAuthStateChanged, type User } from "firebase/auth";

import { auth } from "@/lib/config/firebas.config";
import { userService } from "@/lib/firebase/user.service";

import type { UserProfile } from "@/types/user";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let requestId = 0;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      const currentRequestId = ++requestId;

      setIsLoading(true);
      setError(null);
      setProfile(null);
      setUser(currentUser);

      try {
        if (!currentUser) {
          return;
        }

        await userService.createProfile(currentUser);

        const userProfile = await userService.getProfile(currentUser.uid);

        if (currentRequestId !== requestId) {
          return;
        }

        if (!userProfile) {
          throw new Error("User profile not found");
        }

        setProfile(userProfile);
      } catch (error) {
        if (currentRequestId !== requestId) {
          return;
        }

        console.error("Failed to load user profile:", error);

        setError("Unable to load your profile.");
      } finally {
        if (currentRequestId === requestId) {
          setIsLoading(false);
        }
      }
    });

    return () => {
      requestId++;
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
