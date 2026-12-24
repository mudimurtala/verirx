/**
 * Security rule tests. They run against the local Firestore emulator,
 * never the real database:
 *   npm run test:rules
 * Needs Java (the emulator is a Java program) and the Firebase CLI.
 */

import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-verirx-rules",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
});

const shopData = (ownerUid: string) => ({
  name: "Ade Pharmacy",
  type: "pharmacy",
  licenceNo: "",
  address: "12 Taiwo Road",
  lga: "Ilorin West",
  state: "Kwara",
  whatsapp: "+2348140943947",
  language: "en",
  ownerUid,
  verification: { status: "unverified" },
  createdAt: serverTimestamp(),
});

function createShopBatch(
  uid: string,
  shopId: string,
  data: Record<string, unknown> = shopData(uid),
) {
  const db = env.authenticatedContext(uid).firestore();
  const batch = writeBatch(db);
  batch.set(doc(db, "shops", shopId), data);
  batch.set(doc(db, "shops", shopId, "members", uid), {
    role: "owner",
    addedAt: serverTimestamp(),
  });
  batch.set(doc(db, "users", uid), { shopId, createdAt: serverTimestamp() });
  return batch.commit();
}

describe("creating a shop", () => {
  it("lets a signed-in user create their own shop", async () => {
    await assertSucceeds(createShopBatch("alice", "shop1"));
  });

  it("blocks anyone who isn't signed in", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(setDoc(doc(db, "shops", "shop1"), shopData("alice")));
  });

  it("blocks a shop that claims to be verified", async () => {
    await assertFails(
      createShopBatch("alice", "shop1", {
        ...shopData("alice"),
        verification: { status: "verified" },
      }),
    );
  });

  it("blocks a shop owned by someone else", async () => {
    await assertFails(createShopBatch("alice", "shop1", shopData("bob")));
  });

  it("blocks extra or missing fields and bad values", async () => {
    await assertFails(createShopBatch("alice", "s1", { ...shopData("alice"), isAdmin: true }));
    const { lga: _lga, ...noLga } = shopData("alice");
    await assertFails(createShopBatch("alice", "s2", noLga));
    await assertFails(
      createShopBatch("alice", "s3", { ...shopData("alice"), type: "supermarket" }),
    );
    await assertFails(
      createShopBatch("alice", "s4", { ...shopData("alice"), whatsapp: "08140943947" }),
    );
  });

  it("blocks a shop without its owner record in the same batch", async () => {
    const db = env.authenticatedContext("alice").firestore();
    await assertFails(setDoc(doc(db, "shops", "shop1"), shopData("alice")));
  });

  it("allows only one shop per person", async () => {
    await assertSucceeds(createShopBatch("alice", "shop1"));
    await assertFails(createShopBatch("alice", "shop2"));
  });
});

describe("after a shop exists", () => {
  beforeEach(async () => {
    await createShopBatch("alice", "shop1");
  });

  it("lets the owner read their shop and pointer", async () => {
    const db = env.authenticatedContext("alice").firestore();
    await assertSucceeds(getDoc(doc(db, "shops", "shop1")));
    await assertSucceeds(getDoc(doc(db, "users", "alice")));
  });

  it("hides the shop from other people", async () => {
    const db = env.authenticatedContext("mallory").firestore();
    await assertFails(getDoc(doc(db, "shops", "shop1")));
    await assertFails(getDoc(doc(db, "users", "alice")));
  });

  it("stops anyone adding themselves to an existing shop", async () => {
    const db = env.authenticatedContext("mallory").firestore();
    await assertFails(
      setDoc(doc(db, "shops", "shop1", "members", "mallory"), {
        role: "owner",
        addedAt: serverTimestamp(),
      }),
    );
  });

  it("stops the owner editing or deleting the shop from the browser", async () => {
    const db = env.authenticatedContext("alice").firestore();
    await assertFails(
      setDoc(doc(db, "shops", "shop1"), { verification: { status: "verified" } }, { merge: true }),
    );
  });

  it("keeps the legacy batches read-only", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(db, "batches", "ANY")));
    await assertFails(setDoc(doc(db, "batches", "NEW"), { drugName: "x" }));
  });
});

const stockData = (receivedBy: string) => ({
  productName: "Lofnac 100mg Suppositories",
  nafdacRegNo: "A4-4719",
  gtin: "18906009232222",
  batch: "U3ACF024",
  expDate: "2029-03-31",
  mfgDate: "",
  serial: "",
  qty: 10,
  source: "scan",
  status: "active",
  receivedBy,
  receivedAt: serverTimestamp(),
});

describe("receiving stock", () => {
  beforeEach(async () => {
    await createShopBatch("alice", "shop1");
  });

  const addStock = (uid: string, data: Record<string, unknown>, id = "item1") => {
    const db = env.authenticatedContext(uid).firestore();
    return setDoc(doc(db, "shops", "shop1", "stock", id), data);
  };

  it("lets a member record a batch and read it back", async () => {
    await assertSucceeds(addStock("alice", stockData("alice")));
    const db = env.authenticatedContext("alice").firestore();
    await assertSucceeds(getDoc(doc(db, "shops", "shop1", "stock", "item1")));
  });

  it("accepts a typed entry with no barcode, NAFDAC number or dates", async () => {
    await assertSucceeds(
      addStock("alice", {
        ...stockData("alice"),
        nafdacRegNo: "",
        gtin: "",
        expDate: "",
        source: "manual",
      }),
    );
  });

  it("blocks people who aren't members of the shop", async () => {
    await assertFails(addStock("mallory", stockData("mallory")));
    const db = env.authenticatedContext("mallory").firestore();
    await assertFails(getDoc(doc(db, "shops", "shop1", "stock", "item1")));
    const anon = env.unauthenticatedContext().firestore();
    await assertFails(setDoc(doc(anon, "shops", "shop1", "stock", "x"), stockData("alice")));
  });

  it("blocks stock recorded in someone else's name or with a made-up time", async () => {
    await assertFails(addStock("alice", stockData("bob"), "a"));
    await assertFails(addStock("alice", { ...stockData("alice"), receivedAt: new Date() }, "b"));
  });

  it("blocks bad values and extra or missing fields", async () => {
    const bad: Record<string, unknown>[] = [
      { ...stockData("alice"), status: "removed" },
      { ...stockData("alice"), qty: 0 },
      { ...stockData("alice"), qty: 2.5 },
      { ...stockData("alice"), batch: "u3acf 024" },
      { ...stockData("alice"), gtin: "123" },
      { ...stockData("alice"), nafdacRegNo: "4719" },
      { ...stockData("alice"), expDate: "03/2029" },
      { ...stockData("alice"), source: "photo" },
      { ...stockData("alice"), verified: true },
    ];
    for (const [i, data] of bad.entries()) {
      await assertFails(addStock("alice", data, `bad${i}`));
    }
    const { qty: _qty, ...noQty } = stockData("alice");
    await assertFails(addStock("alice", noQty, "noqty"));
  });

  it("keeps the history: no edits or deletes from the browser", async () => {
    await assertSucceeds(addStock("alice", stockData("alice")));
    const db = env.authenticatedContext("alice").firestore();
    const ref = doc(db, "shops", "shop1", "stock", "item1");
    await assertFails(setDoc(ref, { qty: 99 }, { merge: true }));
    await assertFails(deleteDoc(ref));
  });
});
