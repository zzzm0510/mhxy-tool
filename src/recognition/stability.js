export function recognitionKey(result) {
  return result ? `${result.mapId}:${result.x}.${result.y}` : '';
}

export function createStableResultTracker(requiredFrames = 2) {
  let pendingKey = '';
  let pendingFrames = 0;
  let committedKey = '';

  return {
    push(result) {
      const key = recognitionKey(result);
      if (!key) {
        pendingKey = '';
        pendingFrames = 0;
        return null;
      }
      if (key === committedKey) {
        return null;
      }

      if (key === pendingKey) {
        pendingFrames += 1;
      } else {
        pendingKey = key;
        pendingFrames = 1;
      }

      if (pendingFrames < requiredFrames) {
        return null;
      }

      committedKey = key;
      return result;
    },
    reset() {
      pendingKey = '';
      pendingFrames = 0;
      committedKey = '';
    },
  };
}
