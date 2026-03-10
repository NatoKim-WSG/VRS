type BulletItem = string | { text: string; children: string[] };
type InfoCard = { title: string; bullets: string[] };

type FaqItem = {
  question: string;
  answer?: string;
  steps?: string[];
  bullets?: BulletItem[];
  paragraphs?: string[];
  cards?: InfoCard[];
  callout?: {
    text: string;
    type: "info" | "warning";
  };
};

type FaqCategory = {
  id: string;
  title: string;
  description: string;
  items: FaqItem[];
};

const categories: FaqCategory[] = [
  {
    id: "registration",
    title: "Voter Registration",
    description: "Getting started with voter registration and reactivation.",
    items: [
      {
        question: "Who can register to vote?",
        paragraphs: [
          "Filipino citizens who are at least 18 years old on election day may register, subject to COMELEC eligibility requirements.",
        ],
        bullets: [
          "Bring valid government-issued identification",
          "Prepare proof of residency when applicable",
          "Check for COMELEC registration schedules and announcements",
        ],
      },
      {
        question: "How do I register or reactivate my record?",
        steps: [
          "Create an account in the COMELEC services portal.",
          "Complete the registration form and select a field office.",
          "Prepare the required documents for in-person processing.",
          "Attend your appointment at the selected office.",
        ],
      },
    ],
  },
  {
    id: "updates",
    title: "Record Updates",
    description: "Changing details, transferring precincts, or correcting records.",
    items: [
      {
        question: "How do I update my voter information?",
        steps: [
          "Log in to the COMELEC services portal.",
          "Select the update or transfer request type.",
          "Upload or prepare your supporting documents.",
          "Visit the selected field office for verification.",
        ],
      },
      {
        question: "What if I moved to a new city or municipality?",
        answer: "You may request a transfer of your voter record to the new location through COMELEC.",
      },
    ],
  },
  {
    id: "overseas",
    title: "Overseas Voting",
    description: "Enrollment and support for Filipinos abroad.",
    items: [
      {
        question: "How can I enroll for overseas voting?",
        steps: [
          "Check the overseas voting schedule and eligibility requirements.",
          "Prepare your passport and supporting documents.",
          "Submit your application through the designated COMELEC or consular channels.",
        ],
      },
      {
        question: "Where can I find overseas voter guidance?",
        answer: "COMELEC publishes updates through official channels and the COMELEC website.",
      },
    ],
  },
  {
    id: "elections",
    title: "Election Information",
    description: "Schedules, precinct guidance, and election notices.",
    items: [
      {
        question: "Where can I find official election schedules and notices?",
        answer: "Official schedules and notices are posted on COMELEC channels and the official website.",
        callout: {
          text: "Visit https://www.comelec.gov.ph/ for official updates.",
          type: "info",
        },
      },
      {
        question: "How do I find my precinct?",
        answer: "Use the COMELEC precinct guidance resources or contact your local field office for assistance.",
      },
    ],
  },
  {
    id: "help",
    title: "Help and Assistance",
    description: "Contact details and support resources.",
    items: [
      {
        question: "Who should I contact for assistance?",
        paragraphs: ["For inquiries, reach out to COMELEC through official channels:"],
        callout: {
          text: "+63 (02) 8521-5390 or info@comelec.gov.ph (Office hours: Monday to Friday, 8:00 AM - 5:00 PM)",
          type: "info",
        },
      },
    ],
  },
];

const calloutClasses = {
  info: "bg-[var(--brand-blue-soft)] text-[var(--brand-blue)]",
  warning: "bg-red-50 text-red-700",
};

export default function FAQSections() {
  return (
    <section className="py-20">
      <div className="max-w-6xl mx-auto px-4 md:px-6 grid md:grid-cols-[260px,1fr] gap-10">
        <aside className="space-y-6 md:sticky md:top-24 self-start">
          <div className="brand-panel p-6">
            <h3 className="text-lg font-semibold text-[var(--brand-blue)] mb-4">FAQ Categories</h3>
            <ul className="space-y-3 text-sm text-gray-700">
              {categories.map((category) => (
                <li key={category.id}>
                  <a href={`#${category.id}`} className="flex items-center gap-2 hover:text-[var(--brand-blue)] transition-colors">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-blue)]"></span>
                    {category.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[var(--brand-blue)] text-white rounded-2xl p-6 shadow-lg">
            <p className="text-sm uppercase tracking-wider text-white/70 mb-2">Need Immediate Help?</p>
            <h4 className="text-xl font-semibold mb-4">Our support team is available during office hours.</h4>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 bg-white text-[var(--brand-blue)] font-semibold px-4 py-2 rounded-full"
            >
              <i className="fas fa-phone"></i>
              Contact Support
            </a>
          </div>
        </aside>

        <div className="space-y-12">
          {categories.map((category) => (
            <div key={category.id} id={category.id} className="scroll-mt-36">
              <h2 className="text-xl md:text-2xl font-bold text-[var(--brand-blue)] mb-2">{category.title}</h2>
              <p className="text-xs md:text-sm text-gray-600 mb-5">{category.description}</p>

              <div className="space-y-5">
                {category.items.map((item) => (
                  <div key={item.question} className="brand-panel p-5">
                    <div className="flex items-start gap-3">
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[var(--brand-blue)] text-white text-sm flex-shrink-0">
                        <i className="fas fa-question"></i>
                      </span>
                      <div className="flex-1">
                        <h3 className="text-base md:text-lg font-semibold text-[var(--brand-blue)] mb-2">{item.question}</h3>
                        {item.paragraphs &&
                          item.paragraphs.map((paragraph) => (
                            <p key={paragraph} className="text-gray-700 text-sm md:text-base mb-2 leading-relaxed">
                              {paragraph}
                            </p>
                          ))}
                        {item.answer && (
                          <p className="text-gray-700 text-sm md:text-base mb-3 leading-relaxed">{item.answer}</p>
                        )}

                        {item.cards && (
                          <div className="space-y-3 mt-3">
                            {item.cards.map((card) => (
                              <div
                                key={card.title}
                                className="bg-[var(--brand-blue-soft)] border border-[#B8D4FF] rounded-xl p-3 text-sm text-gray-700"
                              >
                                <p className="font-semibold text-[var(--brand-blue)] mb-1">{card.title}</p>
                                <ul className="list-disc pl-6 space-y-1">
                                  {card.bullets.map((bullet) => (
                                    <li key={bullet}>{bullet}</li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        )}

                        {item.steps && (
                          <ol className="list-decimal pl-5 space-y-1.5 text-gray-700 text-sm">
                            {item.steps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                        )}

                        {item.bullets && (
                          <ul className="list-disc pl-5 space-y-1 text-gray-700 text-sm">
                            {item.bullets.map((bullet) =>
                              typeof bullet === "string" ? (
                                <li key={bullet}>{bullet}</li>
                              ) : (
                                <li key={bullet.text}>
                                  <p>{bullet.text}</p>
                                  <ul className="list-disc pl-5 mt-1 space-y-1 text-gray-600">
                                    {bullet.children.map((child) => (
                                      <li key={child}>{child}</li>
                                    ))}
                                  </ul>
                                </li>
                              ),
                            )}
                          </ul>
                        )}

                        {item.callout && (
                          <div className={`mt-4 p-4 rounded-2xl text-sm ${calloutClasses[item.callout.type]}`}>
                            {item.callout.text}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
