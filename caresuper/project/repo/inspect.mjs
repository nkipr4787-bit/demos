import { checkPage, contrast } from './builder.mjs';

function rgb(value) {
  return value.match(/[\d.]+/g).slice(0, 3).map(Number);
}

// Preview colours are solid, with transparent containers above the white page.
function textContrast(element) {
  const foreground = getComputedStyle(element).color;
  for (let parent = element; parent; parent = parent.parentElement) {
    const bg = getComputedStyle(parent).backgroundColor;
    if (bg !== 'rgba(0, 0, 0, 0)') return contrast(rgb(foreground), rgb(bg));
  }
  return contrast(rgb(foreground), [255, 255, 255]);
}

function layoutTime(page) {
  const trial = page.cloneNode(false);
  trial.removeAttribute('id');
  trial.inert = true;
  trial.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;width:${page.getBoundingClientRect().width}px`;
  const timings = [];
  const markup = page.innerHTML;
  page.after(trial);
  try {
    for (let i = 0; i < 5; ++i) {
      trial.replaceChildren();
      void trial.offsetHeight;
      const start = performance.now();
      trial.innerHTML = markup;
      void trial.offsetHeight;
      timings.push(performance.now() - start);
    }
  } finally {
    trial.remove();
  }
  return timings.sort((a, b) => a - b)[2];
}

export function inspect(page) {
  const nodes = [...page.querySelectorAll('*')];
  const ratios = nodes.filter(element => element.getClientRects().length &&
    [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.data.trim())
  ).map(textContrast);
  const buttons = [...page.querySelectorAll('button')].map(button => {
    const {width, height} = button.getBoundingClientRect();
    return { named: Boolean(button.innerText.trim()), width, height };
  });
  return checkPage({
    heading: page.querySelectorAll('h3').length === 1 && !!page.firstElementChild?.matches('h3') &&
      Boolean(page.firstElementChild.textContent.trim()),
    ratio: ratios.length ? Math.min(...ratios) : 0,
    buttons,
    bytes: new TextEncoder().encode(page.innerHTML).length,
    elements: nodes.length,
    time: layoutTime(page)
  });
}
