export const marks = {present:'Present', absent:'Absent', explained:'Explained absence', late:'Late'};
export const opening = [
  {id:'S-101',mark:'present'},
  {id:'S-102',mark:'absent'},
  {id:'S-103',mark:'explained'},
  {id:'S-104',mark:'present'}
];

function validate(rows) {
  const ids = new Set(opening.map(r => r.id));
  for (const {id,mark,time} of rows) {
    if (!ids.delete(id)) throw Error('Unknown or duplicate student.');
    if (!Object.hasOwn(marks,mark)) throw Error('Choose a mark for '+id+'.');
    if (mark === 'late') {
      if (!/^\d\d:[0-5]\d$/.test(time) || time <= '09:00' || time >= '12:00')
        throw Error('Enter an arrival after 9 am and before noon for '+id+'.');
    } else if (time) throw Error('Only late arrivals need a time.');
  }
  if (ids.size) throw Error('Mark every student before saving.');
}

export function startRoll() {
  let saved = opening.map(row => ({...row,time:''}));
  const history = [];
  function save(rows, now = new Date()) {
    validate(rows);
    const edits = rows.filter(row => {
      const before = saved.find(s => s.id === row.id);
      return before.mark !== row.mark || before.time !== (row.time || '');
    });
    if (!edits.length) return 0;
    const changes = edits.map(row => {
      const before = saved.find(s => s.id === row.id);
      return {at:now.toISOString(), id:row.id, before:before.mark, previousTime:before.time,
              mark:row.mark, time:row.time || ''};
    });
    saved = rows.map(({id,mark,time}) => ({id,mark,time:time || ''}));
    history.unshift(...changes);
    return edits.length;
  }
  // Derive the queue from the last complete roll. A correction invalidates stale drafts.
  const queue = () => saved.filter(row => row.mark === 'absent').map(row => row.id);
  return {
    save,queue,
    rows:() => saved.map(row => ({...row})),
    log:() => history.map(change => ({...change}))
  };
}
