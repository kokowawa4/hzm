import Brands from '@/components/brands/Brands';
import Hero from '@/components/hero/Hero';
import Process from '@/components/process/Process';
import Services from '@/components/services/Services';
import { getContent } from '@/lib/content';

/**
 * First delivery — the motion prototype.
 *
 * Three pinned acts, composed so the seams between them are part of the shot:
 * the hero holds, the process film rises out from under it, and the services
 * sequence takes over. Partners then releases the scroll — an orbit that runs
 * on its own clock rather than on the reader's, which is what stops four
 * scrubbed sequences in a row from feeling like a machine. Projects, the final
 * CTA and page transitions follow once this motion language is signed off.
 */
export default function Home() {
  const content = getContent();

  return (
    <>
      <Hero hero={content.hero} />
      <Process process={content.process} />
      <Services services={content.services} />
      <Brands brands={content.brands} brandName={content.brandName} />
    </>
  );
}
