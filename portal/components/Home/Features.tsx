import Link from "next/link";

export default function Features() {
  return (
    <section className="py-20">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-[var(--brand-blue)] inline-block relative pb-3">
            Essential COMELEC Services
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-[var(--brand-yellow)]"></div>
          </h2>
          <p className="text-lg text-gray-600 mt-8 max-w-2xl mx-auto">
            Access voter registration, election guidance, and overseas voting support through one modernized portal.
          </p>
        </div>

        {/* Service Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Voter Registration */}
          <div className="brand-panel overflow-visible hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] transform-gpu relative">
            {/* Image placeholder */}
            <div className="relative h-56 bg-gradient-to-br from-[var(--brand-blue-soft)] to-white flex items-center justify-center rounded-t-2xl overflow-hidden">
              <div className="text-center">
                <i className="fas fa-user-check text-5xl text-[var(--brand-blue)] mb-2"></i>
                <p className="text-[var(--brand-muted)] text-sm">Voter registration and updates</p>
              </div>
              {/* NEW badge */}
              <div className="absolute top-4 right-4 bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] px-3 py-1 rounded-full font-bold text-xs flex items-center gap-1">
                <i className="fas fa-bolt"></i>
                NEW
              </div>
            </div>

            {/* Overlaying Icon */}
            <div className="absolute top-48 left-1/2 -translate-x-1/2 z-10">
              <div className="w-16 h-16 bg-[var(--brand-blue)] rounded-full flex items-center justify-center shadow-lg border-4 border-white">
                <i className="fas fa-id-card text-white text-2xl"></i>
              </div>
            </div>

            {/* Card Content */}
            <div className="p-6 pt-12">
              <h3 className="text-xl md:text-2xl font-bold text-[var(--brand-blue)] mb-3 text-center">Voter Registration</h3>
              <p className="text-gray-600 mb-6 text-center">
                Start new registration, update your records, or reactivate your voter status.
              </p>
              <ul className="space-y-3 mb-6">
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Guided requirements and eligibility</span>
                </li>
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Find your nearest COMELEC field office</span>
                </li>
              </ul>
              <div className="text-center">
                <Link
                  href="/apply#new"
                  className="inline-block px-7 py-2.5 border-2 border-[var(--brand-blue)] text-[var(--brand-blue)] rounded-full font-semibold hover:bg-[var(--brand-blue)] hover:text-white transition-all duration-300 ease-out"
                >
                  Start Registration
                </Link>
              </div>
            </div>
          </div>

          {/* Election Updates */}
          <div className="brand-panel overflow-visible hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] transform-gpu relative">
            {/* Image placeholder */}
            <div className="relative h-56 bg-gradient-to-br from-[var(--brand-yellow-soft)] to-white flex items-center justify-center rounded-t-2xl overflow-hidden">
              <div className="text-center">
                <i className="fas fa-list-check text-5xl text-[var(--brand-blue)] mb-2"></i>
                <p className="text-[var(--brand-muted)] text-sm">Election schedules and precinct info</p>
              </div>
              {/* NEW badge */}
              <div className="absolute top-4 right-4 bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] px-3 py-1 rounded-full font-bold text-xs flex items-center gap-1">
                <i className="fas fa-bolt"></i>
                NEW
              </div>
            </div>

            {/* Overlaying Icon */}
            <div className="absolute top-48 left-1/2 -translate-x-1/2 z-10">
              <div className="w-16 h-16 bg-[var(--brand-blue)] rounded-full flex items-center justify-center shadow-lg border-4 border-white">
                <i className="fas fa-calendar-day text-white text-2xl"></i>
              </div>
            </div>

            {/* Card Content */}
            <div className="p-6 pt-12">
              <h3 className="text-xl md:text-2xl font-bold text-[var(--brand-blue)] mb-3 text-center">Election Updates</h3>
              <p className="text-gray-600 mb-6 text-center">
                Official schedules, precinct guidance, and voter education resources.
              </p>
              <ul className="space-y-3 mb-6">
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Verified announcements from COMELEC</span>
                </li>
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Precinct lookup and voting guides</span>
                </li>
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Reminders for key election dates</span>
                </li>
              </ul>
              <div className="text-center">
                <Link
                  href="/faqs"
                  className="inline-block px-7 py-2.5 border-2 border-[var(--brand-blue)] text-[var(--brand-blue)] rounded-full font-semibold hover:bg-[var(--brand-blue)] hover:text-white transition-all duration-300 ease-out"
                >
                  View Guidance
                </Link>
              </div>
            </div>
          </div>

          {/* Overseas Voting */}
          <div className="brand-panel overflow-visible hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] transform-gpu relative">
            {/* Image placeholder */}
            <div className="relative h-56 bg-gradient-to-br from-slate-100 to-white flex items-center justify-center rounded-t-2xl overflow-hidden">
              <div className="text-center">
                <i className="fas fa-plane-departure text-5xl text-[var(--brand-blue)] mb-2"></i>
                <p className="text-[var(--brand-muted)] text-sm">Overseas voter enrollment</p>
              </div>
              {/* NEW badge */}
              <div className="absolute top-4 right-4 bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] px-3 py-1 rounded-full font-bold text-xs flex items-center gap-1">
                <i className="fas fa-bolt"></i>
                NEW
              </div>
            </div>

            {/* Overlaying Icon */}
            <div className="absolute top-48 left-1/2 -translate-x-1/2 z-10">
              <div className="w-16 h-16 bg-[var(--brand-blue)] rounded-full flex items-center justify-center shadow-lg border-4 border-white">
                <i className="fas fa-globe text-white text-2xl"></i>
              </div>
            </div>

            {/* Card Content */}
            <div className="p-6 pt-12">
              <h3 className="text-xl md:text-2xl font-bold text-[var(--brand-blue)] mb-3 text-center">Overseas Voting</h3>
              <p className="text-gray-600 mb-6 text-center">
                Guidance for overseas Filipinos, including enrollment and certifications.
              </p>
              <ul className="space-y-3 mb-6">
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Step-by-step overseas voting support</span>
                </li>
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Online guidance and forms</span>
                </li>
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Verification and status checks</span>
                </li>
                <li className="flex items-start gap-2 text-gray-700">
                  <i className="fas fa-check text-green-500 mt-1"></i>
                  <span>Assistance for OFWs and Filipinos abroad</span>
                </li>
              </ul>
              <div className="text-center">
                <Link
                  href="/apply#new"
                  className="inline-block px-7 py-2.5 border-2 border-[var(--brand-blue)] text-[var(--brand-blue)] rounded-full font-semibold hover:bg-[var(--brand-blue)] hover:text-white transition-all duration-300 ease-out"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
