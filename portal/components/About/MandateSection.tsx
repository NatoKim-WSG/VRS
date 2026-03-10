const mandateItems = [
  {
    title: "Election Administration",
    icon: "fa-square-check",
    description: "COMELEC oversees the conduct of elections, plebiscites, initiatives, referendums, and recalls.",
    points: [
      "Election schedules, guidelines, and notices",
      "Precinct information and voter education resources",
      "Coordination with election stakeholders",
    ],
  },
  {
    title: "Voter Registration",
    icon: "fa-id-card",
    description: "COMELEC manages voter registration, updates, and reactivation nationwide.",
    points: [
      "New registrations and record updates",
      "Field office appointment scheduling",
      "Voter record verification and status checks",
    ],
  },
  {
    title: "Regulation & Compliance",
    icon: "fa-globe",
    description: "COMELEC enforces election-related laws, including party and campaign finance regulations.",
    points: [
      "Political party accreditation and oversight",
      "Campaign finance guidelines and reporting",
      "Overseas voting support and certification",
    ],
  },
];

export default function MandateSection() {
  return (
    <section className="py-20">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-[var(--brand-blue)] inline-block relative pb-4">
            Our Mandate
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-[var(--brand-yellow)]"></span>
          </h2>
          <p className="text-lg text-gray-600 mt-6 max-w-3xl mx-auto">
            COMELEC is a constitutional commission mandated to enforce and administer all laws relative to the conduct
            of elections, plebiscites, initiatives, referendums, and recalls in the Philippines.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {mandateItems.map((item) => (
            <div
              key={item.title}
              className="brand-panel p-8 hover:-translate-y-1 hover:shadow-xl transition-all duration-300"
            >
              <div className="w-14 h-14 rounded-full bg-[var(--brand-blue)] text-white flex items-center justify-center mb-6">
                <i className={`fas ${item.icon} text-xl`}></i>
              </div>
              <h3 className="text-2xl font-semibold text-[var(--brand-blue)] mb-3">{item.title}</h3>
              <p className="text-gray-600 mb-5 text-sm">{item.description}</p>
              <ul className="space-y-3">
                {item.points.map((point) => (
                  <li key={point} className="flex gap-3 text-gray-700">
                    <i className="fas fa-check text-green-500 mt-1"></i>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
