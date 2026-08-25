import { readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const assetsRoot = join(projectRoot, 'public', 'assets');
const removablePngChunks = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf']);
let changedFiles = 0;

for (const filePath of await walk(assetsRoot)) {
  const extension = extname(filePath).toLowerCase();
  if (extension !== '.mp3' && extension !== '.png') continue;

  const original = await readFile(filePath);
  const sanitized = extension === '.mp3' ? stripId3(original) : stripPngMetadata(original);
  if (sanitized.equals(original)) continue;

  await writeFile(filePath, sanitized);
  changedFiles += 1;
}

console.log(`Sanitized embedded metadata from ${changedFiles} asset files.`);

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(entryPath));
    else files.push(entryPath);
  }
  return files;
}

function stripId3(buffer) {
  let start = 0;
  let end = buffer.length;

  if (buffer.length >= 10 && buffer.subarray(0, 3).toString('ascii') === 'ID3') {
    const tagSize =
      ((buffer[6] & 0x7f) << 21) |
      ((buffer[7] & 0x7f) << 14) |
      ((buffer[8] & 0x7f) << 7) |
      (buffer[9] & 0x7f);
    const hasFooter = buffer[3] === 4 && Boolean(buffer[5] & 0x10);
    start = Math.min(buffer.length, 10 + tagSize + (hasFooter ? 10 : 0));
  }

  if (end - start >= 128 && buffer.subarray(end - 128, end - 125).toString('ascii') === 'TAG') {
    end -= 128;
  }

  return buffer.subarray(start, end);
}

function stripPngMetadata(buffer) {
  const signature = buffer.subarray(0, 8);
  if (signature.toString('hex') !== '89504e470d0a1a0a') return buffer;

  const chunks = [signature];
  let offset = 8;
  let changed = false;

  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const nextOffset = offset + 12 + length;
    if (nextOffset > buffer.length) return buffer;

    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    if (removablePngChunks.has(type)) changed = true;
    else chunks.push(buffer.subarray(offset, nextOffset));
    offset = nextOffset;
    if (type === 'IEND') break;
  }

  return changed ? Buffer.concat(chunks) : buffer;
}
