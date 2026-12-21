import type { windMotion } from '../lib/appearance';

type Props = { enabled: boolean; strength: number; wind: ReturnType<typeof windMotion> };

const SPLINE = '0.42 0 0.58 1';

/**
 * SVG displacement that breathes the branch texture. A tiny displacement keeps the
 * original tree asset and the placement geometry intact.
 */
export function WindFilter({ enabled, strength, wind }: Props) {
  return (
    <svg className="wind-definitions" aria-hidden="true" width="0" height="0">
      <defs>
        {/* Wide enough region that the stronger displacement never clips the outer needles. */}
        <filter id="branch-breeze" x="-6%" y="-4%" width="112%" height="108%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.018 0.055" numOctaves={2} seed={8} result="breeze" />
          <feDisplacementMap in="SourceGraphic" in2="breeze" scale="0" xChannelSelector="R" yChannelSelector="G">
            {enabled && (
              <animate
                key={strength}
                attributeName="scale"
                values={`0;${wind.branch};${(wind.branch * 0.025) / 0.11};${(wind.branch * -0.085) / 0.11};0`}
                keyTimes="0;0.28;0.52;0.78;1"
                dur={`${wind.branchCycle.toFixed(2)}s`}
                repeatCount="indefinite"
                calcMode="spline"
                keySplines={[SPLINE, SPLINE, SPLINE, SPLINE].join(';')}
              />
            )}
          </feDisplacementMap>
          {enabled && wind.gusty && (
            <feDisplacementMap in2="breeze" scale="0" xChannelSelector="G" yChannelSelector="R">
              <animate
                key={strength}
                attributeName="scale"
                values={`0;${wind.branchFlutter};${wind.branchFlutter * -0.6};${wind.branchFlutter * 0.45};${wind.branchFlutter * -0.9};0`}
                keyTimes="0;0.18;0.41;0.6;0.83;1"
                dur="4.7s"
                repeatCount="indefinite"
                calcMode="spline"
                keySplines={[SPLINE, SPLINE, SPLINE, SPLINE, SPLINE].join(';')}
              />
            </feDisplacementMap>
          )}
        </filter>
      </defs>
    </svg>
  );
}
