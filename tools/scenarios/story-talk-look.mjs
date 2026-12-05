// One look run: matched old/new CSS on the shipped view, with the game's review world behind it.
import {readFile, readdir, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {run as talkRun} from './story-talk.mjs';
import {NIGHT_2_SCENES} from '../../src/story/scenes/night-2.js';
import {NIGHT_1_SCENES} from '../../src/story/scenes/night-1.js';
import {startTalk, actOnTalk, talkScreen} from '../../src/story/talk.js';
import {night2DawnMarkup, ledgerReplayMarkup} from '../../src/story/ledger-ui.js';
import {createLedger} from '../../src/story/ledger.js';
import {night1Page, night1Job} from '../../src/world/jobs/night-1.js';
import {missionSkull} from '../../src/story/mission-board-look.js';
import {controlKey, formatControlText} from '../../src/control-text.js';

const base = 'a3b03e6cc';
const cinder = night1Job(29).steps.find(step => step.id === 'gate').scene;
let cinderTalk = startTalk(cinder);
while (cinderTalk.phase !== 'options') cinderTalk = actOnTalk(cinder, cinderTalk, {type: 'advance'}).state;
const gate = NIGHT_2_SCENES.gate;
const answerPage = (options, history = gate.lines) => ({phase: 'options', line: null, history,
  thoughts: [], options, stocks: {embers: 4}});
const specimens = [
  {id: 'basket-amounts', scene: 'ratchet/trade/pack', page: {
    phase: 'amounts', line: null, history: [], thoughts: [], stocks: {}, amountSummary: 'Your basket: 4 eggs.',
    amounts: [{id: 'pack/darkEggs', words: 'Pack dark eggs', max: 6, amount: 4},
      {id: 'pack/scrap', words: 'Pack scrap', max: 10, amount: 0}],
    options: [{kind: 'say', words: 'Pack a dozen eggs'}, {kind: 'say', words: 'Pack one egg'},
      {kind: 'say', words: 'Carry the basket back into store.'}, {kind: 'say', words: 'Take the basket and go.'}],
  }},
  {id: 'note', scene: 'note', page: talkScreen(NIGHT_1_SCENES.note, startTalk(NIGHT_1_SCENES.note))},
  {id: 'wash-thought', scene: 'tracks', page: talkScreen(NIGHT_1_SCENES.tracks, startTalk(NIGHT_1_SCENES.tracks))},
  {id: 'cinder', scene: 'gate', page: talkScreen(cinder, cinderTalk)},
  {id: 'four-answers', scene: 'gate', page: answerPage(gate.choices)},
  {id: 'answers', scene: 'gate', page: answerPage([...gate.questions.filter(q => !q.needs), ...gate.choices])},
  {id: 'thoughts', scene: 'gate', page: {phase: 'thoughts', line: null, history: gate.lines,
    thoughts: gate.thoughts, options: [], stocks: {embers: 4}}},
  // Delivery specimen: authored answer words after a radio-only history, not a Night Two gameplay path.
  {id: 'radio-answers', scene: 'radio-look', page: answerPage(gate.choices, [gate.lines.at(-1)])},
];

export async function run(context) {
  const currentCss = await readFile('src/story/talk-view.css', 'utf8');
  const oldCss = execFileSync('git', ['show', base + ':src/story/talk-view.css'], {encoding: 'utf8'});
  // The photo stand uses keyboard specimens. Format their control names before sending them to the isolated view.
  const boardBack = formatControlText(controlKey('menu', 'menu-back', 'KeyB'));
  const keyboardSpecimen = specimen => JSON.parse(JSON.stringify(specimen, (_, value) => formatControlText(value)));
  const plain = text => text
    .replace(/^import \{controlKey\} from '\.\.\/control-text\.js';$/m, 'const controlKey = () => ' + JSON.stringify(boardBack) + ';')
    .replace(/^import \{cacheControlWords, renderControlText\} from '\.\.\/controls-help\.js';$/m,
      'const cacheControlWords = build => build; const renderControlText = value => value;')
    .replace(/^import \{missionSkull\} from '\.\/mission-board-look\.js';$/m, 'const missionSkull = ' + JSON.stringify(missionSkull) + ';')
    .replace(/^import \{registerMenuScope\} from '\.\.\/menu-navigation\.js';$/m, 'const registerMenuScope = () => {};');
  const currentView = plain(await readFile('src/story/talk-view.js', 'utf8'));
  const oldView = plain(execFileSync('git', ['show', base + ':src/story/talk-view.js'], {encoding: 'utf8'}));
  for (const view of [currentView, oldView]) new Function(view.replaceAll('export function ', 'function ') + ';return mountTalkView;');
  const call = (fn, ...args) => {
    const source = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
    new Function('return ' + source);
    return context.evaluate(source);
  };
  let captured = false;
  const captures = [], fits = [];
  await talkRun({...context, screenshot: async name => {
    if (captured) return;
    captured = true;
    // Check the actual shared camera and live head anchor before mounting the
    // typography specimens. A fake screen coordinate would miss camera regressions.
    for (const [width, height] of [[1280, 720], [1920, 1080]]) {
      await context.command('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
      await call(async () => {
        if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
        const app = window.__qaApp;
        app.stop();
        const screen = () => app.duel.state.arena.worldJob.job.stepState.screen;
        for (let i = 0; screen().phase !== 'options' && i < 20; i++) {
          app.duel.talkInput({type: 'advance'}, screen());
          app.advance(1 / 60);
        }
        if (screen().phase !== 'options') throw Error('Choices must be up for the head check');
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        window.__render.renderFrame();
        const {scene, camera} = window.__render;
        const anchor = scene.getObjectByName('story-bubble-auntie-solder');
        if (!anchor) throw Error('The actual speaker head is missing');
        const head = anchor.getWorldPosition(anchor.position.clone()).project(camera);
        const canvas = document.querySelector('#view3d canvas').getBoundingClientRect();
        const x = canvas.left + (head.x + 1) / 2 * canvas.width;
        const y = canvas.top + (1 - head.y) / 2 * canvas.height;
        if (x <= canvas.left || x >= canvas.left + canvas.width / 3 || y <= canvas.top || y >= canvas.bottom)
          throw Error('Speaker head leaves the left third: ' + JSON.stringify({x, y, width: canvas.width}));
        for (const panel of document.querySelectorAll('.story-talk .story-speech, .story-talk button, .story-talk .story-note')) {
          if (!panel.checkVisibility()) continue;
          const b = panel.getBoundingClientRect();
          if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom)
            throw Error('A plate or button covers the speaker head: ' + panel.className);
        }
      });
      await context.screenshot('speaker-room-' + width);
    }
    await call(() => {
      if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
      // Freeze the matched background only. This separate view cannot send input to the simulation.
      window.__qaApp.stop();
      // QA controls float above the game and would cover the enlarged first answer.
      document.querySelector('.qa-temporary-saves').style.display = 'none';
      for (const panel of document.querySelectorAll('details')) {
        if (panel.querySelector('summary')?.textContent.startsWith('Performance samples')) panel.style.display = 'none';
      }
      document.querySelectorAll('.story-talk').forEach(root => { root.style.display = 'none'; });
      for (const sheet of document.styleSheets) {
        for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
          if (/story-(talk|speech|cloud|inner|stock|option|recall|speaker|words|thought|radio|amount)/.test(sheet.cssRules[i].selectorText ?? '')) sheet.deleteRule(i);
        }
      }
      const style = document.createElement('style'); style.id = 'talk-look-style'; document.head.append(style);
      const stand = document.createElement('div'); stand.id = 'talk-look-stand';
      Object.assign(stand.style, {position: 'fixed', inset: '0', zIndex: '100'}); document.body.append(stand);
    });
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
            if (value.length > 25 && /\s/.test(value) && !value.includes('../') && !value.includes('\n')) corpus.add(value);
          } catch { /* A comment's quote is not a string literal. */ }
        }
      }
    }
    for (const [width, height] of [[1280, 720], [1920, 1080]]) {
      await context.command('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
      for (const [look, css, view] of [['before', oldCss, oldView], ['after', currentCss, currentView]]) {
        await call(async (css, view) => {
          window.__talkLook?.dispose();
          window.__talkLook = new Function(view.replaceAll('export function ', 'function ') + ';return mountTalkView;')()(document.querySelector('#talk-look-stand'), () => {});
          document.querySelector('#talk-look-style').textContent = css;
          await Promise.all(['17px "Special Elite"', '17px "Black Ops One"', '24px "VT323"'].map(font => document.fonts.load(font)));
          await document.fonts.ready;
        }, css, view);
        for (const specimen of specimens.filter(row => look === 'after' || row.page.phase !== 'amounts')) {
          const bounds = await call(({page, scene}, look) => {
            const unchanged = JSON.stringify(page);
            window.__talkLook.update(page, {x: .5, y: .43}, scene);
            const root = document.querySelector('#talk-look-stand .story-talk');
            if (page.phase === 'options') root.querySelectorAll('.story-options button')[3]?.focus();
            const panel = root.querySelector(page.phase === 'thoughts' ? '.story-thoughts' : '.story-options');
            const b = panel.getBoundingClientRect();
            // A speech tail deliberately extends below its box. Check text, not that decorative overflow.
            const text = page.line ? root.querySelector('.story-words').getBoundingClientRect() : b;
            if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight ||
                text.left < b.left || text.right > b.right || text.bottom > b.bottom ||
                !page.line && panel.scrollHeight > panel.clientHeight + 1)
              throw Error('Clipped specimen: ' + scene + ' ' + JSON.stringify({box: b.toJSON(), text: text.toJSON()}));
            if (look === 'after') {
              if (page.phase === 'options' || scene === 'note') {
                for (const node of root.querySelectorAll('.story-speech, .story-options, .story-note')) {
                  const room = node.getBoundingClientRect();
                  // An empty panel has no area and covers nobody.
                  if (node.checkVisibility() && room.width > 0 && room.height > 0 && room.left < innerWidth / 3)
                    throw Error('A panel takes the speaker room: ' + scene + ' ' + node.className + ' ' + JSON.stringify(room.toJSON()));
                }
              }
              const tabs = ['options', 'amounts'].includes(page.phase) ? panel.querySelectorAll('button') : panel.children;
              for (const tab of tabs) {
                const style = getComputedStyle(tab);
                if (parseFloat(style.fontSize) < parseFloat(getComputedStyle(root).fontSize) ||
                    !style.fontFamily.includes(scene === 'radio-look' ? 'VT323' : 'Special Elite'))
                  throw Error('Wrong answer type: ' + scene + ' ' + style.fontSize + ' ' + style.fontFamily);
                if (tab.scrollHeight > tab.clientHeight + 1 || tab.scrollWidth > tab.clientWidth + 1)
                  throw Error('Clipped answer: ' + tab.textContent);
              }
              if ((root.querySelectorAll('.story-radio-tab').length > 0) !== (scene === 'radio-look'))
                throw Error('Wrong delivery trim: ' + scene);
              const speech = root.querySelector('.story-speech');
              const last = page.history.findLast(line => line.speaker !== 'you');
              if (page.phase === 'options' && last && (speech.hidden || !speech.textContent.includes(last.words)))
                throw Error('The last spoken line is missing above the answers');
              if (scene === 'note' && (root.querySelector('.story-note')?.textContent !== page.thoughts[0] ||
                  root.querySelector('.story-note-signature')?.textContent !== 'Hollis')) throw Error('The note lost its words or signature');
              if (!speech.hidden) {
                const plate = speech.getBoundingClientRect();
                if (plate.top < 0 || plate.bottom > innerHeight || speech.scrollHeight > speech.clientHeight + 1)
                  throw Error('The retained speech is clipped');
                if (b.left < plate.right && b.right > plate.left && b.top < plate.bottom && b.bottom > plate.top)
                  throw Error('Answers cover the speaker plate');
              }
            }
            if (JSON.stringify(page) !== unchanged) throw Error('Drawing changed the talk page');
            const panels = [panel, root.querySelector('.story-speech'), root.querySelector('.story-inner-voice')]
              .filter(node => node.checkVisibility()).map(node => node.getBoundingClientRect());
            const x = Math.min(...panels.map(p => p.left)), y = Math.min(...panels.map(p => p.top));
            return {x, y, width: Math.max(...panels.map(p => p.right)) - x, height: Math.max(...panels.map(p => p.bottom)) - y};
          }, keyboardSpecimen(specimen), look).catch(async error => {
            await context.screenshot(`${specimen.id}-${width}-${look}-failed`);
            throw error;
          });
          const name = `${specimen.id}-${width}-${look}`;
          await context.screenshot(name);
          captures.push({name, bounds, width, height});
        }
        const ledger = createLedger({seed: 29});
        ledger.stocks.embers = 3;
        ledger.encounters = {cinder: 'She gave you the last of the Everburn\'s fire.'};
        const pages = [
          ['first-telling', night2DawnMarkup({page: night1Page(ledger)}, String)],
          ['replay', ledgerReplayMarkup({differences: [{slot: 'stocks', key: 'embers', kept: 3, played: 2},
            {slot: 'marks', key: 'dot-oven-lit', kept: false, played: true}], confirming: false}, String)],
          ['replay-confirm', ledgerReplayMarkup({differences: [{slot: 'stocks', key: 'embers', kept: 3, played: 2}], confirming: true}, String)],
        ];
        for (const [id, markup] of pages) {
          const bounds = await call((markup, look) => {
            window.__talkLook.update(null);
            const host = document.createElement('div'); host.id = 'ledger-look-stand';
            Object.assign(host.style, {position: 'fixed', inset: '0', display: 'flex', zIndex: 101});
            host.innerHTML = look === 'before' ? markup.replace(' story-tin-ledger', '') : markup;
            document.body.append(host);
            const panel = host.querySelector('.story-replay,.story-ledger'), b = panel.getBoundingClientRect();
            if (b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth || panel.scrollWidth > panel.clientWidth + 1)
              throw Error('The ledger leaves the viewport');
            for (const button of host.querySelectorAll('button')) {
              const box = button.getBoundingClientRect();
              if (box.bottom > innerHeight || box.top < 0) throw Error('The ledger choice is off screen');
            }
            return {x: b.x, y: b.y, width: b.width, height: b.height};
          }, markup, look);
          const name = `${id}-${width}-${look}`;
          await context.screenshot(name);
          captures.push({name, bounds, width, height});
          await call(() => document.querySelector('#ledger-look-stand').remove());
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
          // Every literal also fits in the narrowest gate answer and in a thought tab.
          for (const words of texts) for (const phase of ['options', 'thoughts']) {
            window.__talkLook.update({phase, line: null, history: [], stocks: {},
              thoughts: phase === 'thoughts' ? [words] : [], options: phase === 'options' ? [{words}] : []}, null, 'gate');
            const panel = stand.querySelector(phase === 'options' ? '.story-options' : '.story-thoughts');
            const tab = panel.firstElementChild, b = tab.getBoundingClientRect();
            if (b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth ||
                tab.scrollWidth > tab.clientWidth + 1 || panel.scrollHeight > panel.clientHeight + 1)
              throw Error('Clipped ' + phase + ': ' + words);
          }
          return {width: innerWidth, height: innerHeight, texts: texts.length, deliveries: 2, answerAndThoughtSamples: texts.length * 2};
        }, [...corpus]));
      }
    }
    await writeFile(join(context.outputDir, 'look-layout.json'), JSON.stringify({base, captures, fits}, null, 2));
    // The look run ends here; the ordinary scenario runs separately with its original checks.
    throw new Error('LOOK_CAPTURE_COMPLETE');
  }}).catch(error => { if (error.message !== 'LOOK_CAPTURE_COMPLETE') throw error; });
}
