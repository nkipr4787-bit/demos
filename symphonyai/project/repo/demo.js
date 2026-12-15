'use strict'

const { compare } = require('./index.js')
const cases = require('./cases.json')

const query = process.argv.slice(2).join(' ').toLowerCase()
const selected = cases.filter(row => [row.company, row.id].some(x => x.toLowerCase().includes(query)))
if (!selected.length) {
  console.error('No matching fixture. Try a company name or record number.')
  process.exitCode = 1
}
for (const row of selected) {
  const result = compare(row.profile, row.extract)
  console.log(JSON.stringify({ id: row.id, company: row.company, result }, null, 2))
}
