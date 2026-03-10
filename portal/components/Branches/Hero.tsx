import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-[var(--brand-blue)] text-white">
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(#ffffff40 1px, transparent 1px)", backgroundSize: "40px 40px" }}></div>
      <div className="relative max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-20 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
        <div>
          <div className="brand-chip mb-6 shadow-lg">
            <i className="fas fa-location-dot"></i>
            Find Nearby Locations
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6">COMELEC Field Offices</h1>
          <p className="text-lg text-white/80 max-w-xl mb-10">
            Find the nearest COMELEC office for voter registration, record updates, and election-related services.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              href="/apply#new"
              className="px-8 py-3 rounded-full bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] font-semibold hover:bg-[#ffd44d] transition-colors shadow-lg"
            >
              Schedule an Appointment
            </Link>
            <Link
              href="/faqs"
              className="px-8 py-3 rounded-full border border-white/40 text-white font-semibold hover:bg-white/10 transition-colors"
            >
              Voter FAQs
            </Link>
          </div>
        </div>

        <div className="bg-white/10 border border-white/20 rounded-3xl p-6 backdrop-blur">
          <h2 className="text-lg font-semibold mb-4">Office Directory Snapshot</h2>
          <ul className="space-y-3 text-sm text-white/80">
            <li className="flex items-start gap-2">
              <i className="fas fa-building text-[var(--brand-yellow)] mt-1"></i>
              Main office: Intramuros, Manila
            </li>
            <li className="flex items-start gap-2">
              <i className="fas fa-map-location-dot text-[var(--brand-yellow)] mt-1"></i>
              Regional and satellite field offices nationwide
            </li>
            <li className="flex items-start gap-2">
              <i className="fas fa-calendar-check text-[var(--brand-yellow)] mt-1"></i>
              Appointment scheduling available online
            </li>
          </ul>
        </div>
      </div>
      <div className="absolute bottom-0 w-full h-10 bg-white rounded-t-[60%] translate-y-2"></div>
    </section>
  );
}
