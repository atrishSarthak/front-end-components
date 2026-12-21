import './atmosphere.css';

/**
 * Persistent, non-interactive light and texture over every scene:
 * a warm glow behind the hero, a soft vignette and a fine film grain.
 */
export function Atmosphere() {
  return (
    <div className="atmosphere-layer" aria-hidden="true">
      <div className="atmosphere-layer__glow" />
      <div className="atmosphere-layer__vignette" />
      <div className="atmosphere-layer__grain" />
    </div>
  );
}
