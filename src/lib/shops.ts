/**
 * Shop storage in Firestore. firestore.rules decides what is allowed;
 * this file only follows those rules.
 */

import { collection, doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Language, ShopDetails, ShopType } from "@/core";

export interface Shop {
  id: string;
  name: string;
  type: ShopType;
  licenceNo: string;
  address: string;
  lga: string;
  state: string;
  whatsapp: string;
  language: Language;
  verification: { status: "unverified" | "pending" | "verified" | "revoked" };
}

/** The shop this user owns, or null if they haven't created one. */
export async function getMyShop(uid: string): Promise<Shop | null> {
  const pointer = await getDoc(doc(db, "users", uid));
  if (!pointer.exists()) return null;
  const shopId = pointer.data()["shopId"];
  if (typeof shopId !== "string") return null;
  const snap = await getDoc(doc(db, "shops", shopId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Shop, "id">) };
}

/**
 * Creates the shop, the owner record and the user's pointer in one batch,
 * so either all three are saved or none are.
 */
export async function createShop(uid: string, details: ShopDetails): Promise<string> {
  const shopRef = doc(collection(db, "shops"));
  const batch = writeBatch(db);
  batch.set(shopRef, {
    ...details,
    ownerUid: uid,
    verification: { status: "unverified" },
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, "shops", shopRef.id, "members", uid), {
    role: "owner",
    addedAt: serverTimestamp(),
  });
  batch.set(doc(db, "users", uid), { shopId: shopRef.id, createdAt: serverTimestamp() });
  await batch.commit();
  return shopRef.id;
}
