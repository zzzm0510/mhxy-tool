import { maps } from '../config/maps';
import { loadOpenCv } from './opencv';
import { loadBrowserTemplates } from './templates';
import { recognizeTaskMat } from './templateMatcher';

let enginePromise;

async function createEngine() {
  const cv = await loadOpenCv();
  const templates = await loadBrowserTemplates(cv);
  let lastSignature = '';

  return {
    recognize(canvas, options = {}) {
      const rgba = cv.imread(canvas);
      try {
      const { result, signature } = recognizeTaskMat(cv, rgba, templates, maps, options);
        if (signature === lastSignature) {
          return { status: 'unchanged', result: null };
        }
        lastSignature = signature;
        return { status: result ? 'matched' : 'waiting', result };
      } finally {
        rgba.delete();
      }
    },
    reset() {
      lastSignature = '';
    },
  };
}

export function getRecognitionEngine() {
  if (!enginePromise) {
    enginePromise = createEngine().catch((error) => {
      enginePromise = undefined;
      throw error;
    });
  }
  return enginePromise;
}
