import Link from "next/link";

const stats = [
  { label: "Established", value: "1940" },
  { label: "Field Offices", value: "Nationwide" },
  { label: "Election Cycles", value: "Every 3 Years" },
];

export default function Hero() {
  return (
    <section className="relative bg-[var(--brand-blue)] text-white overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(120deg, rgba(8,38,79,0.92), rgba(15,71,130,0.85)), url('https://images.unsplash.com/photo-1505843513577-22bb7d21e455?auto=format&fit=crop&w=1600&q=60')",
        }}
      ></div>

      <div className="relative max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-24 pb-28">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
          <div>
            <div className="brand-chip mb-8 shadow-lg">
              <i className="fas fa-landmark"></i>
              About COMELEC
            </div>

            <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              Commission on Elections (COMELEC)
            </h1>
            <p className="text-lg md:text-xl text-gray-100 max-w-3xl mb-10">
              The constitutional commission mandated to enforce and administer election laws, plebiscites, initiatives,
              referendums, and recalls in the Philippines.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 items-center">
          <Link
            href="/apply#new"
            className="bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] px-8 py-3 rounded-full font-semibold text-lg hover:bg-[#ffd44d] transition-colors shadow-lg"
          >
            Explore Voter Services
          </Link>
          <Link
            href="/branches"
            className="flex items-center gap-2 border border-white/40 px-6 py-3 rounded-full hover:bg-white/10 transition-colors"
          >
            <i className="fas fa-map-marker-alt"></i>
            Find Field Offices
          </Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="bg-white/10 rounded-2xl px-4 py-4 backdrop-blur shadow-lg border border-white/10"
              >
                <p className="text-2xl md:text-3xl font-bold">{stat.value}</p>
                <p className="uppercase tracking-wide text-sm text-gray-200">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 w-full h-12 bg-white rounded-t-[60%] translate-y-1"></div>
    </section>
  );
}
