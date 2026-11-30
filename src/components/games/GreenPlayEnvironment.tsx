import { GREEN_PLAY_LAYERS } from './greenPlayLibraryArt';

/**
 * BR-T047 — decorative garden stage behind the Green Play library.
 * Four SVG layers share one 1600×900 coordinate system and the same cover anchor
 * (L01 sky → L02 garden → L05 foliage edges), plus two small leaves.
 * Entirely decorative: aria-hidden, pointer-events none, no text baked in.
 */
export function GreenPlayEnvironment() {
  return (
    <div className="gpl-environment" aria-hidden="true">
      <img className="gpl-layer gpl-layer--sky" src={GREEN_PLAY_LAYERS.sky} alt="" decoding="async" fetchPriority="high" />
      <img className="gpl-layer gpl-layer--garden" src={GREEN_PLAY_LAYERS.garden} alt="" decoding="async" />
      <img className="gpl-layer gpl-layer--foliage" src={GREEN_PLAY_LAYERS.foliageLeft} alt="" decoding="async" />
      <img className="gpl-layer gpl-layer--foliage" src={GREEN_PLAY_LAYERS.foliageRight} alt="" decoding="async" />
      <img className="gpl-leaf gpl-leaf--left" src={GREEN_PLAY_LAYERS.leaf} alt="" width={64} height={48} decoding="async" />
      <img className="gpl-leaf gpl-leaf--right" src={GREEN_PLAY_LAYERS.leaf} alt="" width={64} height={48} decoding="async" />
      <img className="gpl-sparkle" src={GREEN_PLAY_LAYERS.sparkle} alt="" width={48} height={48} decoding="async" />
    </div>
  );
}
