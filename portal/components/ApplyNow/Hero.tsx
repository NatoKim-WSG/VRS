"use client";

import { useCallback } from "react";

export default function Hero() {
  const handleSelect = useCallback((form: "new" | "existing") => {
    if (typeof window === "undefined") return;
    const nextHash = `#${form}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      // Force state sync when clicking the same option twice
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }

    const target = document.getElementById(form) ?? document.getElementById("existing");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <section className="relative overflow-hidden bg-[var(--brand-blue)] text-white">
      <div
        className="absolute inset-0 opacity-25"
        style={{ backgroundImage: "radial-gradient(#ffffff35 1px, transparent 1px)", backgroundSize: "36px 36px" }}
      ></div>
      <div className="relative max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16 grid lg:grid-cols-[1.2fr_0.8fr] gap-10 items-center">
        <div>
          <div className="brand-chip mb-6 shadow-lg">
            <i className="fas fa-id-card"></i>
            COMELEC Voter Services
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6">Voter Registration & Services Portal</h1>
          <p className="text-lg text-white/80 mb-8">
            Register as a new voter or sign in to manage your COMELEC services. Update your voter record and choose your
            preferred field office for in-person processing.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              type="button"
              onClick={() => handleSelect("new")}
              className="bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] px-8 py-3 rounded-full font-semibold hover:bg-[#ffd44d] transition-colors shadow-lg"
            >
              New Registration
            </button>
            <button
              type="button"
              onClick={() => handleSelect("existing")}
              className="border border-white/40 px-8 py-3 rounded-full font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Existing Voter Login
            </button>
          </div>
        </div>

        <div className="bg-white/10 border border-white/20 rounded-3xl p-6 backdrop-blur">
          <p className="text-sm uppercase tracking-[0.3em] text-[var(--brand-yellow)] font-semibold mb-3">
            Before You Start
          </p>
          <ul className="space-y-3 text-sm text-white/80">
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-[var(--brand-yellow)] mt-1"></i>
              Prepare valid government-issued IDs.
            </li>
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-[var(--brand-yellow)] mt-1"></i>
              Verify your field office schedule.
            </li>
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-[var(--brand-yellow)] mt-1"></i>
              Keep your reference number for tracking.
            </li>
          </ul>
        </div>
      </div>
      <div className="absolute bottom-0 w-full h-10 bg-white rounded-t-[60%] translate-y-2"></div>
    </section>
  );
}
