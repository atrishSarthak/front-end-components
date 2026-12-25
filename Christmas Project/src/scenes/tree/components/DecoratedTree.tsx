import { useEffect, useState, type CSSProperties } from 'react';
import { breezeTiming, windMotion } from '../lib/appearance';
import { byId, treeSrc } from '../lib/assets';
import { load, TREE_SAVED, withFixedLook } from '../lib/model';
import { TreeLights } from './TreeLights';
import './decorated-tree.css';

type Props = {
  /** Hold every animation (lights, sway), e.g. while the tree sits blurred behind something. */
  paused?: boolean;
  className?: string;
};

/**
 * The tree as it was decorated in scene 1, to look at only: same ornaments, the golden
 * twinkling lights and the sway of the wind. The needle displacement filter is left out,
 * as it is the expensive part and reads the same from across a room.
 */
export function DecoratedTree({ paused = false, className }: Props) {
  const [scene, setScene] = useState(() => withFixedLook(load()));

  useEffect(() => {
    const follow = () => setScene(withFixedLook(load()));
    window.addEventListener(TREE_SAVED, follow);
    return () => window.removeEventListener(TREE_SAVED, follow);
  }, []);

  const wind = windMotion(scene.windStrength);
  const style = {
    '--wind-angle': `${wind.angle}deg`,
    '--wind-return': `${wind.back}deg`,
    '--wind-settle': `${wind.settle}deg`,
    '--wind-lean': `${wind.lean}deg`,
    '--wind-cycle': `${wind.branchCycle}s`,
  } as CSSProperties;

  return (
    <div className={`decorated-tree ${className ?? ''}`} style={style} data-paused={paused || undefined} aria-hidden="true">
      <div className="decorated-tree__sway">
        <img className="decorated-tree__image" src={treeSrc} alt="" draggable={false} />
        <TreeLights scene={scene} />
        {[...scene.ornaments]
          .sort((a, b) => a.layer - b.layer)
          .map((o) => {
            const asset = byId[o.assetId];
            const origin = `${o.anchor.x * 100}% ${o.anchor.y * 100}%`;
            return (
              <span
                key={o.id}
                className="decorated-tree__ornament"
                style={{
                  left: `${o.x * 100}%`,
                  top: `${o.y * 100}%`,
                  width: `${asset.size * o.scale * 100}%`,
                  transform: `translate(${-o.anchor.x * 100}%,${-o.anchor.y * 100}%) rotate(${o.rotation}deg)`,
                  transformOrigin: origin,
                }}
              >
                <span className="decorated-tree__breeze" style={{ ...breezeTiming(o.id), transformOrigin: origin } as CSSProperties}>
                  <img src={asset.src} alt="" draggable={false} />
                </span>
              </span>
            );
          })}
      </div>
    </div>
  );
}
