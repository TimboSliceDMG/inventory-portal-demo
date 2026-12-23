export interface ParsedFedExBarcode {
  trackingNumber: string;
  raw: string;
  format: string;
}

/**
 * Extracts a clean FedEx tracking number from 1D Code-128 (34/32/22/20-digit)
 * labels, 2D PDF417 labels, or plain typed/pasted tracking numbers.
 */
export function parseFedExBarcode(rawInput: string): ParsedFedExBarcode {
  const raw = rawInput.trim();
  if (!raw) {
    return { trackingNumber: '', raw: '', format: 'empty' };
  }

  // 1. 2D PDF417 ANSI MH10.8.2 FedEx label (starts with [)> or contains control separators)
  if (raw.includes('[)>') || /[\x1d\x1e]/.test(raw)) {
    const tokens = raw.split(/[\x1d\x1e\r\n]+/);
    for (const token of tokens) {
      const cleaned = token.replace(/\D/g, '');
      // FedEx PDF417 tracking field is typically 12 digits or 15 digits
      if (cleaned.length === 12 || cleaned.length === 15) {
        return { trackingNumber: cleaned, raw, format: 'FedEx 2D PDF417' };
      }
      if (cleaned.length === 34) {
        return { trackingNumber: cleaned.slice(-12), raw, format: 'FedEx 2D (34-digit)' };
      }
    }
  }

  // Strip non-digits for 1D FedEx numeric barcodes
  const digits = raw.replace(/\D/g, '');

  // 2. Standard 34-digit FedEx Ground / Express 1D barcode (last 12 digits = tracking #)
  if (digits.length === 34) {
    return {
      trackingNumber: digits.slice(-12),
      raw,
      format: 'FedEx 34-digit 1D',
    };
  }

  // 3. 32-digit FedEx Express barcode (positions 16..28 or last 12)
  if (digits.length === 32) {
    return {
      trackingNumber: digits.slice(16, 28),
      raw,
      format: 'FedEx 32-digit Express',
    };
  }

  // 4. 22-digit or 20-digit FedEx SmartPost / Ground 96-prefix barcode
  if (digits.length === 22 && digits.startsWith('96')) {
    return {
      trackingNumber: digits.slice(-15),
      raw,
      format: 'FedEx Ground 96-prefix',
    };
  }
  if (digits.length === 20 && digits.startsWith('96')) {
    return {
      trackingNumber: digits.slice(-12),
      raw,
      format: 'FedEx 20-digit 96-prefix',
    };
  }

  // 5. Direct 12-digit or 15-digit FedEx tracking number
  if (digits.length === 12 || digits.length === 15) {
    return {
      trackingNumber: digits,
      raw,
      format: `FedEx ${digits.length}-digit`,
    };
  }

  // 6. Fallback: if longer than 15 digits, grab trailing 12 digits; otherwise return digits or raw
  if (digits.length > 15) {
    return {
      trackingNumber: digits.slice(-12),
      raw,
      format: 'Barcode (trailing 12)',
    };
  }

  return {
    trackingNumber: digits || raw,
    raw,
    format: 'Manual / Direct',
  };
}
