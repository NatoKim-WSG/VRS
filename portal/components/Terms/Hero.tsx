export default function Hero() {
  return (
    <section className="py-16 border-b border-gray-200 bg-white/70">
      <div className="max-w-5xl mx-auto px-4 md:px-6 grid md:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
        <div>
          <p className="text-sm uppercase tracking-widest text-[var(--brand-blue)] mb-2">Please Read Carefully</p>
          <h1 className="text-4xl md:text-5xl font-bold text-[var(--brand-blue)] mb-4">Terms of Service</h1>
          <p className="text-gray-600 text-lg">
            These Terms govern your access to and use of the COMELEC Services Portal. By proceeding, you agree to comply
            with these terms and all applicable laws.
          </p>
        </div>
        <div className="brand-panel p-6 text-sm text-[var(--brand-muted)]">
          <p className="font-semibold text-[var(--brand-blue)] mb-2">Official Use</p>
          <p>Use COMELEC services responsibly and only for lawful election-related requests.</p>
        </div>
      </div>
    </section>
  );
}
