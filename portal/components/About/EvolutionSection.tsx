import Image from "next/image";

const evolutionParagraphs = [
  "The Commission on Elections was created in 1940 and later recognized as a constitutional commission to safeguard the integrity of Philippine elections.",
  "COMELEC continues to modernize election administration through transparent processes, voter education, and digital services that support clean and credible elections.",
  "From voter registration to campaign finance regulation and overseas voting, COMELEC delivers services that empower every Filipino voter.",
];

export default function EvolutionSection() {
  return (
    <section className="py-20">
      <div className="max-w-6xl mx-auto px-4 md:px-6 grid lg:grid-cols-2 gap-12 items-center">
        <div className="relative">
          <div className="rounded-3xl overflow-hidden shadow-2xl border border-gray-100">
            <Image
              src="https://images.unsplash.com/photo-1521791055366-0d553872125f?auto=format&fit=crop&w=900&q=60"
              alt="COMELEC operations"
              width={900}
              height={600}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="w-full h-[380px] object-cover"
            />
          </div>
          <div className="absolute -bottom-8 -right-8 bg-[var(--brand-yellow)] text-[var(--brand-blue-dark)] rounded-2xl px-8 py-6 shadow-xl">
            <p className="text-5xl font-black leading-none mb-1">1940</p>
            <p className="text-sm uppercase tracking-wider font-semibold">Established</p>
            <p className="text-xs text-gray-800">COMELEC</p>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-[var(--brand-blue-dark)] uppercase tracking-wider mb-2">Evolution Through The Years</p>
          <h2 className="text-3xl md:text-4xl font-bold text-[var(--brand-blue)] mb-6">A Tradition of Credible Elections</h2>
          <div className="space-y-4 text-gray-700 leading-relaxed">
            {evolutionParagraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
