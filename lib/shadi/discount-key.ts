import crypto from "crypto";
import { normalizePhoneKey } from "./timezones";

/**
 * Computes a server-only HMAC-SHA256 digest of a customer's normalized WhatsApp number.
 * Ensures raw phone numbers are never stored inside discount redemption records.
 */
export function computeDiscountCustomerKey(whatsappNumber: string): string {
  const secret = process.env.SHADI_DISCOUNT_HMAC_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      "SHADI_DISCOUNT_HMAC_SECRET is not configured (minimum 16 characters required)."
    );
  }

  const normalized = normalizePhoneKey(whatsappNumber);
  return crypto
    .createHmac("sha256", secret.trim())
    .update(normalized || whatsappNumber.trim())
    .digest("hex");
}

export function isDiscountHmacConfigured(): boolean {
  const secret = process.env.SHADI_DISCOUNT_HMAC_SECRET;
  return Boolean(secret && secret.trim().length >= 16);
}
