import React, { useMemo, useState } from 'react';
import {
  ClipboardPaste,
  UploadCloud,
  Search,
  ShieldCheck,
  Trash2,
  FileText,
  FileSpreadsheet,
  Copy,
  Check,
  Download,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Fingerprint,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  KeyRound,
  Table2,
  ShieldX,
  Loader2,
  Mail,
  Phone,
  User,
  Globe,
  CreditCard,
  IdCard,
  FileBadge2,
} from 'lucide-react';
import { CATEGORY_ORDER, PII_CATEGORIES, REDACTION_MODES } from '../utils/piiEngine.js';

const MODE_OPTIONS = [
  { id: REDACTION_MODES.FULL, label: 'Full Mask', icon: EyeOff },
  { id: REDACTION_MODES.PARTIAL, label: 'Partial Mask', icon: SlidersHorizontal },
  { id: REDACTION_MODES.PSEUDONYM, label: 'Consistent Pseudonymization', icon: Fingerprint },
];

const DETECTION_CARDS = [
  { key: 'email', title: 'Email Addresses', icon: Mail },
  { key: 'phone', title: 'Phone Numbers', icon: Phone },
  { key: 'name', title: 'Names', icon: User },
  { key: 'ip', title: 'IP Addresses', icon: Globe },
  { key: 'card', title: 'Credit Card Numbers', icon: CreditCard },
  { key: 'pan', title: 'Indian PAN', icon: FileBadge2 },
  { key: 'aadhaar', title: 'Indian Aadhaar', icon: IdCard },
];

function buildHighlightSegments(text, matches, luhnRejected) {
  if (!text) return [];

  const tokens = [
    ...matches.map((m) => ({ ...m, kind: 'pii' })),
    ...luhnRejected.map((r) => ({ ...r, kind: 'rejected' })),
  ].sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;

  for (const token of tokens) {
    if (token.start < cursor) continue;
    if (token.start > cursor) {
      segments.push({
        kind: 'plain',
        text: text.slice(cursor, token.start),
        key: `plain-${cursor}`,
      });
    }
    segments.push({
      kind: token.kind,
      text: text.slice(token.start, token.end),
      token,
      key: `${token.kind}-${token.start}-${token.end}`,
    });
    cursor = token.end;
  }

  if (cursor < text.length) {
    segments.push({
      kind: 'plain',
      text: text.slice(cursor),
      key: `plain-${cursor}`,
    });
  }

  return segments;
}

function HighlightedSpan({ segment, onInspectToken }) {
  const { token, text } = segment;

  if (segment.kind === 'rejected') {
    const tooltipText = `16-Digit Numeric / Tracking ID • Luhn Check: FAILED (False Positive Excluded)`;
    return (
      <span
        className="inline-block rounded px-1 bg-slate-800/80 text-slate-300 border-b-2 border-dashed border-slate-500 cursor-help hover:bg-slate-700/80 transition"
        title={tooltipText}
        onMouseEnter={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          onInspectToken({
            kind: 'rejected',
            label: 'Non-Card Numeric / Tracking ID',
            status: `Luhn Check: FAILED (${token.meta.digitCount} digits)`,
            detail: 'Excluded from redaction (false positive prevented)',
            rect,
          });
        }}
        onMouseLeave={() => onInspectToken(null)}
      >
        {text}
      </span>
    );
  }

  const cat = PII_CATEGORIES[token.category];
  const isCard = token.category === 'card';
  const status = isCard
    ? `Luhn Check: PASSED (${token.meta?.brand || 'Card'})`
    : 'Pattern Validated';

  const tooltipTitle = `${cat.label} • ${status} → ${token.replacement}`;

  return (
    <span
      className={`inline-block rounded px-1 font-medium cursor-help transition ${cat.highlightClass}`}
      title={tooltipTitle}
      onMouseEnter={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        onInspectToken({
          kind: 'pii',
          label: cat.label,
          dotClass: cat.dotClass,
          status,
          detail: `Output: ${token.replacement}`,
          rect,
        });
      }}
      onMouseLeave={() => onInspectToken(null)}
    >
      {text}
    </span>
  );
}

export function WorkspaceSection({
  workspaceRef,
  textareaRef,
  rawText,
  onRawTextChange,
  auditResult,
  mode,
  onModeChange,
  enabledCategories,
  onToggleCategory,
  onToggleAllCategories,
  fileFormat,
  fileName,
  onFormatToggle,
  onDetectPII,
  onRedactAll,
  onClear,
  onLoadSampleText,
  onLoadSampleCSV,
  onFileSelected,
  onTriggerFilePicker,
  isScanning,
  statusBanner,
  highlightResultsPulse,
  isRedactedView,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pasteNotice, setPasteNotice] = useState('');
  const [fileError, setFileError] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [inspectedToken, setInspectedToken] = useState(null);

  const allEnabled = CATEGORY_ORDER.every((cat) => enabledCategories[cat]);

  const segments = useMemo(
    () => buildHighlightSegments(rawText, auditResult.matches, auditResult.luhnRejected),
    [rawText, auditResult.matches, auditResult.luhnRejected]
  );

  const displayedSanitized = isRedactedView ? auditResult.sanitizedText : rawText;

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    setFileError('');
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!/\.(txt|csv)$/i.test(file.name)) {
      setFileError('Only .txt and .csv files are supported.');
      return;
    }
    onFileSelected(file);
  };

  const handlePasteText = async () => {
    setPasteNotice('');
    try {
      if (navigator.clipboard?.readText) {
        const clip = await navigator.clipboard.readText();
        if (clip) {
          onRawTextChange(clip);
          setPasteNotice('Clipboard text pasted into workspace.');
          setTimeout(() => setPasteNotice(''), 2400);
          return;
        }
        setPasteNotice('Clipboard is empty — focus moved to text area.');
      } else {
        setPasteNotice('Use Ctrl+V / Cmd+V inside the text area below.');
      }
    } catch {
      setPasteNotice('Clipboard permission blocked — press Ctrl+V / Cmd+V in the text area.');
    }
    textareaRef.current?.focus();
    setTimeout(() => setPasteNotice(''), 2800);
  };

  const handleCopy = async () => {
    if (!displayedSanitized) return;
    try {
      await navigator.clipboard.writeText(displayedSanitized);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const el = document.createElement('textarea');
      el.value = displayedSanitized;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    if (!auditResult.sanitizedText) return;
    const ext = fileFormat === 'csv' ? 'csv' : 'txt';
    const mime = ext === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    const baseName = fileName
      ? fileName.replace(/\.(txt|csv)$/i, '')
      : 'pii-shield-sanitized';
    const downloadName = `${baseName}-sanitized.${ext}`;

    const blob = new Blob([auditResult.sanitizedText], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Fixed-position tooltip coordinates so overflow-auto never clips edge tokens
  const tooltipStyle = useMemo(() => {
    if (!inspectedToken?.rect) return null;
    const { rect } = inspectedToken;
    const placeBelow = rect.top < 110;
    const left = Math.min(
      Math.max(12, rect.left),
      typeof window !== 'undefined' ? window.innerWidth - 280 : rect.left
    );
    return {
      left: `${left}px`,
      top: placeBelow ? `${rect.bottom + 8}px` : `${rect.top - 8}px`,
      transform: placeBelow ? 'none' : 'translateY(-100%)',
    };
  }, [inspectedToken]);

  return (
    <div id="sanitizer" ref={workspaceRef} className="space-y-8 scroll-mt-24">
      {/* Unclipped Fixed Floating Tooltip */}
      {inspectedToken && tooltipStyle && (
        <div
          role="tooltip"
          style={tooltipStyle}
          className="pointer-events-none fixed z-50 w-max max-w-xs px-3.5 py-2.5 rounded-2xl bg-[#07111F]/95 backdrop-blur-md border border-[#35D6F2]/45 shadow-2xl text-[11px] font-sans text-[#F5F8FC]"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {inspectedToken.kind === 'rejected' ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            ) : (
              <span className={`h-2 w-2 rounded-full ${inspectedToken.dotClass}`} />
            )}
            <span>{inspectedToken.label}</span>
          </div>
          <div
            className={`mt-0.5 font-medium ${
              inspectedToken.kind === 'rejected' ? 'text-amber-300' : 'text-[#35D6F2]'
            }`}
          >
            {inspectedToken.status}
          </div>
          <div className="text-slate-400 mt-0.5 font-mono text-[10px] break-all">
            {inspectedToken.detail}
          </div>
        </div>
      )}

      {/* 3. MAIN SANITIZER DASHBOARD */}
      <section
        aria-label="Main Sanitizer Dashboard"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative shield-card rounded-3xl p-6 sm:p-8 space-y-5 overflow-hidden ${
          isDragging ? 'ring-2 ring-[#35D6F2] border-[#35D6F2]' : ''
        }`}
      >
        {isScanning && (
          <div className="absolute top-0 left-0 right-0 h-1 bg-white/[0.04] overflow-hidden z-30">
            <div className="animate-scan-bar h-full w-1/2 bg-gradient-to-r from-transparent via-[#35D6F2] to-transparent" />
          </div>
        )}

        {isDragging && (
          <div className="absolute inset-0 z-30 rounded-3xl bg-[#07111F]/92 backdrop-blur-md border-2 border-dashed border-[#35D6F2] flex flex-col items-center justify-center gap-2 pointer-events-none">
            <UploadCloud className="w-11 h-11 text-[#35D6F2]" />
            <p className="text-sm font-semibold text-[#F5F8FC]">
              Drop .txt or .csv file to scan locally in browser memory
            </p>
          </div>
        )}

        {/* Paste Your Text Header + Upload & Sample Actions */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#35D6F2]">
              <span>Paste Your Text</span>
              {isScanning && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#35D6F2]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  SCANNING
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#F5F8FC] mt-1">
              Smart Data Sanitizer Workspace
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePasteText}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-[#07111F] text-[#F5F8FC] border border-[#35D6F2]/25 hover:border-[#35D6F2]/60 transition cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-[#35D6F2]" />
              Paste Text
            </button>

            <button
              type="button"
              onClick={onTriggerFilePicker}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-[#14273E] text-[#F5F8FC] border border-[#35D6F2]/35 hover:border-[#35D6F2] transition cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5 text-[#35D6F2]" />
              Upload TXT / CSV
            </button>

            <button
              type="button"
              onClick={onLoadSampleText}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#07111F]/80 text-slate-300 border border-white/10 hover:text-white hover:border-[#35D6F2]/40 transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              Sample Text
            </button>

            <button
              type="button"
              onClick={onLoadSampleCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#07111F]/80 text-slate-300 border border-white/10 hover:text-white hover:border-[#35D6F2]/40 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
              Sample CSV
            </button>
          </div>
        </div>

        {(pasteNotice || fileError || statusBanner) && (
          <div className="px-4 py-2.5 rounded-xl bg-[#07111F] border border-[#35D6F2]/30 text-xs text-slate-200 flex items-center justify-between gap-2">
            <span>{fileError || pasteNotice || statusBanner}</span>
            <span className="text-[10px] font-mono uppercase text-[#35D6F2] shrink-0">
              Local RAM
            </span>
          </div>
        )}

        {/* Text Input Area */}
        <textarea
          ref={textareaRef}
          aria-label="Raw text input"
          value={rawText}
          onChange={(e) => onRawTextChange(e.target.value)}
          rows={7}
          spellCheck={false}
          placeholder="Paste text, customer logs, KYC records, or drag & drop a .txt / .csv file..."
          className="w-full rounded-2xl bg-[#07111F]/90 border border-[#35D6F2]/20 focus:border-[#35D6F2] focus:ring-2 focus:ring-[#35D6F2]/20 focus:outline-none p-4 sm:p-5 font-mono text-xs leading-relaxed text-[#F5F8FC] placeholder:text-slate-500 resize-y transition"
        />

        {/* Detect PII, Clear & Mode Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onDetectPII}
              disabled={!rawText}
              className="cyan-cta inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isScanning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Detect PII
            </button>

            <button
              type="button"
              onClick={onClear}
              disabled={!rawText}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium bg-[#07111F] text-slate-300 border border-white/12 hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>

            {fileName && (
              <span className="text-xs font-mono text-slate-400 truncate max-w-[200px]" title={fileName}>
                {fileName}
              </span>
            )}

            <button
              type="button"
              onClick={onFormatToggle}
              className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold uppercase bg-[#07111F] text-[#35D6F2] border border-[#35D6F2]/30 hover:border-[#35D6F2] transition cursor-pointer"
              title="Toggle TXT / CSV structure-preserving parser"
            >
              .{fileFormat}
            </button>
          </div>

          {/* Redaction Mode Selector */}
          <div
            role="radiogroup"
            aria-label="Redaction Mode"
            className="inline-flex flex-wrap gap-1 p-1 rounded-2xl bg-[#07111F] border border-[#35D6F2]/18"
          >
            {MODE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onModeChange(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#35D6F2] text-[#07111F] font-semibold'
                      : 'text-slate-400 hover:text-[#F5F8FC] hover:bg-[#101E30]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. DETECTION RESULTS — Symmetric 4x2 Bento Grid */}
      <section
        aria-label="Detection Results"
        className={`shield-card rounded-3xl p-6 sm:p-7 space-y-5 transition-all ${
          highlightResultsPulse ? 'ring-2 ring-[#35D6F2]' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#35D6F2]">
              Classification Summary
            </span>
            <h2 className="text-lg font-bold text-[#F5F8FC] mt-0.5">
              Detection Results
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onToggleAllCategories(!allEnabled)}
            className="px-3.5 py-1.5 rounded-full bg-[#07111F] border border-[#35D6F2]/20 text-xs font-medium text-slate-300 hover:text-[#35D6F2] hover:border-[#35D6F2]/50 transition cursor-pointer"
          >
            {allEnabled ? 'Disable All Categories' : 'Enable All Categories'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {DETECTION_CARDS.map((item) => {
            const cat = PII_CATEGORIES[item.key];
            const Icon = item.icon;
            const enabled = Boolean(enabledCategories[item.key]);
            const count = auditResult.counts[item.key] ?? 0;

            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={enabled}
                onClick={() => onToggleCategory(item.key)}
                className={`rounded-2xl p-4 border text-left transition cursor-pointer flex flex-col justify-between gap-3.5 ${
                  enabled
                    ? 'bg-[#07111F]/80 border-[#35D6F2]/20 hover:border-[#35D6F2]/55'
                    : 'bg-[#07111F]/35 border-white/[0.05] opacity-50 hover:opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold uppercase tracking-wider ${
                      enabled
                        ? cat.badgeClass
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {cat.shortLabel}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {enabled ? 'ACTIVE' : 'PAUSED'}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 w-full">
                  <span className="text-xs font-medium text-slate-200 leading-snug">
                    {item.title}
                  </span>
                  <span
                    data-testid={item.key === 'card' ? 'luhn-valid-count' : `count-${item.key}`}
                    className="text-2xl font-bold font-mono text-[#F5F8FC] leading-none"
                  >
                    {count}
                  </span>
                </div>
              </button>
            );
          })}

          {/* 8th Bento Tile: Luhn False-Positive Rejection Guard */}
          <div className="rounded-2xl p-4 border border-[#35D6F2]/30 bg-[#35D6F2]/[0.07] flex flex-col justify-between gap-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#35D6F2]/35 bg-[#07111F] text-[10px] font-semibold uppercase tracking-wider text-[#35D6F2]">
                <ShieldX className="w-3 h-3" />
                LUHN GUARD
              </span>
              <span className="text-[10px] font-mono text-[#35D6F2]">FILTERED</span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <span className="text-xs font-medium text-slate-200 leading-snug">
                Non-Card IDs Rejected
              </span>
              <span className="text-2xl font-bold font-mono text-[#35D6F2] leading-none">
                {auditResult.luhnRejected.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. REDACTION SECTION */}
      <section aria-label="Redaction Section" className="space-y-5">
        <div className="shield-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#35D6F2]">
              Redaction &amp; Export
            </span>
            <h2 className="text-lg font-bold text-[#F5F8FC] mt-0.5">
              Before &amp; After Comparison
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRedactAll}
              disabled={!rawText}
              className="cyan-cta inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Redact All
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!displayedSanitized}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium bg-[#07111F] text-[#F5F8FC] border border-[#35D6F2]/30 hover:border-[#35D6F2] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#35D6F2]" />
                  <span className="text-[#35D6F2]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#35D6F2]" />
                  <span>Copy Sanitized Text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={!auditResult.sanitizedText}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold bg-[#152840] text-[#F5F8FC] border border-[#35D6F2]/40 hover:bg-[#1B3352] hover:border-[#35D6F2] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#35D6F2]" />
              <span>Download Sanitized File (.{fileFormat})</span>
            </button>
          </div>
        </div>

        {/* Before & After Panes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* LEFT: Original Text */}
          <div className="shield-card rounded-3xl flex flex-col min-h-[390px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#35D6F2]/12 flex items-center justify-between gap-2 bg-[#0C1829]">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#35D6F2]" />
                <h3 className="text-sm font-semibold text-[#F5F8FC]">Original Text</h3>
              </div>
              <span className="text-[11px] text-slate-400">
                {auditResult.totalCount} highlighted • Hover for Luhn status
              </span>
            </div>

            <div
              data-testid="left-audit-pane"
              className="p-6 flex-1 overflow-auto font-mono text-xs leading-6 text-slate-300 whitespace-pre-wrap break-words"
            >
              {rawText ? (
                segments.map((seg) =>
                  seg.kind === 'plain' ? (
                    <React.Fragment key={seg.key}>{seg.text}</React.Fragment>
                  ) : (
                    <HighlightedSpan
                      key={seg.key}
                      segment={seg}
                      onInspectToken={setInspectedToken}
                    />
                  )
                )
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 font-sans text-sm py-14 gap-3">
                  <span>Enter text or upload a .txt / .csv file to inspect detected PII.</span>
                  <button
                    type="button"
                    onClick={onLoadSampleText}
                    className="px-4 py-2 rounded-full text-xs font-medium bg-[#07111F] text-[#35D6F2] border border-[#35D6F2]/30 hover:border-[#35D6F2] transition cursor-pointer"
                  >
                    Load Sample Noisy Text
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Sanitized Text */}
          <div className="shield-card rounded-3xl flex flex-col min-h-[390px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#35D6F2]/12 flex items-center justify-between gap-2 bg-[#0C1829]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#35D6F2]" />
                <h3 className="text-sm font-semibold text-[#F5F8FC]">Sanitized Text</h3>
              </div>
              <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-[#07111F] text-[#35D6F2] border border-[#35D6F2]/30">
                .{fileFormat} • {isRedactedView ? 'Redacted' : 'Preview'}
              </span>
            </div>

            <pre
              data-testid="right-sanitized-pane"
              className="p-6 flex-1 overflow-auto font-mono text-xs leading-6 text-cyan-100 whitespace-pre-wrap break-words"
            >
              {displayedSanitized || (
                <span className="text-slate-500 font-sans text-sm">
                  Sanitized output will appear here instantaneously.
                </span>
              )}
            </pre>
          </div>
        </div>
      </section>

      {/* Session Mapping Audit Drawer */}
      <section className="shield-card rounded-3xl overflow-hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          className="w-full px-6 py-4 flex items-center justify-between gap-3 bg-[#0C1829] hover:bg-[#101E30] transition cursor-pointer text-left"
        >
          <div className="flex items-center gap-2.5">
            {drawerOpen ? (
              <ChevronDown className="w-4 h-4 text-[#35D6F2]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#35D6F2]" />
            )}
            <KeyRound className="w-4 h-4 text-[#35D6F2]" />
            <span className="text-sm font-semibold text-[#F5F8FC]">
              Session Mapping Audit
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#07111F] text-[#35D6F2] border border-[#35D6F2]/25 font-mono">
              {mode === REDACTION_MODES.PSEUDONYM
                ? `${auditResult.mappings.length} Unique Entities Mapped`
                : 'Active in Pseudonymization Mode'}
            </span>
          </div>
          <span className="text-xs font-medium text-slate-400">
            {drawerOpen ? 'Hide dictionary' : 'Expand dictionary'}
          </span>
        </button>

        {drawerOpen && (
          <div className="p-6 border-t border-[#35D6F2]/12">
            {mode !== REDACTION_MODES.PSEUDONYM ? (
              <div className="flex items-center gap-2.5 text-xs text-slate-400">
                <Table2 className="w-4 h-4 text-[#35D6F2] shrink-0" />
                <span>
                  Switch Redaction Mode to <strong className="text-[#F5F8FC]">Consistent Pseudonymization</strong> to inspect the deterministic token dictionary (<code className="text-[#35D6F2]">USER_01</code>, <code className="text-[#35D6F2]">CARD_01</code>).
                </span>
              </div>
            ) : auditResult.mappings.length === 0 ? (
              <div className="text-xs text-slate-500">
                No PII entities detected yet in the current document.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#35D6F2]/15 text-slate-400 uppercase text-[11px] tracking-wider">
                      <th className="py-2.5 pr-4 font-medium">Category</th>
                      <th className="py-2.5 pr-4 font-medium">Deterministic Token</th>
                      <th className="py-2.5 pr-4 font-medium">Original Value(s)</th>
                      <th className="py-2.5 font-medium text-right">Occurrences</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {auditResult.mappings.map((entry) => {
                      const cat = PII_CATEGORIES[entry.category];
                      return (
                        <tr key={`${entry.category}-${entry.token}`} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 pr-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${cat.badgeClass}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} />
                              {cat.label}
                            </span>
                          </td>
                          <td className="py-2.5 pr-4 font-mono font-semibold text-[#35D6F2]">
                            {entry.token}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-slate-300 break-all">
                            {entry.variants.join(' , ')}
                          </td>
                          <td className="py-2.5 text-right font-mono font-semibold text-[#F5F8FC]">
                            {entry.occurrences}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
