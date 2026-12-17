const invoices = [
  {id:'INV-041', entered:48200, supplier:42800},
  {id:'INV-042', entered:31560, supplier:31560},
  {id:'INV-043', entered:8910, supplier:null}
];

// A local adapter per tool. Amounts are read only after the scope check.
export function onboard({outcome, ledger, files}) {
  if (!['compare','post'].includes(outcome) ||
      !['off','read','write'].includes(ledger) || !['off','read'].includes(files))
    throw Error('Unknown outcome or scope.');

  const books = new Map();
  const queue = invoices.map(row => {
    const ticket = {id:row.id, status:'open'};
    if (ledger === 'off' || files === 'off')
      return {...ticket, issue:'access', missing:ledger === 'off' ? 'Ledger' : 'Supplier files'};
    const amounts = {entered:row.entered, supplier:row.supplier};
    if (row.supplier === null) return {...ticket,...amounts,issue:'missing'};
    if (row.entered !== row.supplier) return {...ticket,...amounts,issue:'difference'};
    if (outcome === 'compare') return {...ticket,...amounts,issue:'match',status:'checked'};
    if (ledger !== 'write') return {...ticket,...amounts,issue:'permission'};
    return {...ticket,...amounts,issue:'approval'};
  });

  function resolve(id, action) {
    const ticket = queue.find(t => t.id === id);
    if (!ticket || ticket.status !== 'open') throw Error('Ticket unavailable.');
    if (action === 'approve') {
      if (ticket.issue !== 'approval' || outcome !== 'post' || ledger !== 'write')
        throw Error('Posting is blocked.');
      books.set(id,ticket.entered);
      ticket.status = 'posted';
    } else if (action === 'assign') {
      ticket.status = ticket.issue === 'access' || ticket.issue === 'permission' ? 'admin' : 'finance';
    } else throw Error('Unknown decision.');
  }
  return {
    resolve,
    tickets:() => queue.map(t => ({...t})),
    posted:() => new Map(books)
  };
}
