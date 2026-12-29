// Run with npm run map:import and JDK 17. Only the first run needs a connection.
// Keep the original Processing archive and runtime in the ignored cache.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const cache = join(root, '.verify/processing');
const destination = join(root, 'public/assets/yoyle');
const revision = 'b1e9a8f714c23cb143880a430543bf627146731e';
const recordsHash = '73ec5a21a9c989a492315d028dbc018ebb9156a263a628340a7f9c4905eb8cde';

mkdirSync(cache, { recursive: true });
const { javac, java, jar } = findJava();
const [archive, core] = await Promise.all([
  loadInput('yoyleCityWords.zip', 'https://codeload.github.com/carykh/yoyleCityWords/zip/' + revision,
    '896b3fbd406a354d174d3fbbfce2dfb7df29828ae5f190b040bcfef8ebef23d7'),
  loadInput('core.jar', 'https://repo.maven.apache.org/maven2/org/processing/core/2.2.1/core-2.2.1.jar',
    '431cfabf69bcb19f8c9999fdfd5aa19d8cd18ac21e04f44b148efa2194064bc7'),
]);

// Isolate each run so parallel builds never load stale class files or a partial map.
const cwd = mkdtempSync(join(cache, 'build-'));
try {
  const folder = 'yoyleCityWords-' + revision;
  const data = join(cwd, folder, 'data');
  writeFileSync(join(cwd, 'source.zip'), archive);
  execFileSync(jar, ['xf', 'source.zip', folder + '/yoyleCityWords.pde', folder + '/data/'], { cwd });
  const sketch = readFileSync(join(cwd, folder, 'yoyleCityWords.pde'), 'utf8');
  writeFileSync(join(cwd, 'Yoyle.java'), javaSource(sketch));
  writeFileSync(join(cwd, 'bb.png'), readFileSync(join(data, 'bb.png')));
  writeFileSync(join(cwd, 'core.jar'), core);
  console.log('Generating Yoyle City from the original Processing sketch by carykh…');
  execFileSync(javac, ['-cp', 'core.jar', 'Yoyle.java'], { cwd, stdio: 'inherit' });
  execFileSync(java, ['-Djava.awt.headless=false', '-Xmx1g', '-cp', '.' + delimiter + 'core.jar', 'Yoyle'],
    { cwd, stdio: 'inherit' });

  const output = join(cwd, 'city.bin');
  const city = readFileSync(output);
  const header = Buffer.from([89, 67, 48, 50, 153, 152, 161, 155]); // YC02, tower and stadium cells
  const records = city.subarray(header.length);
  if (!city.subarray(0, header.length).equals(header) || sha256(records) !== recordsHash) {
    throw new Error('Unexpected Yoyle City map data. Try running npm run map:import with JDK 17.');
  }
  const textures = loadTextures(data);
  writeFileSync(join(cwd, 'textures.json'), JSON.stringify(textures));
  mkdirSync(destination, { recursive: true });
  renameSync(output, join(destination, 'city.bin'));
  renameSync(join(cwd, 'textures.json'), join(destination, 'textures.json'));
  console.log('Imported ' + records.length / 30 + ' records and ' + Object.keys(textures).length + ' textures.');
} finally {
  rmSync(cwd, { recursive: true, force: true });
}

function sha256(data) {
  return createHash('sha256').update(data).digest('hex');
}

function loadTextures(data) {
  const files = ['window.png', 'flag.png', 'roadNew.png', 'roadNew2.png', 'roadNew3.png', 'roadNew4.png'];
  // Each sign combines two independently selected word fragments.
  for (const half of ['begin', 'end']) {
    for (let size = 1; size <= 3; size++) {
      for (let variant = 1; variant <= 40; variant++) {
        files.push(half + size + 'v' + String(variant).padStart(4, '0') + '.png');
      }
    }
  }
  const textures = {};
  for (const name of files) {
    const png = readFileSync(join(data, name));
    // Keep the original pixel data, palette and transparency. Discard metadata.
    const chunks = [png.subarray(0, 8)];
    for (let offset = 8; offset < png.length;) {
      const type = png.toString('ascii', offset + 4, offset + 8);
      const next = offset + 12 + png.readUInt32BE(offset);
      if (['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'].includes(type)) chunks.push(png.subarray(offset, next));
      offset = next;
    }
    textures[name] = 'data:image/png;base64,' + Buffer.concat(chunks).toString('base64');
  }
  return textures;
}

async function loadInput(name, url, checksum) {
  const path = join(cache, name);
  if (existsSync(path)) {
    const cached = readFileSync(path);
    if (sha256(cached) === checksum) return cached;
  }
  console.log('Fetching ' + url);
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error('Failed to download ' + name + ' (HTTP ' + response.status + ').');
  const input = Buffer.from(await response.arrayBuffer());
  if (sha256(input) !== checksum) throw new Error('SHA-256 mismatch for ' + name + '.');
  writeFileSync(path, input);
  return input;
}

function findJava() {
  const local = join(cache, 'jdk/usr/lib/jvm');
  const dirs = [];
  if (process.env.JAVA_HOME) dirs.push(join(process.env.JAVA_HOME, 'bin'));
  dirs.push(''); // Also check the shell's PATH.
  if (existsSync(local)) {
    for (const dir of readdirSync(local)) dirs.push(join(local, dir, 'bin'));
  }
  for (const dir of dirs) {
    const java = join(dir, 'java');
    const javac = join(dir, 'javac');
    const jar = join(dir, 'jar');
    if ([javac, java, jar].every(tool => spawnSync(tool, ['--version']).status === 0)) {
      return { java, javac, jar };
    }
  }
  throw new Error('Install JDK 17 and set JAVA_HOME or add java, javac and jar to PATH, then run npm run map:import.');
}

// Extract only the seeded map generation from the pinned .pde. Use the same
// Processing runtime for noise, random numbers and pixel colors. The drawing
// loop, UI and empty placeholder buildings are unnecessary for the export.
function javaSource(source) {
  const pde = source.replaceAll('\r', '').split('\n');
  const lines = (first, last) => pde.slice(first - 1, last).join('\n');
  const code = [
    lines(7, 79), lines(81, 81), // Globals
    'void generate() {',
    lines(179, 181), lines(224, 349), // Seed, terrain, blocks and landmarks
    '}',
    lines(832, 850), lines(865, 867), lines(1172, 1175), // Color helpers and dry()
    lines(2206, 2245), lines(2313, 2740), // Building and leaf types, lot generation
  ].join('\n')
    .replaceAll('setBlankBuilding(x,y,z);', '')
    // Translate Processing color types, casts and float literals to Java.
    .replaceAll('color c =', 'int c =')
    .replace(/\b(int|float)\(/g, '($1)(')
    .replace(/\bcolor\[\]/g, 'int[]')
    .replace(/(\b\d+\.\d+)\b/g, '$1f');

  return `import processing.core.*;
import java.io.*;
import javax.imageio.ImageIO;

public class Yoyle extends PApplet {
${code}

  public static void main(String[] args) {
    try {
      Yoyle y = new Yoyle();
      y.g = new PGraphics();
      y.g.colorMode(RGB, 255);
      y.bb = new PImage(160, 110, ARGB);
      ImageIO.read(new File("bb.png")).getRGB(0, 0, 160, 110, y.bb.pixels, 0, 160);
      y.generate();
      y.dump();
      System.exit(0);
    } catch (IOException e) {
      throw new RuntimeException(e);
    }
  }

  void dump() throws IOException {
    try (DataOutputStream out = new DataOutputStream(new BufferedOutputStream(new FileOutputStream("city.bin")))) {
      out.writeBytes("YC02");
      out.writeByte(YNX);
      out.writeByte(YNY);
      out.writeByte(YSX);
      out.writeByte(YSY);
      for (int y = 0; y < 299; y++) {
        for (int x = 0; x < 299; x++) {
          if (city[y][x] < 0 || !dry(x,y)) continue;
          for (Building b : city2[y][x]) {
            if (b == null || b.t == 0) continue;
            // Each record is 30 bytes, with big-endian shorts.
            out.writeByte(x);
            out.writeByte(y);
            out.writeByte(b.t);
            out.writeByte(b.roof);
            out.writeShort(round(b.x * 65535));
            out.writeShort(round(b.y * 65535));
            out.writeShort(round(b.w * 65535));
            out.writeShort(round(b.l * 65535));
            out.writeShort(round(b.h * 16384));
            for (int c : b.c) out.writeByte(c);
            out.writeShort(b.name);
            out.writeByte(b.wz);
            out.writeByte(b.wx); // Signed: type 8 uses -1 for an unconnected pole.
            out.writeByte(b.wy);
            // Type 5 stores rotation in radians. Encode it as a fraction of a turn.
            out.writeByte(round((b.t == 5 ? b.wm / TWO_PI : b.wm) * 255));
            out.writeByte(b.wb);
            for (int c : b.c2) out.writeByte(c);
            for (int c : b.c3) out.writeByte(c);
          }
        }
      }
    }
  }
}
`;
}
