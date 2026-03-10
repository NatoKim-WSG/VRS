import Header from "@/components/Home/Header";
import Hero from "@/components/Home/Hero";
import Features from "@/components/Home/Features";
import Services from "@/components/Home/Services";
import Footer from "@/components/Home/Footer";

export default function Home() {
  return (
    <main className="min-h-screen">
      <Header />
      <Hero />
      <Services />
      <Features />
      <Footer />
    </main>
  );
}
