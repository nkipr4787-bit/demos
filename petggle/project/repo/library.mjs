export const energies = ['Low', 'Moderate', 'High']
export const filters = ['q', 'species', 'size', 'energy']

const normal = value => value.trim().replace(/\s+/g, ' ').toLowerCase()

export function findBreeds(records, values) {
  const term = normal(values.q || '')
  return records.filter(record => normal(record.name).includes(term)
    && filters.slice(1).every(key => !values[key] || values[key] === record[key]))
}

export function readRoute(url, records) {
  const params = new URL(url).searchParams
  const values = { q: (params.get('q') || '').slice(0, 60) }
  for (const key of filters.slice(1)) {
    const value = params.get(key)
    const allowed = key === 'energy' ? energies : records.map(r => r[key])
    values[key] = allowed.includes(value) ? value : ''
  }
  const selected = records.find(r => r.slug === params.get('breed'))
  const tool = params.get('tool')
  const view = ['builder', 'checks'].includes(tool) ? tool : selected ? 'profile' : 'directory'
  return { values, selected: selected || findBreeds(records, values)[0] || records[0], view }
}

export function locationFor(base, values, slug = '', view = 'directory') {
  const url = new URL('.', base)
  if (slug) url.searchParams.set('breed', slug)
  if (['builder', 'checks'].includes(view)) url.searchParams.set('tool', view)
  for (const key of filters) {
    if (values[key]) url.searchParams.set(key, values[key])
  }
  return url.href
}

export function editFields({ energy, quiz }) {
  return structuredClone({ energy, quiz })
}

export function validate(edit) {
  const text = (s, limit) => typeof s === 'string' && s.trim().length > 0 && s.length <= limit
  if (!energies.includes(edit?.energy)) return { message: 'Choose an energy level.' }
  if (!text(edit.quiz?.title, 80)) return { message: 'Give the quiz a title.' }
  const questions = edit.quiz.questions
  if (!Array.isArray(questions) || !questions.length || questions.length > 10) {
    return { message: 'Include between one and ten questions.' }
  }
  const used = new Set()
  for (const [index, q] of questions.entries()) {
    if (!text(q?.prompt, 150) || !text(q.answerA, 100) || !text(q.answerB, 100)
        || !text(q.reason, 240) || !['A', 'B'].includes(q.correct)) {
      return { index, message: 'Complete the question, both answers and the explanation.' }
    }
    if (normal(q.answerA) === normal(q.answerB)) {
      return { index, message: 'Give the two answers different wording.' }
    }
    if (used.has(normal(q.prompt))) return { index, message: 'This question already appears in the quiz.' }
    used.add(normal(q.prompt))
  }
  return null
}

export function grade(questions, responses) {
  const matches = questions.map((q, i) => q.correct === responses[i])
  return { matches, total: questions.length, score: matches.filter(Boolean).length }
}

export function metadata(record, base) {
  const { name, energy, guide, slug, quiz } = record
  const title = name + ' care guide | Petggle'
  const description = energy + ' energy. ' + guide
  const url = locationFor(base, {}, slug)
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    name: title,
    url,
    description,
    inLanguage: 'en-AU',
    mainEntity: quiz.questions.map(q => ({
      '@type': 'Question',
      name: q.prompt,
      acceptedAnswer: { '@type': 'Answer', text: q['answer' + q.correct].trim().replace(/([^.!?])$/, '$1.') + ' ' + q.reason.trim() }
    }))
  }
  return { title, description, url, schema }
}

export function byteCheck(bytes, limit) {
  if (!(bytes > 0)) return { pass: null, detail: 'Size unavailable in this browser.' }
  return { pass: bytes <= limit * 1024, detail: (bytes / 1024).toFixed(1) + ' KiB of ' + limit + ' KiB' }
}
