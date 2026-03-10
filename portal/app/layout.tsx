import type { Metadata } from "next";
import { Sora, Manrope } from "next/font/google";
import "./globals.css";

const heading = Sora({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-heading",
});

const body = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "COMELEC - Commission on Elections Services Portal",
  description: "Official information and online services for the Commission on Elections.",
  icons: {
    icon: "/comelec-logo-v2.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
          integrity="sha512-iecdLmaskl7CVkqkXNQ/ZH/XLlvWZOJyj7Yy7tcenmpD1ypASozpmT/E0iPtmFIB46ZmdtAc9eNBvH0H/ZpiBw=="
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
        />
      </head>
      <body className={`${body.variable} ${heading.variable} antialiased`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-white focus:text-[var(--brand-blue)] focus:px-4 focus:py-2 focus:rounded-full focus:shadow"
        >
          Skip to main content
        </a>
        <div id="main-content" className="page-shell">
          {children}
        </div>
      </body>
    </html>
  );
}
