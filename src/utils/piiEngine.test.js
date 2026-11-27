import { describe, expect, it } from 'vitest';
import { isValidCardNumber, isValidLuhn, detectCardBrand } from './luhn.js';
import {
  REDACTION_MODES,
  detectPII,
  isValidIPv4,
  isValidIPv6,
  sanitizeText,
} from './piiEngine.js';
import { sanitizeCSV } from './csvHelper.js';
import { SAMPLE_CSV_TEXT, SAMPLE_NOISY_TEXT } from './sampleData.js';

describe('Luhn Validation Engine (luhn.js)', () => {
  it('validates well-known Luhn-valid test cards with spaces or hyphens', () => {
    expect(isValidLuhn('79927398713')).toBe(true);
    expect(isValidCardNumber('4532-0151-1283-0366')).toBe(true);
    expect(isValidCardNumber('5425 2334 3010 9903')).toBe(true);
    expect(isValidCardNumber('4111111111111111')).toBe(true);
    expect(detectCardBrand('4532-0151-1283-0366')).toBe('Visa');
    expect(detectCardBrand('5425 2334 3010 9903')).toBe('Mastercard');
  });

  it('rejects Luhn-invalid 16-digit IDs, all-zeros, and invalid lengths', () => {
    expect(isValidCardNumber('9988-7766-5544-3321')).toBe(false);
    expect(isValidCardNumber('2345-6789-0123-4567')).toBe(false);
    expect(isValidCardNumber('1234567890123456')).toBe(false);
    expect(isValidCardNumber('0000000000000000')).toBe(false);
    expect(isValidCardNumber('123456789012')).toBe(false); // 12 digits < 13
    expect(isValidLuhn('abc')).toBe(false);
  });
});

describe('PII Detection & Overlap Prevention (piiEngine.js)', () => {
  it('detects RFC emails case-insensitively and avoids partial overlaps', () => {
    const res = detectPII('Contact Priya.Sharma@FinVault.in or 9876543210@company.com');
    expect(res.counts.email).toBe(2);
    expect(res.counts.phone).toBe(0); // phone inside email local-part must not split email
  });

  it('detects Indian & international phones while ignoring timestamps and dates', () => {
    const text =
      'Call +91 98765 43210, 09811223344, 9123456789, or +1 (415) 555-0192. Ignore 2026-11-27T14:32:05Z and 1732705667.';
    const res = detectPII(text);
    expect(res.counts.phone).toBe(4);
  });

  it('validates IPv4 octets (0-255) and IPv6 while rejecting versions and timestamps', () => {
    expect(isValidIPv4('192.168.14.88')).toBe(true);
    expect(isValidIPv4('256.10.1.1')).toBe(false);
    expect(isValidIPv6('2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toBe(true);
    expect(isValidIPv6('fe80::1ff:fe23:4567:890a')).toBe(true);
    expect(isValidIPv6('14:30:05')).toBe(false);
    expect(isValidIPv6('std::vector')).toBe(false);

    const res = detectPII(
      'src=192.168.14.88 invalid=999.10.10.10 v6=fe80::1ff:fe23:4567:890a time=09:15:00 build=v2.4.18.1'
    );
    expect(res.counts.ip).toBe(2);
  });

  it('detects PAN and Aadhaar without colliding with 16-digit cards or tracking IDs', () => {
    const text =
      'PAN ABCDE1234F, Aadhaar 2345 6789 0123 and 8765-4321-0987 and 345678901234. Tracking 2345-6789-0123-4567 and Card 4532-0151-1283-0366.';
    const res = detectPII(text);
    expect(res.counts.pan).toBe(1);
    expect(res.counts.aadhaar).toBe(3);
    expect(res.counts.card).toBe(1);
    expect(res.luhnRejected.length).toBe(1);
    expect(res.luhnRejected[0].value).toBe('2345-6789-0123-4567');
  });

  it('does not misclassify +919876543210 phone as 12-digit Aadhaar', () => {
    const res = detectPII('Mobile: +919876543210');
    expect(res.counts.phone).toBe(1);
    expect(res.counts.aadhaar).toBe(0);
  });

  it('detects contextual Person Names across redaction modes without false positives', () => {
    const text = 'Reporter: Priya Sharma <priya@finvault.in> | Dr. Rohan Verma | Header: Customer Support';
    const full = sanitizeText(text, { mode: REDACTION_MODES.FULL });
    expect(full.counts.name).toBe(2);
    expect(full.sanitizedText).toContain('Reporter: [REDACTED_NAME]');
    expect(full.sanitizedText).toContain('Dr. [REDACTED_NAME]');
    expect(full.sanitizedText).toContain('Customer Support');

    const partial = sanitizeText(text, { mode: REDACTION_MODES.PARTIAL });
    expect(partial.sanitizedText).toContain('P**** S*****');

    const pseudo = sanitizeText(text, { mode: REDACTION_MODES.PSEUDONYM });
    expect(pseudo.sanitizedText).toContain('NAME_01');
    expect(pseudo.sanitizedText).toContain('NAME_02');
  });
});

describe('Three Redaction Modes & Sample Audit', () => {
  it('applies Full Mask cleanly', () => {
    const res = sanitizeText(
      'Email jane@corp.com PAN ABCDE1234F Aadhaar 2345-6789-0123 Card 4111111111111111 IP 192.168.1.5 Phone +91-9876543210',
      { mode: REDACTION_MODES.FULL }
    );
    expect(res.sanitizedText).toBe(
      'Email [REDACTED_EMAIL] PAN [REDACTED_PAN] Aadhaar [REDACTED_AADHAAR] Card [REDACTED_CARD] IP [REDACTED_IP] Phone [REDACTED_PHONE]'
    );
  });

  it('applies Partial Mask preserving verification context', () => {
    const res = sanitizeText(
      'Email john@domain.com Phone +91-9876541234 IP 192.168.10.25 PAN ABCDE1234F Aadhaar 2345 6789 1234 Card 4532-0151-1283-0366',
      { mode: REDACTION_MODES.PARTIAL }
    );
    expect(res.sanitizedText).toContain('j***@domain.com');
    expect(res.sanitizedText).toContain('+91-XXXXXX1234');
    expect(res.sanitizedText).toContain('192.168.***.***');
    expect(res.sanitizedText).toContain('ABCDE****F');
    expect(res.sanitizedText).toContain('XXXX-XXXX-1234');
    expect(res.sanitizedText).toContain('****-****-****-0366');
  });

  it('applies Consistent Pseudonymization deterministically across repeated entities', () => {
    const res = sanitizeText(SAMPLE_NOISY_TEXT, { mode: REDACTION_MODES.PSEUDONYM });
    expect(res.sanitizedText).toContain('USER_01');
    expect(res.sanitizedText).toContain('USER_02');
    expect(res.sanitizedText).toContain('CARD_01');
    // Case-insensitive priya.sharma@finvault.in appears 3 times -> single USER_01 entry
    const priyaEntry = res.mappings.find(
      (m) => m.category === 'email' && m.canonical === 'priya.sharma@finvault.in'
    );
    expect(priyaEntry).toBeDefined();
    expect(priyaEntry.token).toBe('USER_01');
    expect(priyaEntry.occurrences).toBe(3);

    // Luhn-invalid tracking IDs remain untouched
    expect(res.sanitizedText).toContain('9988-7766-5544-3321');
    expect(res.sanitizedText).toContain('2345-6789-0123-4567');
    expect(res.sanitizedText).toContain('1234567890123456');
    expect(res.luhnRejected.length).toBe(3);
  });
});

describe('CSV Structure-Preserving Sanitization (csvHelper.js)', () => {
  it('preserves CSV rows, quoted notes, and shared pseudonym tokens across cells', () => {
    const res = sanitizeCSV(SAMPLE_CSV_TEXT, { mode: REDACTION_MODES.PSEUDONYM });
    const lines = res.sanitizedText.split('\n');
    expect(lines.length).toBe(4);
    expect(lines[0]).toBe(
      'ticket_id,customer_email,phone,pan,aadhaar,payment_or_tracking_id,client_ip,notes'
    );
    // Row 1 and Row 3 share priya.sharma@finvault.in (USER_01) and ABCDE1234F (PAN_01)
    expect(lines[1]).toContain(',USER_01,');
    expect(lines[3]).toContain(',USER_01,');
    expect(lines[1]).toContain(',PAN_01,');
    expect(lines[3]).toContain(',PAN_01,');
    // Quoted notes with commas remain properly quoted
    expect(lines[1]).toContain('"Luhn-valid Visa, repeat user"');
    // Luhn-invalid tracking ID in row 2 is untouched
    expect(lines[2]).toContain(',9988-7766-5544-3321,');
  });
});
