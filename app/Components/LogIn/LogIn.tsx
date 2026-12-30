"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { useUserStore } from "@/store/userStore";
import { useMutation } from "@tanstack/react-query";
import styles from "./Login.module.css";
import { FormData } from "../../../types/userTypes";
import { auth } from "@/app/firebase/config";
import { createSession, SessionUser } from "@/services/client/auth";
import { useGoogleAuth } from "@/services/server/useGoogleAuth";

const INVALID_LOGIN_CODES = [
  "auth/invalid-credential",
  "auth/user-not-found",
  "auth/wrong-password",
];

export default function LoginForm() {
  const { register, handleSubmit, getValues } = useForm<FormData>();
  const router = useRouter();
  const setUser = useUserStore((state) => state.setUser);
  const setUserId = useUserStore((state) => state.setUserId);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSendingReset, setIsSendingReset] = useState(false);

  // Unified Google auth hook (shared between Login and Signup)
  const {
    signInWithGoogle,
    isLoading: isGoogleLoading,
    error: googleError,
  } = useGoogleAuth();

  /**
   * Email/password login mutation.
   * Google login is NOT handled here anymore (only in useGoogleAuth).
   */
  const loginMutation = useMutation<SessionUser, any, FormData>({
    mutationFn: async (data) => {
      // 1. Firebase checks the password
      const userCredential = await signInWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );

      // 2. The server verifies the Firebase token and opens a session
      const { user } = await createSession(userCredential.user);
      return user;
    },

    onSuccess: ({ id, ...user }) => {
      // 3. Store user in Zustand
      setUser(user);
      setUserId(id);

      // 4. Redirect logic for email/password login
      const redirectLookId = localStorage.getItem("redirectLookId");
      if (redirectLookId) {
        localStorage.removeItem("redirectLookId");
        router.replace(`/sharelookpersonal/${redirectLookId}`);
      } else {
        router.replace("/home");
      }
    },

    onError: (err: any) => {
      console.error(err);
      setErrorMessage(
        INVALID_LOGIN_CODES.includes(err?.code)
          ? "Incorrect email or password."
          : err?.message || "Login failed"
      );
    },
  });

  // Trigger Google unified flow
  const handleGoogleLogin = () => {
    setErrorMessage("");
    setSuccessMessage("");
    signInWithGoogle();
  };

  // Trigger email/password login
  const handleEmailLogin = (data: FormData) => {
    setErrorMessage("");
    setSuccessMessage("");
    loginMutation.mutate(data);
  };

  // Forgot password (email-based reset)
  const handleForgotPassword = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    const email = getValues("email");

    if (!email) {
      setErrorMessage("Please enter your email first.");
      return;
    }

    try {
      setIsSendingReset(true);
      await sendPasswordResetEmail(auth, email);
      setSuccessMessage("Password reset email sent. Check your inbox.");
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to send reset email.");
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className={styles.loginPage}>
      <div className={styles.localHeader}>
        <Image src="/logo.png" alt="Project Logo" width={210} height={210} />
      </div>

      <div className={styles.container}>
        <form onSubmit={handleSubmit(handleEmailLogin)} className={styles.form}>
          <h2>Login</h2>

          {/* Google login button (uses shared hook) */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            className={styles.googleButton}
            disabled={isGoogleLoading}
          >
            {isGoogleLoading ? (
              "Logging in..."
            ) : (
              <>
                <Image src="/google.png" alt="Google" width={18} height={18} />
                Continue with Google
              </>
            )}
          </button>

          <div className={styles.orDivider}>Or</div>

          {/* Email/password inputs */}
          <input
            {...register("email")}
            placeholder="Email address"
            className={styles.input}
          />
          <input
            {...register("password")}
            type="password"
            placeholder="Password"
            className={styles.input}
          />

          {/* Forgot password handler */}
          <button
            type="button"
            onClick={handleForgotPassword}
            className={styles.forgotPasswordButton}
            disabled={isSendingReset}
          >
            {isSendingReset ? "Sending reset link..." : "Forgot your password?"}
          </button>

          {/* Show either email/password error or Google error */}
          {(errorMessage || googleError) && (
            <p className={styles.error}>{errorMessage || googleError}</p>
          )}
          {successMessage && <p className={styles.success}>{successMessage}</p>}

          {/* Email/password login submit */}
          <button
            type="submit"
            className={styles.button}
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? "Logging in..." : "Login"}
          </button>

          <p className={styles.signupLink}>
            Don't have an account? <a href="/register">Sign up here</a>
          </p>
        </form>
      </div>
    </div>
  );
}
