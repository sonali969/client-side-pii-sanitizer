import React from 'react';
import { PiiShieldLogo } from './Navbar.jsx';

export function Footer({ onNavigate }) {
  return (
    <footer className="border-t border-[#35D6F2]/12 bg-[#07111F] mt-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <PiiShieldLogo />
          <p className="text-xs text-slate-400 italic">
            &ldquo;Your privacy is not an option. It&apos;s our priority.&rdquo;
          </p>
        </div>

        <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-400">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('dashboard', '#top');
            }}
            className="hover:text-[#35D6F2] transition"
          >
            Dashboard
          </a>
          <a
            href="#sanitizer"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('sanitizer', '#sanitizer');
            }}
            className="hover:text-[#35D6F2] transition"
          >
            Sanitizer
          </a>
          <a
            href="#security"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('security', '#security');
            }}
            className="hover:text-[#35D6F2] transition"
          >
            Security
          </a>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('about', '#about');
            }}
            className="hover:text-[#35D6F2] transition"
          >
            About
          </a>
        </nav>

        <div className="text-xs text-slate-500">
          © 2026 PII Shield • 100% Client-Side
        </div>
      </div>
    </footer>
  );
}
