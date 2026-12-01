// Inline line icons (24px grid, currentColor) so they follow the brand colours.
const svg = (body) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

export const icons = {
  wheelchair: svg(
    '<circle cx="11" cy="4" r="1.6"/><path d="M11 7.5v6h5.5l2.5 5"/><path d="M11 10.5h5"/><path d="M8 11.2a5.5 5.5 0 1 0 7.6 6.3"/>',
  ),
  shelter: svg('<path d="M3 9l9-5 9 5"/><path d="M5 8v12"/><path d="M19 8v12"/><path d="M5 16h14"/>'),
  ticket: svg(
    '<path d="M4 7h16v3.2a2 2 0 0 0 0 3.6V17H4v-3.2a2 2 0 0 0 0-3.6z"/><path d="M14 7v10" stroke-dasharray="1.5 2"/>',
  ),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  cross: svg('<path d="M7 7l10 10M17 7L7 17"/>'),
  arrowLeft: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
};

// The amenities exposed by the stops API, in display order.
export const AMENITIES = [
  { key: "wheelchair_accessible", label: "Step-free access", icon: icons.wheelchair },
  { key: "has_shelter", label: "Shelter", icon: icons.shelter },
  { key: "has_ticket_machine", label: "Ticket machine", icon: icons.ticket },
];
