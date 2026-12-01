import { Hero } from "@/components/hero";
import { Footer, Resources, Samples } from "@/components/more";
import { Nav } from "@/components/nav";
import { BrowserNotice } from "@/components/notice";
import { Results } from "@/components/results";
import { DataSection, ModelSection, Training } from "@/components/sections";

export default function Home() {
  return (
    <>
      <BrowserNotice />
      <noscript>
        <p className="border-b border-line bg-gold-soft px-4 py-2 text-center text-sm text-gold-ink">
          The charts and language switch need JavaScript. Every number is also in the report on GitHub.
        </p>
      </noscript>
      <Nav />
      <Hero />
      <main className="mx-auto max-w-[82rem] border-x border-line">
        <ModelSection />
        <DataSection />
        <Training />
        <Results />
        <Samples />
        <Resources />
      </main>
      <Footer />
    </>
  );
}
