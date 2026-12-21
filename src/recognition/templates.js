const mapTemplates = [
  ['alg', 'aolai'],
  ['bxg', 'baoxiang'],
  ['csc', 'changshou'],
  ['dtjw', 'datang'],
  ['jyc', 'jianye'],
  ['jnyw', 'jiangnan'],
  ['nec', 'nver'],
  ['pts', 'putuo'],
  ['wzg', 'wuzhuang'],
  ['xlng', 'xiliang'],
  ['zzg', 'zhuzi'],
];

export const TEMPLATE_DEFINITIONS = [
  ...mapTemplates.map(([key, mapId]) => ({ key, kind: 'map', mapId })),
  ...Array.from({ length: 10 }, (_, index) => ({ key: String(index), kind: 'digit' })),
  { key: 'dh', kind: 'separator' },
];

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`识别模板加载失败：${src}`));
    image.src = src;
  });
}

export async function loadBrowserTemplates(cv) {
  return Promise.all(TEMPLATE_DEFINITIONS.map(async (definition) => {
    const image = await loadImage(`/templates/${definition.key}.png`);
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);

    const rgba = cv.imread(canvas);
    const gray = new cv.Mat();
    cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
    rgba.delete();

    return { ...definition, mat: gray };
  }));
}
