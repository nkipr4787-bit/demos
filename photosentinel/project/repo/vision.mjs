import { classify } from './progress.mjs';

// Downsample the actual displayed canvas before extracting either wing.
function features(view) {
  const small = document.createElement('canvas');
  small.width = 320;
  small.height = 180;
  const ctx = small.getContext('2d');
  ctx.drawImage(view, 0, 0, 320, 180);
  const { data } = ctx.getImageData(0, 0, 320, 180);
  const { left, floor, base } = window.siteCamera;
  return left.map(x => {
    const grid = [];
    for (let band = 0; band < 24; band++) {
      for (let column = 0; column < 4; column++) {
        let total = 0;
        const row = Math.floor((base - (band + 1) * floor / 4) / 4);
        const begin = Math.floor((x + 100 + column * 68) / 4);
        for (let y = row; y < row + 4; y++) {
          for (let i = begin; i < begin + 17; i++) {
            const p = 4 * (y * 320 + i);
            total += data[p] * .299 + data[p+1] * .587 + data[p+2] * .114;
          }
        }
        grid.push(total / 68);
      }
    }
    return grid;
  });
}

let training;
function train() {
  const refs = [[], []];
  const view = document.createElement('canvas');
  view.width = 640;
  view.height = 360;
  view.getContext('2d').scale(.5, .5);
  for (let n = 0; n <= 6; n++) {
    for (const variation of [14, 15, 16]) {
      const labels = [n, 6 - n];
      window.siteCamera.draw(view, variation, labels);
      features(view).forEach((grid, i) => refs[i].push({ grid, floors: labels[i] }));
    }
  }
  return refs;
}
export function countFloors(view) {
  training ??= train();
  return features(view).map((grid, i) => classify(grid, training[i]));
}
