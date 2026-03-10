export default function Hero() {
  return (
    <section className="py-16 border-b border-gray-200 bg-white/70">
      <div className="max-w-5xl mx-auto px-4 md:px-6 grid md:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
        <div>
          <p className="text-sm uppercase tracking-widest text-[var(--brand-blue)] mb-2">Our Commitment</p>
          <h1 className="text-4xl md:text-5xl font-bold text-[var(--brand-blue)] mb-4">Privacy Policy</h1>
          <p className="text-gray-600 text-lg">
            Learn how the Commission on Elections (COMELEC) collects, uses, and protects your personal information when
            you use our online voter services.
          </p>
        </div>
        <div className="brand-panel p-6 text-sm text-[var(--brand-muted)]">
          <p className="font-semibold text-[var(--brand-blue)] mb-2">Data Protection</p>
          <p>
            We follow government data privacy guidelines to ensure your information is handled securely and
            transparently.
          </p>
        </div>
      </div>
    </section>
  );
}
