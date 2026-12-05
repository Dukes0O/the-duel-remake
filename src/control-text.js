import {inputActions} from './input-contexts.js';

const controlToken = /\[\[control:([\w-]+)\.([\w:-]+)(?:@([\w]+))?(!)?\]\]/g;

// Keep an instruction tied to its action until the screen knows the input set.
// keyCode selects one of the keyboard alternatives when the old copy named it.
export function controlKey(context, action, keyCode = '', upper = false) {
  return `[[control:${context}.${action}${keyCode ? '@' + keyCode : ''}${upper ? '!' : ''}]]`;
}

export function keyboardControlName(context, action, keyCode) {
  const table = context === 'play' ? ['foot', 'use'] : [context, action];
  const [mode, name] = table;
  const keys = inputActions(mode, true)?.[name]?.keyboard ?? [];
  const code = keyCode || keys[0];
  return code?.replace(/^(?:Key|Digit)/, '').replace(/^(Shift)(?:Left|Right)$/, '$1') ?? '';
}

export function formatControlText(text, resolve = (_, __, keyboard) => keyboard) {
  if (typeof text !== 'string' || !text.includes('[[control:')) return text;
  return text.replace(controlToken, (_, context, action, keyCode, upper, offset) => {
    const keyboard = keyboardControlName(context, action, keyCode);
    const label = resolve(context, action, keyboard, keyCode);
    if (upper) return label.toUpperCase();
    const startsSentence = /(?:^|[.!?][”’"]?|^[\p{L} ()-]+:)\s*[“‘"(]?$/u.test(text.slice(0, offset));
    return startsSentence ? label.charAt(0).toUpperCase() + label.slice(1) : label;
  });
}

export function unassignedControlText(task) {
  return `No control is set for “${task}” on this device yet. Set one in Controls.`;
}

export function captionControlText(text) {
  const keyboard = formatControlText(text);
  return keyboard === text ? {text} : {text: keyboard, controlText: text};
}

// Keep the authored keyboard caption as the public record. The live view
// can read the control instructions without changing exports or save data.
export function controlCaption(who, where, authored) {
  const {text, controlText} = captionControlText(authored);
  const record = {who, where, text, captionOnly: true};
  if (controlText) Object.defineProperty(record, 'controlText', {value: controlText});
  return Object.freeze(record);
}

// A missing control replaces only the instruction that depends on it.
const missingControl = /\[\[missing:([^\]]+)\]\]/g;
export function missingControlName(task) {
  return `[[missing:${task}]]`;
}

export function finishControlInstructions(text) {
  if (!text.includes('[[missing:')) return text;
  return text.replace(/[^.!?]+[.!?]?/g, sentence => {
    const tasks = [...new Set([...sentence.matchAll(missingControl)].map(([, task]) => task))];
    return tasks.length ? ' ' + tasks.map(unassignedControlText).join(' ') : sentence;
  }).trim();
}
