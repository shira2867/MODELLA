import { cookies } from "next/headers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { usersCollection } from "./users";
import { SESSION_COOKIE, readSessionToken } from "./session";

// Must match projectId in app/firebase/config.ts
const FIREBASE_PROJECT_ID = "modella-7c7bf";

const firebaseKeys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
  )
);

export type FirebaseIdentity = {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
};

/** The only trusted source for "who is making this request". */
export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  return readSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}

/** Throws if the token was not issued by our Firebase project. */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<FirebaseIdentity> {
  const { payload } = await jwtVerify(idToken, firebaseKeys, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    audience: FIREBASE_PROJECT_ID,
    requiredClaims: ["sub", "exp", "iat"],
  });

  if (!payload.sub || typeof payload.email !== "string" || !payload.email) {
    throw new Error("Firebase token has no user id or email");
  }

  return {
    uid: payload.sub,
    email: payload.email,
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === "string" ? payload.name : null,
    picture: typeof payload.picture === "string" ? payload.picture : null,
  };
}

/**
 * Finds the user that belongs to a verified Firebase identity, or creates one.
 * Returns null if the email already belongs to a different Firebase account.
 */
export async function findOrCreateUser(identity: FirebaseIdentity) {
  const col = await usersCollection();
  const now = new Date();

  const existing =
    (await col.findOne({ firebaseUid: identity.uid })) ??
    (await col.findOne({ email: identity.email }));

  if (!existing) {
    const newUser = {
      email: identity.email,
      firebaseUid: identity.uid,
      name: identity.name,
      profileImage: identity.picture,
      createdAt: now,
      updatedAt: now,
    };
    const result = await col.insertOne(newUser);
    return { user: { ...newUser, _id: result.insertedId }, isNew: true };
  }

  if (existing.firebaseUid !== identity.uid) {
    // Users created before this field existed are linked on their first login.
    if (existing.firebaseUid && !identity.emailVerified) return null;

    await col.updateOne(
      { _id: existing._id },
      { $set: { firebaseUid: identity.uid, updatedAt: now } }
    );
  }

  return { user: existing, isNew: false };
}

/** The user fields that are safe to send to the browser. */
export function toPublicUser(user: any) {
  return {
    id: user._id.toString() as string,
    name: user.name ?? null,
    email: user.email ?? null,
    profileImage: user.profileImage ?? null,
    gender: user.gender ?? null,
  };
}
