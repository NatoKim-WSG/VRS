import Link from "next/link";

const checklistItems = [
  "Must be a Filipino citizen (by birth or naturalization).",
  "At least 18 years old on or before election day.",
  "Resident of the Philippines for at least 1 year and in the city/municipality for 6 months.",
  "Prepare a valid government-issued ID and supporting documents.",
];

export default function EligibilityChecklist() {
  return (
    <section className="py-16 bg-[var(--brand-blue-soft)]/40">
      <div className="max-w-5xl mx-auto px-4 md:px-6">
        <div className="brand-panel p-8 md:p-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-[var(--brand-blue)] font-semibold mb-3">
                Eligibility Checklist
              </p>
              <h2 className="text-3xl md:text-4xl font-bold text-[var(--brand-blue)] mb-3">
                Make sure you are ready to apply
              </h2>
              <p className="text-gray-600 max-w-2xl">
                Review the key requirements before starting your voter service request to avoid delays.
              </p>
            </div>
            <Link
              href="/faqs"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[var(--brand-blue)] text-white font-semibold hover:bg-[var(--brand-blue-dark)] transition-colors"
            >
              View Full Requirements
            </Link>
          </div>

          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {checklistItems.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-gray-700">
                <span className="w-7 h-7 rounded-full bg-[var(--brand-yellow)]/80 text-[var(--brand-blue-dark)] flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-check"></i>
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
