import type { CSSProperties } from 'react';
import { ABOUT_ASSETS } from '../data/about';
import { AboutEnding } from '../features/about/AboutEnding';
import { AboutOpening } from '../features/about/AboutOpening';
import { AboutTransformation } from '../features/about/AboutTransformation';
import { AboutWorkshop } from '../features/about/AboutWorkshop';
import { AboutWorld } from '../features/about/AboutWorld';
import { useI18n } from '../i18n/I18nContext';
import { publicUrl } from '../utils/publicUrl';

/**
 * /about — "A World That Grows", five scenes:
 * 01 where it all begins → 02 the transformation (3-state stage) → 03 the Brainroot world (diorama map, four links)
 * → 04 inside the workshop (two products) → 05 growing together.
 * The shared overlay header, footer, routing and the VI/EN switch come from the app shell.
 */
export function AboutPage() {
  const { locale } = useI18n();

  return (
    <div
      className="about-world"
      style={{ '--aw-grain': `url("${publicUrl(ABOUT_ASSETS.grain)}")`, '--aw-wood': `url("${publicUrl(ABOUT_ASSETS.woodTable)}")` } as CSSProperties}
    >
      <AboutOpening locale={locale} />
      <AboutTransformation locale={locale} />
      <AboutWorld locale={locale} />
      <AboutWorkshop locale={locale} />
      <AboutEnding locale={locale} />
    </div>
  );
}
