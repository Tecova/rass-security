import Header from './components/Header';
import Hero from './components/Hero';
import { Stats, About, Services, Team, Why, Steps, Stories, Clients, Industries, Coverage, Faq } from './components/Sections';
import { Band, Careers, Contact, Info, Footer } from './components/Contact';
import { IconSprite } from './components/ui';

// The RASS home page. All text, photos and contacts come from content/site.json.
export default function App() {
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
      <Clients />
      <Industries />
      <Coverage />
      <Band />
      <Careers />
      <Faq />
      <Contact />
      <Info />
      <Footer />
    </>
  );
}
