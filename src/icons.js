// Small line illustrations for each zman (24×24, drawn with currentColor).
const H = '<path d="M2 17h20"/>';               // horizon
const rays = (cx, cy, r1, r2, angles) => angles.map((a) => {
  const s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180);
  return `<path d="M${(cx + r1 * c).toFixed(1)} ${(cy - r1 * s).toFixed(1)}L${(cx + r2 * c).toFixed(1)} ${(cy - r2 * s).toFixed(1)}"/>`;
}).join('');
const sunAt = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="3.2"/>` + rays(cx, cy, 5, 7, [0, 45, 90, 135, 180, 225, 270, 315]);

const P = {
  alos: H + '<path d="M8 17a4 4 0 0 1 8 0" stroke-dasharray="1.5 1.5"/>' + rays(12, 17, 6, 8.5, [45, 90, 135]),
  misheyakir: '<rect x="8" y="3" width="8" height="8" rx="1"/><path d="M12 11v10M9 21h6M8 7h8"/>',
  netz: H + '<path d="M7 17a5 5 0 0 1 10 0"/>' + rays(12, 17, 7, 9.5, [30, 90, 150]) + '<path d="M12 22v-3m-2 1.5 2-2 2 2"/>',
  sofShema: '<path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/>',
  sofTefila: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12.5 9.5h3M14 8v3"/>',
  chatzot: sunAt(12, 12),
  minchaGedola: H + sunAt(15, 9),
  minchaKetana: H + sunAt(17, 11),
  plag: H + '<circle cx="18" cy="13" r="3"/>' + rays(18, 13, 4.5, 6.3, [45, 90, 135, 180]),
  candles: '<path d="M8 21V11h3v10M13 21V11h3v10M5 21h14"/><path d="M9.5 9c-1-1.2-.4-2.5 0-3.5.5 1 1.5 2 0 3.5zM14.5 9c-1-1.2-.4-2.5 0-3.5.5 1 1.5 2 0 3.5z"/>',
  shkia: H + '<path d="M7 17a5 5 0 0 1 10 0"/>' + rays(12, 17, 7, 9.5, [30, 90, 150]) + '<path d="M12 19v3m-2-1.5 2 2 2-2"/>',
  tzeit: '<path d="M6 4l.9 2 2.1.3-1.5 1.5.4 2.1L6 8.9 4.1 9.9l.4-2.1L3 6.3l2.1-.3zM17 7l.9 2 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1L14 9.3l2.1-.3zM10 14l.9 2 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1L7 16.3l2.1-.3z"/>',
  havdala: '<path d="M7 4h10l-1 6a4 4 0 0 1-8 0zM12 14v6M8 20h8"/><path d="M19 2l.6 1.3 1.4.2-1 1 .3 1.4-1.3-.7-1.3.7.3-1.4-1-1 1.4-.2z"/>',
  chatzotLaila: '<path d="M15 3a8 8 0 1 0 6 13A7 7 0 0 1 15 3z"/>',
  fastStart: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><path d="M4 20 20 4"/>',
  fastEnd: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><path d="M4 20 20 4"/>',
};
P.candlesAfter = P.candles;
P.tabNow = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
P.tabToday = '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 9h16M9 3v4M15 3v4M8 13h3M8 16h6"/>';
P.tabShabbat = P.candles;
P.tabFaq = '<path d="M4 5h16v11H9l-5 4z"/><path d="M10 9a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2M12 14.2v.1"/>';
P.tabSettings = '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>';

export function icon(id) {
  const p = P[id];
  return p ? `<svg class="ic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>` : '';
}
