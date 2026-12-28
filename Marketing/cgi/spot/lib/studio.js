// Freisteller als Foto: quadratisch, auf hellem Grund mit weichem Schatten. Für Vorlagen, die sonst Fotos mit Hintergrund zeigen.
export async function studio(src, seite = 1100, rand = .8) {
  const b = new Image();
  b.src = src;
  await b.decode();
  const k = document.createElement('canvas'), g = k.getContext('2d'), s = seite * rand / Math.max(b.naturalWidth, b.naturalHeight), w = b.naturalWidth * s, h = b.naturalHeight * s;
  k.width = k.height = seite;
  const v = g.createRadialGradient(seite / 2, seite * .44, seite * .1, seite / 2, seite / 2, seite * .75);
  v.addColorStop(0, '#FFFFFF');
  v.addColorStop(1, '#DEDBD4');
  g.fillStyle = v;
  g.fillRect(0, 0, seite, seite);
  Object.assign(g, { shadowColor: 'rgba(30,24,16,.34)', shadowBlur: seite * .05, shadowOffsetY: seite * .028, imageSmoothingQuality: 'high' });
  g.drawImage(b, (seite - w) / 2, (seite - h) / 2, w, h);
  return k.toDataURL('image/jpeg', .92);
}
