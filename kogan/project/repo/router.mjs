// Each case contains the request, expected action, then offline replies for A, B and C.
export const tasks = {
  returns: [
    ['The box arrived cracked', 'Return', 'Return', 'Return', 'Return'],
    ['My parcel is overdue', 'Track', 'Track', 'Track', 'Track'],
    ['I ordered two and need to send one back', 'Return', 'Cancel', 'Return', 'Return'],
    ['Cancel before dispatch', 'Cancel', 'Cancel', 'Cancel', 'Cancel'],
    ['Where is my replacement?', 'Track', 'Return', 'Return', 'Track']
  ],
  guides: [
    ['Set up a new screen', 'Setup', 'Setup', 'Setup', 'Setup'],
    ['Change my delivery address', 'Delivery', 'Delivery', 'Delivery', 'Delivery'],
    ['Find the warranty period', 'Warranty', 'Warranty', 'Warranty', 'Warranty'],
    ['Pair the remote', 'Setup', 'Setup', 'Setup', 'Setup'],
    ['Delivery damage cover', 'Warranty', 'Delivery', 'Warranty', 'Delivery']
  ]
};

// Prices are in Australian cents per million tokens, kept as integers until display.
export const models = [
  {id:'A1', provider:'A', input:20, output:80, access:['public']},
  {id:'B2', provider:'B', input:65, output:160, access:['public']},
  {id:'C3', provider:'C', input:120, output:350, access:['public','orders']}
];

export function evaluate({task, data, minimum, requests, input, output}) {
  if (!Object.hasOwn(tasks, task) || !['public','orders'].includes(data))
    throw Error('Choose a task and data type.');
  for (const [value, limit] of [[minimum,5],[requests,1000000],[input,100000],[output,100000]]) {
    if (!Number.isInteger(value) || value < 1 || value > limit)
      throw Error('Enter a whole number within the allowed range.');
  }
  const rows = models.map((model, i) => {
    const passes = tasks[task].filter(([, expected, ...answers]) => answers[i] === expected).length;
    const cost = requests * (input * model.input + output * model.output);
    const reason = !model.access.includes(data) ? 'No access' : passes < minimum ? 'Below target' : '';
    return {...model, cost, passes, reason};
  });
  const choice = rows.filter(row => !row.reason).sort((a,b) => a.cost - b.cost || b.passes - a.passes)[0];
  return {rows, choice:choice ?? null};
}

export function record(settings, now = new Date()) {
  const {rows, choice} = evaluate(settings);
  return {time:now.toISOString(), settings:{...settings}, model:choice?.id ?? null, rows};
}
