"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "@/app/firebase/config";
import { useUserStore } from "@/store/userStore";
import { createSession } from "@/services/client/auth";
import { useToast } from "@/app/Components/Toast/ToastProvider";

export function useGoogleAuth() {
  const router = useRouter();
  const setUser = useUserStore((state) => state.setUser);
  const setUserId = useUserStore((state) => state.setUserId);
  const { showToast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signInWithGoogle = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Firebase popup
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;

      // 2. השרת מאמת את הטוקן, יוצר משתמש אם צריך ופותח session
      const { user: dbUser } = await createSession(firebaseUser);

      // בדיקה אם הפרופיל מלא
      const isProfileComplete = !!dbUser.name && !!dbUser.gender;

      // 3. לשמור ב־Zustand
      const { id, ...profile } = dbUser;
      setUser({
        ...profile,
        name: profile.name ?? firebaseUser.displayName ?? null,
        profileImage: profile.profileImage ?? firebaseUser.photoURL ?? null,
      });
      setUserId(id);

      // 4. ניווט
      const redirectLookId = localStorage.getItem("redirectLookId");
      if (redirectLookId) {
        localStorage.removeItem("redirectLookId");
        router.replace(`/sharelookpersonal/${redirectLookId}`);
      } else if (!isProfileComplete) {
        router.push("/complete-profile");
      } else {
        router.replace("/home");
      }

      showToast(
        isProfileComplete ? "Welcome back!" : "Account created successfully",
        "success"
      );
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Google login failed");
      showToast(err?.message || "Google login failed", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return { signInWithGoogle, isLoading, error };
}
