/**
 * Ports: the interfaces the core needs from the outside world (ADR 0002).
 * Adapters in other folders implement them for Firestore, WhatsApp, Solana
 * and AI models. Nothing here may import an SDK.
 */

import type { AlertRule, MatchResult, StockItem } from "./types";

export interface StockRepository {
  /** Active stock whose product could be covered by the alert. */
  findCandidates(rule: AlertRule): Promise<StockItem[]>;
  save(item: StockItem): Promise<void>;
  setStatus(itemId: string, shopId: string, status: StockItem["status"]): Promise<void>;
}

export interface AlertRepository {
  listActive(): Promise<AlertRule[]>;
  get(id: string): Promise<AlertRule | null>;
}

export interface OutgoingAlert {
  shopId: string;
  rule: AlertRule;
  matches: MatchResult[];
  idempotencyKey: string;
}

export interface Notifier {
  sendAlert(message: OutgoingAlert): Promise<{ messageId: string }>;
}

export interface ChainAnchor {
  /** Records the hashes of an approved alert. Returns the transaction signature. */
  anchorAlert(input: {
    alertId: string;
    category: string;
    contentHash: string;
    sourceHash: string;
  }): Promise<string>;
  /** Records a shop's response as a commitment hash. Returns the signature. */
  anchorAck(input: {
    alertId: string;
    shopHash: string;
    status: number;
    commitment: string;
  }): Promise<string>;
}

export interface PackPhotoFields {
  productName?: string;
  nafdacRegNo?: string;
  batch?: string;
  mfgDate?: string;
  expDate?: string;
  confidence: Record<string, number>;
}

export interface Extractor {
  /** Reads printed fields from a pack photo. A person always confirms the result. */
  readPackPhoto(imageBytes: Uint8Array, mimeType: string): Promise<PackPhotoFields>;
}
