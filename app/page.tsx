import Hero from '@/components/hero/Hero';
import Process from '@/components/process/Process';
import Services from '@/components/services/Services';
import { getContent } from '@/lib/content';

/**
 * First delivery — the motion prototype.
 *
 * Three acts, composed so the seams between them are part of the shot: the hero
 * holds, the process film rises out from under it, and the services sequence
 * takes over. Projects, partners, the final CTA and page transitions follow
 * once this motion language is signed off.
 */
export default function Home() {
  const content = getContent();

  return (
    <>
      <Hero hero={content.hero} />
      <Process process={content.process} />
      <Services services={content.services} />
    </>
  );
}
