import crypto from "crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes ambiguous 0/O/1/I

/**
 * Generates a unique, human-readable inquiry code server-side.
 * Format: SHD-YYYY-XXXXXX (e.g., SHD-2026-K9M4P2)
 */
export function generateInquiryCode(date = new Date()): string {
  const year = date.getUTCFullYear();
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `SHD-${year}-${suffix}`;
}
