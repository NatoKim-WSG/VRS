const cards = [
  {
    icon: "fa-phone",
    title: "Phone Support",
    description: "Call our dedicated hotline for immediate assistance",
    details: ["+63 (02) 8521-5390", "+63 (02) 8521-6659"],
  },
  {
    icon: "fa-envelope",
    title: "Email Support",
    description: "Send us an email and we'll respond within 24 hours",
    details: ["info@comelec.gov.ph"],
  },
  {
    icon: "fa-location-dot",
    title: "Visit Us",
    description: "COMELEC Main Office, Manila",
    details: ["Palacio del Gobernador Bldg., Gen. Luna St., Intramuros, Manila 1002"],
  },
];

export default function ContactSection() {
  return (
    <section id="contact" className="py-16 scroll-mt-36">
      <div className="max-w-6xl mx-auto px-4 md:px-6 text-center">
        <h2 className="text-4xl font-bold text-[var(--brand-blue)] mb-3">Contact Us</h2>
        <p className="text-gray-600 mb-10">
          Have questions about COMELEC voter services? Get in touch with our support team.
        </p>

        <div className="grid md:grid-cols-3 gap-6">
          {cards.map((card) => (
            <div key={card.title} className="brand-panel p-8 text-left">
              <div className="w-12 h-12 rounded-full bg-[var(--brand-blue)] text-white flex items-center justify-center mb-4">
                <i className={`fas ${card.icon}`}></i>
              </div>
              <h3 className="text-xl font-semibold text-[var(--brand-blue)] mb-2">{card.title}</h3>
              <p className="text-gray-600 mb-4 text-sm">{card.description}</p>
              <ul className="text-gray-900 text-sm space-y-1">
                {card.details.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
