import Link from "next/link";
import Image from "next/image";

const quickLinks = [
  { label: "About COMELEC", href: "/about" },
  { label: "Field Offices", href: "/branches" },
  { label: "Voter Services", href: "/apply" },
  { label: "FAQs", href: "/faqs" },
];

const resourceLinks = [
  { label: "Voter Guides", href: "/faqs" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];

export default function SiteFooter() {
  return (
    <footer className="bg-[var(--brand-blue-dark)] text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8 space-y-8">
        <div className="grid lg:grid-cols-[1.3fr_1fr_1fr] gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 relative">
                <Image src="/comelec-logo-v2.png" alt="COMELEC Logo" fill className="object-contain" />
              </div>
              <div>
                <p className="text-xl font-bold tracking-widest">COMELEC</p>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--brand-yellow)] font-semibold">
                  Services Portal
                </p>
              </div>
            </div>
            <p className="text-xs text-white/70 max-w-md leading-relaxed">
              Commission on Elections (COMELEC) - the constitutional commission responsible for enforcing and
              administering election laws and the conduct of elections in the Philippines.
            </p>
            <div className="flex gap-3 flex-wrap">
              <a
                href="https://www.facebook.com/comelec.ph/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/25 transition-colors text-sm"
                aria-label="COMELEC Facebook"
              >
                <i className="fab fa-facebook-f"></i>
              </a>
              <a
                href="https://www.comelec.gov.ph/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/25 transition-colors text-sm"
                aria-label="COMELEC Website"
              >
                <i className="fas fa-globe"></i>
              </a>
              <a
                href="https://www.instagram.com/comelecph"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/25 transition-colors text-sm"
                aria-label="COMELEC Instagram"
              >
                <i className="fab fa-instagram"></i>
              </a>
              <a
                href="https://www.youtube.com/@COMELEC"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/25 transition-colors text-sm"
                aria-label="COMELEC YouTube"
              >
                <i className="fab fa-youtube"></i>
              </a>
              <a
                href="https://www.tiktok.com/@comelec?lang=en"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/25 transition-colors text-sm"
                aria-label="COMELEC TikTok"
              >
                <i className="fab fa-tiktok"></i>
              </a>
              <a
                href="https://x.com/COMELEC"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/25 transition-colors text-sm"
                aria-label="COMELEC on X"
              >
                <i className="fab fa-x-twitter"></i>
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[var(--brand-yellow)] font-semibold text-sm">Quick Links</h3>
            <ul className="space-y-1.5 text-xs text-white/80">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-[var(--brand-yellow)] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-[var(--brand-yellow)] font-semibold text-sm">Resources</h3>
            <ul className="space-y-1.5 text-xs text-white/80">
              {resourceLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-[var(--brand-yellow)] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-1.5 text-xs text-white/70">
              <p>Palacio del Gobernador Bldg., Gen. Luna St., Intramuros, Manila 1002</p>
              <p>+63 (02) 8521-5390 / +63 (02) 8521-6659</p>
              <p>info@comelec.gov.ph</p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-4 text-[10px] text-white/60 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <p>&copy; {new Date().getFullYear()} Commission on Elections. All Rights Reserved.</p>
          <p className="text-white/50">
            Disclaimer: Information is for guidance only. Visit the official COMELEC website for the latest updates.
          </p>
        </div>
      </div>
    </footer>
  );
}
