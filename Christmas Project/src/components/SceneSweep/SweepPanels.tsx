import { forwardRef } from 'react';
import { SWEEP_PANELS } from '@/scenes/preloader';
import { FlatPanel } from './FlatPanel';
import './sceneSweep.css';

/**
 * The preloader's panels after its first (the first is played by whatever is swept away:
 * see sweepTimeline), stacked full screen. Shown only while [data-active].
 */
export const SweepPanels = forwardRef<HTMLDivElement>(function SweepPanels(_, ref) {
  return (
    <div ref={ref} className="scene-sweep" aria-hidden="true">
      {SWEEP_PANELS.slice(1).map(({ color, glow }, index) => (
        <div
          key={index}
          className="scene-sweep__panel"
          data-glow={glow ? '' : undefined}
          style={{ zIndex: SWEEP_PANELS.length - index, background: glow ? color : undefined }}
        >
          {glow ? <div className="scene-sweep__glow" style={{ background: glow }} /> : <FlatPanel color={color} />}
        </div>
      ))}
    </div>
  );
});
