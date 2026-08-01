/**
 * ── THE ONLY CMS SEAM ────────────────────────────────────────────────────────
 *
 * Every component reads content through `getContent()` and nothing else.
 * To move to Sanity, Payload or anything else, replace the body of this
 * function with a fetch + map into `siteContentSchema`. No component, style or
 * timeline is touched by that change.
 *
 * Example Sanity swap:
 *
 *   export async function getContent(): Promise<SiteContent> {
 *     const raw = await sanity.fetch(HOMEPAGE_QUERY);
 *     return siteContentSchema.parse(mapSanity(raw));
 *   }
 *
 * The `parse` call is the point: content that does not match the contract
 * fails loudly at the boundary instead of silently breaking a layout.
 */

import { siteContentSchema, type SiteContent } from './schema';
import { siteContent } from './data/site';

let cached: SiteContent | null = null;

export function getContent(): SiteContent {
  if (!cached) {
    cached = siteContentSchema.parse(siteContent);
  }
  return cached;
}

export type { SiteContent };
export * from './schema';
