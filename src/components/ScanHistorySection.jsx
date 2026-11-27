import React from 'react';
import { History, RotateCcw, Trash2, FileText, FileSpreadsheet } from 'lucide-react';

export function ScanHistorySection({ history, onRestoreScan, onClearHistory }) {
  return (
    <section
      id="history"
      aria-label="Scan History"
      className="shield-card rounded-3xl p-6 sm:p-7 space-y-5 scroll-mt-24"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#35D6F2]/12 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#35D6F2]/12 border border-[#35D6F2]/30 flex items-center justify-center text-[#35D6F2]">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#F5F8FC]">Local Session History</h2>
            <p className="text-xs text-slate-400">
              Volatile in-memory audit snapshots — cleared automatically when you close this tab.
            </p>
          </div>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#07111F] text-slate-300 border border-white/10 hover:border-rose-400/50 hover:text-rose-300 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-500">
          No scans recorded yet. Click <strong>Detect PII</strong>, <strong>Redact All</strong>, or upload a file above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {history.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#07111F]/75 border border-[#35D6F2]/15 hover:border-[#35D6F2]/40 p-4 flex items-center justify-between gap-3 transition"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-[#101E30] text-[#35D6F2] border border-[#35D6F2]/20 shrink-0">
                  {item.fileFormat === 'csv' ? (
                    <FileSpreadsheet className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#F5F8FC] truncate">
                      {item.sourceName}
                    </span>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#35D6F2]/12 text-[#35D6F2]">
                      .{item.fileFormat}
                    </span>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300">
                      {item.mode}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
                    <span>{item.timestamp}</span>
                    <span>•</span>
                    <span className="text-[#F5F8FC] font-medium">{item.piiCount} PII</span>
                    <span>•</span>
                    <span>{item.luhnRejectedCount} Luhn excluded</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onRestoreScan(item)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#101E30] text-[#F5F8FC] border border-[#35D6F2]/25 hover:border-[#35D6F2]/60 hover:text-[#35D6F2] transition cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
