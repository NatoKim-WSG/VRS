import Link from "next/link";

export default function Services() {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        {/* Nationwide Coverage */}
        <div className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-[var(--brand-blue)] mb-4">
              Field Offices Nationwide
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              COMELEC offices across the Philippines support voter registration, precinct guidance, and election services.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="brand-panel p-6 text-center hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] transform-gpu">
              <div className="w-16 h-16 bg-[var(--brand-blue-soft)] rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-building text-[var(--brand-blue)] text-xl"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-800">Main Office</h3>
              <p className="text-gray-600 mb-4">Palacio del Gobernador Bldg., Gen. Luna St., Intramuros, Manila</p>
              <Link href="/branches#main" className="text-[var(--brand-blue)] hover:text-[var(--brand-blue-dark)] font-medium">
                Learn More <i className="fas fa-arrow-right ml-1"></i>
              </Link>
            </div>

            <div className="brand-panel p-6 text-center hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] transform-gpu">
              <div className="w-16 h-16 bg-[var(--brand-blue-soft)] rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-map-marker-alt text-[var(--brand-blue)] text-xl"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-800">Regional Offices</h3>
              <p className="text-gray-600 mb-4">Multiple locations across Luzon, Visayas, and Mindanao</p>
              <Link href="/branches" className="text-[var(--brand-blue)] hover:text-[var(--brand-blue-dark)] font-medium">
                Find Offices <i className="fas fa-arrow-right ml-1"></i>
              </Link>
            </div>

            <div className="brand-panel p-6 text-center hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] transform-gpu">
              <div className="w-16 h-16 bg-[var(--brand-blue-soft)] rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-calendar-check text-[var(--brand-blue)] text-xl"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-800">Appointment Scheduling</h3>
              <p className="text-gray-600 mb-4">Plan your registration visit at your preferred office</p>
              <Link href="/apply#existing" className="text-[var(--brand-blue)] hover:text-[var(--brand-blue-dark)] font-medium">
                Schedule Appointment <i className="fas fa-arrow-right ml-1"></i>
              </Link>
            </div>
          </div>
        </div>

        {/* Overseas Services */}
        <div className="bg-gradient-to-r from-[var(--brand-blue)] to-[var(--brand-blue-dark)] text-white rounded-3xl p-8 md:p-12 shadow-xl">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-4">
                  <i className="fas fa-globe text-3xl"></i>
                  <h2 className="text-3xl font-bold">Overseas Voting Support</h2>
                </div>
                <p className="text-white/80 mb-6 text-lg">
                  COMELEC provides overseas voter enrollment guidance, certifications, and election updates for Filipinos abroad.
                </p>
                <ul className="space-y-3 mb-6">
                  <li className="flex items-center gap-3">
                    <i className="fas fa-check-circle text-[var(--brand-yellow)]"></i>
                    <span>Overseas voter enrollment guidance</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <i className="fas fa-check-circle text-[var(--brand-yellow)]"></i>
                    <span>Certification and status support</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <i className="fas fa-check-circle text-[var(--brand-yellow)]"></i>
                    <span>Guidance for consular processes</span>
                  </li>
                </ul>
                <Link
                  href="/apply#new"
                  className="inline-block bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] px-6 py-3 rounded-lg hover:bg-[#ffd44d] transition-all duration-300 ease-out font-semibold shadow-sm hover:shadow-md"
                >
                  Start Overseas Voting <i className="fas fa-arrow-right ml-2"></i>
                </Link>
              </div>
              <div className="flex-shrink-0">
                <div className="w-48 h-48 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <i className="fas fa-plane-departure text-6xl"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
