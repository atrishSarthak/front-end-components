import { site } from '@/config/site';
import { lightAppearance as lamp } from './appearance';
import { byId, TREE_HEIGHT, TREE_WIDTH, treeSrc } from './assets';
import { garlands, lightColors, type Scene } from './model';

const image = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** Renders the saved scene to a 2400 × 3000 PNG and downloads it. Lights are a steady lit frame. */
export async function exportTree(scene: Scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 2400;
  canvas.height = 3000;
  const c = canvas.getContext('2d')!;

  const backdrop = c.createRadialGradient(1200, 1350, 100, 1200, 1500, 1900);
  backdrop.addColorStop(0, '#ae2539');
  backdrop.addColorStop(1, '#560c1d');
  c.fillStyle = backdrop;
  c.fillRect(0, 0, 2400, 3000);

  c.fillStyle = '#fff5e5';
  c.textAlign = 'center';
  c.font = 'bold 58px Georgia';
  c.fillText(site.tree.exportTitle, 1200, 150);
  c.font = 'italic 42px Georgia';
  c.fillText(site.tree.exportSubtitle, 1200, 250);

  const w = 2050;
  const h = (w * TREE_HEIGHT) / TREE_WIDTH;
  const ox = (2400 - w) / 2;
  const oy = 350;
  c.save();
  c.translate(ox, oy);
  c.drawImage(await image(treeSrc), 0, 0, w, h);

  if (scene.light !== 'off' && scene.brightness > 0) {
    c.save();
    c.globalAlpha = Math.min(1, scene.brightness / 100);
    const colors = lightColors[scene.light];
    garlands.forEach((row, r) => {
      c.beginPath();
      row.forEach((p, i) => (i ? c.lineTo(p.x * w, p.y * h) : c.moveTo(p.x * w, p.y * h)));
      c.strokeStyle = '#24472e';
      c.lineWidth = 3;
      c.stroke();
      row.forEach((p, i) => {
        const sourceColor = colors[(r + i) % colors.length];
        const gain = Math.max(1, scene.brightness / 100);
        const color = '#' + [1, 3, 5].map((offset) => Math.min(255, Math.round(parseInt(sourceColor.slice(offset, offset + 2), 16) * gain)).toString(16).padStart(2, '0')).join('');
        const unit = w / TREE_WIDTH;
        const px = p.x * w;
        const py = p.y * h;
        const radius = (lamp.haloRadius + lamp.haloBlur) * unit;
        const glow = c.createRadialGradient(px, py, 0, px, py, radius);
        glow.addColorStop(0, color + 'ee');
        glow.addColorStop(0.35, color + '99');
        glow.addColorStop(1, color + '00');
        c.fillStyle = glow;
        c.fillRect(px - radius, py - radius, radius * 2, radius * 2);
        c.fillStyle = color;
        c.globalAlpha = 0.25 * Math.min(1, scene.brightness / 100);
        c.beginPath();
        c.arc(px, py, lamp.innerRadius * unit, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = Math.min(1, scene.brightness / 100);
        c.beginPath();
        c.ellipse(px, py, lamp.bulbRx * unit, lamp.bulbRy * unit, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fffaf2';
        c.beginPath();
        c.ellipse(px, py, lamp.coreRx * unit, lamp.coreRy * unit, 0, 0, Math.PI * 2);
        c.fill();
      });
    });
    c.restore();
  }

  for (const o of [...scene.ornaments].sort((a, b) => a.layer - b.layer)) {
    const asset = byId[o.assetId];
    const iw = asset.size * w * o.scale;
    const ih = (iw * asset.height) / asset.width;
    c.save();
    c.translate(o.x * w, o.y * h);
    c.rotate((o.rotation * Math.PI) / 180);
    c.drawImage(await image(asset.src), -o.anchor.x * iw, -o.anchor.y * ih, iw, ih);
    c.restore();
  }
  c.restore();

  c.font = '28px Georgia';
  c.fillStyle = '#e5caa4';
  c.fillText(site.tree.exportFooter, 1200, 2900);

  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'));
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = site.tree.exportFileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
