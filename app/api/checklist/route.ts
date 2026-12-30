import { NextResponse } from "next/server";
import {
  addChecklistItem,
  getChecklistItems,
  updateChecklistItem,
  deleteChecklistItem,
} from "@/services/server/checkList";
import { ObjectId } from "mongodb";
import { getSessionUserId } from "@/services/server/auth";

export async function GET(req: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }


    const items = await getChecklistItems(userId);
    return NextResponse.json(items);
  } catch (err) {
    console.error("Error fetching checklist items:", err);
    return NextResponse.json(
      { message: "Error fetching items" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { text } = await req.json();
    if (typeof text !== "string" || !text.trim()) {
      return NextResponse.json({ message: "Missing text" }, { status: 400 });
    }

    const result = await addChecklistItem({ userId, text });

    return NextResponse.json({
      userId,
      text,
      _id: result.insertedId.toString(),
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Error adding checklist item:", err);
    return NextResponse.json({ message: "Error adding item" }, { status: 500 });
  }
}


export async function PUT(req: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }
    const body = await req.json();
    const { id, text, completed } = body;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Missing or invalid id" },
        { status: 400 }
      );
    }

    const updated = await updateChecklistItem(id, userId, {
      ...(typeof text === "string" && { text }),
      ...(typeof completed === "boolean" && { completed }),
    });

    if (updated.matchedCount === 0) {
      return NextResponse.json({ message: "Item not found" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Item updated",
      item: {
        _id: id,
        text,
        completed,
        userId,
      },
    });
  } catch (err) {
    console.error("Error updating checklist item:", err);
    return NextResponse.json(
      { message: "Error updating item" },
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

    const result = await deleteChecklistItem(id, userId);
    if (result.deletedCount === 0) {
      return NextResponse.json({ message: "Item not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Item deleted successfully" });
  } catch (err) {
    console.error("Error deleting checklist item:", err);
    return NextResponse.json(
      { message: "Error deleting item" },
      { status: 500 }
    );
  }
}
