import React, { useState } from 'react';
import { Menu, X, ShieldCheck } from 'lucide-react';

export function PiiShieldLogo() {
  return (
    <a href="#top" className="flex items-center gap-3 group focus:outline-none">
      <div className="relative h-10 w-10 rounded-xl bg-[#101E30] border border-[#35D6F2]/35 flex items-center justify-center shadow-[0_6px_20px_rgba(53,214,242,0.16)] group-hover:border-[#35D6F2]/70 transition">
        <svg viewBox="0 0 28 28" fill="none" className="w-5 h-5" aria-hidden="true">
          <path
            d="M14 2.5L23.5 6.5V13.8C23.5 19.6 19.5 24.3 14 25.8C8.5 24.3 4.5 19.6 4.5 13.8V6.5L14 2.5Z"
            stroke="#35D6F2"
            strokeWidth="1.8"
            fill="rgba(53, 214, 242, 0.12)"
          />
          <path
            d="M10.5 14L13 16.5L18 11.2"
            stroke="#F5F8FC"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className="text-sm sm:text-base font-bold tracking-[0.1em] text-[#F5F8FC] leading-none">
          PII <span className="text-[#35D6F2]">SHIELD</span>
        </span>
        <span className="text-[10px] font-medium tracking-wider text-slate-400 mt-1">
          SMART DATA SANITIZER
        </span>
      </div>
    </a>
  );
}

const NAV_LINKS = [
  { id: 'dashboard', label: 'Dashboard', href: '#top' },
  { id: 'sanitizer', label: 'Sanitizer', href: '#sanitizer' },
  { id: 'security', label: 'Security', href: '#security' },
  { id: 'about', label: 'About', href: '#about' },
];

export function Navbar({ activeSection, onNavigate, networkAudit }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isLocalClean =
    networkAudit.externalRequests === 0 && networkAudit.bytesTransmitted === 0;

  const handleLinkClick = (item) => {
    setMobileOpen(false);
    onNavigate(item.id, item.href);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#35D6F2]/12 bg-[#07111F]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
        <PiiShieldLogo />

        {/* Desktop Nav */}
        <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-1.5">
          {NAV_LINKS.map((item) => {
            const active = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item);
                }}
                className={`px-4 py-2 rounded-full text-xs font-medium transition ${
                  active
                    ? 'bg-[#101E30] text-[#F5F8FC] border border-[#35D6F2]/35 shadow-[0_0_14px_rgba(53,214,242,0.12)]'
                    : 'text-slate-400 hover:text-[#F5F8FC] hover:bg-[#101E30]/60 border border-transparent'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Privacy Protected Badge + Mobile Toggle */}
        <div className="flex items-center gap-2.5">
          <a
            href="#security"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick({ id: 'security', href: '#security' });
            }}
            data-testid="network-audit-badge"
            title={`Client-side audit (${networkAudit.checkedAt}): ${networkAudit.externalRequests} external requests, ${networkAudit.bytesTransmitted} bytes transmitted`}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-medium transition ${
              isLocalClean
                ? 'bg-[#101E30]/90 border-[#35D6F2]/35 text-[#35D6F2] hover:border-[#35D6F2]/70'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
            }`}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              {isLocalClean && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#35D6F2] opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isLocalClean ? 'bg-[#35D6F2]' : 'bg-rose-400'
                }`}
              />
            </span>
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Privacy Protected</span>
            <span className="sm:hidden font-mono text-[11px]">0B Sent</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-xl bg-[#101E30] border border-[#35D6F2]/20 text-slate-300 hover:text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#35D6F2]/12 bg-[#0A1626] px-4 py-4 space-y-1.5">
          {NAV_LINKS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item);
              }}
              className={`block px-4 py-2.5 rounded-xl text-sm font-medium ${
                activeSection === item.id
                  ? 'bg-[#101E30] text-[#35D6F2] border border-[#35D6F2]/30'
                  : 'text-slate-300 hover:text-white hover:bg-[#101E30]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
