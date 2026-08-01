import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter, Poppins } from 'next/font/google';

import Nav from '@/components/nav/Nav';
import Cursor from '@/components/cursor/Cursor';
import IntroDirector from '@/components/intro/IntroDirector';
import SmoothScroll from '@/components/providers/SmoothScroll';
import { getContent } from '@/lib/content';
import { INTRO } from '@/lib/motion/tokens';
import './globals.css';

const display = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-display',
  display: 'swap',
});

const body = Inter({
  subsets: ['latin'],
  weight: ['300', '400'],
  variable: '--font-body',
  display: 'swap',
});

const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MPE — Engineering Intelligent Spaces',
  description:
    'MPE delivers AV Solutions, Smart Home Solutions, Control Systems and Low Current Systems — from design to supply to build.',
};

export const viewport: Viewport = {
  themeColor: '#04060a',
  colorScheme: 'dark',
};

/**
 * Decides synchronously, before first paint, whether the intro is going to run.
 * Only then are the pre-intro states applied — so a visitor with reduced motion,
 * a returning visitor, or anyone whose JavaScript never arrives gets a complete
 * page rather than a hidden one waiting on a script.
 */
const INTRO_GATE = `(function(){try{
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (sessionStorage.getItem(${JSON.stringify(INTRO.sessionKey)})) return;
  document.documentElement.classList.add('intro-pending');
}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const content = getContent();

  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${serif.variable}`}
      // INTRO_GATE adds `intro-pending` before hydration, by design — the class
      // has to exist before first paint or the pre-intro states arrive too late
      // to be useful. React only needs telling that the difference is intended.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_GATE }} />
      </head>
      <body>
        <a href="#main" className="skipLink">
          Skip to content
        </a>

        <SmoothScroll>
          <Nav
            items={content.nav}
            brandName={content.brandName}
            brandFull={content.brandFull}
            contact={content.contact}
          />
          <main id="main">{children}</main>
          <IntroDirector brandName={content.brandName} brandFull={content.brandFull} />
        </SmoothScroll>

        <Cursor />
        <span className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}
