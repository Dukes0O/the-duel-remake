// The radio's sounds (docs/story/the-radio.md, section 12): no radio card edits src/sound-bank.js. Each card writes its
// aliases in its own file here, src/world/radio/sounds/<card>.js, as a frozen table of {id: [source, volume, bus]},
// and adds one line below that exports it. RADIO-SOUNDS-WIRE reads every table this file exports and joins them to the
// sound bank once.
export {GOODS_SOUNDS} from './goods.js';
