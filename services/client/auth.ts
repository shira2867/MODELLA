import type { User } from "firebase/auth";

export type SessionUser = {
  id: string;
  name: string | null;
  email: string | null;
  profileImage: string | null;
  gender: "male" | "female" | null;
};

/** Trades a signed-in Firebase user for a server session cookie. */
export async function createSession(
  firebaseUser: User
): Promise<{ user: SessionUser; isNew: boolean }> {
  const idToken = await firebaseUser.getIdToken();
  const res = await fetch("/api/auth/set-cookie", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || "Login failed");
  return data;
}

export async function deleteSession() {
  const res = await fetch("/api/auth/set-cookie", { method: "DELETE" });
  if (!res.ok) throw new Error("Logout failed");
}
