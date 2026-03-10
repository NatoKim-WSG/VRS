import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 hero-sheen opacity-70"></div>
      <div className="absolute -top-24 right-0 w-72 h-72 bg-[var(--brand-yellow)]/30 blur-3xl rounded-full"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-[var(--brand-blue)]/20 blur-3xl rounded-full"></div>

      <div className="relative max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
          <div>
            <div className="brand-chip mb-6">
              <i className="fas fa-circle-check"></i>
              Official COMELEC Service
            </div>
            <div className="mb-6 inline-flex items-start gap-3 rounded-2xl border border-[var(--brand-blue)]/20 bg-white/80 px-4 py-3 text-sm text-[var(--brand-ink)] shadow-sm">
              <div className="mt-0.5 text-[var(--brand-blue)]">
                <i className="fas fa-signal"></i>
              </div>
              <div>
                <p className="font-semibold text-[var(--brand-blue)]">Service Status: Online services available</p>
                <p className="text-[var(--brand-muted)]">
                  Some field offices have limited daily slots. Book early to secure a schedule.
                </p>
              </div>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-[var(--brand-ink)] mb-6">
              Your gateway to voter registration and election services
            </h1>
            <p className="text-lg text-[var(--brand-muted)] mb-8 max-w-xl">
              Register, update your voter record, and get official election guidance from COMELEC&apos;s services portal.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/apply#new"
                className="px-6 py-3 rounded-full bg-[var(--brand-blue)] text-white font-semibold hover:bg-[var(--brand-blue-dark)] transition-colors"
              >
                Start Registration
              </Link>
              <Link
                href="/faqs"
                className="px-6 py-3 rounded-full border border-[var(--brand-blue)] text-[var(--brand-blue)] font-semibold hover:bg-[var(--brand-blue)] hover:text-white transition-colors"
              >
                Get Election Updates
              </Link>
            </div>
            <div className="mt-10 grid sm:grid-cols-3 gap-4 text-sm text-[var(--brand-muted)]">
              <div className="brand-panel p-4">
                <p className="text-2xl font-bold text-[var(--brand-blue)]">1940</p>
                <p>Established constitutional commission</p>
              </div>
              <div className="brand-panel p-4">
                <p className="text-2xl font-bold text-[var(--brand-blue)]">Nationwide</p>
                <p>Field offices in all regions</p>
              </div>
              <div className="brand-panel p-4">
                <p className="text-2xl font-bold text-[var(--brand-blue)]">Secure</p>
                <p>Official election services portal</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="brand-panel p-6">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full bg-[var(--brand-blue)] text-white flex items-center justify-center">
                  <i className="fas fa-id-card"></i>
                </div>
                <div>
                  <p className="font-semibold text-[var(--brand-ink)]">Voter Registration</p>
                  <p className="text-sm text-[var(--brand-muted)]">
                    New registration, record updates, and reactivation.
                  </p>
                </div>
              </div>
            </div>
            <div className="brand-panel p-6">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full bg-[var(--brand-blue)] text-white flex items-center justify-center">
                  <i className="fas fa-list-check"></i>
                </div>
                <div>
                  <p className="font-semibold text-[var(--brand-ink)]">Election Updates</p>
                  <p className="text-sm text-[var(--brand-muted)]">
                    Official schedules, precinct guidance, and announcements.
                  </p>
                </div>
              </div>
            </div>
            <div className="brand-panel p-6">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full bg-[var(--brand-blue)] text-white flex items-center justify-center">
                  <i className="fas fa-globe"></i>
                </div>
                <div>
                  <p className="font-semibold text-[var(--brand-ink)]">Overseas Voting</p>
                  <p className="text-sm text-[var(--brand-muted)]">
                    Enrollment guidance and assistance for Filipinos abroad.
                  </p>
                </div>
              </div>
            </div>
            <div className="brand-panel p-6 border border-dashed border-[var(--brand-blue)]/30">
              <p className="text-sm uppercase tracking-[0.3em] text-[var(--brand-blue)] font-semibold mb-2">
                Notice
              </p>
              <p className="text-sm text-[var(--brand-muted)]">
                For official updates, always refer to the COMELEC website and verified announcements.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
