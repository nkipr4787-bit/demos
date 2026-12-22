export const blocks = {
  title: 'Page heading',
  total: 'Monthly total',
  split: 'Payment breakdown',
  chart: '12-month chart',
  help: 'Payment help',
  history: 'History button'
};

export const templates = {
  monthly: ['title', 'total', 'split', 'history'],
  annual: ['title', 'chart', 'history'],
  support: ['title', 'total', 'help', 'history']
};

export function arrange(current, action, key) {
  const items = [...current];
  const index = items.indexOf(key);
  if (!Object.hasOwn(blocks, key)) return items;
  if (action === 'add' && index === -1) items.push(key);
  if (index === -1) return items;
  if (action === 'remove') items.splice(index, 1);
  const offset = action === 'up' ? -1 : action === 'down' ? 1 : 0;
  const target = index + offset;
  if (offset && target >= 0 && target < items.length) {
    [items[index], items[target]] = [items[target], items[index]];
  }
  return items;
}

const payments = {
  zero: { employer: 0, personal: 0 },
  paid: { employer: 320, personal: 40 }
};
export const labels = { A: 'View history', B: 'View contribution history' };
const months = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const previous = [300, 320, 300, 360, 320, 360, 400, 360, 320, 340, 320];

function chart(total) {
  const rows = [...previous, total].map((amount, i) =>
    `<tr><th scope="row">${months[i]}</th><td><span class="bar" style="width:${amount / 4}%"></span></td><td>$${amount}</td></tr>`
  );
  return `<table class="chart"><caption>December 2025 to November 2026</caption><tbody>${rows.join('')}</tbody></table>`;
}

function history(variant, open) {
  const rows = previous.slice(-3).map((amount, i) =>
    `<div><dt>${months[previous.length - 3 + i]} 2026</dt><dd>$${amount}</dd></div>`
  ).reverse().join('');
  return `<div><button class="primary" id="history" aria-expanded="${open}" aria-controls="past">${labels[variant]}</button>
    <div id="past"${open ? '' : ' hidden'}>${open ? `<p><strong>Previous three months</strong></p><dl>${rows}</dl>` : ''}</div></div>`;
}

// The current summary and previous months are independent. Never infer an amount on failure.
export function renderBlocks({ items, data, variant, open }) {
  const period = payments[data];
  const total = period && period.employer + period.personal;
  let errorShown = false;
  return items.map(key => {
    if (key === 'title') return '<h3>Your contributions</h3>';
    if (key === 'help') return '<p>Missing a payment? Check your contribution history, then ask your employer when they sent it.</p>';
    if (key === 'history') return history(variant, open);
    if (!period) {
      if (errorShown) return '';
      errorShown = true;
      return '<div class="error"><p>We couldn’t load your November contributions.</p><button id="retry">Try again</button></div>';
    }
    if (key === 'total') return `<p class="total">November 2026<strong>$${total}</strong></p>`;
    if (key === 'split') return `<dl><div><dt>Employer</dt><dd>$${period.employer}</dd></div><div><dt>Personal</dt><dd>$${period.personal}</dd></div></dl>`;
    if (key === 'chart') return chart(total);
    return '';
  }).join('');
}

function luminance(rgb) {
  const [r,g,b] = rgb.map(value => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(foreground, background) {
  const a = luminance(foreground), b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function checkPage({ heading, ratio, buttons, bytes, elements, time }) {
  const timing = time < 0.1 ? 'Under 0.1 ms' : time.toFixed(1) + ' ms';
  return {
    accessibility: [
      ['Heading comes first', heading, 'Put the page heading first.'],
      ['Text contrast', ratio >= 4.5, ratio ? ratio.toFixed(2) + ' to 1' : 'Add some text.'],
      ['Button names and size', buttons.every(b => b.named && b.width >= 44 && b.height >= 44),
        buttons.length ? 'Use text and a 44 px target.' : 'No buttons']
    ],
    performance: [
      ['HTML size', bytes <= 2048, bytes.toLocaleString('en-AU') + ' of 2,048 bytes'],
      ['Page elements', elements <= 60, elements + ' of 60'],
      ['Local layout', time <= 16, timing + ' (limit 16 ms)']
    ]
  };
}
