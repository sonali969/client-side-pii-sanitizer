import { detectCardBrand, isValidCardNumber, normalizeCardDigits } from './luhn.js';

/**
 * Supported redaction modes.
 */
export const REDACTION_MODES = {
  FULL: 'full',
  PARTIAL: 'partial',
  PSEUDONYM: 'pseudonym',
};

/**
 * Category metadata, badge styles, redaction templates, and overlap priority.
 * Lower priority number wins if two detections overlap.
 */
export const PII_CATEGORIES = {
  card: {
    key: 'card',
    label: 'Credit Card Numbers',
    shortLabel: 'CARD',
    fullToken: '[REDACTED_CARD]',
    pseudoPrefix: 'CARD',
    priority: 1,
    badgeClass: 'bg-emerald-400/12 text-emerald-300 border-emerald-400/35',
    highlightClass: 'bg-emerald-400/20 text-emerald-100 border-b-2 border-emerald-400',
    dotClass: 'bg-emerald-400',
  },
  email: {
    key: 'email',
    label: 'Email Addresses',
    shortLabel: 'EMAIL',
    fullToken: '[REDACTED_EMAIL]',
    pseudoPrefix: 'USER',
    priority: 2,
    badgeClass: 'bg-[#35D6F2]/12 text-[#35D6F2] border-[#35D6F2]/35',
    highlightClass: 'bg-[#35D6F2]/20 text-cyan-100 border-b-2 border-[#35D6F2]',
    dotClass: 'bg-[#35D6F2]',
  },
  ip: {
    key: 'ip',
    label: 'IP Addresses',
    shortLabel: 'IP',
    fullToken: '[REDACTED_IP]',
    pseudoPrefix: 'IP',
    priority: 3,
    badgeClass: 'bg-indigo-400/12 text-indigo-300 border-indigo-400/35',
    highlightClass: 'bg-indigo-400/20 text-indigo-100 border-b-2 border-indigo-400',
    dotClass: 'bg-indigo-400',
  },
  pan: {
    key: 'pan',
    label: 'Indian PAN',
    shortLabel: 'PAN',
    fullToken: '[REDACTED_PAN]',
    pseudoPrefix: 'PAN',
    priority: 4,
    badgeClass: 'bg-rose-400/12 text-rose-300 border-rose-400/35',
    highlightClass: 'bg-rose-400/20 text-rose-100 border-b-2 border-rose-400',
    dotClass: 'bg-rose-400',
  },
  aadhaar: {
    key: 'aadhaar',
    label: 'Indian Aadhaar',
    shortLabel: 'AADHAAR',
    fullToken: '[REDACTED_AADHAAR]',
    pseudoPrefix: 'AADHAAR',
    priority: 5,
    badgeClass: 'bg-orange-400/12 text-orange-300 border-orange-400/35',
    highlightClass: 'bg-orange-400/20 text-orange-100 border-b-2 border-orange-400',
    dotClass: 'bg-orange-400',
  },
  phone: {
    key: 'phone',
    label: 'Phone Numbers',
    shortLabel: 'PHONE',
    fullToken: '[REDACTED_PHONE]',
    pseudoPrefix: 'PHONE',
    priority: 6,
    badgeClass: 'bg-amber-400/12 text-amber-300 border-amber-400/35',
    highlightClass: 'bg-amber-400/20 text-amber-100 border-b-2 border-amber-400',
    dotClass: 'bg-amber-400',
  },
  name: {
    key: 'name',
    label: 'Names',
    shortLabel: 'NAME',
    fullToken: '[REDACTED_NAME]',
    pseudoPrefix: 'NAME',
    priority: 7,
    badgeClass: 'bg-sky-400/12 text-sky-300 border-sky-400/35',
    highlightClass: 'bg-sky-400/20 text-sky-100 border-b-2 border-sky-400',
    dotClass: 'bg-sky-400',
  },
};

export const CATEGORY_ORDER = ['email', 'phone', 'name', 'ip', 'card', 'pan', 'aadhaar'];

export const DEFAULT_ENABLED_CATEGORIES = {
  email: true,
  phone: true,
  name: true,
  ip: true,
  pan: true,
  aadhaar: true,
  card: true,
};

/**
 * Validates an IPv4 address string (0-255 per octet, no leading zeros).
 * @param {string} value
 * @returns {boolean}
 */
export function isValidIPv4(value) {
  const parts = value.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^(?:0|[1-9]\d{0,2})$/.test(part)) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

/**
 * Validates an IPv6 address string according to RFC 4291 structure.
 * Rejects timestamps like 14:30:05 and namespace syntax like std::vector.
 * @param {string} value
 * @returns {boolean}
 */
export function isValidIPv6(value) {
  if (!value || !value.includes(':') || !/[0-9a-fA-F]/.test(value)) {
    return false;
  }
  if (value.includes(':::')) return false;

  const doubleColonParts = value.split('::');
  if (doubleColonParts.length > 2) return false;

  const validateGroups = (segment) => {
    if (segment === '') return [];
    const groups = segment.split(':');
    for (const g of groups) {
      if (!/^[0-9a-fA-F]{1,4}$/.test(g)) return null;
    }
    return groups;
  };

  if (doubleColonParts.length === 1) {
    const groups = validateGroups(doubleColonParts[0]);
    return groups !== null && groups.length === 8;
  }

  const left = validateGroups(doubleColonParts[0]);
  const right = validateGroups(doubleColonParts[1]);
  if (left === null || right === null) return false;

  return left.length + right.length < 8;
}

/**
 * Validates RFC-like email local & domain parts to avoid edge-case false positives.
 * @param {string} value
 * @returns {boolean}
 */
function isValidEmailCandidate(value) {
  const atIdx = value.indexOf('@');
  if (atIdx <= 0) return false;
  const local = value.slice(0, atIdx);
  const domain = value.slice(atIdx + 1);
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (local.length > 64 || domain.length > 253) return false;
  return true;
}

/**
 * Checks whether a 12-digit Aadhaar candidate sits inside a larger 16+ digit sequence
 * (such as space/hyphen-separated credit cards or tracking IDs).
 * @param {string} text
 * @param {number} start
 * @param {number} end
 * @returns {boolean}
 */
function isEmbeddedInLongerNumericSequence(text, start, end) {
  const before = text.slice(Math.max(0, start - 6), start);
  const after = text.slice(end, Math.min(text.length, end + 6));
  if (/(?:\d{2,}[ -])$/.test(before)) return true;
  if (/^(?:[ -]\d{2,})/.test(after)) return true;
  return false;
}

/**
 * Collects raw candidate matches for each enabled category before overlap resolution.
 * Also collects Luhn-rejected card-like sequences for audit transparency.
 *
 * @param {string} text
 * @param {Record<string, boolean>} enabledCategories
 * @returns {{ candidates: Array<object>, luhnRejected: Array<object> }}
 */
function collectCandidates(text, enabledCategories) {
  const candidates = [];
  const luhnRejected = [];

  if (!text) {
    return { candidates, luhnRejected };
  }

  // 1. Credit Cards (13-19 digits, optional consistent spaces/hyphens, mandatory Luhn validation)
  if (enabledCategories.card) {
    const cardRegex =
      /(?<!\d)(?<!\d\.)(?:\d{4}(?:[ -]\d{4}){2,3}(?:[ -]\d{1,3})?|\d{4}[ -]\d{6}[ -]\d{4,5}|\d{13,19})(?!\d)(?!\.\d)/g;
    let match;
    while ((match = cardRegex.exec(text)) !== null) {
      const raw = match[0];
      const digits = normalizeCardDigits(raw);
      if (digits.length < 13 || digits.length > 19) continue;

      const start = match.index;
      const end = start + raw.length;

      // Avoid matching ISO timestamps/dates if somehow adjacent
      if (isValidCardNumber(raw)) {
        candidates.push({
          category: 'card',
          start,
          end,
          value: raw,
          canonical: digits,
          meta: {
            luhnStatus: 'PASSED',
            brand: detectCardBrand(digits),
          },
        });
      } else {
        luhnRejected.push({
          category: 'rejected_card',
          start,
          end,
          value: raw,
          meta: {
            luhnStatus: 'FAILED',
            digitCount: digits.length,
          },
        });
      }
    }
  }

  // 2. Emails (case-insensitive; exclude '=' and '/' from local-part to handle key=email logs cleanly)
  if (enabledCategories.email) {
    const emailRegex =
      /\b[A-Za-z0-9.!#$%&'*+?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+\b/g;
    let match;
    while ((match = emailRegex.exec(text)) !== null) {
      const raw = match[0];
      if (!isValidEmailCandidate(raw)) continue;
      candidates.push({
        category: 'email',
        start: match.index,
        end: match.index + raw.length,
        value: raw,
        canonical: raw.toLowerCase(),
        meta: {},
      });
    }
  }

  // 3. IP Addresses (IPv4 + IPv6)
  if (enabledCategories.ip) {
    const ipv4Regex = /(?<![\d.])\b(?:\d{1,3}\.){3}\d{1,3}\b(?![\d.])/g;
    let match;
    while ((match = ipv4Regex.exec(text)) !== null) {
      const raw = match[0];
      if (!isValidIPv4(raw)) continue;
      candidates.push({
        category: 'ip',
        start: match.index,
        end: match.index + raw.length,
        value: raw,
        canonical: raw,
        meta: { version: 'IPv4' },
      });
    }

    const ipv6Regex = /(?<![:\w])(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}(?![:\w])/g;
    while ((match = ipv6Regex.exec(text)) !== null) {
      const raw = match[0];
      if (!isValidIPv6(raw)) continue;
      candidates.push({
        category: 'ip',
        start: match.index,
        end: match.index + raw.length,
        value: raw,
        canonical: raw.toLowerCase(),
        meta: { version: 'IPv6' },
      });
    }
  }

  // 4. Indian PAN ([A-Z]{5}[0-9]{4}[A-Z]{1})
  if (enabledCategories.pan) {
    const panRegex = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
    let match;
    while ((match = panRegex.exec(text)) !== null) {
      const raw = match[0];
      candidates.push({
        category: 'pan',
        start: match.index,
        end: match.index + raw.length,
        value: raw,
        canonical: raw,
        meta: {},
      });
    }
  }

  // 5. Indian Aadhaar (12 digits starting 2-9, grouped XXXX XXXX XXXX / XXXX-XXXX-XXXX or continuous)
  if (enabledCategories.aadhaar) {
    const aadhaarRegex = /(?<![\d\-+])\b[2-9]\d{3}(?:([ -])\d{4}\1\d{4}|\d{8})\b(?!\d)(?!\.\d)(?!-\d)/g;
    let match;
    while ((match = aadhaarRegex.exec(text)) !== null) {
      const raw = match[0];
      const start = match.index;
      const end = start + raw.length;
      if (isEmbeddedInLongerNumericSequence(text, start, end)) continue;

      candidates.push({
        category: 'aadhaar',
        start,
        end,
        value: raw,
        canonical: raw.replace(/[\s-]/g, ''),
        meta: {},
      });
    }
  }

  // 6. Phone Numbers (Indian +91 / 0-prefix / 10-digit 6-9, and standard international)
  if (enabledCategories.phone) {
    const phonePatterns = [
      // Indian +91 (with optional space/hyphen/dot separators)
      /(?<!\w)\+91[\s.-]?[6-9]\d{4}[\s.-]?\d{5}\b(?!\d)(?!\.\d)(?!-\d)/g,
      /(?<!\w)\+91[\s.-]?[6-9]\d{2}[\s.-]\d{3}[\s.-]\d{4}\b(?!\d)(?!\.\d)(?!-\d)/g,
      // Indian 0-prefix 11-digit mobile
      /(?<![\d.+-])\b0[6-9]\d{4}[\s.-]?\d{5}\b(?!\d)(?!\.\d)(?!-\d)/g,
      // Indian 10-digit mobile starting 6-9 (continuous, 5-5, or 3-3-4)
      /(?<![\d.+-])\b[6-9]\d{4}[\s.-]?\d{5}\b(?!\d)(?!\.\d)(?!-\d)/g,
      /(?<![\d.+-])\b[6-9]\d{2}[\s.-]\d{3}[\s.-]\d{4}\b(?!\d)(?!\.\d)(?!-\d)/g,
      // International E.164 with '+' prefix (e.g. +1-415-555-0192, +1 (415) 555-0192, +44 20 7946 0958)
      /(?<!\w)\+[1-9]\d{0,2}[\s.-]?(?:\(\d{2,4}\)[\s.-]?)?\d{2,5}(?:[\s.-]?\d{2,5}){1,3}\b(?!\d)(?!\.\d)(?!-\d)/g,
      // US/Intl parenthesized area code: (415) 555-0192
      /(?<![\d\w])\(\d{3}\)[\s.-]?\d{3}[\s.-]?\d{4}\b(?!\d)(?!\.\d)(?!-\d)/g,
    ];

    for (const regex of phonePatterns) {
      let match;
      while ((match = regex.exec(text)) !== null) {
        const raw = match[0];
        const start = match.index;
        const end = start + raw.length;
        const digitsOnly = raw.replace(/\D/g, '');

        // Enforce realistic phone digit bounds (10 to 15 digits)
        if (digitsOnly.length < 10 || digitsOnly.length > 15) continue;

        // Avoid ISO date-like patterns such as 2026-11-27
        if (/^\d{4}[-/]\d{2}[-/]\d{2}$/.test(raw)) continue;

        // Avoid matching inside a longer hyphen/space-separated number
        if (isEmbeddedInLongerNumericSequence(text, start, end)) continue;

        candidates.push({
          category: 'phone',
          start,
          end,
          value: raw,
          canonical: raw.startsWith('+') ? `+${digitsOnly}` : digitsOnly,
          meta: {},
        });
      }
    }
  }

  // 7. Person Names (contextual labeled fields & honorifics to avoid false positives on headings)
  if (enabledCategories.name) {
    const nameStopWords = new Set([
      'Unknown',
      'Pending',
      'Verified',
      'Customer',
      'Support',
      'Server',
      'Email',
      'Phone',
      'None',
      'Null',
    ]);
    const nameRegex =
      /(?:\b(?:Reporter|Employee Name|Customer Name|Patient Name|Contact Name|Full Name|Applicant Name|User Name|Name)\s*:\s*|\b(?:Mr|Mrs|Ms|Dr)\.\s+)([A-Z][a-z]{1,20}(?:\s+[A-Z][a-z]{1,20}){1,2})\b/g;
    let match;
    while ((match = nameRegex.exec(text)) !== null) {
      const personName = match[1];
      const words = personName.split(/\s+/);
      if (words.some((w) => nameStopWords.has(w))) continue;

      const nameOffsetInFull = match[0].lastIndexOf(personName);
      const start = match.index + nameOffsetInFull;
      const end = start + personName.length;

      candidates.push({
        category: 'name',
        start,
        end,
        value: personName,
        canonical: personName.toLowerCase().replace(/\s+/g, ' ').trim(),
        meta: {},
      });
    }
  }

  return { candidates, luhnRejected };
}

/**
 * Resolves overlapping candidate matches deterministically by category priority,
 * longer match span, and earlier start offset.
 *
 * @param {Array<object>} candidates
 * @returns {Array<object>} Sorted non-overlapping matches by start index ascending
 */
function resolveOverlaps(candidates) {
  const ordered = [...candidates].sort((a, b) => {
    const priDiff = PII_CATEGORIES[a.category].priority - PII_CATEGORIES[b.category].priority;
    if (priDiff !== 0) return priDiff;
    const lenDiff = (b.end - b.start) - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted = [];
  for (const candidate of ordered) {
    const overlaps = accepted.some(
      (existing) => candidate.start < existing.end && candidate.end > existing.start
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

/**
 * Generates a partial mask preserving minimal verification context.
 * @param {string} category
 * @param {string} value
 * @returns {string}
 */
export function applyPartialMask(category, value) {
  switch (category) {
    case 'email': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) return '[REDACTED_EMAIL]';
      const local = value.slice(0, atIdx);
      const domain = value.slice(atIdx + 1);
      return `${local[0]}***@${domain}`;
    }

    case 'phone': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      const plusMatch = value.match(/^(\+\d{1,3})[\s.-]?/);
      if (plusMatch) {
        const prefix = plusMatch[1];
        const restDigitCount = Math.max(4, digits.length - (prefix.length - 1) - 4);
        return `${prefix}-${'X'.repeat(restDigitCount)}${last4}`;
      }
      const maskedCount = Math.max(4, digits.length - 4);
      return `${'X'.repeat(maskedCount)}${last4}`;
    }

    case 'ip': {
      if (value.includes(':')) {
        const groups = value.split(':');
        const visible = groups.slice(0, 2).join(':');
        return `${visible}:****:****`;
      }
      const octets = value.split('.');
      if (octets.length === 4) {
        return `${octets[0]}.${octets[1]}.***.***`;
      }
      return '[REDACTED_IP]';
    }

    case 'pan': {
      // Exact format: ABCDE****F
      return `${value.slice(0, 5)}****${value.slice(9)}`;
    }

    case 'aadhaar': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `XXXX-XXXX-${last4}`;
    }

    case 'card': {
      const digits = normalizeCardDigits(value);
      const last4 = digits.slice(-4);
      return `****-****-****-${last4}`;
    }

    case 'name': {
      return value
        .split(/\s+/)
        .map((part) => (part.length <= 1 ? part : `${part[0]}${'*'.repeat(Math.min(5, part.length - 1))}`))
        .join(' ');
    }

    default:
      return value;
  }
}

/**
 * Scans text for all enabled PII categories without mutating input.
 *
 * @param {string} text
 * @param {Record<string, boolean>} [enabledCategories]
 * @returns {{ matches: Array<object>, luhnRejected: Array<object>, counts: Record<string, number>, totalCount: number }}
 */
export function detectPII(text, enabledCategories = DEFAULT_ENABLED_CATEGORIES) {
  const { candidates, luhnRejected } = collectCandidates(text, enabledCategories);
  const matches = resolveOverlaps(candidates);

  // Filter out luhnRejected spans that overlap an accepted PII match (e.g., an email or phone)
  const cleanRejected = luhnRejected.filter(
    (rej) => !matches.some((m) => rej.start < m.end && rej.end > m.start)
  );

  const counts = CATEGORY_ORDER.reduce((acc, cat) => {
    acc[cat] = 0;
    return acc;
  }, {});

  for (const match of matches) {
    counts[match.category] += 1;
  }

  return {
    matches,
    luhnRejected: cleanRejected,
    counts,
    totalCount: matches.length,
  };
}

/**
 * Creates a stateful pseudonymizer dictionary for consistent token mapping
 * across a single document or across multiple CSV cells/rows.
 */
export function createPseudonymizer() {
  const counters = CATEGORY_ORDER.reduce((acc, cat) => {
    acc[cat] = 0;
    return acc;
  }, {});

  const maps = CATEGORY_ORDER.reduce((acc, cat) => {
    acc[cat] = new Map();
    return acc;
  }, {});

  const entries = [];

  function getToken(category, canonical, rawValue) {
    const categoryMap = maps[category];
    if (categoryMap.has(canonical)) {
      const existing = categoryMap.get(canonical);
      existing.occurrences += 1;
      if (!existing.variants.includes(rawValue)) {
        existing.variants.push(rawValue);
      }
      return existing.token;
    }

    counters[category] += 1;
    const seq = String(counters[category]).padStart(2, '0');
    const prefix = PII_CATEGORIES[category].pseudoPrefix;
    const token = `${prefix}_${seq}`;

    const record = {
      category,
      token,
      canonical,
      sampleValue: rawValue,
      variants: [rawValue],
      occurrences: 1,
    };

    categoryMap.set(canonical, record);
    entries.push(record);
    return token;
  }

  function getAuditMappings() {
    return [...entries];
  }

  return { getToken, getAuditMappings };
}

/**
 * Sanitizes text according to the selected mode and enabled categories.
 * Accepts an optional shared pseudonymizer so CSV cells share one document dictionary.
 *
 * @param {string} text
 * @param {object} [options]
 * @param {'full'|'partial'|'pseudonym'} [options.mode='full']
 * @param {Record<string, boolean>} [options.enabledCategories=DEFAULT_ENABLED_CATEGORIES]
 * @param {ReturnType<typeof createPseudonymizer>} [options.pseudonymizer]
 * @returns {{
 *   sanitizedText: string,
 *   matches: Array<object>,
 *   luhnRejected: Array<object>,
 *   counts: Record<string, number>,
 *   totalCount: number,
 *   mappings: Array<object>
 * }}
 */
export function sanitizeText(
  text,
  {
    mode = REDACTION_MODES.FULL,
    enabledCategories = DEFAULT_ENABLED_CATEGORIES,
    pseudonymizer = createPseudonymizer(),
  } = {}
) {
  if (!text) {
    return {
      sanitizedText: '',
      matches: [],
      luhnRejected: [],
      counts: CATEGORY_ORDER.reduce((acc, cat) => ({ ...acc, [cat]: 0 }), {}),
      totalCount: 0,
      mappings: pseudonymizer.getAuditMappings(),
    };
  }

  const { matches, luhnRejected, counts, totalCount } = detectPII(text, enabledCategories);

  if (matches.length === 0) {
    return {
      sanitizedText: text,
      matches,
      luhnRejected,
      counts,
      totalCount,
      mappings: pseudonymizer.getAuditMappings(),
    };
  }

  let output = '';
  let cursor = 0;

  const enrichedMatches = matches.map((match) => {
    output += text.slice(cursor, match.start);

    let replacement;
    if (mode === REDACTION_MODES.FULL) {
      replacement = PII_CATEGORIES[match.category].fullToken;
    } else if (mode === REDACTION_MODES.PARTIAL) {
      replacement = applyPartialMask(match.category, match.value);
    } else {
      replacement = pseudonymizer.getToken(match.category, match.canonical, match.value);
    }

    output += replacement;
    cursor = match.end;

    return {
      ...match,
      replacement,
    };
  });

  output += text.slice(cursor);

  return {
    sanitizedText: output,
    matches: enrichedMatches,
    luhnRejected,
    counts,
    totalCount,
    mappings: pseudonymizer.getAuditMappings(),
  };
}
