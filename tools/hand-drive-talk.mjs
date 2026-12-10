// What the hand-drive tool reads off the page to answer a story talk (HAND-DRIVE-TALKS). Words from the page, never the
// game's own state: the talk's speaker, its line, the numbered choices, and whether the pause screen is up. Kept apart from
// tools/hand-drive.mjs so tools/test-hand-drive.mjs can run it against a stand-in page.

// Runs inside the page, so it uses nothing outside itself. `doc` is the page's document.
export function readScreen(doc) {
  const shown = element => !!element && element.getClientRects().length > 0;
  const text = element => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  // The pause screen's buttons take Enter and Space: START AGAIN started a job again on 9 December 2026.
  if ([...doc.querySelectorAll('.pause-help')].some(shown))
    return {screen: 'pause', note: 'The pause screen is up. Its buttons take Enter and Space.'};
  const talk = doc.querySelector('.story-talk:not([hidden])');
  if (!talk || !shown(talk)) return {screen: 'game', note: 'No talk is on screen.'};
  // A line that is not drawn is not on screen: the speech box keeps the last words said, and the choices follow it.
  const drawn = element => (shown(element) ? text(element) : '');
  const speaker = drawn(doc.querySelector('.story-speaker')), speech = drawn(doc.querySelector('.story-speech'));
  const choices = [...talk.querySelectorAll('.story-options button')].filter(shown).map(button => {
    const words = text(button), match = /^(\d+)\s*(.*)$/.exec(words);
    return {key: match ? Number(match[1]) : null, text: match ? match[2] : words};
  });
  return {screen: 'talk', speaker, line: speaker && speech.startsWith(speaker) ? speech.slice(speaker.length).trim() : speech, choices};
}

export const readScreenSource = `(${readScreen.toString()})(document)`;

// The key a talk's choice N answers to: the digits, and 0 for the tenth.
export const choiceCode = number => {
  if (!Number.isInteger(number) || number < 1 || number > 10) throw Error('A choice is a number from 1 to 10, not ' + number);
  return 'Digit' + (number % 10);
};

// Keys that press the pause screen's buttons or a talk's: refused while the pause screen is up with the game going on.
export const talkKey = code => /^(Enter|Space|Digit\d)$/.test(code);
