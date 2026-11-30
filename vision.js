import { FOODS, DRINKS } from './nutrition.js';
const catalog = [...FOODS, ...DRINKS];
const distractors = ['empty plate', 'empty glass', 'kitchen counter without food', 'person', 'unidentifiable blurry object', 'room without food', 'cutlery', 'tablecloth', 'unseen or indistinct food'];
const labels = [...catalog.map(item => item[0].toLowerCase()), ...distractors];
let modelPromise;
function getModel(progress) {
  if (!modelPromise) {
    modelPromise = import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1').then(async ({ pipeline, RawImage, env }) => {
      env.allowLocalModels = false;
      env.backends.onnx.wasm.numThreads = 1;
      const classifier = await pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', {
        dtype: 'q8', device: 'wasm', progress_callback(event) {
          if (event.status === 'progress' && event.file?.endsWith('.onnx')) progress('Downloading the photo model · ' + Math.round(event.progress) + '%');
        }
      });
      return {classifier, RawImage};
    }).catch(error => { modelPromise = null; throw error; });
  }
  return modelPromise;
}
function crop(bitmap, [x, y, w, h]) {
  const canvas = document.createElement('canvas');
  const scale = 448 / Math.max(bitmap.width * w, bitmap.height * h);
  canvas.width = Math.max(1, Math.round(bitmap.width * w * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * h * scale));
  const context = canvas.getContext('2d');
  context.drawImage(bitmap, x * bitmap.width, y * bitmap.height, w * bitmap.width, h * bitmap.height, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}
function hintedItems(note) {
  const input = note.toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
  const aliases = {'white or basmati rice':'\\b(?:basmati|plain|white|steamed)? ?rice\\b','cola or soft drink':'\\b(?:coke|cola|pepsi|soda|soft drink)\\b','milk coffee or latte':'\\b(?:latte|cappuccino|milk coffee)\\b','milk tea or karak':'\\b(?:milk tea|karak|chai)\\b','grilled chicken':'\\b(?:grilled|roast|roasted) chicken\\b','chicken shawarma wrap':'\\b(?:chicken )?shawarma\\b','chicken biryani':'\\b(?:chicken )?biryani\\b','chicken machboos':'\\b(?:chicken )?(?:machboos|majboos)\\b'};
  const matches = catalog.filter(([name]) => new RegExp(aliases[name.toLowerCase()] || '\\b' + name.toLowerCase() + '\\b').test(input));
  const names = new Set(matches.map(([name]) => name));
  return matches.filter(([name]) => !(name === 'Tea' && names.has('Milk tea or karak')) && !(name === 'Milk' && (names.has('Milk tea or karak') || names.has('Milk coffee or latte'))) && !(name === 'White or basmati rice' && ['Chicken biryani','Chicken machboos','Brown rice'].some(item => names.has(item)))).slice(0, 4);
}
export async function analyzePhoto(file, note, progress) {
  const {classifier, RawImage} = await getModel(progress);
  progress('Looking at the plate and nearby drinks…');
  const bitmap = await createImageBitmap(file);
  const boxes = [[0,0,1,1], [0,0,.62,.76], [.38,0,.62,.76], [0,.29,.62,.71], [.38,.29,.62,.71]];
  const hits = new Map();
  try {
    for (const [index, box] of boxes.entries()) {
      const pixels = crop(bitmap, box);
      const image = new RawImage(pixels.data, pixels.width, pixels.height, 4);
      const [top, next] = await classifier(image, labels, { hypothesis_template: 'A close-up photograph of {}.' });
      const food = catalog[labels.indexOf(top.label)];
      const enoughEvidence = index === 0 ? top.score >= .13 : top.score >= .24 && top.score >= next.score * 1.25;
      if (!food || !enoughEvidence) continue;
      const previous = hits.get(food[0]);
      const score = top.score * (index === 0 ? 1.2 : 1);
      if (!previous || score > previous.score) hits.set(food[0], {food, score});
    }
  } finally { bitmap.close(); }
  const hinted = hintedItems(note);
  const results = [...hinted];
  const detected = [...hits.values()].sort((a, b) => b.score - a.score);
  const drinkNames = new Set(DRINKS.map(([name]) => name));
  for (const {food} of detected) {
    if (results.some(([name]) => name === food[0])) continue;
    if (drinkNames.has(food[0]) && results.some(([name]) => drinkNames.has(name))) continue;
    results.push(food);
  }
  return results.slice(0, 4);
}
