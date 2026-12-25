import './flatPanel.css';

/**
 * A flat-colour sweep panel drawn as a solid block with its curved bottom edge as a small
 * SVG under it, instead of a full-screen CSS mask. Masks made every panel a full-screen
 * texture plus a mask texture; with all of them stacked at once Chrome ran short of GPU
 * memory and dropped some mid-sweep (a band vanishing for a frame, a stepped edge, a line
 * flashing at the top). Only the panels with a picture on them still use the mask.
 */
export function FlatPanel({ color }: { color: string }) {
  return (
    <>
      <span className="flat-panel__fill" style={{ background: color }} />
      <svg className="flat-panel__curve" viewBox="0 0 1456 150.5" preserveAspectRatio="none" aria-hidden="true">
        <path d="M1456 0C801.9 272 212.833 113.333 0 0Z" style={{ fill: color }} />
      </svg>
    </>
  );
}
