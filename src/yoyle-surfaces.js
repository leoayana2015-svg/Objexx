import * as THREE from 'three';

export function art(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// The pinned sketch's original PNGs are packed together so the first visit
// doesn't issue hundreds of requests. Decode before putting them in a texture.
export async function loadYoyleImages() {
  const response = await fetch('/assets/yoyle/textures.json');
  if (!response.ok) throw new Error('Yoyle textures unavailable');
  const sources = await response.json();
  const images = {};
  await Promise.all(Object.entries(sources).map(async ([name, src]) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    images[name] = image;
  }));
  return images;
}

export function imageMap(image) {
  const map = new THREE.Texture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

// The PDE loads three widths of words per half, offsetting the frame by ten.
// Pack at native resolution with a gutter so mipmaps never pick up a neighbour.
function signAtlas(images) {
  return art(3200, 1600, ctx => {
    function tile(index, image) {
      ctx.drawImage(image, index % 10 * 320 + 10, Math.floor(index / 10) * 64 + 7);
    }
    for (let n = 0; n < 120; n++) {
      const group = Math.floor(n / 40) + 1;
      const frame = String((n + 10) % 40 + 1).padStart(4, '0');
      tile(n, images['begin' + group + 'v' + frame + '.png']);
      tile(n + 120, images['end' + group + 'v' + frame + '.png']);
    }
    // Two named visitor destinations replace just their own business names.
    ctx.fillStyle = 'white';
    ctx.font = 'bold 35px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ['FRENCH', 'BAKERY', 'EVIL HERE', 'HOTEL'].forEach((label, i) => {
      ctx.fillText(label, i * 320 + 110, 24 * 64 + 32, 195);
    });
  });
}

// Port of drawWindows and drawSignX/Y in carykh's yoyleCityWords.pde.
// One instance per building. Evaluating the actual grid on each wall keeps
// windows and doors crisp up close without a mesh per individual pane.
export function createFacades(group, images, block) {
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry());
  const material = new THREE.ShaderMaterial({
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      lettering: { value: signAtlas(images) },
      pane: { value: imageMap(images['window.png']) },
      edge: { value: block * .01 },
    },
    // Keep row, column and word IDs flat so interpolation never changes a lookup.
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec3 center, size, wallColor, inkColor, topColor;
      attribute vec4 grid, details;
      attribute vec2 words;
      uniform float edge;
      varying vec2 coord;
      flat varying vec2 cells, label, aspect;
      varying vec3 wall, ink;
      flat varying vec4 style;
      varying float shade;
      void main() {
        bool end = abs(normal.z) > 0.5;
        bool roof = normal.y > 0.5;
        float width = end ? size.x : size.z;
        float base = end ? edge * 2.0 : edge;
        vec2 area = vec2(width - edge * 2.0, size.y - base - edge);
        cells = vec2(end ? grid.x : grid.y, grid.z);
        coord = (uv * vec2(width, size.y) - vec2(edge, base)) / area * cells;
        style = details; // brightness, door column selector, sign row, stacked
        style.y = style.y < 0.0 ? 0.0 : (style.y > 0.0 ? cells.x - 1.0 : floor(cells.x * 0.5));
        label = words;
        aspect = vec2(width / (area.y / cells.y), grid.w);
        shade = 0.83 + 0.12 * normal.x + 0.08 * normal.z;
        wall = roof ? topColor : wallColor;
        ink = inkColor;
        if (abs(normal.y) > 0.5) cells.x = 0.0;
        vec4 mvPosition = modelViewMatrix * vec4(center + size * position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform sampler2D lettering, pane;
      varying vec2 coord;
      flat varying vec2 cells, label, aspect;
      varying vec3 wall, ink;
      flat varying vec4 style;
      varying float shade;

      float wordWidth(float i) {
        if (i >= 240.0) return 200.0;
        float group = floor(mod(i,120.0)/40.0);
        return group < 1.0 ? 120.0 : (group < 2.0 ? 200.0 : 300.0);
      }
      float printWord(float i, vec2 p) {
        vec2 size = vec2(wordWidth(i), 50.0);
        // Clamp to the transparent gutter. Neighbouring words have different widths.
        vec2 start = vec2(mod(i,10.0)*320.0 + 10.0, floor(i/10.0)*64.0 + 7.0);
        vec2 t = (start + size * .5 + clamp(p, -size*.5-2.0, size*.5+2.0)) / vec2(3200.0,1600.0);
        float alpha = texture2D(lettering, vec2(t.x,1.0-t.y)).a;
        return any(greaterThan(abs(p), size*.5)) ? 0.0 : alpha;
      }
      void main() {
        vec3 paint = wall;
        if (cells.x > 0.0) {
          vec2 cell = floor(coord);
          vec2 offset = fract(coord);
          bool stacked = style.w > 0.5;
          bool sign = cell.y == style.z || (stacked && cell.y == style.z-1.0);
          if (sign) {
            float a = wordWidth(label.x), b = wordWidth(label.y);
            float width = stacked ? max(a,b) : a + 20.0 + b;
            // Fit the pair as one line or two. Never distort a letter to fill a wall.
            float scale = max(50.0, width / aspect.x);
            vec2 p = vec2((coord.x/cells.x-.5)*aspect.x, .5-offset.y) * scale;
            float opacity;
            if (stacked) opacity = printWord(cell.y == style.z ? label.x : label.y, p);
            else opacity = max(printWord(label.x,p+vec2(b*.5+10.0,0.0)),
                               printWord(label.y,p-vec2(a*.5+10.0,0.0)));
            paint = mix(wall, ink, opacity);
          } else {
            float margin = aspect.y;
            bool door = cell.x == style.y && coord.y <= 1.0-margin;
            vec2 border = min(offset, 1.0-offset);
            if (door) border.y = 1.0;
            float dist = min(border.x, border.y) - margin;
            if (coord.x < 0.0 || coord.x >= cells.x || coord.y >= cells.y || (coord.y < 0.0 && !door)) dist = -1.0;
            vec2 t = clamp((offset - margin)/(1.0 - 2.0*margin),0.0,1.0) * (109.0/135.0);
            float frame = texture2D(pane, vec2(t.x,1.0-t.y)).a;
            float aa = max(.002, min(.21, max(fwidth(coord.x),fwidth(coord.y))*.65));
            float value = style.x * (door ? .55 : .85 + frame * .30);
            paint = mix(wall, vec3(value), smoothstep(-aa,aa,dist));
          }
        }
        gl_FragColor = vec4(paint * shade, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Yoyle City • businesses';
  mesh.frustumCulled = false;
  group.add(mesh);

  const tint = new THREE.Color();
  const fields = { center:3, size:3, grid:4, details:4, words:2, wallColor:3, inkColor:3, topColor:3 };
  return buildings => {
    if (!geometry.attributes.center || geometry.attributes.center.count < buildings.length) {
      geometry.dispose();
      const capacity = Math.max(512, THREE.MathUtils.ceilPowerOfTwo(buildings.length));
      for (const [field, size] of Object.entries(fields)) {
        geometry.setAttribute(field, new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size));
      }
    }
    const attr = geometry.attributes;
    geometry.instanceCount = buildings.length;
    buildings.forEach((b, i) => {
      const { x, z, w, d, height, color, nameId, floors } = b;
      const rg = (color >> 16) + ((color >> 8) & 255);
      const style = (rg + (color & 255)) % 4;
      const prefix = Math.floor(nameId / 120), suffix = nameId % 120;
      const stacked = !b.kind && floors > 2 &&
        ((style === 3 && (prefix >= 40 || suffix >= 40)) || (prefix >= 80 && suffix >= 80));
      const row = b.kind ? 1 : !nameId ? -3 : style === 0 ? 1 : floors - 1;
      attr.center.setXYZ(i, x, height / 2, z);
      attr.size.setXYZ(i, w, height, d);
      attr.grid.setXYZW(i, b.wx, b.wy, floors, b.margin);
      const value = tint.setScalar(b.brightness / 255).convertSRGBToLinear().r;
      attr.details.setXYZW(i, value, rg % 3 - 1, row, Number(stacked));
      if (b.kind) attr.words.setXY(i, 240 + 2 * (b.kind - 2), 241 + 2 * (b.kind - 2));
      else attr.words.setXY(i, prefix, suffix + 120);
      tint.setHex(color).toArray(attr.wallColor.array, i * 3);
      tint.setHex(b.signColor).toArray(attr.inkColor.array, i * 3);
      tint.setHex(b.roofColor).toArray(attr.topColor.array, i * 3);
    });
    for (const field of Object.keys(fields)) attr[field].needsUpdate = true;
  };
}
