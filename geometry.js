(function exposeGeometry(global) {
  'use strict';

  const SEARCH_OFFSET = 50;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function isValidMap(map) {
    return Boolean(
      map
      && Number.isFinite(map.maxX)
      && Number.isFinite(map.maxY)
      && map.maxX > 0
      && map.maxY > 0
    );
  }

  function parseCoordinate(value, max) {
    if (typeof value === 'string' && !/^\d+$/.test(value.trim())) {
      return null;
    }

    if (typeof value !== 'string' && typeof value !== 'number') {
      return null;
    }

    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 0 || number > max) {
      return null;
    }

    return number;
  }

  function buildRange(x, y, map, offset = SEARCH_OFFSET) {
    if (!isValidMap(map)) {
      return null;
    }

    const validX = parseCoordinate(x, map.maxX);
    const validY = parseCoordinate(y, map.maxY);
    if (validX === null || validY === null) {
      return null;
    }

    return {
      minX: Math.max(0, validX - offset),
      maxX: Math.min(map.maxX, validX + offset),
      minY: Math.max(0, validY - offset),
      maxY: Math.min(map.maxY, validY + offset),
    };
  }

  function parseCoordinatePair(value, map) {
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

  function pointFromClick(clientX, clientY, rect, map) {
    if (!isValidMap(map) || !rect || rect.width <= 0 || rect.height <= 0) {
      return null;
    }

    const ratioX = clamp((clientX - rect.left) / rect.width, 0, 1);
    const ratioYFromBottom = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);

    return {
      x: Math.round(ratioX * map.maxX),
      y: Math.round(ratioYFromBottom * map.maxY),
    };
  }

  function pointStyle(point, map) {
    if (!point || !isValidMap(map)) {
      return null;
    }

    return {
      left: `${(point.x / map.maxX) * 100}%`,
      top: `${(1 - point.y / map.maxY) * 100}%`,
    };
  }

  function rangeStyle(range, map) {
    if (!range || !isValidMap(map)) {
      return null;
    }

    return {
      left: `${(range.minX / map.maxX) * 100}%`,
      top: `${((map.maxY - range.maxY) / map.maxY) * 100}%`,
      width: `${((range.maxX - range.minX) / map.maxX) * 100}%`,
      height: `${((range.maxY - range.minY) / map.maxY) * 100}%`,
    };
  }

  const api = Object.freeze({
    SEARCH_OFFSET,
    buildRange,
    clamp,
    isValidMap,
    parseCoordinate,
    parseCoordinatePair,
    pointFromClick,
    pointStyle,
    rangeStyle,
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.GhostGeometry = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
