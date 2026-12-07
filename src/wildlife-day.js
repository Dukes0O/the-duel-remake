// The play day the animals are planned for (docs/HELI_WILDLIFE.md section 3.2): a whole number of calendar days, so one
// day's animals are the same all day. Its own small file so the app (which numbers the day's races for WILD-PLENTY's
// crossings) and the view (src/wildlife-view.js) read the same day without the app loading the drawing.
export function calendarPlayDay(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

// The calendar day, unless a browser check has fixed one (`globalThis.__qaWildlifeDay`, a whole number), so that its
// herds stand in the same places every day.
export const viewPlayDay = () => Number.isInteger(globalThis.__qaWildlifeDay) ? globalThis.__qaWildlifeDay : calendarPlayDay();
