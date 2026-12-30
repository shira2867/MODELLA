import { signOut } from "firebase/auth";
import { auth } from "./config";
import { useUserStore } from "@/store/userStore";
import { deleteSession } from "@/services/client/auth";

export async function signOutUser() {
  // End the server session first; it is what grants access to the data.
  await deleteSession();
  await signOut(auth).catch(console.error);
  useUserStore.getState().clearUser();
}
