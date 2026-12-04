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
import { doc, getDoc, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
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
