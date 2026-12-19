// Lucide icons (lucide-static v1.94.0, ISC licence), copied as real SVG.
// Stroke width 1.5 to sit with the light Sentient heads. Always decorative here:
// every control that carries one also has a text label or an aria-label.
const svg = (inner, size = 20) =>
  `<svg class="icon" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;

export const icon = {
  menu: (s) => svg('<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>', s),
  x: (s) => svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', s),
  play: (s) => svg('<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>', s),
  pause: (s) => svg('<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>', s),
  chevronLeft: (s) => svg('<path d="m15 18-6-6 6-6"/>', s),
  chevronRight: (s) => svg('<path d="m9 18 6-6-6-6"/>', s),
  arrowUpRight: (s) => svg('<path d="M7 7h10v10"/><path d="M7 17 17 7"/>', s),
};
