import {
  CATEGORY_ORDER,
  DEFAULT_ENABLED_CATEGORIES,
  REDACTION_MODES,
  createPseudonymizer,
  sanitizeText,
} from './piiEngine.js';

/**
 * Parses RFC 4180 CSV text into rows of cell tokens while preserving exact
 * character offsets in the source text for accurate highlight mapping.
 *
 * @param {string} csvText
 * @returns {{ rows: Array<{ cells: Array<{ rawSlice: string, value: string, start: number, end: number, quoted: boolean, indexMap: number[] }>, lineEnding: string }> }}
 */
export function parseCSVWithOffsets(csvText) {
  const rows = [];
  if (!csvText) return { rows };

  let i = 0;
  const len = csvText.length;
  let currentCells = [];

  while (i <= len) {
    let cellStart = i;
    let quoted = false;
    let value = '';
    const indexMap = [];

    if (i < len && csvText[i] === '"') {
      quoted = true;
      i += 1;
      while (i < len) {
        if (csvText[i] === '"') {
          if (i + 1 < len && csvText[i + 1] === '"') {
            indexMap.push(i);
            value += '"';
            i += 2;
          } else {
            i += 1;
            break;
          }
        } else {
          indexMap.push(i);
          value += csvText[i];
          i += 1;
        }
      }
      // Consume any trailing characters before delimiter/newline (defensive)
      while (i < len && csvText[i] !== ',' && csvText[i] !== '\r' && csvText[i] !== '\n') {
        indexMap.push(i);
        value += csvText[i];
        i += 1;
      }
    } else {
      while (i < len && csvText[i] !== ',' && csvText[i] !== '\r' && csvText[i] !== '\n') {
        indexMap.push(i);
        value += csvText[i];
        i += 1;
      }
    }

    currentCells.push({
      rawSlice: csvText.slice(cellStart, i),
      value,
      start: cellStart,
      end: i,
      quoted,
      indexMap,
    });

    if (i < len && csvText[i] === ',') {
      i += 1;
      // Handle trailing comma at EOF as an empty cell
      if (i === len) {
        currentCells.push({
          rawSlice: '',
          value: '',
          start: i,
          end: i,
          quoted: false,
          indexMap: [],
        });
        rows.push({ cells: currentCells, lineEnding: '' });
        break;
      }
      continue;
    }

    let lineEnding = '';
    if (i < len && csvText[i] === '\r' && i + 1 < len && csvText[i + 1] === '\n') {
      lineEnding = '\r\n';
      i += 2;
    } else if (i < len && (csvText[i] === '\n' || csvText[i] === '\r')) {
      lineEnding = csvText[i];
      i += 1;
    }

    rows.push({ cells: currentCells, lineEnding });
    currentCells = [];

    if (i >= len) {
      break;
    }
  }

  return { rows };
}

/**
 * Serializes a single CSV cell value, preserving quoting if originally quoted
 * or when required by RFC 4180 (contains comma, quote, CR, or LF).
 *
 * @param {string} value
 * @param {boolean} wasQuoted
 * @returns {string}
 */
function serializeCSVCell(value, wasQuoted) {
  const needsQuotes = wasQuoted || /[",\r\n]/.test(value);
  if (!needsQuotes) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * Sanitizes CSV text cell-by-cell while preserving row/column structure,
 * line endings, quoting, and a single shared pseudonymization dictionary.
 * Also maps all detection spans back to exact character offsets in the source CSV.
 *
 * @param {string} csvText
 * @param {object} [options]
 * @returns {ReturnType<typeof sanitizeText>}
 */
export function sanitizeCSV(
  csvText,
  {
    mode = REDACTION_MODES.FULL,
    enabledCategories = DEFAULT_ENABLED_CATEGORIES,
    pseudonymizer = createPseudonymizer(),
  } = {}
) {
  if (!csvText) {
    return {
      sanitizedText: '',
      matches: [],
      luhnRejected: [],
      counts: CATEGORY_ORDER.reduce((acc, cat) => ({ ...acc, [cat]: 0 }), {}),
      totalCount: 0,
      mappings: [],
    };
  }

  const { rows } = parseCSVWithOffsets(csvText);
  const allMatches = [];
  const allRejected = [];
  const counts = CATEGORY_ORDER.reduce((acc, cat) => ({ ...acc, [cat]: 0 }), {});
  let totalCount = 0;

  const outputLines = rows.map((row) => {
    const sanitizedCells = row.cells.map((cell) => {
      const cellResult = sanitizeText(cell.value, {
        mode,
        enabledCategories,
        pseudonymizer,
      });

      for (const cat of CATEGORY_ORDER) {
        counts[cat] += cellResult.counts[cat];
      }
      totalCount += cellResult.totalCount;

      for (const m of cellResult.matches) {
        if (cell.indexMap.length > 0 && m.start < cell.indexMap.length && m.end > m.start) {
          const origStart = cell.indexMap[m.start];
          const origEnd = cell.indexMap[m.end - 1] + 1;
          allMatches.push({
            ...m,
            start: origStart,
            end: origEnd,
          });
        }
      }

      for (const rej of cellResult.luhnRejected) {
        if (cell.indexMap.length > 0 && rej.start < cell.indexMap.length && rej.end > rej.start) {
          const origStart = cell.indexMap[rej.start];
          const origEnd = cell.indexMap[rej.end - 1] + 1;
          allRejected.push({
            ...rej,
            start: origStart,
            end: origEnd,
          });
        }
      }

      return serializeCSVCell(cellResult.sanitizedText, cell.quoted);
    });

    return sanitizedCells.join(',') + row.lineEnding;
  });

  allMatches.sort((a, b) => a.start - b.start);
  allRejected.sort((a, b) => a.start - b.start);

  return {
    sanitizedText: outputLines.join(''),
    matches: allMatches,
    luhnRejected: allRejected,
    counts,
    totalCount,
    mappings: pseudonymizer.getAuditMappings(),
  };
}
