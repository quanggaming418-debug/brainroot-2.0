import { GREEN_PLAY_BACKGROUND } from './greenPlayLibraryArt';

/**
 * BR-T048 — backdrop behind the Green Play library.
 * Reuses the homepage's Living Garden artwork (hero-garden-v4) so /games reads as the same
 * Brainroot world; a soft warm mist keeps the title legible and the two game cards the focus.
 * Entirely decorative: aria-hidden, pointer-events none, no text baked in.
 */
export function GreenPlayEnvironment() {
  return (
    <div className="gpl-environment" aria-hidden="true">
      <img className="gpl-backdrop" src={GREEN_PLAY_BACKGROUND} alt="" decoding="async" fetchPriority="high" />
      <span className="gpl-mist" />
      <span className="gpl-fade" />
    </div>
  );
}
