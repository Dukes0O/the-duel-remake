import {missionBoardMarkup} from './story/mission-board-ui.js';
import {cardWallScreen} from './screen-card-wall.js';
import {territoryPanel} from './screen-territory.js';
import {crewPanel} from './crew-ui.js';
import {COURSE} from './config.js';
import {WARLORDS, WARLORD_LADDER, warlordUnlockSatisfied} from './warlords.js';
import {warlordEnabled} from './warlords/index.js';
import {featureFlags as defaultFeatureFlags} from './feature-flags.js';
import {waterNextUp, waterWallMarkup} from './story/water-ui.js';
import {emberNextUp, emberWallMarkup} from './story/ember-ui.js';
import {NIGHT_5_ENDINGS_TOTAL, night5Count, night5ReplayAvailable} from './story/night-5-save.js';
import {savedLedger} from './story/ledger-save.js';
import {CHAPTERS, chapterForNight, chapterOffered, chapterTitle} from './story/chapters.js';
import {night2Page} from './world/jobs/night-2.js';
import {day3LedgerMemories, ledgerPageMarkup} from './story/ledger-ui.js';
import {yardThingsToTry} from './yard-things-to-try.js';
import {savedOpenRecord} from './world/open/open-save.js';
import {EXILE_REFUSAL, tinTownGateShut} from './world/open/tin-town-exile.js';
import {tinTownChapterUsesGate} from './world/tin-town-exile-places.js';
import {canBorrowDrill, canBorrowDigger} from './world/open/home-rule.js';
import {canRunTimber} from './world/open/home-timber-rule.js';
import {apprenticeAway} from './world/open/content/home-timber.js';

const button = (label, action) => `<button type="button" data-action="${action}">${label}</button>`;
function nightsFound(profile, ledger, exiled) {
  const count = night5Count(profile);
  const replay = night5ReplayAvailable(profile, ledger);
  return '<article class="yard-home-intro"><h3>Five Cold Nights</h3>' +
    '<p>Endings found: ' + count.endings + ' of ' + NIGHT_5_ENDINGS_TOTAL + '. Choices seen: ' + count.choices + ' of 36.</p>' +
    (replay ? exiled ? '<p>' + EXILE_REFUSAL + '</p>' : button('Play Night 5 again', 'story-night-5') : '') + '</article>';
}
const courseNames = new Map(COURSE.map(course => [course.id, course.name]));
const defeated = (career, id) => career?.warlords?.[id]?.defeated === true ||
  Array.isArray(career?.warlords?.defeated) && career.warlords.defeated.includes(id);

// Where a win counts for a warlord's territory, in plain words.
function winPlaces(warlord, career, flags, one) {
  const s = one ? '' : 's';
  const courses = warlord.courses.map(id => courseNames.get(id)).filter(Boolean).join(' or ');
  const places = courses ? [`Mad Max Duel race${s} on ${courses}`] : [];
  // Every Scrapdome game but the Convoy Raid adds Kettle's hold (arena-settlement.js).
  if (warlord.id === 'kettle') places.push(`Scrapdome game${s} against two or more cars`);
  // The Convoy Raid shows in the yard only once the Tollkeeper's hold has begun.
  if (warlord.id === 'tollkeeper' && flags.enabled('salt-flats') === true && flags.enabled('convoy-raid') === true &&
      career?.territories?.tollkeeper?.hold > 0)
    places.push(`Convoy Raid${s} on the Salt Flats${career?.rank >= 9 ? '' : ' (they open at rank 9)'}`);
  return places.join(', or ');
}

// The yard's "Next up" line, read from the save: the first warlord on the
// ladder not yet beaten, and the one thing that opens or starts that fight.
export function yardNextStep(profile, {featureFlags} = {}) {
  const career = profile?.wasteland;
  const flags = featureFlags ?? defaultFeatureFlags;
  const ladder = WARLORD_LADDER.filter(id => warlordEnabled({featureFlags: flags}, id));
  if (!ladder.length) return 'Warlord fights are coming later.';
  const id = ladder.find(other => !defeated(career, other));
  if (!id) return 'Next up: every warlord is beaten. Rematch any of them from the TERRITORY MAP.';
  const warlord = WARLORDS[id];
  if (warlordUnlockSatisfied(profile, id))
    return `Next up: ${warlord.name} is waiting. Open the TERRITORY MAP and press FIGHT.`;
  const held = career?.territories?.[id]?.hold;
  const hold = Number.isSafeInteger(held) ? Math.max(0, Math.min(100, held)) : 0;
  // Only the Baron can be held at 100 and still shut: one of the others is beaten
  // first, and a fight that is switched off cannot be.
  if (hold === 100) return `Next up: ${warlord.name}'s fight is coming later.`;
  const wins = Math.ceil((100 - hold) / 25);
  const places = winPlaces(warlord, career, flags, wins === 1);
  return `Next up: ${warlord.name}. Win ${wins} more ${places}${places.includes(', or ') ? ',' : ''} to open the fight.`;
}

export function runOpenRoamAction(app, {choice, vehicle}) {
  const started = choice ? app.chooseOpenRoamReturn(choice) : app.startOpenRoam(vehicle);
  if (started || choice === 'cancel') return '';
  if (app._switches().enabled('save-points') !== true) return null;
  return 'The outing could not start. Try again from the Story Wall.';
}

export function openRoamReturnScreen(point, escapeHTML) {
  return `<section class="result-panel" role="dialog" aria-modal="true" aria-labelledby="open-roam-return-title">
    <h2 id="open-roam-return-title">Where do you want to start?</h2>
    <div class="result-actions">
      <button type="button" class="start-button" data-action="open-roam-return-saved">Carry on from ${escapeHTML(point.name)}</button>
      <button type="button" class="secondary-button" data-action="open-roam-return-tin-town">Start in Tin Town</button>
      <button type="button" class="secondary-button" data-action="open-roam-return-cancel">Cancel</button>
    </div>
    <p>If you start in Tin Town, your save at ${escapeHTML(point.name)} is replaced at the next save point you reach.</p>
  </section>`;
}

export function yardHomeScreen({profile, playerName, escapeHTML, panel = 'home', promptOptions,
  armoryMarkup = '', message = '', arenaMarkup = '', warlordsAvailable = false, featureFlags, water = null, ember = null, practice = false}) {
  if (practice) return `<section class="yard-home-panel" role="dialog" aria-modal="true" aria-labelledby="yard-home-title">
    <header class="yard-home-header"><h2 id="yard-home-title">The Scrapdome yard</h2></header>
    <div class="yard-home-content"><p>This is where you can prepare your car before a Scrapdome event.</p></div>
    <footer>${button('Close the yard', 'control-course-yard-close')}</footer>
  </section>`;
  const career = profile?.wasteland;
  const wallet = `<span class="yard-wallet">${Math.floor(career?.scrap || 0).toLocaleString()} SCRAP</span>`;
  const header = `<header class="yard-home-header"><div><p class="eyebrow">BEYOND THE RUSTWALL</p><h2 id="yard-home-title">SCRAPDOME YARD</h2><p>${escapeHTML(playerName)} · Your Wasteland home</p></div>${wallet}</header>`;
  const ledgerAvailable = career?.discoveredGate && featureFlags?.enabled('story-choices') === true;
  const storyWall = career?.discoveredGate && featureFlags?.enabled('warlord-cards');
  const nav = `<nav class="yard-home-nav" aria-label="Wasteland home">${button('CAREER', 'yard-career')}${button('TERRITORY MAP', 'yard-territory')}${button('ARMORY', 'yard-armory')}${button('CREW', 'yard-crew')}${(storyWall || ledgerAvailable) ? button('STORY WALL','yard-cards') : ''}${arenaMarkup ? button('SCRAPDOME', 'yard-scrapdome') : ''}${featureFlags?.enabled('the-dig')===true?button('THE DIG','yard-the-dig'):''}${featureFlags?.enabled('wasteland-town')===true?button('THE TOWN','yard-the-town'):''}${featureFlags?.enabled('far-side-open')===true?button('THE FAR SIDE','yard-far-side'):''}${featureFlags?.enabled('titan-bowl')===true?'<button type="button" data-action="show-night-open" data-from="yard">SHOW NIGHT</button>':''}</nav>`;
  const intro = '<p>Win Mad Max Duel events to earn scrap and build territory hold. The yard is your place to prepare for the next fight.</p>';
  const claimed = Object.values(career?.territories || {}).filter(territory => territory.claimed).length;
  const canFight = !!arenaMarkup && warlordsAvailable;
  // With the Water Road on, the next step is its open chapter and that chapter's one button.
  const ledger = ledgerAvailable ? savedLedger(profile) : null;
  const current = ledgerAvailable ? chapterForNight(ledger, featureFlags) : null;
  const chapter = current && !current.finished ? current.chapter : null;
  const exiled = tinTownGateShut(savedOpenRecord(profile), featureFlags);
  const blocked = row => exiled && tinTownChapterUsesGate(row.id);
  const chapterButton = row => blocked(row)
    ? '<p>' + escapeHTML(chapterTitle(row)) + '. ' + EXILE_REFUSAL + '</p>' : button(chapterTitle(row), row.id);
  const story = ledgerAvailable ? chapter ? {
    text: blocked(chapter) ? EXILE_REFUSAL : chapter.nextUp, button: blocked(chapter) ? '' : chapterButton(chapter),
  } : {
    text: 'Read the mission board and see what people remember before you go out again.',
    button: button('Read the mission board', 'yard-cards'),
  } : canFight ? emberNextUp(ember) ?? waterNextUp(water) : null;
  const fightCopy = story ? story.text : canFight ? yardNextStep(profile, {featureFlags}) : 'Warlord fights are coming later.';
  const storyButton = exiled && !ledgerAvailable ? button('Return to the camp outside Tin Town', 'story-open-roam') : story?.button ?? '';
  const careerContent = `<div class="yard-home-intro"><h3>YOUR WASTELAND CAREER</h3><p>Notoriety rank ${career?.rank || 1} · ${Math.floor(career?.xp || 0).toLocaleString()} XP · ${claimed} territories claimed</p>${intro}<p>Win four events in a territory to fill its hold. ${fightCopy}</p>${storyButton}</div>`;
  let content;
  if (panel === 'scrapdome' && arenaMarkup) content = arenaMarkup;
  else if (panel === 'territory') content = territoryPanel(profile,
    canFight ? {featureFlags} : {builtWarlordIds: [], featureFlags});
  else if (panel === 'cards' && (storyWall || ledgerAvailable)) {
    content = (ledgerAvailable && featureFlags?.enabled('mission-board') === true ? missionBoardMarkup(profile, featureFlags, escapeHTML, promptOptions) : ledgerAvailable ? '<article class="yard-home-intro"><h3>Five Cold Nights</h3>' +
      CHAPTERS.filter(row => chapterOffered(row, ledger, featureFlags)).map(chapterButton).join('') +
      button('Go out into the Scablands', 'story-open-roam') +
      (featureFlags?.enabled('home-ground') === true && savedOpenRecord(profile)?.home && !apprenticeAway(savedOpenRecord(profile).home) ?
        button("Go out in Tin Town's flatbed", 'story-open-flatbed') : '') +
      (featureFlags?.enabled('home-ground') === true && canRunTimber(savedOpenRecord(profile)?.home) ?
        button('Take the flatbed down the Timber Road', 'story-open-timber') : '') +
      (featureFlags?.enabled('home-ground') === true && canBorrowDrill(savedOpenRecord(profile)?.home) ?
        button("Go out in Tin Town's drill rig", 'story-open-drill') : '') +
      (featureFlags?.enabled('home-ground') === true && canBorrowDigger(savedOpenRecord(profile)?.home) ?
        button("Go out in Tin Town's digger", 'story-open-digger') : '') +
      button('What people remember', 'yard-ledger') + '</article>' : '') +
      (ledgerAvailable && featureFlags?.enabled('story-night-5') === true ? nightsFound(profile, ledger, exiled) : '') +
      emberWallMarkup(ember) + waterWallMarkup(water) + (storyWall ? cardWallScreen(profile,escapeHTML) : '');
  } else if (panel === 'ledger' && ledgerAvailable) {
    const ledger = savedLedger(profile), page = night2Page(ledger);
    if (page) page.memories.push(...day3LedgerMemories(ledger));
    content = ledgerPageMarkup(page, escapeHTML) + button('Back to Story Wall', 'yard-cards');
  }
  else if (panel === 'crew') content = crewPanel(profile, escapeHTML,{gearEnabled:featureFlags?.enabled('crew-gear')===true,warlordCardsEnabled:featureFlags?.enabled('warlord-cards')===true && featureFlags?.enabled('crew-gear')===true});
  else if (panel === 'armory') content = armoryMarkup;
  else if (panel === 'career') content = careerContent;
  else {
    const homeCopy = ledgerAvailable ? fightCopy : canFight ? `The Scrapdome is open. ${fightCopy}` :
      arenaMarkup ? 'The Scrapdome is open. Warlord fights are coming later.' : 'Warlord fights and the arena are coming later.';
    const gear = featureFlags?.enabled('gear-find') === true;
    const dig = featureFlags?.enabled('the-dig') === true;
    content = `<div class="yard-home-intro">${intro}<p>${homeCopy}</p>${storyButton}</div>${gear || dig ? yardThingsToTry(profile, escapeHTML, {gear, dig, town:featureFlags?.enabled('wasteland-town') === true}) : ''}`;
  }
  return `<section class="yard-home-panel" role="dialog" aria-modal="true" aria-labelledby="yard-home-title" data-yard-panel="${panel}">${header}${nav}<div class="yard-home-content">${content}</div><p class="yard-home-message" role="status">${escapeHTML(message)}</p><footer>${panel === 'home' ? '' : button('BACK TO YARD', 'yard-home')}${button('RETURN TO MAIN MENU', 'yard-menu')}</footer></section>`;
}
