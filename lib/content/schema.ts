/**
 * Content schema — the contract the CMS is allowed to fill.
 *
 * Every field below is a string, a URL, a media key, or a list of those.
 * There is deliberately not a single numeric field in this file: no duration,
 * delay, easing name, offset, depth, or colour. That is the structural half of
 * the CMS boundary — an editor cannot pass a value into a tween because no
 * shape here can carry one. The other half is the lint rule stopping
 * `lib/motion` from importing this module at all.
 *
 * Swapping to Sanity/Payload means rewriting `lib/content/index.ts` to satisfy
 * these types. No component changes, no motion changes.
 */

import { z } from 'zod';

/** Media is referenced by key; `lib/media/registry.ts` resolves keys to files. */
export const mediaKeySchema = z.string().min(1);

export const linkSchema = z.object({
  label: z.string(),
  href: z.string(),
  /** Visual weight only — maps to a hard-coded style, never to motion values. */
  emphasis: z.enum(['primary', 'secondary', 'ghost']).default('secondary'),
  external: z.boolean().optional(),
});

export const navItemSchema = z.object({
  label: z.string(),
  href: z.string(),
});

export const contactSchema = z.object({
  phone: z.string(),
  email: z.string(),
  location: z.string(),
  whatsapp: z.string(),
  meetingUrl: z.string(),
});

export const heroSchema = z.object({
  eyebrow: z.string(),
  /** Rendered as separate masked lines, in order. */
  headline: z.array(z.string()).min(1),
  paragraph: z.string(),
  ctas: z.array(linkSchema),
  media: z.object({
    building: mediaKeySchema,
    city: mediaKeySchema,
  }),
});

export const processStageSchema = z.object({
  id: z.string(),
  label: z.string(),
  caption: z.string(),
  /** Supporting words that surface around the stage. */
  keywords: z.array(z.string()),
});

export const processSchema = z.object({
  eyebrow: z.string(),
  stages: z.array(processStageSchema).min(2),
  closing: z.object({
    lead: z.string(),
    emphasis: z.string(),
    trail: z.string(),
  }),
  media: z.object({
    blueprint: mediaKeySchema,
  }),
});

export const serviceSchema = z.object({
  id: z.string(),
  index: z.string(),
  title: z.string(),
  summary: z.string(),
  capabilities: z.array(z.string()),
  image: mediaKeySchema,
  href: z.string(),
});

export const servicesSchema = z.object({
  eyebrow: z.string(),
  title: z.string(),
  intro: z.string(),
  items: z.array(serviceSchema).min(1),
});

export const projectSchema = z.object({
  id: z.string(),
  index: z.string(),
  title: z.string(),
  category: z.string(),
  location: z.string(),
  image: mediaKeySchema,
  href: z.string(),
});

export const brandSchema = z.object({
  id: z.string(),
  name: z.string(),
  /**
   * Path to a logo under `public/` — e.g. `/brands/crestron.svg`. Optional
   * because the official vectors are not in the repo yet; until one is supplied
   * the brand renders as a wordmark. Adding the file and this field is the whole
   * change, and it is a path rather than a media key because these are inline
   * SVGs, not photography the image pipeline needs to size and blur.
   */
  logo: z.string().optional(),
  /**
   * One or two characters shown inside the node while `logo` is missing, so the
   * seven partners are still told apart. Ignored the moment a logo is supplied.
   */
  mark: z.string().max(2).optional(),
});

export const brandsSchema = z.object({
  eyebrow: z.string(),
  title: z.string(),
  intro: z.string(),
  /** Order is the composition: they are dealt onto the rings in sequence. */
  items: z.array(brandSchema).min(1),
});

export const siteContentSchema = z.object({
  brandName: z.string(),
  brandFull: z.string(),
  nav: z.array(navItemSchema),
  contact: contactSchema,
  hero: heroSchema,
  process: processSchema,
  services: servicesSchema,
  projects: z.array(projectSchema),
  brands: brandsSchema,
});

export type Link = z.infer<typeof linkSchema>;
export type NavItem = z.infer<typeof navItemSchema>;
export type Contact = z.infer<typeof contactSchema>;
export type Hero = z.infer<typeof heroSchema>;
export type ProcessStage = z.infer<typeof processStageSchema>;
export type Process = z.infer<typeof processSchema>;
export type Service = z.infer<typeof serviceSchema>;
export type Services = z.infer<typeof servicesSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Brand = z.infer<typeof brandSchema>;
export type Brands = z.infer<typeof brandsSchema>;
export type SiteContent = z.infer<typeof siteContentSchema>;
