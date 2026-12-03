import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const donors = [
  {family: 'classics', exporter: 'classic', car: 'falcone_f42', sha256: '1914ddaf130c19d48b1044500d080424623fbd6a3200be96c7f7b6332ddd8c4c'},
  {family: 'unlocks', exporter: 'unlock', car: 'banshee_muscle', sha256: '48d73686e101486514a4b4283d628d9a566a1df4afd04e12c1c356e1acff6f07'},
];

function verifiedDonor(root, {family, exporter, car, sha256}) {
  const name = `${car}.glb`;
  const directory = join(root, 'art-build/vehicle-exports', family);
  const target = join(directory, name);
  if (!existsSync(target)) {
    // Publish just the missing donor. Preserve any existing exports in this family.
    mkdirSync(directory, {recursive: true});
    const output = mkdtempSync(join(directory, '.donor-'));
    try {
      execFileSync(process.execPath, [join(root, `tools/export-${exporter}-vehicles.mjs`), '--out', output],
        {cwd: root, timeout: 120000});
      const generated = join(output, name);
      assert.equal(hash(readFileSync(generated)), sha256, `${car} regenerated donor bytes`);
      try {
        linkSync(generated, target);
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
    } finally {
      rmSync(output, {recursive: true, force: true});
    }
  }
  assert.equal(hash(readFileSync(target)), sha256, `${car} reviewed donor bytes`);
  return target;
}

export function verifiedRustwallDonors(root) {
  return donors.map(donor => verifiedDonor(root, donor));
}
