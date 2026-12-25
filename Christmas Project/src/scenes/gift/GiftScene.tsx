import { site } from '@/config/site';
import './gift.css';

/**
 * Scene 3: the gift box. A placeholder for now: a screen of its own that the colour
 * sweep uncovers after the booth film.
 */
export function GiftScene() {
  return (
    <section className="gift" aria-labelledby="gift-title">
      <div className="gift__pin">
        <p className="gift__eyebrow">{site.gift.eyebrow}</p>
        <h2 id="gift-title" className="gift__title">
          {site.gift.title}
        </h2>
        <p className="gift__note">{site.gift.note}</p>
      </div>
    </section>
  );
}
