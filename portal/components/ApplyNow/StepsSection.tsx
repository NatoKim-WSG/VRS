const steps = [
  {
    title: "Create or Log In",
    description: "Register as a new voter or access your existing COMELEC services using your email and password.",
    icon: "fa-user-check",
  },
  {
    title: "Complete Details",
    description: "Submit your voter information and select a field office for in-person processing if needed.",
    icon: "fa-clipboard-list",
  },
  {
    title: "Confirm & Visit",
    description: "Review your submission, track status updates, and visit your selected office when scheduled.",
    icon: "fa-calendar-check",
  },
];

export default function StepsSection() {
  return (
    <section className="py-20">
      <div className="max-w-5xl mx-auto px-4 md:px-6 text-center">
        <h2 className="text-4xl font-bold text-[var(--brand-blue)] mb-2">How It Works</h2>
        <p className="text-gray-600 mb-10">Follow these steps to complete your COMELEC voter service request.</p>

        <div className="grid md:grid-cols-3 gap-6">
          {steps.map((step) => (
            <div key={step.title} className="brand-panel p-8">
              <div className="w-14 h-14 mx-auto rounded-full bg-[var(--brand-blue)] text-white flex items-center justify-center mb-4 text-xl font-semibold">
                <i className={`fas ${step.icon}`}></i>
              </div>
              <h3 className="text-lg font-semibold text-[var(--brand-blue)] mb-2">{step.title}</h3>
              <p className="text-sm text-gray-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
