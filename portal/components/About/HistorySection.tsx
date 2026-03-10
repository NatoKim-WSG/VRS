const historyParagraphs = [
  "Vision: To be an independent, empowered, and fully modernized institution that conducts transparent electoral processes with credible results in strong partnership with election stakeholders.",
  "Mission: As guardians of the sovereign will of the Filipino people, we commit ourselves to conduct clean, credible, free, honest, orderly, and modernized electoral exercises and to empower the electorate toward a vibrant Philippine democracy.",
  "Core Values: Independence, Integrity, Accountability, Transparency, Impartiality, Professionalism, Efficiency, Service-mindedness, Inclusiveness.",
];

export default function HistorySection() {
  return (
    <section className="py-16">
      <div className="max-w-5xl mx-auto px-4 md:px-6 text-center">
        <h2 className="text-4xl md:text-5xl font-bold text-[var(--brand-blue)] inline-block relative pb-4">
          Vision, Mission, Values
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-[var(--brand-yellow)]"></span>
        </h2>
        <p className="text-lg text-gray-600 mt-6">
          COMELEC&apos;s guiding principles for transparent and credible elections.
        </p>

        <div className="mt-10 space-y-6 text-gray-700 leading-relaxed">
          {historyParagraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
