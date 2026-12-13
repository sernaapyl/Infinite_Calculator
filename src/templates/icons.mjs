const paths = {
  plane:
    '<path fill="currentColor" stroke="none" d="M21.78 2.55c.73.23.82.96.65 1.97l-3.33 15.7c-.25 1.12-.97 1.38-1.89.86l-5.08-3.76-2.45 2.36c-.27.26-.48.48-1 .48l.36-5.17 9.4-8.49c.41-.36-.09-.58-.63-.22L6.19 13.6 1.2 12.05c-1.08-.34-1.1-1.08.23-1.6L20.63 2.7a2.2 2.2 0 0 1 1.15-.15Z"/>',
  windows:
    '<path fill="currentColor" stroke="none" d="M2 4.6 10.25 3.5V11H2Zm9.5-1.3L22 1.8V11H11.5ZM2 12.3h8.25v7.75L2 18.9Zm9.5 0H22v9.6l-10.5-1.63Z"/>',
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  down: '<path d="M12 4v16m-7-7 7 7 7-7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/>',
  calc: '<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 7h8M8 12h.1M12 12h.1M16 12h.1M8 17h.1M12 17h.1M16 17h.1"/>',
  steps: '<path d="M9 6h12M9 12h12M9 18h12M3 6h.7M3 12h.7M3 18h.7"/>',
  graph: '<path d="M3 3v18h18M6 12q8 14 15-9"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  checked: '<circle cx="12" cy="12" r="9.5"/><path d="m8 12 3 3 5-6"/>',
  gallery:
    '<rect x="2" y="4" width="20" height="16" rx="3"/><circle cx="8" cy="9" r="1"/><path d="m4 19 6-6 3 3 4-5 5 5"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  percent: '<path d="M5 19 19 5"/><circle cx="6.8" cy="7" r="2.8"/><circle cx="17.2" cy="17" r="2.8"/>',
  cap: '<path d="m2 10 10-5 10 5-10 5Zm4 2v5q6 4 12 0v-5m4-2v7"/>',
  trophy: '<path d="M6 3h12v5c0 9-12 9-12 0Zm0 2H2c0 5 2 6 5 6m11-6h4q0 6-5 6m-5 4v5m-4 1h8"/>',
  pencil: '<path d="M3 21l2-6L17 3q1-1 2 0l2 2q1 1 0 2L9 19ZM14 6l4 4"/>',
};
export const icon = (name) =>
  `<svg class="ic ic-${name}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
