import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Navbar } from './components/Navbar.jsx';
import { HeroSection } from './components/HeroSection.jsx';
import { WorkspaceSection } from './components/WorkspaceSection.jsx';
import { ScanHistorySection } from './components/ScanHistorySection.jsx';
import { PrivacyAndAboutSection } from './components/PrivacyAndAboutSection.jsx';
import { Footer } from './components/Footer.jsx';
import {
  CATEGORY_ORDER,
  DEFAULT_ENABLED_CATEGORIES,
  REDACTION_MODES,
  sanitizeText,
} from './utils/piiEngine.js';
import { sanitizeCSV } from './utils/csvHelper.js';
import { SAMPLE_CSV_TEXT, SAMPLE_NOISY_TEXT } from './utils/sampleData.js';

/**
 * Audits browser PerformanceResourceTiming entries to verify zero external
 * network requests or bytes transmitted outside the local origin.
 */
function computeLocalNetworkAudit() {
  if (typeof window === 'undefined' || !window.performance?.getEntriesByType) {
    return { externalRequests: 0, bytesTransmitted: 0, checkedAt: 'local' };
  }

  const origin = window.location.origin;
  const resources = window.performance.getEntriesByType('resource');
  let externalRequests = 0;
  let bytesTransmitted = 0;

  for (const entry of resources) {
    try {
      const url = new URL(entry.name, origin);
      if (url.origin !== origin) {
        externalRequests += 1;
        bytesTransmitted += entry.transferSize || 0;
      }
    } catch {
      // Ignore non-URL resource names
    }
  }

  return {
    externalRequests,
    bytesTransmitted,
    checkedAt: new Date().toLocaleTimeString(),
  };
}

export function App() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [rawText, setRawText] = useState(SAMPLE_NOISY_TEXT);
  const [mode, setMode] = useState(REDACTION_MODES.FULL);
  const [enabledCategories, setEnabledCategories] = useState(DEFAULT_ENABLED_CATEGORIES);
  const [fileFormat, setFileFormat] = useState('txt');
  const [fileName, setFileName] = useState('sample-audit-logs.txt');
  const [isRedactedView, setIsRedactedView] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');
  const [highlightResultsPulse, setHighlightResultsPulse] = useState(false);

  const [totalScans, setTotalScans] = useState(1);
  const [filesProcessed, setFilesProcessed] = useState(1);
  const [scanHistory, setScanHistory] = useState(() => {
    const initial = sanitizeText(SAMPLE_NOISY_TEXT, {
      mode: REDACTION_MODES.FULL,
      enabledCategories: DEFAULT_ENABLED_CATEGORIES,
    });
    return [
      {
        id: 'init-sample',
        timestamp: new Date().toLocaleTimeString(),
        sourceName: 'sample-audit-logs.txt',
        fileFormat: 'txt',
        mode: REDACTION_MODES.FULL,
        piiCount: initial.totalCount,
        luhnRejectedCount: initial.luhnRejected.length,
        rawText: SAMPLE_NOISY_TEXT,
      },
    ];
  });
  const [networkAudit, setNetworkAudit] = useState(() => computeLocalNetworkAudit());

  const fileInputRef = useRef(null);
  const workspaceRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const refreshAudit = () => setNetworkAudit(computeLocalNetworkAudit());
    refreshAudit();

    if (typeof PerformanceObserver !== 'undefined') {
      const observer = new PerformanceObserver(() => refreshAudit());
      try {
        observer.observe({ entryTypes: ['resource'] });
        return () => observer.disconnect();
      } catch {
        return undefined;
      }
    }
    return undefined;
  }, []);

  // Scroll-spy so Navbar highlights whichever section is currently in view
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const sectionMap = [
      { id: 'dashboard', selector: '#top' },
      { id: 'sanitizer', selector: '#sanitizer' },
      { id: 'security', selector: '#security' },
      { id: 'about', selector: '#about' },
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const found = sectionMap.find((s) => entry.target.matches(s.selector));
            if (found) setActiveSection(found.id);
          }
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: 0.05 }
    );

    for (const s of sectionMap) {
      const el = document.querySelector(s.selector);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const auditResult = useMemo(() => {
    const options = { mode, enabledCategories };
    return fileFormat === 'csv'
      ? sanitizeCSV(rawText, options)
      : sanitizeText(rawText, options);
  }, [rawText, mode, enabledCategories, fileFormat]);

  const triggerScanAnimation = (bannerMsg) => {
    setIsScanning(true);
    setHighlightResultsPulse(true);
    if (bannerMsg) {
      setStatusBanner(bannerMsg);
      setTimeout(() => setStatusBanner(''), 3200);
    }
    setTimeout(() => setIsScanning(false), 380);
    setTimeout(() => setHighlightResultsPulse(false), 900);
  };

  const recordScanEntry = (sourceName, format, textSnapshot, result) => {
    setTotalScans((prev) => prev + 1);
    setScanHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString(),
        sourceName: sourceName || 'Direct Text Input',
        fileFormat: format,
        mode,
        piiCount: result.totalCount,
        luhnRejectedCount: result.luhnRejected.length,
        rawText: textSnapshot,
      },
      ...prev.slice(0, 19),
    ]);
  };

  const handleToggleCategory = (catKey) => {
    setEnabledCategories((prev) => ({
      ...prev,
      [catKey]: !prev[catKey],
    }));
  };

  const handleToggleAllCategories = (enable) => {
    const next = {};
    for (const cat of CATEGORY_ORDER) {
      next[cat] = enable;
    }
    setEnabledCategories(next);
  };

  const handleLoadSampleText = () => {
    setRawText(SAMPLE_NOISY_TEXT);
    setFileFormat('txt');
    setFileName('sample-audit-logs.txt');
    setIsRedactedView(true);
    setFilesProcessed((prev) => prev + 1);
    const res = sanitizeText(SAMPLE_NOISY_TEXT, { mode, enabledCategories });
    recordScanEntry('sample-audit-logs.txt', 'txt', SAMPLE_NOISY_TEXT, res);
    triggerScanAnimation(`Loaded sample noisy logs (${res.totalCount} PII detected, ${res.luhnRejected.length} Luhn-invalid IDs filtered).`);
  };

  const handleLoadSampleCSV = () => {
    setRawText(SAMPLE_CSV_TEXT);
    setFileFormat('csv');
    setFileName('sample-tickets.csv');
    setIsRedactedView(true);
    setFilesProcessed((prev) => prev + 1);
    const res = sanitizeCSV(SAMPLE_CSV_TEXT, { mode, enabledCategories });
    recordScanEntry('sample-tickets.csv', 'csv', SAMPLE_CSV_TEXT, res);
    triggerScanAnimation(`Loaded sample CSV (${res.totalCount} PII detected across structured cells).`);
  };

  const handleFileSelected = (file) => {
    const reader = new FileReader();
    const isCsv = /\.csv$/i.test(file.name);
    const fmt = isCsv ? 'csv' : 'txt';
    reader.onload = (event) => {
      const content = typeof event.target?.result === 'string' ? event.target.result : '';
      setRawText(content);
      setFileFormat(fmt);
      setFileName(file.name);
      setIsRedactedView(true);
      setFilesProcessed((prev) => prev + 1);
      const res = isCsv
        ? sanitizeCSV(content, { mode, enabledCategories })
        : sanitizeText(content, { mode, enabledCategories });
      recordScanEntry(file.name, fmt, content, res);
      triggerScanAnimation(`Scanned ${file.name} locally: ${res.totalCount} PII detected.`);
    };
    reader.readAsText(file);
  };

  const handleTriggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleNavigate = (sectionId, href) => {
    setActiveSection(sectionId);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStartSanitizing = () => {
    if (!rawText) {
      handleLoadSampleText();
    }
    setActiveSection('sanitizer');
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => textareaRef.current?.focus(), 250);
  };

  const handleExploreFeatures = () => {
    setActiveSection('security');
    const el = document.querySelector('#security');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDetectPII = () => {
    if (!rawText) return;
    recordScanEntry(fileName || 'Direct Text Input', fileFormat, rawText, auditResult);
    triggerScanAnimation(
      `Detection complete: ${auditResult.totalCount} PII entities classified, ${auditResult.luhnRejected.length} Luhn-invalid IDs filtered.`
    );
  };

  const handleRedactAll = () => {
    if (!rawText) return;
    const allOn = CATEGORY_ORDER.reduce((acc, cat) => ({ ...acc, [cat]: true }), {});
    setEnabledCategories(allOn);
    setIsRedactedView(true);
    const res =
      fileFormat === 'csv'
        ? sanitizeCSV(rawText, { mode, enabledCategories: allOn })
        : sanitizeText(rawText, { mode, enabledCategories: allOn });
    recordScanEntry(fileName || 'Direct Text Input', fileFormat, rawText, res);
    triggerScanAnimation(`Redacted all ${res.totalCount} PII entities locally using ${mode} mode.`);
  };

  const handleClear = () => {
    setRawText('');
    setFileName('');
    setStatusBanner('');
  };

  const handleRestoreScan = (item) => {
    setRawText(item.rawText);
    setFileFormat(item.fileFormat);
    setFileName(item.sourceName);
    setMode(item.mode);
    setIsRedactedView(true);
    setActiveSection('sanitizer');
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    triggerScanAnimation(`Restored snapshot "${item.sourceName}" into workspace.`);
  };

  return (
    <div className="min-h-screen shield-canvas text-[#F5F8FC] flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.csv,text/plain,text/csv"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileSelected(f);
          e.target.value = '';
        }}
        className="hidden"
        aria-label="Upload .txt or .csv file"
      />

      <Navbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        networkAudit={networkAudit}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pb-8">
        <HeroSection
          onStartSanitizing={handleStartSanitizing}
          onExploreFeatures={handleExploreFeatures}
          totalScans={totalScans}
          piiDetected={auditResult.totalCount}
          luhnRejectedCount={auditResult.luhnRejected.length}
          filesProcessed={filesProcessed}
        />

        <WorkspaceSection
          workspaceRef={workspaceRef}
          textareaRef={textareaRef}
          rawText={rawText}
          onRawTextChange={(val) => {
            setRawText(val);
            setIsRedactedView(true);
          }}
          auditResult={auditResult}
          mode={mode}
          onModeChange={setMode}
          enabledCategories={enabledCategories}
          onToggleCategory={handleToggleCategory}
          onToggleAllCategories={handleToggleAllCategories}
          fileFormat={fileFormat}
          fileName={fileName}
          onFormatToggle={() =>
            setFileFormat((prev) => (prev === 'csv' ? 'txt' : 'csv'))
          }
          onDetectPII={handleDetectPII}
          onRedactAll={handleRedactAll}
          onClear={handleClear}
          onLoadSampleText={handleLoadSampleText}
          onLoadSampleCSV={handleLoadSampleCSV}
          onFileSelected={handleFileSelected}
          onTriggerFilePicker={handleTriggerFilePicker}
          isScanning={isScanning}
          statusBanner={statusBanner}
          highlightResultsPulse={highlightResultsPulse}
          isRedactedView={isRedactedView}
        />

        <ScanHistorySection
          history={scanHistory}
          onRestoreScan={handleRestoreScan}
          onClearHistory={() => setScanHistory([])}
        />

        <PrivacyAndAboutSection networkAudit={networkAudit} />
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default App;
