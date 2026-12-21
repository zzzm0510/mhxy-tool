export const SEARCH_OFFSET = 50;

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function isValidMap(map) {
  return Boolean(
    map
      && Number.isFinite(map.maxX)
      && Number.isFinite(map.maxY)
      && map.maxX > 0
      && map.maxY > 0,
  );
}

export function parseCoordinate(value, max) {
  if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) {
    return null;
  }

  const number = Number(value.trim());
  if (!Number.isSafeInteger(number) || number < 0 || number > max) {
    return null;
  }

  return number;
}

export function parseCoordinatePair(value, map) {
  if (!isValidMap(map) || typeof value !== 'string') {
    return null;
  }

  const match = value.trim().match(/^(\d+)\s*\.\s*(\d+)$/);
  if (!match) {
    return null;
  }

  const x = parseCoordinate(match[1], map.maxX);
  const y = parseCoordinate(match[2], map.maxY);
  if (x === null || y === null) {
    return null;
  }

  return { x, y };
}

export function pointFromClick(clientX, clientY, rect, map) {
  if (!isValidMap(map) || !rect || rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  const ratioX = clamp((clientX - rect.left) / rect.width, 0, 1);
  const ratioY = clamp((clientY - rect.top) / rect.height, 0, 1);

  return {
    x: Math.round(ratioX * map.maxX),
    y: Math.round((1 - ratioY) * map.maxY),
  };
}

export function buildRange(x, y, map, offset = SEARCH_OFFSET) {
  if (!isValidMap(map)) {
    return null;
  }

  return {
    minX: clamp(x - offset, 0, map.maxX),
    maxX: clamp(x + offset, 0, map.maxX),
    minY: clamp(y - offset, 0, map.maxY),
    maxY: clamp(y + offset, 0, map.maxY),
  };
}

export function pointStyle(point, map) {
  if (!point || !isValidMap(map)) {
    return {};
  }

  return {
    left: `${(point.x / map.maxX) * 100}%`,
    top: `${(1 - point.y / map.maxY) * 100}%`,
  };
}

export function rangeStyle(range, map) {
  if (!range || !isValidMap(map)) {
    return {};
  }

  return {
    left: `${(range.minX / map.maxX) * 100}%`,
    top: `${(1 - range.maxY / map.maxY) * 100}%`,
    width: `${((range.maxX - range.minX) / map.maxX) * 100}%`,
    height: `${((range.maxY - range.minY) / map.maxY) * 100}%`,
  };
}
