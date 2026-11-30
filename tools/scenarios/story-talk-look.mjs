// One look run: matched old/new CSS on the shipped view, with the game's review world behind it.
import {readFile, readdir, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {run as talkRun} from './story-talk.mjs';
import {NIGHT_2_SCENES} from '../../src/story/scenes/night-2.js';
import {EMBER_CAPTIONS} from '../../src/story/ember-lines.js';

const base = '279614875f8bc82f283005628d167c5308464072';
const linePage = line => ({phase: 'lines', line, history: [line], thoughts: [], options: [], stocks: {embers: 4}});
const gate = NIGHT_2_SCENES.gate;
const specimens = [
  {id: 'night-one-specimen', scene: 'look', page: linePage({speaker: 'cinder', words: EMBER_CAPTIONS['story.ember.cinder.pickup.2'].text})},
  {id: 'night-two', scene: 'hearth', page: linePage(NIGHT_2_SCENES.hearth.lines[1])},
  {id: 'radio', scene: 'gate', page: linePage(gate.lines.at(-1))},
  {id: 'answers', scene: 'gate', page: {phase: 'options', line: null, history: gate.lines, thoughts: [],
    options: [...gate.questions.filter(q => !q.needs), ...gate.choices], stocks: {embers: 4}}},
];

export async function run(context) {
  const currentCss = await readFile('src/story/talk-view.css', 'utf8');
  const oldCss = execFileSync('git', ['show', base + ':src/story/talk-view.css'], {encoding: 'utf8'});
  const view = (await readFile('src/story/talk-view.js', 'utf8')).replaceAll('export function ', 'function ');
  const call = (fn, ...args) => context.evaluate('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')');
  let captured = false;
  const captures = [], fits = [];
  await talkRun({...context, screenshot: async name => {
    if (captured) return;
    captured = true;
    await call(source => {
      if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
      // Freeze the matched background only. This separate view cannot send input to the simulation.
      window.__qaApp.stop();
      document.querySelectorAll('.story-talk').forEach(root => { root.style.display = 'none'; });
      for (const sheet of document.styleSheets) {
        for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
          if (/story-(talk|speech|cloud|inner|stock|option|recall|speaker|words|thought|radio)/.test(sheet.cssRules[i].selectorText ?? '')) sheet.deleteRule(i);
        }
      }
      const style = document.createElement('style'); style.id = 'talk-look-style'; document.head.append(style);
      const stand = document.createElement('div'); stand.id = 'talk-look-stand';
      Object.assign(stand.style, {position: 'fixed', inset: '0', zIndex: '100'}); document.body.append(stand);
      window.__talkLook = new Function(source + ';return mountTalkView;')()(stand, () => {});
    }, view);
    // Literal text from every current talk scene/table, including factory-generated scenes.
    // Dynamic values are additionally represented by the actual Night Two pages above.
    const corpus = new Set();
    for (const dir of ['src/story/scenes', 'src/world/open/content']) {
      for (const file of await readdir(dir)) {
        if (!file.endsWith('.js') || dir.endsWith('content') && !file.startsWith('talk-')) continue;
        const source = await readFile(join(dir, file), 'utf8');
        for (const match of source.matchAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g)) {
          if (match[0].startsWith('/')) continue;
          try {
            const value = new Function('return ' + match[0])();
            if (value.length > 25 && !value.includes('../') && !value.includes('\n')) corpus.add(value);
          } catch { /* A comment's quote is not a string literal. */ }
        }
      }
    }
    for (const [width, height] of [[1280, 720], [1920, 1080]]) {
      await context.command('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
      for (const [look, css] of [['before', oldCss], ['after', currentCss]]) {
        await call(async css => {
          document.querySelector('#talk-look-style').textContent = css;
          await Promise.all(['17px "Special Elite"', '17px "Black Ops One"', '24px "VT323"'].map(font => document.fonts.load(font)));
          await document.fonts.ready;
        }, css);
        for (const specimen of specimens) {
          const bounds = await call(({page, scene}) => {
            window.__talkLook.update(page, {x: .5, y: .43}, scene);
            const root = document.querySelector('#talk-look-stand .story-talk');
            if (page.phase === 'options') root.querySelectorAll('.story-options button')[3]?.focus();
            const panel = root.querySelector(page.line ? '.story-speech' : '.story-options');
            const b = panel.getBoundingClientRect();
            // A speech tail deliberately extends below its box. Check text, not that decorative overflow.
            const text = page.line ? root.querySelector('.story-words').getBoundingClientRect() : b;
            if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight ||
                text.left < b.left || text.right > b.right || text.bottom > b.bottom ||
                !page.line && panel.scrollHeight > panel.clientHeight + 1)
              throw Error('Clipped specimen: ' + scene + ' ' + JSON.stringify({box: b.toJSON(), text: text.toJSON()}));
            return {x: b.x, y: b.y, width: b.width, height: b.height};
          }, specimen);
          const name = `${specimen.id}-${width}-${look}`;
          await context.screenshot(name);
          captures.push({name, bounds, width, height});
        }
        if (look === 'after') fits.push(await call(texts => {
          const stand = document.querySelector('#talk-look-stand');
          for (const radio of [false, true]) for (const words of texts) {
            const line = {speaker: 'auntie-solder', words, radio};
            window.__talkLook.update({phase: 'lines', line, history: [line], thoughts: [], options: [], stocks: {}}, {x: .5, y: .5}, 'look');
            const panel = stand.querySelector('.story-speech'), b = panel.getBoundingClientRect();
            if (b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth || panel.scrollWidth > panel.clientWidth + 1)
              throw Error('Clipped text: ' + words);
          }
          return {width: innerWidth, height: innerHeight, texts: texts.length, deliveries: 2};
        }, [...corpus]));
      }
    }
    await writeFile(join(context.outputDir, 'look-layout.json'), JSON.stringify({base, captures, fits}, null, 2));
    // The look run ends here; the ordinary scenario runs separately with its original checks.
    throw new Error('LOOK_CAPTURE_COMPLETE');
  }}).catch(error => { if (error.message !== 'LOOK_CAPTURE_COMPLETE') throw error; });
}
