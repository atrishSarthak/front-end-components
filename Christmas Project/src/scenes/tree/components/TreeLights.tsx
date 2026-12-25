import { lightAppearance as lamp } from '../lib/appearance';
import { TREE_HEIGHT, TREE_WIDTH } from '../lib/assets';
import { garlands, lightColors, sparkles, type Scene } from '../lib/model';

/** Garland strings and bulbs, and sparkles, drawn over the tree in the tree image's own coordinates. */
export function TreeLights({ scene }: { scene: Scene }) {
  const colors = lightColors[scene.light];
  return (
    <svg
      className={`lights ${scene.mode}`}
      viewBox={`0 0 ${TREE_WIDTH} ${TREE_HEIGHT}`}
      aria-hidden="true"
      style={{ opacity: scene.light === 'off' ? 0 : Math.min(1, scene.brightness / 100), filter: `brightness(${Math.max(1, scene.brightness / 100)})` }}
    >
      <defs>
        <filter id="glow" x="-400%" y="-400%" width="900%" height="900%">
          <feGaussianBlur stdDeviation={lamp.haloBlur} />
        </filter>
      </defs>
      {garlands.map((row, r) => (
        <g key={r}>
          <path d={row.map((p, i) => `${i ? 'L' : 'M'}${p.x * TREE_WIDTH},${p.y * TREE_HEIGHT}`).join(' ')} fill="none" stroke="#28482c" strokeWidth="1.4" />
          {row.map((p, i) => {
            const cx = p.x * TREE_WIDTH;
            const cy = p.y * TREE_HEIGHT;
            return (
              <g className="light-dot" key={i} style={{ animationDelay: `${-(r * 2 + i * 0.37)}s`, color: colors[(r + i) % colors.length] }}>
                <circle cx={cx} cy={cy} r={lamp.haloRadius} fill="currentColor" opacity={lamp.haloOpacity} filter="url(#glow)" />
                <circle cx={cx} cy={cy} r={lamp.innerRadius} fill="currentColor" opacity=".25" />
                <ellipse cx={cx} cy={cy} rx={lamp.bulbRx} ry={lamp.bulbRy} fill="currentColor" />
                <ellipse cx={cx} cy={cy} rx={lamp.coreRx} ry={lamp.coreRy} fill="#fffaf2" opacity=".95" />
              </g>
            );
          })}
        </g>
      ))}
      {sparkles.map((p, i) => (
        // Positioned by the group, so the glint pulses about its own centre (with the position on
        // the path itself, its CSS scale and turn pivoted elsewhere and it swung around in circles).
        <g key={`s${i}`} transform={`translate(${p.x * TREE_WIDTH} ${p.y * TREE_HEIGHT}) scale(${p.size})`}>
          <path className="sparkle" d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10z" style={{ animationDelay: `${-p.delay}s`, animationDuration: `${p.duration}s` }} />
        </g>
      ))}
    </svg>
  );
}
