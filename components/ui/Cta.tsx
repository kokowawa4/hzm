'use client';

import Link from 'next/link';
import type { Link as LinkContent } from '@/lib/content/schema';
import { useMagnetic } from './useMagnetic';
import s from './Cta.module.css';

export default function Cta({ link, className }: { link: LinkContent; className?: string }) {
  const { ref, magnetProps } = useMagnetic<HTMLAnchorElement>();

  const classes = [s.cta, s[link.emphasis], className].filter(Boolean).join(' ');

  const inner = (
    <>
      <span className={s.fill} aria-hidden="true" />
      <span className={s.label}>{link.label}</span>
      <svg className={s.icon} viewBox="0 0 14 14" fill="none" aria-hidden="true">
        <line className={s.iconShaft} x1="0" y1="7" x2="12" y2="7" stroke="currentColor" strokeWidth="1" />
        <polyline
          className={s.iconHead}
          points="8,3 12,7 8,11"
          stroke="currentColor"
          strokeWidth="1"
          fill="none"
        />
      </svg>
    </>
  );

  if (link.external) {
    return (
      <a
        ref={ref}
        className={classes}
        href={link.href}
        target="_blank"
        rel="noreferrer noopener"
        data-cursor="link"
        {...magnetProps}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link ref={ref} className={classes} href={link.href} data-cursor="link" {...magnetProps}>
      {inner}
    </Link>
  );
}
