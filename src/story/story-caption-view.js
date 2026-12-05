import {promptControlOptions, renderControlText} from '../controls-help.js';
import {captionWithControls} from './story-lines.js';
import {TOWN_CAPTIONS} from '../town/content/lines.js';

// The story's caption line (docs/story/kogane-invitation.md section 6): the words of a radio caption, at the top of the screen, for
// their reading time. Words only: nothing here changes a race, a flight or a save. Browser only; a game with no page does not call it.
// The app keeps the current caption in `app.storyCaption` ({id, text, readMs} or null) and says so with a `storyCaption` event.
export function mountStoryCaption(app, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.body) return {dispose() {}};
  const line = doc.createElement('div');
  line.id = 'story-caption';
  line.setAttribute('role', 'status');
  line.hidden = true;
  // At the very top, a little left of centre: the strip between the logo and the sound buttons is empty on the menu, the garage, the
  // lessons, the flights and the races, so the caption covers no button, plaque, list or instrument.
  Object.assign(line.style, {position: 'fixed', left: '46%', top: '6px', transform: 'translateX(-50%)', maxWidth: 'min(560px, 80vw)',
    padding: '7px 12px', background: 'rgba(8, 10, 14, .86)', color: '#f4f1e8', font: '600 15px/1.3 system-ui, sans-serif',
    borderRadius: '6px', textAlign: 'center', zIndex: '40', pointerEvents: 'none'});
  doc.body.append(line);
  const draw = () => {
    const caption = app.storyCaption;
    line.hidden = !caption;
    const options = app.duel.featureFlags?.enabled?.('controls-setup') ? promptControlOptions(app) : {};
    const town = caption && TOWN_CAPTIONS[caption.id];
    const text = town?.controlText && caption.text === town.text ? town.controlText :
      caption && captionWithControls(caption.id, caption.text);
    const shown = caption ? renderControlText(text, options) : '';
    if (line.textContent !== shown) line.textContent = shown;
  };
  const stop = app.duel.onChange((state, event) => {
    if (app.storyCaption || event && Object.hasOwn(event, 'storyCaption')) draw();
  });
  draw();
  return {dispose() { stop(); line.remove(); }};
}
