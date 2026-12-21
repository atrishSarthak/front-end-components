import { useEffect, useState } from 'react';
import { MAX_WIND } from '../lib/appearance';
import type { Scene } from '../lib/model';

function TuningSlider({ label, value, max, onChange, detail }: { label: string; value: number; max: number; onChange: (value: number) => void; detail: string }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    setDraft(value);
  }, [value]);
  // Sliders update immediately; history and persistence use the same scene path as other edits.
  return (
    <label className="tuning-slider">
      <span>
        {label}
        <output>{draft}%</output>
      </span>
      <input
        type="range"
        aria-label={label}
        min="0"
        max={max}
        step="1"
        value={draft}
        onChange={(e) => {
          const next = Number(e.target.value);
          setDraft(next);
          onChange(next);
        }}
      />
      <small>{detail}</small>
    </label>
  );
}

export function SceneTuning({ scene, reduced, onChange }: { scene: Scene; reduced: boolean; onChange: (patch: Partial<Scene>) => void }) {
  return (
    <div className="scene-tuning" aria-label="Wind and light adjustments">
      <TuningSlider
        label="Wind strength"
        value={scene.windStrength}
        max={MAX_WIND}
        onChange={(windStrength) => onChange({ windStrength })}
        detail={scene.windStrength === 0 ? 'Still air' : reduced && !scene.allowWindMotion ? 'Paused by your device’s reduced-motion setting' : 'Gentle → breezy → gusty · Adjusting releases selected ornaments'}
      />
      <TuningSlider
        label="Light brightness"
        value={scene.brightness}
        max={150}
        onChange={(brightness) => onChange({ brightness })}
        detail={scene.light === 'off' ? 'Choose a light color to see the glow' : 'Dim → radiant · Also applied to your saved PNG'}
      />
      {reduced && (
        <label className="wind-opt-in">
          <input type="checkbox" checked={scene.allowWindMotion} onChange={(e) => onChange({ allowWindMotion: e.target.checked })} /> Enable wind despite reduced motion
        </label>
      )}
    </div>
  );
}
