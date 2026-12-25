import type { CSSProperties, ReactNode } from 'react';
import './handNote.css';

type Props = {
  children: ReactNode;
  /** Where the arrow sits, relative to the words. */
  arrow?: 'before' | 'after' | 'none';
  /** Turns the arrow (degrees; 0 points up and to the right, as in scene 1). */
  arrowTurn?: number;
  /** Mirrors the arrow left to right (it then curls the other way). */
  arrowFlip?: boolean;
  /** Makes the note a button. */
  onClick?: () => void;
  label?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * A handwritten aside with a hand-drawn arrow, as on the tree scene ("a little sparkle,
 * a lot of you"): italic serif in warm gold, a little tilted. Used for the gift scene's
 * hints, tags and buttons.
 */
export function HandNote({ children, arrow = 'after', arrowTurn = 0, arrowFlip = false, onClick, label, className, style }: Props) {
  const mark =
    arrow === 'none' ? null : (
      <svg className="hand-note__arrow" viewBox="0 0 64 52" aria-hidden="true" style={{ transform: `rotate(${arrowTurn}deg) scaleX(${arrowFlip ? -1 : 1})` }}>
        <path d="M4 46 C 26 46, 46 34, 54 8" />
        <path d="M44 15 L 55 6 L 60 19" />
      </svg>
    );
  const content = (
    <>
      {arrow === 'before' && mark}
      <span className="hand-note__words">{children}</span>
      {arrow === 'after' && mark}
    </>
  );
  const classes = `hand-note ${className ?? ''}`;
  return onClick ? (
    <button type="button" className={classes} style={style} onClick={onClick} aria-label={label}>
      {content}
    </button>
  ) : (
    <span className={classes} style={style}>
      {content}
    </span>
  );
}
