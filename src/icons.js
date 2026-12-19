// Small line illustrations for each zman (24×24, drawn with currentColor).
const rays = (cx, cy, r1, r2, angles) => angles.map((a) => {
  const s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180);
  return `<path d="M${(cx + r1 * c).toFixed(1)} ${(cy - r1 * s).toFixed(1)}L${(cx + r2 * c).toFixed(1)} ${(cy - r2 * s).toFixed(1)}"/>`;
}).join('');
const sunAt = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="3.2"/>` + rays(cx, cy, 5, 7, [0, 45, 90, 135, 180, 225, 270, 315]);

// Two-tone illustrations: outline in currentColor, fills in fixed colours so each one reads on its own.
const Y = '#f2b134', O = '#e8613a', N = '#4b5bd0', B = '#2f5ea8', K = '#2a2a2a', C = '#f6e6bd';
const sunUp = (fill) => `<path d="M2 18h20"/><path d="M6.5 18a5.5 5.5 0 0 1 11 0z" fill="${fill}" stroke="none"/><path d="M6.5 18a5.5 5.5 0 0 1 11 0"/>`;
const P = {
  alos: '<path d="M2 18h20"/><path d="M5 18a7 7 0 0 1 14 0z" fill="#f4b6a8" stroke="none" opacity=".8"/><path d="M8 13.5l-1.5-1.5M16 13.5l1.5-1.5M12 11V9"/>',
  misheyakir: `<path d="M3 7h10v11H3z" fill="#fff"/><path d="M3 9.5h10M3 15.5h10" stroke="${B}" stroke-width="1.6"/><path d="M4.5 18v3M7.5 18v3M10.5 18v3"/><rect x="15" y="3.5" width="6" height="6" rx=".8" fill="${K}" stroke="${K}"/><path d="M18 9.5c0 4-2.5 5-3 9" stroke="${K}"/>`,
  netz: sunUp(Y) + `<path d="M12 2.5v6M9 5.5l3-3 3 3" stroke="${O}" stroke-width="2"/>`,
  sofShema: `<path d="M3 5.5h6.5a2.5 2.5 0 0 1 2.5 2.5v11a2 2 0 0 0-2-2H3zM21 5.5h-6.5A2.5 2.5 0 0 0 12 8v11a2 2 0 0 1 2-2h7z" fill="${C}"/><path d="M5.5 9h4M5.5 12h4M14.5 9h4M14.5 12h4" stroke-width="1.2"/>`,
  sofTefila: `<rect x="5" y="3" width="14" height="18" rx="2" fill="${B}" stroke="${B}"/><path d="M8 3v18" stroke="#fff" stroke-width="1.2"/><path d="M12.5 10h3.5M14.2 8.3v3.4" stroke="${Y}" stroke-width="1.6"/>`,
  chatzot: `<path d="M2 20h20"/><path d="M12 10v10" stroke-dasharray="1.5 2"/><circle cx="12" cy="6" r="3.6" fill="${Y}"/>`,
  minchaGedola: `<path d="M2 20h20"/><circle cx="15.5" cy="7.5" r="3.6" fill="${Y}"/><path d="M8 5.5a7 7 0 0 0-3 2" stroke-dasharray="1.5 2"/>`,
  minchaKetana: `<path d="M2 20h20"/><circle cx="17" cy="11" r="3.4" fill="${Y}"/>`,
  plag: `<path d="M2 18h20"/><circle cx="17.5" cy="13.5" r="3.4" fill="#f59a3c"/>`,
  candles: `<path d="M7.5 21V11h3.5v10zM13 21V11h3.5v10z" fill="${C}"/><path d="M5 21h14"/><path d="M9.2 9.5c-1.6-1.6-.6-3.4 0-4.5.8 1.3 2 2.7 0 4.5zM14.7 9.5c-1.6-1.6-.6-3.4 0-4.5.8 1.3 2 2.7 0 4.5z" fill="${O}" stroke="${O}"/>`,
  shkia: sunUp(O) + `<path d="M12 2.5v6M9 5.5l3 3 3-3" stroke="${O}" stroke-width="2"/>`,
  tzeit: `<path d="M6 3l1 2.3 2.4.3-1.8 1.7.5 2.4L6 8.5l-2.1 1.2.5-2.4L2.6 5.6 5 5.3zM17.5 5l1 2.3 2.4.3-1.8 1.7.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.7 2.4-.3zM11 13l1 2.3 2.4.3-1.8 1.7.5 2.4L11 18.5l-2.1 1.2.5-2.4-1.8-1.7 2.4-.3z" fill="${Y}"/>`,
  havdala: `<path d="M7 3.5h10l-1 6.5a4 4 0 0 1-8 0z" fill="#9b2d4f"/><path d="M12 14v6M8.5 20.5h7"/><path d="M19.5 2l.6 1.4 1.4.2-1 1 .3 1.4-1.3-.7-1.3.7.3-1.4-1-1 1.4-.2z" fill="${Y}"/>`,
  chatzotLaila: `<path d="M15 3a8 8 0 1 0 6 13A7 7 0 0 1 15 3z" fill="${Y}"/>`,
  fastStart: `<circle cx="12" cy="12" r="8.5" fill="#fff"/><circle cx="12" cy="12" r="4.5"/><path d="M4.5 19.5l15-15" stroke="${O}" stroke-width="2"/>`,
};
P.fastEnd = P.fastStart;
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
