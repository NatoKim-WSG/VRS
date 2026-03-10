export default function IntroSection() {
  return (
    <section className="py-16">
      <div className="max-w-4xl mx-auto px-4 md:px-6 text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-[var(--brand-blue)] inline-block relative pb-4">
          COMELEC Field Offices Nationwide
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-[var(--brand-yellow)]"></span>
        </h2>
        <p className="text-lg text-gray-600 mt-6">
          Offices across the Philippines are ready to assist with voter registration and election-related concerns.
          Browse the list below to find the nearest office and contact them for assistance.
        </p>
      </div>
    </section>
  );
}
