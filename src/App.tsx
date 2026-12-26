import { useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import { Stats, About, Services, Team, Why, Steps, Stories, Industries, Coverage, Faq } from './components/Sections';
import { Band, Careers, Contact, Info, Footer, type Prefill } from './components/Contact';
import { IconSprite } from './components/ui';

// The RASS home page. All text, photos and contacts come from content/site.json.
export default function App() {
  const [prefill, setPrefill] = useState<Prefill | null>(null);
  return (
    <>
      <IconSprite />
      <Header />
      <Hero />
      <Stats />
      <About />
      <Services />
      <Team />
      <Why />
      <Steps />
      <Stories />
      <Industries />
      <Coverage />
      <Band />
      <Careers onApply={job => setPrefill(p => ({ job, n: (p?.n ?? 0) + 1 }))} />
      <Faq />
      <Contact prefill={prefill} />
      <Info />
      <Footer />
    </>
  );
}
