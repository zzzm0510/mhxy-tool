export const TEMPLATE_SCALE = 8;
export const RECOGNITION_SCALES = Object.freeze([8, 8.5, 7, 6.5, 6, 9, 7.5, 5.5, 5]);
export const MAP_MATCH_THRESHOLD = 0.25;
export const SYMBOL_MATCH_THRESHOLD = 0.65;

export function createYellowMask(cv, rgba) {
  const rgb = new cv.Mat();
  const hsv = new cv.Mat();
  let lower;
  let upper;

  try {
    cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
    cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
    lower = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [25, 35, 150, 0]);
    upper = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [35, 255, 255, 0]);
    const mask = new cv.Mat();
    cv.inRange(hsv, lower, upper, mask);
    return mask;
  } finally {
    rgb.delete();
    hsv.delete();
    lower?.delete();
    upper?.delete();
  }
}

export function findYellowTextBands(mask) {
  const bands = [];
  let start = -1;
  let lastActive = -1;

  for (let y = 0; y < mask.rows; y += 1) {
    let yellowPixels = 0;
    for (let x = 0; x < mask.cols; x += 1) {
      if (mask.data[y * mask.cols + x]) {
        yellowPixels += 1;
      }
    }

    if (yellowPixels >= 2) {
      if (start < 0) {
        start = y;
      }
      lastActive = y;
    } else if (start >= 0 && y - lastActive > 2) {
      bands.push({ start, end: lastActive });
      start = -1;
    }
  }
  if (start >= 0) {
    bands.push({ start, end: lastActive });
  }

  return bands.map((band) => ({
    x: 0,
    y: Math.max(0, band.start - 5),
    width: mask.cols,
    height: Math.min(mask.rows, band.end + 6) - Math.max(0, band.start - 5),
  })).filter((band) => band.y + band.height / 2 >= 100)
    .sort((first, second) => (
      Math.abs(first.y + first.height / 2 - 170)
      - Math.abs(second.y + second.height / 2 - 170)
    )).slice(0, 12);
}

export function maskSignature(mask) {
  let hash = 2166136261;
  const data = mask.data;
  for (let index = 0; index < data.length; index += 3) {
    hash ^= data[index];
    hash = Math.imul(hash, 16777619);
  }
  return `${mask.cols}x${mask.rows}:${hash >>> 0}`;
}

export function matchBest(cv, source, template, threshold = MAP_MATCH_THRESHOLD) {
  if (source.cols < template.cols || source.rows < template.rows) {
    return null;
  }

  const result = new cv.Mat();
  try {
    cv.matchTemplate(source, template, result, cv.TM_CCOEFF_NORMED);
    const { maxVal, maxLoc } = cv.minMaxLoc(result);
    if (!Number.isFinite(maxVal) || maxVal < threshold) {
      return null;
    }
    return {
      x: maxLoc.x,
      y: maxLoc.y,
      width: template.cols,
      height: template.rows,
      score: maxVal,
    };
  } finally {
    result.delete();
  }
}

export function matchAll(cv, source, template, threshold = SYMBOL_MATCH_THRESHOLD) {
  if (source.cols < template.cols || source.rows < template.rows) {
    return [];
  }

  const result = new cv.Mat();
  const working = new cv.Mat();
  const matches = [];

  try {
    cv.matchTemplate(source, template, result, cv.TM_CCOEFF_NORMED);
    result.copyTo(working);

    for (let iteration = 0; iteration < 12; iteration += 1) {
      const { maxVal, maxLoc } = cv.minMaxLoc(working);
      if (!Number.isFinite(maxVal) || maxVal < threshold) {
        break;
      }

      matches.push({
        x: maxLoc.x,
        y: maxLoc.y,
        width: template.cols,
        height: template.rows,
        score: maxVal,
      });

      const radiusX = Math.max(1, Math.ceil(template.cols * 0.55));
      const radiusY = Math.max(1, Math.ceil(template.rows * 0.65));
      const left = Math.max(0, maxLoc.x - radiusX);
      const top = Math.max(0, maxLoc.y - radiusY);
      const right = Math.min(working.cols, maxLoc.x + radiusX + 1);
      const bottom = Math.min(working.rows, maxLoc.y + radiusY + 1);
      const suppressed = working.roi(new cv.Rect(left, top, right - left, bottom - top));
      suppressed.setTo(new cv.Scalar(-1));
      suppressed.delete();
    }

    return matches;
  } finally {
    result.delete();
    working.delete();
  }
}

function overlapRatio(first, second) {
  const left = Math.max(first.x, second.x);
  const top = Math.max(first.y, second.y);
  const right = Math.min(first.x + first.width, second.x + second.width);
  const bottom = Math.min(first.y + first.height, second.y + second.height);
  if (right <= left || bottom <= top) {
    return 0;
  }

  const intersection = (right - left) * (bottom - top);
  const smallerArea = Math.min(first.width * first.height, second.width * second.height);
  return intersection / smallerArea;
}

export function symbolsToCoordinate(symbols) {
  const sorted = [...symbols].sort((first, second) => first.x - second.x);
  let best = null;

  sorted.forEach((separator, separatorIndex) => {
    if (separator.value !== 'dh') {
      return;
    }

    const separatorY = separator.y || 0;
    const row = sorted.filter((symbol) => Math.abs((symbol.y || 0) - separatorY) <= 12);
    const rowSeparatorIndex = row.findIndex((symbol) => symbol === separator);
    const left = [];
    const right = [];

    for (let index = rowSeparatorIndex - 1; index >= 0; index -= 1) {
      const symbol = row[index];
      if (!/^\d$/.test(symbol.value)) {
        break;
      }
      const previous = left[0] || separator;
      if (Math.abs(previous.x - symbol.x) > 90) {
        break;
      }
      left.unshift(symbol);
    }

    for (let index = rowSeparatorIndex + 1; index < row.length; index += 1) {
      const symbol = row[index];
      if (!/^\d$/.test(symbol.value)) {
        break;
      }
      const previous = right.at(-1) || separator;
      if (Math.abs(symbol.x - previous.x) > 90) {
        break;
      }
      right.push(symbol);
    }

    if (!left.length || !right.length || left.length > 3 || right.length > 3) {
      return;
    }

    const score = [...left, separator, ...right]
      .reduce((sum, symbol) => sum + (symbol.score || 0), 0);
    if (!best || score > best.score) {
      best = {
        x: Number(left.map((symbol) => symbol.value).join('')),
        y: Number(right.map((symbol) => symbol.value).join('')),
        score,
      };
    }
  });

  return best ? { x: best.x, y: best.y } : null;
}

function readCoordinate(cv, mask, mapMatch, templates, scale) {
  const lineLeft = Math.max(0, Math.min(mask.cols - 1, mapMatch.x + mapMatch.width - 6 * scale));
  const lineTop = Math.max(0, mapMatch.y - 3 * scale);
  const lineWidth = mask.cols - lineLeft;
  const lineHeight = Math.min(mask.rows - lineTop, mapMatch.height + 6 * scale);
  if (lineWidth < 12 || lineHeight < 5) {
    return null;
  }

  const line = mask.roi(new cv.Rect(lineLeft, lineTop, lineWidth, lineHeight));
  const candidates = [];

  try {
    for (const template of templates.filter((item) => item.kind !== 'map')) {
      for (const match of matchAll(cv, line, template.mat)) {
        candidates.push({ ...match, value: template.key });
      }
    }
  } finally {
    line.delete();
  }

  candidates.sort((first, second) => second.score - first.score);
  const accepted = [];
  for (const candidate of candidates) {
    if (!accepted.some((existing) => overlapRatio(candidate, existing) > 0.45)) {
      accepted.push(candidate);
    }
  }

  const point = symbolsToCoordinate(accepted);
  if (!point) {
    return null;
  }

  return {
    point,
    symbolScore: accepted.reduce((sum, symbol) => sum + symbol.score, 0) / accepted.length,
  };
}

function recognizeMaskAtScale(cv, mask, templates, maps, scale) {
  const mapTemplates = templates.filter((template) => template.kind === 'map');
  const results = [];
  const enlargedMask = new cv.Mat();

  try {
    cv.resize(mask, enlargedMask, new cv.Size(), scale, scale, cv.INTER_CUBIC);

    const mapMatches = mapTemplates.map((template) => ({
      template,
      match: matchBest(cv, enlargedMask, template.mat),
    })).filter((item) => item.match)
      .sort((first, second) => second.match.score - first.match.score)
      .slice(0, 3);

    for (const { template, match: mapMatch } of mapMatches) {
      const coordinate = readCoordinate(cv, enlargedMask, mapMatch, templates, scale);
      const map = maps.find((item) => item.id === template.mapId);
      if (!coordinate || !map) {
        continue;
      }

      const { x, y } = coordinate.point;
      if (x > map.maxX || y > map.maxY) {
        continue;
      }

      results.push({
        mapId: template.mapId,
        x,
        y,
        score: mapMatch.score,
        symbolScore: coordinate.symbolScore,
        bounds: {
          x: mapMatch.x / scale,
          y: mapMatch.y / scale,
          width: mapMatch.width / scale,
          height: mapMatch.height / scale,
        },
      });
    }
  } finally {
    enlargedMask.delete();
  }

  results.sort((first, second) => (
    second.score + second.symbolScore * 0.25 - first.score - first.symbolScore * 0.25
  ));
  return results[0] ? { ...results[0], scale } : null;
}

export function recognizeMask(cv, mask, templates, maps, acceptScore = 0.82) {
  let best = null;

  for (const scale of RECOGNITION_SCALES) {
    const result = recognizeMaskAtScale(cv, mask, templates, maps, scale);
    if (result && (!best || result.score > best.score)) {
      best = result;
    }
    if (result?.score >= acceptScore) {
      return result;
    }
  }

  return best;
}

export function recognizeTaskMat(cv, rgba, templates, maps, options = {}) {
  const mask = createYellowMask(cv, rgba);
  try {
    let result;
    if (options.localizeRows) {
      const bands = findYellowTextBands(mask);
      for (const band of bands) {
        const row = mask.roi(new cv.Rect(band.x, band.y, band.width, band.height));
        let rowResult;
        try {
          rowResult = recognizeMask(cv, row, templates, maps, 0.6);
        } finally {
          row.delete();
        }
        if (rowResult) {
          rowResult.bounds.y += band.y;
          if (!result || rowResult.score > result.score) {
            result = rowResult;
          }
          if (rowResult.score >= 0.6) {
            break;
          }
        }
      }
    } else {
      result = recognizeMask(cv, mask, templates, maps);
    }

    return {
      result,
      signature: maskSignature(mask),
    };
  } finally {
    mask.delete();
  }
}
