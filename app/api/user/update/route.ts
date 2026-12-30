import { NextResponse } from "next/server";
import { getSessionUserId } from "@/services/server/auth";
import { usersCollection } from "@/services/server/users";
import { ObjectId } from "mongodb";

export async function PUT(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, gender, profileImage } = await req.json();

    const col = await usersCollection();

    const result = await col.updateOne(
      { _id: new ObjectId(userId) },
      {
        $set: {
          ...(name !== undefined && { name }),
          ...(gender !== undefined && { gender }),
          ...(profileImage !== undefined && { profileImage }),
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
