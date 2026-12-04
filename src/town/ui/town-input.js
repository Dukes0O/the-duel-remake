import {createMenuNavigation, registerMenuScope} from '../../menu-navigation.js';
import {buildingById} from '../content/registry.js';

export function bindTownInput(root,{command=()=>{},viewAction=()=>{},onMessage=()=>{},onPlacementChange=()=>{}}={}) {
  if(!root?.addEventListener) throw new TypeError('Choose a place for town controls first.');
  let selectedBuilding=null,selectedHomeTool=null,rotation=0,dragStart=null;
  const message=text=>{onMessage(text);const node=root.querySelector('[role="status"]');if(node)node.textContent=text;};
  const click=event=>{
    const target=event.target.closest?.('[data-town-tab],[data-town-build],[data-town-home-tool],[data-town-speed],[data-town-overlay],[data-town-action]');if(!target)return;
    if(target.dataset.townHomeTool){selectedBuilding=null;selectedHomeTool=target.dataset.townHomeTool;onPlacementChange(true);viewAction({type:'selectHomeTool',tool:selectedHomeTool});return;}
    if(target.dataset.townBuild){selectedBuilding=target.dataset.townBuild;selectedHomeTool=null;onPlacementChange(Boolean(selectedBuilding));viewAction({type:'selectBuilding',buildingId:selectedBuilding,rotation});return;}
    if(target.dataset.townTab){viewAction({type:'showBuildTab',tab:target.dataset.townTab});return;}
    if(target.dataset.townSpeed!==undefined){command({type:'setSpeed',speed:Number(target.dataset.townSpeed)});return;}
    if(target.dataset.townOverlay){viewAction({type:'setOverlay',overlay:target.dataset.townOverlay});return;}
    viewAction({type:target.dataset.townAction});
  };
  const down=event=>{if((!selectedBuilding&&!selectedHomeTool)||!event.target.closest?.('.town-map'))return;dragStart=event.target.closest('[data-cell-x][data-cell-z]');};
  const up=event=>{
    if((!selectedBuilding&&!selectedHomeTool)||!event.target.closest?.('.town-map'))return;
    const cell=event.target.closest('[data-cell-x][data-cell-z]')||dragStart;
    if(!cell)return;
    const x=Number(cell.dataset.cellX),z=Number(cell.dataset.cellZ);
    if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z)){message('Choose a map cell first.');return;}
    if(selectedHomeTool){command({type:selectedHomeTool==='paint'?'paintHomeGround':'clearHomeGround',cells:[{x,z}]});return;}
    const building=townPlacementBuilding({buildingId:selectedBuilding,rotation});
    command({type:'placeBuilding',buildingId:selectedBuilding,building,x,z});dragStart=null;
  };
  const cancel=()=>{selectedBuilding=null;selectedHomeTool=null;dragStart=null;rotation=0;onPlacementChange(false);viewAction({type:'cancelPlacement'});};
  const contextmenu=event=>{if(selectedBuilding||selectedHomeTool){event.preventDefault();cancel();}};
  const rotate=()=>{
    if (!selectedBuilding) return false;
    rotation=(rotation+90)%360;
    viewAction({type:'rotatePlacement',rotation});
    return true;
  };
  const keydown=event=>{
    if(event.key==='Escape'){cancel();return;}
    if(event.key.toLowerCase()==='r')rotate();
  };
  root.addEventListener('click',click);root.addEventListener('pointerdown',down);root.addEventListener('pointerup',up);root.addEventListener('contextmenu',contextmenu);root.addEventListener('keydown',keydown);
  return {getPlacement:()=>({buildingId:selectedBuilding,homeTool:selectedHomeTool,rotation}),cancel,rotate,dispose(){root.removeEventListener('click',click);root.removeEventListener('pointerdown',down);root.removeEventListener('pointerup',up);root.removeEventListener('contextmenu',contextmenu);root.removeEventListener('keydown',keydown);}};
}

export const TOWN_POINTER_DIRECTIONS = Object.freeze({
  'menu-left': [-1, 0], 'menu-right': [1, 0], 'menu-up': [0, -1], 'menu-down': [0, 1],
});

export function townPlacementBuilding({buildingId, rotation}) {
  const row = buildingById.get(buildingId);
  return row && rotation % 180 === 90 ? {...row, width: row.depth, depth: row.width} : row;
}

function roadLine(start, end) {
  const cells = [], dx = Math.abs(end.x - start.x), dz = -Math.abs(end.z - start.z);
  const sx = start.x < end.x ? 1 : -1, sz = start.z < end.z ? 1 : -1;
  let error = dx + dz, {x, z} = start;
  for (;;) {
    cells.push({x, z});
    if (x === end.x && z === end.z) return cells;
    const twice = 2 * error;
    if (twice >= dz) { error += dz; x += sx; }
    if (twice <= dx) { error += dx; z += sz; }
  }
}

// Both pointer paths use the same footprint, rasterized road and rectangular home tool.
export function bindTownCanvas(canvas, {tools, command, pick, bounds, preview, pan, inspect, cursor}) {
  const events = new AbortController(), options = {signal: events.signal};
  let mouseStart = null, rightDrag = null, steppedStart = null, position = null;
  const hasTool = () => {
    const {buildingId, homeTool} = tools.getPlacement();
    return !!(buildingId || homeTool);
  };
  const dragTool = ({buildingId, homeTool}) => !!(homeTool || buildingId?.startsWith('road-'));

  function place(start, end) {
    const placement = tools.getPlacement(), building = townPlacementBuilding(placement);
    preview(null);
    if (placement.homeTool) {
      const cells = [];
      for (let x = Math.min(start.x, end.x); x <= Math.max(start.x, end.x); x++)
        for (let z = Math.min(start.z, end.z); z <= Math.max(start.z, end.z); z++) cells.push({x, z});
      command({type: placement.homeTool === 'paint' ? 'paintHomeGround' : 'clearHomeGround', cells});
    } else if (building) {
      const cells = dragTool(placement) ? roadLine(start, end) : [start];
      for (const cell of cells) command({type: 'placeBuilding', buildingId: building.id, building, x: cell.x, z: cell.z});
    }
  }

  function positionInMap(dx = 0, dy = 0) {
    const rect = bounds();
    if (!rect?.width || !rect.height) return null;
    const step = 24;
    const x = Math.max(0, Math.min(rect.width, (position?.x ?? .5) * rect.width + dx * step));
    const y = Math.max(0, Math.min(rect.height, (position?.y ?? .5) * rect.height + dy * step));
    const insetX = Math.min(5, rect.width / 2), insetY = Math.min(5, rect.height / 2);
    position = {
      x: Math.max(insetX, Math.min(rect.width - insetX, x)) / rect.width,
      y: Math.max(insetY, Math.min(rect.height - insetY, y)) / rect.height,
    };
    if ((dx && (x === 0 || x === rect.width)) || (dy && (y === 0 || y === rect.height)))
      pan({right: x === 0 || x === rect.width ? dx * 2 : 0, forward: y === 0 || y === rect.height ? dy * 2 : 0});
    return {x: rect.left + position.x * rect.width, y: rect.top + position.y * rect.height};
  }

  function showCursor(dx, dy) {
    const point = positionInMap(dx, dy);
    cursor.style.display = point ? '' : 'none';
    if (!point) return;
    cursor.style.left = point.x + 'px';
    cursor.style.top = point.y + 'px';
    cursor.textContent = steppedStart ? 'Choose the end point' : '';
    if (hasTool()) preview(pick(point.x, point.y));
  }

  function reset() {
    mouseStart = steppedStart = null;
    preview(null);
    cursor.textContent = '';
  }

  const refresh = () => {
    if (canvas.ownerDocument.activeElement === canvas) showCursor();
  };

  canvas.addEventListener('focus', refresh, options);
  canvas.addEventListener('blur', () => { cursor.style.display = 'none'; }, options);
  canvas.addEventListener('pointerdown', event => {
    if (event.button === 2) {
      rightDrag = {x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false};
      canvas.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    } else if (event.button === 0) {
      reset();
      if (!hasTool()) return;
      mouseStart = pick(event.clientX, event.clientY);
      if (mouseStart) canvas.setPointerCapture?.(event.pointerId);
    }
  }, options);
  canvas.addEventListener('pointermove', event => {
    cursor.style.display = 'none';
    if (rightDrag) {
      const {clientX, clientY} = event, rect = canvas.getBoundingClientRect();
      if (Math.hypot(clientX - rightDrag.startX, clientY - rightDrag.startY) > 3) rightDrag.moved = true;
      if (rightDrag.moved && rect.width && rect.height)
        pan({right: -(clientX - rightDrag.x) / rect.width * 60, forward: (clientY - rightDrag.y) / rect.height * 60});
      Object.assign(rightDrag, {x: clientX, y: clientY});
    } else if (hasTool()) preview(pick(event.clientX, event.clientY));
  }, options);
  canvas.addEventListener('pointerup', event => {
    if (event.button === 2 && rightDrag) {
      if (!rightDrag.moved && hasTool()) tools.cancel();
      rightDrag = null;
    } else if (event.button === 0 && mouseStart) {
      const start = mouseStart;
      mouseStart = null;
      place(start, pick(event.clientX, event.clientY) ?? start);
    }
  }, options);
  canvas.addEventListener('pointercancel', () => { mouseStart = rightDrag = null; }, options);
  canvas.addEventListener('contextmenu', event => event.preventDefault(), options);
  canvas.addEventListener('click', event => { if (!hasTool()) inspect(event.clientX, event.clientY, false); }, options);

  return {
    action(action) {
      const direction = TOWN_POINTER_DIRECTIONS[action];
      if (direction) { showCursor(...direction); return true; }
      if (action !== 'menu-confirm') return false;
      const point = positionInMap();
      if (!point) return true;
      if (!hasTool()) { inspect(point.x, point.y, true); return true; }
      const cell = pick(point.x, point.y);
      if (!cell) return true;
      if (!steppedStart && dragTool(tools.getPlacement())) steppedStart = cell;
      else {
        const start = steppedStart ?? cell;
        steppedStart = null;
        place(start, cell);
      }
      showCursor();
      return true;
    },
    back() {
      if (!steppedStart) return false;
      reset();
      refresh();
      return true;
    },
    reset, refresh,
    dispose() { events.abort(); },
  };
}

const controls = 'button, input, select, summary';
// The menu's own markers (data-menu-focus, data-menu-editing) are left out: a freshly painted control never has them.
function focusKey(element) {
  const {menuFocus, menuEditing, ...data} = element.dataset;
  return JSON.stringify([element.localName, element.name, data, element.parentElement?.dataset]);
}

// The running town repaints frequently. Keep focus and scroll on the same control or panel.
export function repaintTownControls(root, paint) {
  const active = root.ownerDocument.activeElement;
  const key = root.contains(active) ? focusKey(active) : null;
  const panels = '.town-build-panel, .town-reports, .town-ledger, .town-workshop, .town-mission-card';
  const offsets = [...root.querySelectorAll(panels)].map(panel => panel.scrollTop);
  paint();
  [...root.querySelectorAll(panels)].forEach((panel, i) => { if (offsets[i]) panel.scrollTop = offsets[i]; });
  if (key && !root.contains(active)) [...root.querySelectorAll(controls)].find(element =>
    focusKey(element) === key && !element.disabled)?.focus({preventScroll: true});
}

// A town lives beside the game root. Its active panel borrows the same navigator as the yard.
export function bindTownMenu(host, app, getScope, handle) {
  const events = new AbortController();
  const registered = new WeakSet();
  const scope = () => {
    const panel = getScope();
    if (panel && !registered.has(panel.root)) {
      registerMenuScope(panel.root, {handle});
      registered.add(panel.root);
    }
    return panel;
  };
  // The fallback navigator also needs the registered scope before it handles a key.
  const navigation = app?.menuNavigation ?? createMenuNavigation(host, scope, {signal: events.signal});
  if (app) app.townMenuScope = scope;
  return {
    sync() { navigation.sync(); },
    dispose() {
      events.abort();
      if (app?.townMenuScope === scope) {
        delete app.townMenuScope;
        app.menuNavigation?.sync();
      }
    },
  };
}
