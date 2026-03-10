"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";

const navItems = [
  { id: "home", label: "Home", href: "/" },
  { id: "about", label: "About", href: "/about" },
  { id: "branches", label: "Field Offices", href: "/branches" },
  { id: "faqs", label: "FAQs", href: "/faqs" },
  { id: "apply", label: "Voter Services", href: "/apply" },
];

type SiteHeaderProps = {
  current?: string;
};

export default function SiteHeader({ current }: SiteHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="relative">
      <div className="bg-[var(--brand-blue-dark)] text-white text-xs md:text-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <div className="flex items-center gap-3">
            <i className="fas fa-landmark"></i>
            <span className="font-semibold">Republic of the Philippines</span>
            <span className="hidden md:inline text-white/50">|</span>
            <span className="font-semibold">Commission on Elections</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-white/80">
            <a href="https://www.comelec.gov.ph/" className="hover:text-[var(--brand-yellow)] transition-colors">
              comelec.gov.ph
            </a>
            <a href="tel:+630285215390" className="hover:text-[var(--brand-yellow)] transition-colors">
              +63 (02) 8521-5390
            </a>
            <a href="mailto:info@comelec.gov.ph" className="hover:text-[var(--brand-yellow)] transition-colors">
              info@comelec.gov.ph
            </a>
          </div>
        </div>
      </div>

      <div className="bg-white/90 backdrop-blur shadow-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-4 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-14 h-14 md:w-16 md:h-16 relative flex-shrink-0">
              <Image src="/comelec-logo-v2.png" alt="COMELEC Logo" fill className="object-contain" priority />
            </div>
            <div className="leading-tight">
              <p className="text-[var(--brand-blue)] text-2xl md:text-3xl font-bold tracking-widest">
                COMELEC
              </p>
              <p className="text-xs uppercase tracking-[0.3em] text-[var(--brand-yellow)] font-semibold">
                Services Portal
              </p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-2 rounded-full border border-[var(--brand-blue)]/10 bg-white/95 px-2 py-2">
            {navItems.map((item) => {
              const isActive = current === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[var(--brand-blue)] text-white"
                      : "text-slate-600 hover:text-[var(--brand-blue)] hover:bg-[var(--brand-blue)]/10"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <Link
              href="/apply#new"
              className="h-10 px-4 py-2 rounded-full bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] font-semibold hover:bg-[#ffd44d] transition-colors"
            >
              Register
            </Link>
            <Link
              href="/faqs"
              className="h-10 px-4 py-2 rounded-full border border-[var(--brand-blue)] text-[var(--brand-blue)] font-semibold hover:bg-[var(--brand-blue)] hover:text-white transition-colors"
            >
              Get Updates
            </Link>
          </div>

          <button
            type="button"
            className="lg:hidden text-[var(--brand-blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]/60 rounded-md"
            onClick={() => setIsOpen(true)}
            aria-label="Open navigation menu"
          >
            <i className="fas fa-bars text-2xl"></i>
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-0 right-0 h-full w-80 max-w-[85vw] bg-white shadow-2xl p-6 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 relative flex-shrink-0">
                  <Image src="/comelec-logo-v2.png" alt="COMELEC Logo" fill className="object-contain" />
                </div>
                <div className="leading-tight">
                  <p className="text-[var(--brand-blue)] text-lg font-bold tracking-widest">COMELEC</p>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--brand-yellow)] font-semibold">
                    Services Portal
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-500 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]/60 rounded-md"
                aria-label="Close navigation menu"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>

            <nav className="flex-1 space-y-2">
              {navItems.map((item) => {
                const isActive = current === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-[var(--brand-blue)] text-white"
                        : "text-slate-700 hover:text-[var(--brand-blue)] hover:bg-[var(--brand-blue)]/10"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-gray-100 space-y-3">
              <Link
                href="/apply#new"
                onClick={() => setIsOpen(false)}
                className="block text-center px-4 py-2 rounded-full bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] font-semibold hover:bg-[#ffd44d] transition-colors"
              >
                Register
              </Link>
              <Link
                href="/faqs"
                onClick={() => setIsOpen(false)}
                className="block text-center px-4 py-2 rounded-full border border-[var(--brand-blue)] text-[var(--brand-blue)] font-semibold hover:bg-[var(--brand-blue)] hover:text-white transition-colors"
              >
                Get Updates
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
