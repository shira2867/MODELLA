import { NextResponse } from "next/server";
import {
  findOrCreateUser,
  toPublicUser,
  verifyFirebaseIdToken,
  type FirebaseIdentity,
} from "@/services/server/auth";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
} from "@/services/server/session";

// Cookies used before sessions were signed. Nothing reads them anymore.
function clearLegacyCookies(response: NextResponse) {
  response.cookies.delete("userId");
  response.cookies.delete("authToken");
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const idToken = body?.idToken;

    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json({ error: "ID Token required" }, { status: 400 });
    }

    let identity: FirebaseIdentity;
    try {
      identity = await verifyFirebaseIdToken(idToken);
    } catch (error) {
      console.error("Rejected Firebase token:", error);
      return NextResponse.json({ error: "Invalid login" }, { status: 401 });
    }

    const result = await findOrCreateUser(identity);
    if (!result) {
      return NextResponse.json(
        { error: "Please verify your email before logging in" },
        { status: 403 }
      );
    }

    const user = toPublicUser(result.user);
    const token = await createSessionToken(user.id);
    const response = NextResponse.json({ user, isNew: result.isNew });

    clearLegacyCookies(response);
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: SESSION_MAX_AGE,
      path: "/",
      // "lax" keeps users logged in when they open a shared look link.
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    console.error("Error creating session:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);
  clearLegacyCookies(response);
  return response;
}
