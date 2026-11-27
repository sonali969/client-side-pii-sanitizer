import React from 'react';
import { ShieldCheck, ServerOff, Lock, Cpu, FileSpreadsheet, Fingerprint } from 'lucide-react';

export function PrivacyAndAboutSection({ networkAudit }) {
  const privacyPillars = [
    {
      icon: Cpu,
      title: '100% Client-Side Processing',
      desc: 'Every pattern scan, Luhn checksum verification, and token replacement executes strictly inside your browser engine.',
    },
    {
      icon: ServerOff,
      title: 'No External Server Upload',
      desc: `Zero outbound API calls, zero telemetry, and ${networkAudit.bytesTransmitted} bytes transmitted outside your local session.`,
    },
    {
      icon: Lock,
      title: 'Private Data Processing',
      desc: 'Files read via FileReader and exported via Blob stay completely in local volatile browser memory until tab close.',
    },
  ];

  const capabilities = [
    {
      icon: ShieldCheck,
      title: 'Luhn Mod-10 False-Positive Guard',
      desc: 'Validates 13–19 digit payment cards via ISO/IEC 7812 checksum while excluding 16-digit tracking IDs and order numbers.',
    },
    {
      icon: Fingerprint,
      title: 'Three Redaction Strategies',
      desc: 'Switch instantly between Full Mask, Partial Mask, and deterministic Consistent Pseudonymization with a Session Mapping Audit.',
    },
    {
      icon: FileSpreadsheet,
      title: 'RFC 4180 CSV & TXT Support',
      desc: 'Preserves CSV columns, escaped quotes, and line endings while sharing pseudonym tokens cleanly across rows.',
    },
  ];

  return (
    <div className="space-y-10">
      {/* 6. PRIVACY SECTION */}
      <section
        id="security"
        aria-label="Privacy and Client-Side Security"
        className="shield-card rounded-3xl p-7 sm:p-10 space-y-7 scroll-mt-24"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#35D6F2]">
              Zero-Trust Browser Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F5F8FC] tracking-tight">
              Built for Complete Client-Side Privacy
            </h2>
            <p className="text-sm text-slate-300/85 leading-relaxed">
              PII Shield inspects and sanitizes sensitive text without ever touching an external network or backend server.
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#07111F] border border-[#35D6F2]/30 text-xs font-mono text-[#35D6F2] shrink-0">
            <span className="h-2 w-2 rounded-full bg-[#35D6F2]" />
            <span>
              Network Audit: {networkAudit.bytesTransmitted} Bytes Transmitted ({networkAudit.externalRequests} External Calls)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {privacyPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl bg-[#07111F]/75 border border-[#35D6F2]/16 hover:border-[#35D6F2]/40 p-6 space-y-3 transition"
              >
                <div className="h-11 w-11 rounded-2xl bg-[#35D6F2]/12 border border-[#35D6F2]/30 flex items-center justify-center text-[#35D6F2]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-[#F5F8FC]">{pillar.title}</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* About / Core Capabilities */}
      <section id="about" aria-label="About PII Shield Features" className="space-y-5 scroll-mt-24">
        <div id="features" className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 scroll-mt-24">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#35D6F2]">
              About PII Shield
            </span>
            <h2 className="text-2xl font-bold text-[#F5F8FC] mt-1">
              Precision Detection &amp; Audit Capabilities
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Overlap-safe RegExp + Luhn Mod-10 checksum
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="shield-card rounded-3xl p-6 space-y-3">
                <div className="h-11 w-11 rounded-2xl bg-[#35D6F2]/10 border border-[#35D6F2]/25 flex items-center justify-center text-[#35D6F2]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-[#F5F8FC]">{cap.title}</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{cap.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
