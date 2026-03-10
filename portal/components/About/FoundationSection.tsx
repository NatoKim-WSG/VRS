const bulletPoints = [
  "Created in 1940 to oversee national elections.",
  "Recognized as an independent constitutional commission.",
  "Mandated to enforce election laws and administer national electoral exercises.",
];

export default function FoundationSection() {
  return (
    <section className="py-20">
      <div className="max-w-6xl mx-auto px-4 md:px-6 grid lg:grid-cols-[1.1fr_0.9fr] gap-12">
        <div>
          <h2 className="text-4xl md:text-5xl font-bold text-[var(--brand-blue)] mb-6">The Foundation</h2>
          <p className="text-gray-700 leading-relaxed mb-6">
            The Commission on Elections (COMELEC) was created in 1940 and has since served as the Philippines&apos;
            independent constitutional commission for the conduct of elections.
          </p>
          <p className="text-gray-700 leading-relaxed mb-6">
            COMELEC continues to uphold democratic participation by modernizing voter services, ensuring compliance with
            election laws, and partnering with stakeholders to protect the integrity of the ballot.
          </p>

          <blockquote className="bg-white rounded-2xl shadow p-6 border-l-4 border-[var(--brand-yellow)] text-gray-700 italic">
            &quot;COMELEC is a constitutional commission mandated to enforce and administer all laws relative to the
            conduct of elections, plebiscites, initiatives, referendums, and recalls in the Republic of the
            Philippines.&quot;
            <span className="block text-sm mt-4 not-italic text-gray-500">— COMELEC Mandate</span>
          </blockquote>
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden flex flex-col">
          <div className="h-56 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=60')" }}></div>
          <div className="p-8 flex-1 flex flex-col">
            <h3 className="text-2xl font-semibold text-[var(--brand-blue)] mb-4">COMELEC Milestones</h3>
            <p className="text-gray-600 mb-6">
              COMELEC continues to expand voter access, modernize election systems, and uphold transparent processes
              nationwide.
            </p>
            <ul className="space-y-3 text-gray-700">
              {bulletPoints.map((point) => (
                <li key={point} className="flex gap-3">
                  <i className="fas fa-check-circle text-green-500 mt-1"></i>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
