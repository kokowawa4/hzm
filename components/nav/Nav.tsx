'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useGSAP } from '@gsap/react';

import Mark from '@/components/brand/Mark';
import { gsap } from '@/lib/motion/gsap';
import { DUR, EASE, STAGGER } from '@/lib/motion/tokens';
import { useMotionProfile } from '@/lib/motion/capability';
import type { Contact, NavItem } from '@/lib/content/schema';
import s from './Nav.module.css';

type Props = {
  items: NavItem[];
  brandName: string;
  brandFull: string;
  contact: Contact;
};

export default function Nav({ items, brandName, brandFull, contact }: Props) {
  const root = useRef<HTMLElement>(null);
  const linksRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { desktop, reducedMotion } = useMotionProfile();
  const [menu, setMenu] = useState({ open: false, at: pathname });

  /*
   * Navigating away, or crossing into desktop width, closes the menu. Derived
   * rather than synced through an effect: an effect would render the open panel
   * for a frame before closing it, and the reveal would animate that frame.
   */
  const open = menu.open && !desktop && menu.at === pathname;
  const toggleMenu = useCallback(
    () => setMenu((m) => ({ open: !m.open, at: pathname })),
    [pathname],
  );
  const closeMenu = useCallback(() => setMenu((m) => ({ ...m, open: false })), []);

  const isActive = useCallback(
    (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href)),
    [pathname],
  );

  /* ── travelling active/hover hairline ──────────────────────────────────
     Positioned with transform only so it never triggers layout, and measured
     from the DOM rather than tracked in state — hover should not re-render. */
  const moveIndicator = useCallback(
    (target: HTMLElement | null, immediate = false) => {
      const indicator = indicatorRef.current;
      const list = linksRef.current;
      if (!indicator || !list) return;

      if (!target) {
        gsap.to(indicator, { opacity: 0, duration: 0.3, ease: EASE.soft });
        return;
      }

      const listBox = list.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      gsap.to(indicator, {
        x: box.left - listBox.left,
        scaleX: box.width,
        opacity: 1,
        duration: immediate ? 0 : DUR.hover,
        ease: EASE.reveal,
      });
    },
    [],
  );

  const restIndicator = useCallback(() => {
    const list = linksRef.current;
    if (!list) return;
    moveIndicator(list.querySelector<HTMLElement>('[data-active="true"]'));
  }, [moveIndicator]);

  useGSAP(
    () => {
      if (!desktop) return;
      // Wait a frame so fonts have settled before measuring link widths.
      const id = requestAnimationFrame(() => restIndicator());
      return () => cancelAnimationFrame(id);
    },
    { dependencies: [desktop, pathname], scope: root },
  );

  useEffect(() => {
    if (!desktop) return;
    const onResize = () => restIndicator();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [desktop, restIndicator]);

  /* ── mobile menu ───────────────────────────────────────────────────────
     Sequential reveal through per-item masks. Under reduced motion the panel
     simply appears — the sequence is decoration, the menu is not. */
  useGSAP(
    () => {
      const menu = menuRef.current;
      if (!menu) return;
      const items = menu.querySelectorAll<HTMLElement>('[data-menu-line]');

      if (reducedMotion) {
        gsap.set(menu, { visibility: open ? 'visible' : 'hidden', clipPath: 'inset(0 0 0% 0)' });
        gsap.set(items, { yPercent: 0, opacity: 1 });
        return;
      }

      if (open) {
        gsap
          .timeline()
          .set(menu, { visibility: 'visible' })
          .fromTo(
            menu,
            { clipPath: 'inset(0 0 100% 0)' },
            { clipPath: 'inset(0 0 0% 0)', duration: DUR.menu, ease: EASE.mask },
          )
          .fromTo(
            items,
            { yPercent: 118 },
            { yPercent: 0, duration: 0.66, ease: EASE.reveal, stagger: STAGGER.menuItems },
            '-=0.34',
          );
      } else {
        gsap
          .timeline()
          .to(items, { yPercent: -60, opacity: 0, duration: 0.3, ease: EASE.soft, stagger: 0.02 })
          .to(menu, { clipPath: 'inset(0 0 100% 0)', duration: 0.42, ease: EASE.mask }, '-=0.16')
          .set(menu, { visibility: 'hidden' })
          .set(items, { opacity: 1 });
      }
    },
    { dependencies: [open, reducedMotion], scope: root },
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    /*
     * Everything behind the panel goes inert. `inert` on the closed menu alone
     * is only half the job — without this, Tab walks straight out of the open
     * menu and into the hero CTAs the user cannot see.
     */
    const main = document.getElementById('main');
    main?.setAttribute('inert', '');

    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';

    return () => {
      main?.removeAttribute('inert');
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, closeMenu]);

  return (
    <header ref={root} className={s.nav} data-nav>
      <div className={s.backdrop} data-nav-backdrop />

      <div className={s.inner} data-nav-inner>
        <Link
          href="/"
          className={s.logo}
          data-nav-logo
          aria-label={`${brandName} — home`}
          data-cursor="link"
        >
          <Mark className={s.mark} />
          <span className={s.wordmark} data-nav-wordmark>
            <span className={s.word}>{brandName}</span>
            <span className={s.sub}>{brandFull}</span>
          </span>
        </Link>

        <nav className={s.links} ref={linksRef} aria-label="Primary" data-nav-links>
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={s.link}
              data-active={isActive(item.href)}
              data-cursor="link"
              aria-current={isActive(item.href) ? 'page' : undefined}
              onMouseEnter={(e) => moveIndicator(e.currentTarget)}
              onFocus={(e) => moveIndicator(e.currentTarget)}
              onMouseLeave={restIndicator}
              onBlur={restIndicator}
            >
              {item.label}
            </Link>
          ))}
          <span className={s.indicator} ref={indicatorRef} aria-hidden="true" />
        </nav>

        <button
          type="button"
          className={s.burger}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={toggleMenu}
        >
          <span className={s.burgerBar} aria-hidden="true" />
          <span className={s.burgerBar} aria-hidden="true" />
        </button>
      </div>

      <div
        id="mobile-menu"
        ref={menuRef}
        className={s.menu}
        // `inert` keeps the closed panel out of the tab order and the a11y tree
        // without unmounting it, so the reveal can animate in both directions.
        inert={!open}
      >
        <span className={s.menuLight} aria-hidden="true" />
        <ul className={s.menuList}>
          {items.map((item) => (
            <li key={item.href} className={s.menuItem}>
              <Link
                href={item.href}
                className={s.menuLink}
                data-menu-line
                data-active={isActive(item.href)}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className={s.menuMeta}>
          <a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <span>{contact.location}</span>
        </div>
      </div>
    </header>
  );
}
