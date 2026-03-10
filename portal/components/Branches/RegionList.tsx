export type Branch = {
  name: string;
  type: "Main Office" | "Regional Office" | "District Office" | "Satellite Office";
  address: string;
  contact: string;
};

export type Region = {
  region: string;
  branches: Branch[];
};

const officeTypeLabels: Record<Branch["type"], string> = {
  "Main Office": "Main Office",
  "Regional Office": "Regional Office",
  "District Office": "District Office",
  "Satellite Office": "Satellite Office",
};

const badgeColors: Record<Branch["type"], string> = {
  "Main Office": "bg-blue-100 text-blue-900",
  "Regional Office": "bg-sky-100 text-sky-800",
  "District Office": "bg-yellow-100 text-yellow-800",
  "Satellite Office": "bg-purple-100 text-purple-800",
};

export const regions: Region[] = [
  {
    region: "National Capital Region (NCR) - Main Office",
    branches: [
      {
        name: "COMELEC Main Office (NCR)",
        type: "Main Office",
        address: "Palacio del Gobernador Building, General Luna Street, Intramuros, Manila 1002, Philippines",
        contact: "+63 (02) 8521-5390\n+63 (02) 527-2771",
      },
    ],
  },
  {
    region: "National Capital Region (NCR) - Field / Satellite Offices",
    branches: [
      {
        name: "COMELEC Quezon City Field Office",
        type: "District Office",
        address: "Quezon City Hall Complex, Quezon City, Metro Manila, Philippines",
        contact: "+63 (02) 8527-0846",
      },
      {
        name: "COMELEC Manila Satellite Office",
        type: "Satellite Office",
        address: "Manila City Hall Complex vicinity, City of Manila, Metro Manila, Philippines",
        contact: "+63 (02) 8521-5390",
      },
    ],
  },
  {
    region: "Region VI (Western Visayas)",
    branches: [
      {
        name: "COMELEC Region VI (Regional Office – Iloilo)",
        type: "Regional Office",
        address: "Sarabia Manor Building, General Luna Street, Iloilo City 5000, Philippines",
        contact: "(033) 320-6499",
      },
      {
        name: "COMELEC Bacolod Field Office (Negros Occidental Provincial Office)",
        type: "District Office",
        address:
          "Negros Occidental Provincial Capitol (NOBC) Building, Gatuslao Street, Bacolod City, Negros Occidental, Philippines",
        contact: "(034) 434-9843",
      },
      {
        name: "COMELEC Iloilo Field Office",
        type: "District Office",
        address: "Sarabia Manor Building, General Luna Street, Iloilo City 5000, Philippines",
        contact: "(033) 320-6499",
      },
    ],
  },
  {
    region: "Region VII (Central Visayas)",
    branches: [
      {
        name: "COMELEC Cebu Regional / Provincial Office",
        type: "Regional Office",
        address: "Capitol Annex Building, Cebu Provincial Capitol Compound, Cebu City, Cebu, Philippines",
        contact: "(032) 253-2163",
      },
      {
        name: "COMELEC Bohol Provincial Office",
        type: "District Office",
        address: "Provincial Capitol Compound, Tagbilaran City, Bohol, Philippines",
        contact: "(038) 501-8339",
      },
    ],
  },
  {
    region: "Region XI (Davao Region)",
    branches: [
      {
        name: "COMELEC Region XI / Davao City Field Office",
        type: "Regional Office",
        address: "AMYA 1 Building, Tulip Drive corner Quimpo Boulevard, Davao City 8000, Davao del Sur, Philippines",
        contact: "(082) 297-7000 (regional office trunkline; extensions may vary)",
      },
    ],
  },
];

export default function RegionList() {
  return (
    <section className="pb-20">
      <div className="max-w-5xl mx-auto px-4 md:px-6 space-y-10">
        {regions.map((region) => (
          <div key={region.region} className="brand-panel overflow-hidden">
            <div className="px-6 py-4 flex items-center gap-3 border-b border-gray-100 bg-white">
              <span className="text-[var(--brand-yellow)] text-xl">
                <i className="fas fa-location-dot"></i>
              </span>
              <h3 className="text-xl font-semibold text-[var(--brand-blue)]">{region.region}</h3>
            </div>

            <div className="hidden md:block">
              <table className="w-full text-left text-sm md:text-base text-gray-700">
                <thead className="bg-[var(--brand-blue)] text-white">
                  <tr>
                    <th className="px-6 py-3 text-sm md:text-base font-semibold">Office Name</th>
                    <th className="px-6 py-3 text-sm md:text-base font-semibold">Office Type</th>
                    <th className="px-6 py-3 text-sm md:text-base font-semibold">Address</th>
                    <th className="px-6 py-3 text-sm md:text-base font-semibold">Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {region.branches.map((branch) => {
                    const contactTitle = branch.contact.replace(/\n/g, " / ");
                    return (
                      <tr key={branch.name} className="border-b border-gray-100 last:border-b-0">
                        <td className="px-6 py-4 font-semibold text-gray-900 align-top whitespace-normal">
                          {branch.name}
                        </td>
                        <td className="px-6 py-4 align-top whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-lg text-xs md:text-sm font-semibold ${badgeColors[branch.type]}`}
                          >
                            {officeTypeLabels[branch.type]}
                          </span>
                        </td>
                        <td className="px-6 py-4 align-top whitespace-normal leading-relaxed break-words">
                          {branch.address}
                        </td>
                        <td className="px-6 py-4 font-medium align-top whitespace-pre-line" title={contactTitle}>
                          {branch.contact}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="md:hidden space-y-4 p-4 bg-white">
              {region.branches.map((branch) => (
                <div key={branch.name} className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-base font-semibold text-gray-900">{branch.name}</h4>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold ${badgeColors[branch.type]}`}
                    >
                      {officeTypeLabels[branch.type]}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2 text-sm text-gray-700">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Address</p>
                      <p className="leading-relaxed">{branch.address}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Contact</p>
                      {branch.contact.split("\n").map((line, index) => (
                        <p key={`${branch.name}-contact-${index}`} className="leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
