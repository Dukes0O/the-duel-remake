// Shared presentation choices for the board and the notes in the player's pocket.
export const noteStock = id => [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4;
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
export const missionSkull = '<svg viewBox="0 0 24 26" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 1C-1 1-1 18 5 19v6h14v-6C25 18 25 1 12 1ZM4 10h6v6H4Zm10 0h6v6h-6ZM8 21h2v4H8Zm6 0h2v4h-2Z"/></svg>';
export function pocketMarkup(rows) {
  return '<span class="mission-pocket-label">In your pocket</span>' + rows.map(row =>
    `<article class="mission-pocket-note stock-${noteStock(row.id)}" aria-label="${escape(row.title + '. ' + row.where)}"><strong>${escape(row.title)}</strong>` +
    `<small class="mission-danger" aria-label="${['', 'Low danger', 'Risky', 'Dangerous'][row.danger]}">${missionSkull.repeat(row.danger)}</small></article>`).join('');
}
