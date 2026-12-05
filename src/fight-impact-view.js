import * as THREE from 'three';

// Draw the actual struck body in its current pose, including the loaded crew skin.
// Borrow only its geometry and skeleton for this one flat-colour pass.
export function createFightImpactView(host, renderer) {
  const flat = new THREE.Scene(), matrix = new THREE.Matrix4(), world = new THREE.Matrix4();
  const orange = new THREE.MeshBasicMaterial({color: 0xff862e, fog: false, toneMapped: false});
  const white = new THREE.MeshBasicMaterial({color: 0xffedcc, fog: false, toneMapped: false});
  const target = new THREE.Vector3(), aim = new THREE.Vector3();
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? {matches: false};
  let sheet, normal, held;
  function canvas() {
    const el = document.createElement('canvas');
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  function copy(el) {
    const source = renderer.domElement;
    el.width = source.width; el.height = source.height;
    const ctx = el.getContext('2d'); ctx.drawImage(source, 0, 0);
    return ctx;
  }
  function collect(scene, id, pale) {
    scene.traverseVisible(node => {
      // An instanced pool knows the exact range of matrices for this actor.
      const slots = node.userData.fightSlots;
      if (slots) {
        const slot = slots.ids.indexOf(id);
        if (slot < 0) return;
        for (let i = 0; i < slots.parts; i++) {
          node.getMatrixAt(slot * slots.parts + i, matrix);
          world.multiplyMatrices(node.matrixWorld, matrix);
          const rim = node.name.endsWith('lights') || node.name.endsWith('joints') && i > 1;
          const model = new THREE.Mesh(node.geometry, pale || rim ? white : orange);
          model.matrixAutoUpdate = false; model.matrix.copy(world); flat.add(model);
        }
      } else if (id != null && node.userData.fightActor === id) {
        node.traverseVisible(part => {
          if (!part.isMesh) return;
          const copy = part.clone(false);
          copy.material = pale || /visor|face|eye/i.test(part.name) ? white : orange;
          copy.matrixAutoUpdate = false; copy.matrix.copy(part.matrixWorld); flat.add(copy);
        });
      }
    });
  }
  function draw(hit, scene, camera) {
    const pale = hit.kind === 'brand';
    sheet ??= canvas();
    if (hit.kind !== 'hurt') {
      collect(scene, hit.id, pale);
      flat.background = pale ? null : new THREE.Color(0x170f0c);
      let eye = camera;
      if (hit.kind === 'car' && flat.children.length) {
        // At bumper contact the hood eye can be inside a sleeve. Keep its viewing angle
        // and fit the whole struck silhouette into this one ink frame.
        const bounds = new THREE.Box3().setFromObject(flat);
        const centre = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
        eye = camera.clone();
        const distance = Math.max(1.45, size.y * .72 / Math.tan(eye.fov * Math.PI / 360));
        eye.position.copy(centre).addScaledVector(camera.getWorldDirection(aim), -distance);
        eye.lookAt(centre); eye.updateMatrixWorld();
      }
      const autoClear = renderer.autoClear;
      try {
        renderer.autoClear = !pale;
        renderer.clearDepth(); renderer.render(flat, eye);
      } finally { renderer.autoClear = autoClear; flat.clear(); }
    }
    const ctx = copy(sheet), w = sheet.width, h = sheet.height;
    if (hit.kind === 'hurt') {
      const shade = ctx.createRadialGradient(w * .5, h * .5, h * .22, w * .5, h * .5, w * .55);
      shade.addColorStop(0, 'transparent'); shade.addColorStop(.65, '#180e0a80'); shade.addColorStop(1, '#100907ee');
      ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
    } else if (hit.kind === 'down' && !['hand-flamer', 'bop-gun'].includes(hit.cause) || pale) {
      const point = target.set(hit.position.x, hit.position.y + 1.15, hit.position.z).project(camera);
      const x = (point.x + 1) * w / 2, y = (1 - point.y) * h / 2;
      // Taper the hot edge toward the end of the swing, across the contact point.
      ctx.fillStyle = pale ? '#ffe5bdcf' : '#fff2d4';
      ctx.save(); ctx.translate(x, y);
      if (pale) ctx.scale(.56, .68);
      ctx.beginPath(); ctx.moveTo(-w * .15, -h * .035);
      ctx.quadraticCurveTo(w * .08, h * .15, w * .30, h * .07);
      ctx.quadraticCurveTo(w * .09, h * .21, -w * .15, -h * .035); ctx.fill();
      ctx.restore();
    }
    normal.after(sheet);
    host.classList.toggle('fight-silhouette', hit.kind === 'down' || hit.kind === 'car');
  }
  return {
    before(stop, state) {
      if (!stop?.active(state)) {
        if (held) { normal?.remove(); sheet?.remove(); host.classList.remove('fight-silhouette'); held = null; }
        return false;
      }
      if (held !== stop.hit) {
        sheet?.remove(); host.classList.remove('fight-silhouette');
        return stop.hit.kind === 'wreck';
      }
      if (!stop.picture(state, motion.matches)) { sheet?.remove(); host.classList.remove('fight-silhouette'); }
      return true;
    },
    kick(hit, camera) {
      if (hit?.kind !== 'car' || motion.matches) return;
      const at = hit.position;
      target.set(at.x, at.y + 1, at.z);
      const bearing = target.sub(camera.position).normalize();
      camera.getWorldDirection(aim).lerp(bearing, .13).normalize();
      camera.position.addScaledVector(bearing, .12);
      camera.lookAt(aim.add(camera.position)); camera.updateMatrixWorld();
    },
    capture(stop, state, scene, camera) {
      if (!stop?.active(state)) return;
      held = stop.hit;
      normal ??= canvas(); copy(normal); host.append(normal);
      const hit = stop.picture(state, motion.matches);
      if (hit) draw(hit, scene, camera);
    },
    dispose() { host.classList.remove('fight-silhouette'); normal?.remove(); sheet?.remove(); orange.dispose(); white.dispose(); },
  };
}
