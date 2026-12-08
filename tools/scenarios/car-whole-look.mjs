// CAR-RECIPE: a car whole, at the views of its photographs and at the game's own menu and chase cameras
// (docs/ART_LINE.md, "A car, whole, before any detail"). It replaced EARN-CAR-2's mclaren-f1-look.
// Name the cars with CAR_WHOLE_CARS=mclaren_f1,falcone_f42 (the F1 alone by default). The pictures are
// <car>-<view>.png, with hyphens for the key's underscores. CAR_WHOLE_VIEWS=front,detail picks other views by name
// (the showroom's own close views among them). Pictures only: no player storage, no timing.
const VIEWS = [
  ['Photo side', 'photo-side'], ['Photo front', 'photo-front'], ['Photo rear', 'photo-rear'],
  ['Menu camera', 'menu'], ['Chase camera', 'chase'],
];
const CLOSE_VIEWS = [['Front three-quarter', 'front'], ['Rear three-quarter', 'rear'], ['Side silhouette', 'side'], ['Wheel and nose detail', 'detail']];

export async function run(context) {
  const cars = (process.env.CAR_WHOLE_CARS || 'mclaren_f1').split(',').map(car => car.trim()).filter(Boolean);
  if (!cars.every(car => /^[a-z0-9_]+$/.test(car))) throw Error('CAR_WHOLE_CARS holds car keys separated by commas.');
  const wanted = (process.env.CAR_WHOLE_VIEWS || '').split(',').map(view => view.trim()).filter(Boolean);
  const views = wanted.length ? [...VIEWS, ...CLOSE_VIEWS].filter(([, pose]) => wanted.includes(pose)) : VIEWS;
  if (views.length !== (wanted.length || VIEWS.length)) throw Error('CAR_WHOLE_VIEWS names an unknown view.');
  // Supply an actual empty icon before page load; retain all browser error checks.
  await context.command('Page.addScriptToEvaluateOnNewDocument', {source: `document.addEventListener('DOMContentLoaded',()=>{
    const icon=document.createElement('link');icon.rel='icon';icon.href='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E';document.head.append(icon);
  },{once:true});`});
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  for (const car of cars) {
    await context.navigate('/tools/vehicle-art-check.html?car=' + car);
    await context.waitFor(`document.readyState==='complete' &&
      document.querySelector('#stats')?.textContent.includes('draws') &&
      document.querySelector('[data-key=${JSON.stringify(car)}]')?.getAttribute('aria-pressed')==='true'`, car + ' showroom model ready', 45000);
    for (const [label, pose] of views) {
      await context.evaluate(`(() => {
        const button=[...document.querySelectorAll('#views button')].find(button=>button.textContent===${JSON.stringify(label)});
        if(!button)throw Error('Missing showroom view');button.click();
        document.querySelector('aside').style.visibility='hidden';document.querySelector('#stats').style.visibility='hidden';
      })()`);
      await context.waitFor(`document.querySelector('#stats').textContent.includes(${JSON.stringify(' · ' + pose + ' · ')})`, car + ' view ' + pose, 10000);
      await context.command('Runtime.evaluate', {expression: 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))', awaitPromise: true});
      await context.screenshot(car.replaceAll('_', '-') + '-' + pose);
    }
  }
}
