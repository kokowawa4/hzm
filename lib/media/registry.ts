/**
 * Media registry — resolves the media keys used in the content layer to real
 * files. Kept out of `lib/content` so the content contract stays pure strings.
 *
 * With a real CMS these become remote URLs; the lookup signature does not
 * change, only what it returns.
 */

import type { StaticImageData } from 'next/image';

import heroBuilding from '@/public/media/hero-building.jpg';
import heroCity from '@/public/media/hero-city.jpg';
import atozBlueprint from '@/public/media/atoz-blueprint.jpg';
import serviceAv from '@/public/media/service-av.jpg';
import serviceSmartHome from '@/public/media/service-smart-home.jpg';
import serviceControl from '@/public/media/service-control.jpg';
import serviceLowCurrent from '@/public/media/service-low-current.jpg';

const registry: Record<string, StaticImageData> = {
  'hero-building': heroBuilding,
  'hero-city': heroCity,
  'atoz-blueprint': atozBlueprint,
  'service-av': serviceAv,
  'service-smart-home': serviceSmartHome,
  'service-control': serviceControl,
  'service-low-current': serviceLowCurrent,
};

export function media(key: string): StaticImageData {
  const found = registry[key];
  if (!found) {
    throw new Error(
      `Unknown media key "${key}". Add it to lib/media/registry.ts or fix the content entry.`,
    );
  }
  return found;
}
