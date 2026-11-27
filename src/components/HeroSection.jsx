import React from 'react';
import { ArrowRight, Sparkles, Lock, Cpu, ShieldCheck } from 'lucide-react';

function AbstractShieldVisual({ totalScans, piiDetected, luhnRejected }) {
  return (
    <div className="relative flex flex-col items-center justify-center py-4 lg:py-0 gap-4">
      {/* Soft Radial Cyan & Blue Ambient Glow */}
      <div
        className="pointer-events-none absolute h-72 w-72 sm:h-80 sm:w-80 rounded-full bg-gradient-to-tr from-[#1B4B8A]/35 via-[#35D6F2]/15 to-transparent blur-3xl"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-[360px] sm:max-w-[440px] aspect-square flex items-center justify-center">
        {/* Subtle Orbital Rings */}
        <div className="absolute inset-4 sm:inset-6 rounded-full border border-[#35D6F2]/15" />
        <div className="absolute inset-12 sm:inset-16 rounded-full border border-dashed border-[#35D6F2]/25" />

        {/* Floating Subtle Particles */}
        <span
          className="animate-float-particle absolute top-10 left-12 sm:left-16 h-2 w-2 rounded-full bg-[#35D6F2]/75"
          style={{ animationDelay: '0s' }}
        />
        <span
          className="animate-float-particle absolute top-20 right-12 sm:right-14 h-1.5 w-1.5 rounded-full bg-[#F5F8FC]/60"
          style={{ animationDelay: '1.1s' }}
        />
        <span
          className="animate-float-particle absolute bottom-16 left-16 sm:left-20 h-1.5 w-1.5 rounded-full bg-[#35D6F2]/60"
          style={{ animationDelay: '2.1s' }}
        />
        <span
          className="animate-float-particle absolute bottom-12 right-16 sm:right-20 h-2.5 w-2.5 rounded-full bg-[#35D6F2]/45"
          style={{ animationDelay: '0.7s' }}
        />

        {/* Abstract 3D Layered Cyber Shield SVG */}
        <div className="animate-float-shield relative z-10 w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center">
          <svg
            viewBox="0 0 320 320"
            fill="none"
            className="w-full h-full drop-shadow-[0_26px_45px_rgba(3,10,24,0.85)]"
          >
            <defs>
              <linearGradient id="shield-outer-fill" x1="60" y1="35" x2="260" y2="285" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#162B45" />
                <stop offset="100%" stopColor="#0A1525" />
              </linearGradient>
              <linearGradient id="shield-facet-right" x1="160" y1="42" x2="265" y2="265" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1E3B5F" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#0C192C" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="shield-cyan-edge" x1="70" y1="40" x2="250" y2="280" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#35D6F2" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#1D8BB5" stopOpacity="0.4" />
              </linearGradient>
            </defs>

            <path
              d="M160 28L268 72V156C268 220 220 274 160 294C100 274 52 220 52 156V72L160 28Z"
              fill="url(#shield-outer-fill)"
              stroke="url(#shield-cyan-edge)"
              strokeWidth="1.5"
            />
            <path
              d="M160 28L268 72V156C268 220 220 274 160 294V28Z"
              fill="url(#shield-facet-right)"
              opacity="0.72"
            />
            <path
              d="M160 66L230 96V154C230 198 199 235 160 250C121 235 90 198 90 154V96L160 66Z"
              fill="rgba(7, 17, 31, 0.78)"
              stroke="#35D6F2"
              strokeOpacity="0.55"
              strokeWidth="1.5"
            />
            <circle cx="160" cy="154" r="34" fill="rgba(53, 214, 242, 0.1)" stroke="#35D6F2" strokeOpacity="0.45" strokeWidth="1.2" />
            <path
              d="M145 154L156 165L178 141"
              stroke="#35D6F2"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Desktop Floating Telemetry Badges (non-overlapping on sm+) */}
        <div className="hidden sm:flex absolute top-3 left-0 z-20 rounded-2xl bg-[#101E30]/92 backdrop-blur-md border border-[#35D6F2]/25 px-3.5 py-2.5 shadow-xl items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#35D6F2]/12 text-[#35D6F2]">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Local Engine</div>
            <div className="text-xs font-semibold text-[#F5F8FC] font-mono">0 Bytes Uploaded</div>
          </div>
        </div>

        <div className="hidden sm:flex absolute bottom-3 left-2 z-20 rounded-2xl bg-[#101E30]/92 backdrop-blur-md border border-[#35D6F2]/25 px-3.5 py-2.5 shadow-xl items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#35D6F2]/12 text-[#35D6F2]">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Luhn Verification</div>
            <div className="text-xs font-semibold text-[#35D6F2] font-mono">
              {luhnRejected} False Positives Filtered
            </div>
          </div>
        </div>

        <div className="hidden sm:flex absolute top-14 right-0 z-20 rounded-2xl bg-[#101E30]/92 backdrop-blur-md border border-[#35D6F2]/25 px-3.5 py-2.5 shadow-xl items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#35D6F2]/12 text-[#35D6F2]">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Active Audit</div>
            <div className="text-xs font-semibold text-[#F5F8FC] font-mono">
              {piiDetected} PII • {totalScans} Scans
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Clean Stacked Telemetry Strip (prevents overlapping shield on small screens) */}
      <div className="sm:hidden grid grid-cols-1 w-full gap-2">
        <div className="rounded-2xl bg-[#101E30]/90 border border-[#35D6F2]/20 px-3.5 py-2.5 flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 text-slate-300">
            <Lock className="w-3.5 h-3.5 text-[#35D6F2]" /> Local Engine
          </span>
          <span className="font-mono font-semibold text-[#F5F8FC]">0 Bytes Uploaded</span>
        </div>
        <div className="rounded-2xl bg-[#101E30]/90 border border-[#35D6F2]/20 px-3.5 py-2.5 flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 text-slate-300">
            <Cpu className="w-3.5 h-3.5 text-[#35D6F2]" /> Luhn Guard
          </span>
          <span className="font-mono font-semibold text-[#35D6F2]">{luhnRejected} Filtered</span>
        </div>
      </div>
    </div>
  );
}

export function HeroSection({
  onStartSanitizing,
  onExploreFeatures,
  totalScans,
  piiDetected,
  luhnRejectedCount,
  filesProcessed,
}) {
  return (
    <section
      id="top"
      className="animate-fade-up pt-6 pb-6 lg:pt-10 lg:pb-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24"
    >
      <div className="lg:col-span-7 space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#101E30] border border-[#35D6F2]/30 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#35D6F2]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#35D6F2]" />
          <span>100% Client-Side Privacy Architecture</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#F5F8FC] leading-[1.09]">
          Your Data.{' '}
          <span className="text-[#35D6F2]">Your Privacy.</span>{' '}
          <span className="block sm:inline">Our Priority.</span>
        </h1>

        <p className="text-base sm:text-lg text-slate-300/90 max-w-xl leading-relaxed">
          Detect, classify and securely redact sensitive information without sending your data to external servers.
        </p>

        <div className="flex flex-wrap items-center gap-3.5 pt-1">
          <button
            type="button"
            onClick={onStartSanitizing}
            className="cyan-cta inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold cursor-pointer"
          >
            <span>Start Sanitizing</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onExploreFeatures}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold bg-[#101E30] text-[#F5F8FC] border border-[#35D6F2]/25 hover:border-[#35D6F2]/60 hover:bg-[#152840] transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#35D6F2]" />
            <span>Explore Features</span>
          </button>
        </div>

        {/* Crisp Hero Metrics Row */}
        <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#101E30]/75 border border-[#35D6F2]/15 px-4 py-3">
            <div className="text-[11px] text-slate-400">PII Detected</div>
            <div className="text-xl font-bold font-mono text-[#F5F8FC] mt-0.5" data-testid="total-redacted-count">
              {piiDetected}
            </div>
          </div>
          <div className="rounded-2xl bg-[#101E30]/75 border border-[#35D6F2]/15 px-4 py-3">
            <div className="text-[11px] text-slate-400">Luhn Rejected</div>
            <div className="text-xl font-bold font-mono text-[#35D6F2] mt-0.5" data-testid="luhn-rejected-count">
              {luhnRejectedCount}
            </div>
          </div>
          <div className="rounded-2xl bg-[#101E30]/75 border border-[#35D6F2]/15 px-4 py-3">
            <div className="text-[11px] text-slate-400">Total Scans</div>
            <div className="text-xl font-bold font-mono text-[#F5F8FC] mt-0.5" data-testid="stat-total-scans">
              {totalScans}
            </div>
          </div>
          <div className="rounded-2xl bg-[#101E30]/75 border border-[#35D6F2]/15 px-4 py-3">
            <div className="text-[11px] text-slate-400">Files Processed</div>
            <div className="text-xl font-bold font-mono text-[#F5F8FC] mt-0.5" data-testid="stat-files-processed">
              {filesProcessed}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5">
        <AbstractShieldVisual
          totalScans={totalScans}
          piiDetected={piiDetected}
          luhnRejected={luhnRejectedCount}
        />
      </div>
    </section>
  );
}
