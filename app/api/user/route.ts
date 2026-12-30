import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getSessionUserId, toPublicUser } from "@/services/server/auth";
import { usersCollection } from "@/services/server/users";

/** Returns the logged-in user only. */
export async function GET() {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const col = await usersCollection();
    const user = await col.findOne({ _id: new ObjectId(userId) });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
