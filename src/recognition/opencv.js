let openCvPromise;

function resolveRuntime(cvModule) {
  if (cvModule.Mat) {
    return cvModule;
  }

  return new Promise((resolve) => {
    cvModule.onRuntimeInitialized = () => resolve(cvModule);
  });
}

export function loadOpenCv() {
  if (!openCvPromise) {
    openCvPromise = new Promise((resolve, reject) => {
      if (window.cv) {
        resolve(window.cv);
        return;
      }

      const script = document.createElement('script');
      script.src = '/vendor/opencv.js';
      script.async = true;
      script.onload = () => resolve(window.cv);
      script.onerror = () => reject(new Error('OpenCV.js 加载失败'));
      document.head.appendChild(script);
    }).then(resolveRuntime).catch((error) => {
      openCvPromise = undefined;
      throw error;
    });
  }

  return openCvPromise;
}
