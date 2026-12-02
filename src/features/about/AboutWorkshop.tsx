import { OAN_QUAN_BOARD_ART } from '../../components/games/greenPlayLibraryArt';
import { ABOUT_ASSETS, ABOUT_SCENES, ABOUT_WORKSHOP, type WorkshopProduct } from '../../data/about';
import type { Locale } from '../../i18n/I18nContext';
import { publicUrl } from '../../utils/publicUrl';

/**
 * Product images are the ones the site already shows: the Truth or Dare deck (Home, Green Play and the game page) and the
 * Green Play board. The board art is null in OFF builds (no V2 artwork ships), so that sheet is text-only there; no placeholder.
 */
function productArt(id: WorkshopProduct['id']): { src: string; width: number; height: number } | null {
  if (id === 'truth-or-dare') return { src: publicUrl(ABOUT_ASSETS.deck), width: 650, height: 613 };
  return OAN_QUAN_BOARD_ART ? { src: OAN_QUAN_BOARD_ART, width: 1656, height: 535 } : null;
}

/** 04 — Inside the workshop: a wooden table, two level paper sheets, the real product images, taped on; props are separate layers. */
export function AboutWorkshop({ locale }: { readonly locale: Locale }) {
  return (
    <section className="aw-scene aw-workshop" id="workshop" aria-labelledby="about-workshop-heading" data-testid="about-scene-workshop">
      <div className="aw-shell">
        <p className="aw-eyebrow aw-eyebrow--light">{ABOUT_SCENES.workshop[locale]}</p>
        <h2 className="aw-h2 aw-h2--light" id="about-workshop-heading">
          {ABOUT_WORKSHOP.heading[locale]}
        </h2>
        <div className="aw-desk">
          {ABOUT_WORKSHOP.products.map((p, i) => {
            const art = productArt(p.id);
            return (
              <article className="aw-sheet" key={p.id} data-testid={`about-product-${p.id}`}>
                <img
                  className="aw-sheet__tape"
                  src={publicUrl(i === 0 ? ABOUT_ASSETS.tapePeach : ABOUT_ASSETS.tapeSage)}
                  alt=""
                  width={100}
                  height={32}
                  decoding="async"
                  draggable={false}
                />
                <p className="aw-eyebrow aw-eyebrow--paper">{p.label[locale]}</p>
                {art ? (
                  <div className="aw-sheet__photo">
                    <img src={art.src} alt={p.imageAlt[locale]} width={art.width} height={art.height} loading="lazy" decoding="async" draggable={false} />
                  </div>
                ) : null}
                <h3 className="aw-sheet__title">{p.title[locale]}</h3>
                <p className="aw-sheet__text">{p.text[locale]}</p>
              </article>
            );
          })}
          <img className="aw-prop aw-prop--pencil" src={publicUrl(ABOUT_ASSETS.pencil)} alt="" width={140} height={40} decoding="async" draggable={false} />
        </div>
      </div>
    </section>
  );
}
