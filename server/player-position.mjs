// Match the playable bounds in src/main.js. Only Yoyle has a high observation deck.
const placeBounds = new Map([
  ['neighborhood', { minX: -70, maxX: 70, minZ: -70, maxZ: 70, maxY: 30 }],
  ['city', { minX: -192, maxX: 192, minZ: -294, maxZ: 54, maxY: 30 }],
  // Keep this relay independent of the map loader in src/yoyle-plan.js.
  ['yoyle', { minX: -6864, maxX: 5512, minZ: -7176, maxZ: 4368, maxY: 175 }],
]);

export function sanitizePlayerPosition(candidate, current) {
  const placeId = placeBounds.has(candidate?.placeId) ? candidate.placeId : current.placeId;
  const bounds = placeBounds.get(placeId);
  return {
    placeId,
    x: clampNumber(candidate?.x ?? current.x, bounds.minX, bounds.maxX),
    y: clampNumber(candidate?.y ?? current.y, -10, bounds.maxY),
    z: clampNumber(candidate?.z ?? current.z, bounds.minZ, bounds.maxZ),
  };
}

export function clampNumber(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}
