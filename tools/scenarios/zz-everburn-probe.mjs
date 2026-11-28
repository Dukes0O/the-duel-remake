// TEMPORARY probe (Claude, 28 November night cure): runs the everburn scenario and reports which material was disposed while a
// compileAsync poll still held it. To be deleted with the cure.
import {run as base} from './everburn.mjs';

const HOOK = `(() => {
  const install = () => {
    const render = window.__render;
    if (!render?.renderer || render.renderer.__probed) return;
    const renderer = render.renderer;
    renderer.__probed = true;
    const pending = new Set();
    const compile = renderer.compile.bind(renderer);
    renderer.compile = (...args) => {
      const set = compile(...args);
      const mine = new Set(set);
      pending.add(mine);
      const stack = new Error().stack.split(String.fromCharCode(10)).slice(2, 7).join(' | ');
      mine.__stack = stack;
      const watch = () => { for (const item of [...mine]) if (renderer.properties?.get?.(item)?.currentProgram?.isReady?.()) mine.delete(item); if (!mine.size) pending.delete(mine); else setTimeout(watch, 50); };
      setTimeout(watch, 50);
      return set;
    };
    let proto = null;
    render.scene.traverse(node => { if (!proto && node.material && !Array.isArray(node.material)) proto = node.material; });
    while (proto && !Object.prototype.hasOwnProperty.call(proto, 'dispose')) proto = Object.getPrototypeOf(proto);
    const dispose = proto.dispose;
    proto.dispose = function () {
      for (const set of pending) if (set.has(this)) {
        const text = 'PROBE disposed while compiling: ' + this.type + ' name=' + this.name + ' compileFrom=' + set.__stack + ' disposeFrom=' + new Error().stack.split(String.fromCharCode(10)).slice(2, 9).join(' | ');
        setTimeout(() => { throw new Error(text); });
        break;
      }
      return dispose.call(this);
    };
  };
  setInterval(install, 20);
})();`;

export async function run(context) {
  await context.command('Page.addScriptToEvaluateOnNewDocument', {source: HOOK});
  return base(context);
}
