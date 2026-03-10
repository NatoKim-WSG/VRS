import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-[var(--brand-blue)] text-white">
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.35) 2px, transparent 2px)", backgroundSize: "40px 40px" }}></div>
      <div className="relative max-w-5xl mx-auto px-4 md:px-6 lg:px-8 py-20 grid lg:grid-cols-[1.2fr_0.8fr] gap-10 items-center">
        <div>
          <div className="brand-chip mb-6 shadow-lg">
            <i className="fas fa-circle-question"></i>
            Help Center
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mb-6">Frequently Asked Questions</h1>
          <p className="text-lg text-white/80 mb-8">
            Find answers to common questions about COMELEC voter services, registration, and election guidance.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              href="/apply#new"
              className="bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] px-8 py-3 rounded-full font-semibold hover:bg-[#ffd44d] transition-colors shadow-lg"
            >
              Start Registration
            </Link>
            <Link
              href="/branches"
              className="border border-white/40 px-8 py-3 rounded-full font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Find Offices
            </Link>
          </div>
        </div>

        <div className="bg-white/10 border border-white/20 rounded-3xl p-6 backdrop-blur">
          <p className="text-sm uppercase tracking-[0.3em] text-[var(--brand-yellow)] font-semibold mb-3">
            Quick Help
          </p>
          <ul className="space-y-3 text-sm text-white/80">
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-[var(--brand-yellow)] mt-1"></i>
              Office hours: Monday to Friday, 8:00 AM - 5:00 PM
            </li>
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-[var(--brand-yellow)] mt-1"></i>
              Contact: info@comelec.gov.ph
            </li>
            <li className="flex items-start gap-2">
              <i className="fas fa-check text-[var(--brand-yellow)] mt-1"></i>
              Hotline: +63 (02) 8521-5390
            </li>
          </ul>
        </div>
      </div>
      <div className="absolute bottom-0 w-full h-10 bg-white rounded-t-[60%] translate-y-2"></div>
    </section>
  );
}
