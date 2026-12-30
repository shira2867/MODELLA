import { NextResponse } from "next/server";
import {
  addClothingItem,
  getAllClothingItem,
} from "@/services/server/clothing";
import { deleteClothing } from "@/services/server/clothing";
import { looksCollection } from "@/services/server/looks";
import { ObjectId } from "mongodb";
import { getSessionUserId } from "@/services/server/auth";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { category, thickness, style, imageUrl, color, colorName } =
      await req.json();
    const result = await addClothingItem({
      userId,
      category,
      thickness,
      style,
      imageUrl,
      color,
      colorName,
    });
    return NextResponse.json({ message: "Item added", id: result.insertedId });
  } catch (error) {
    console.error("Error adding clothing:", error);
    return NextResponse.json({ message: "Error saving item" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const url = new URL(req.url);
    const itemId = url.searchParams.get("id");


    const looksCol = await looksCollection();

    if (itemId) {
      const relatedLooks = await looksCol
        .find({ userId, "items._id": itemId })
        .toArray();
      return NextResponse.json({ lookNames: relatedLooks.map((l) => l._id) });
    }

    const items = await getAllClothingItem(userId);
    return NextResponse.json(items);

  } catch (err) {
    console.error("Error fetching clothing or related looks:", err);
    return NextResponse.json(
      { message: "Error fetching data" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id || !ObjectId.isValid(id))
      return NextResponse.json(
        { message: "Missing or invalid id" },
        { status: 400 }
      );

    const result = await deleteClothing(id, userId);
    if (result.deletedCount === 0) {
      return NextResponse.json({ message: "Item not found" }, { status: 404 });
    }

    const looksCol = await looksCollection();
    const ownLooks = { userId, "items._id": id };

    const relatedLooks = await looksCol.find(ownLooks).toArray();
    await looksCol.deleteMany(ownLooks);

    return NextResponse.json({
      message: "Item and related looks deleted successfully",
      deletedLooks: relatedLooks.map((l) => l._id),
    });
  } catch (error) {
    console.error("Error deleting clothing:", error);
    return NextResponse.json(
      { message: "Error deleting item" },
      { status: 500 }
    );
  }
}
