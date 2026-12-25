/**
 * Stock storage in Firestore, under shops/{shopId}/stock.
 * firestore.rules decides what is allowed; this file only follows those rules.
 */

import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { ReceiveSource, StockDetails } from "@/core";

export interface StockRecord {
  id: string;
  productName: string;
  nafdacRegNo: string;
  gtin: string;
  batch: string;
  expDate: string;
  mfgDate: string;
  serial: string;
  qty: number;
  source: ReceiveSource;
  status: "active";
  receivedBy: string;
  /** Null for a moment after saving, until the server time arrives. */
  receivedAt: Timestamp | null;
}

/** Saves one received batch. Always "active", always stamped with the server time. */
export async function addStock(shopId: string, uid: string, item: StockDetails): Promise<string> {
  const ref = await addDoc(collection(db, "shops", shopId, "stock"), {
    productName: item.productName,
    nafdacRegNo: item.nafdacRegNo,
    gtin: item.gtin,
    batch: item.batch,
    expDate: item.expDate,
    mfgDate: item.mfgDate,
    serial: item.serial,
    qty: item.qty,
    source: item.source,
    status: "active",
    receivedBy: uid,
    receivedAt: serverTimestamp(),
  });
  return ref.id;
}

/** The most recently received batches, newest first. */
export async function listRecentStock(shopId: string, max = 50): Promise<StockRecord[]> {
  const snap = await getDocs(
    query(collection(db, "shops", shopId, "stock"), orderBy("receivedAt", "desc"), limit(max)),
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StockRecord, "id">) }));
}
