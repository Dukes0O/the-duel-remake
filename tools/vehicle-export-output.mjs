import {mkdir, mkdtemp, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

export async function vehicleExportDirectory(family) {
  const {values} = parseArgs({options: {out: {type: 'string'}}});
  const base = fileURLToPath(new URL('../art-build/vehicle-exports/', import.meta.url));
  const directory = values.out ? resolve(values.out) : join(base, family);
  await mkdir(directory, {recursive: true});
  return directory;
}

// Readers can use the last complete file while a recipe rebuilds its replacement.
export async function writeExport(path, contents) {
  const staging = await mkdtemp(join(dirname(path), '.export-'));
  try {
    const file = join(staging, 'output');
    await writeFile(file, contents);
    await rename(file, path);
  } finally {
    await rm(staging, {recursive: true, force: true});
  }
}
