import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { findBreeds, readRoute, locationFor, grade, metadata, editFields, validate, byteCheck, energies } from './library.mjs'

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url)))
const records = read('./breeds.json').data
const [kelpie, shepherd] = records
const base = 'https://localhost/petggle/project/'
const dogs = { q: '', species: 'Dog', size: '', energy: 'High' }

test('the records conform to the Strapi collection and nested quiz components', () => {
  const breed = read('./strapi/src/api/breed/content-types/breed/schema.json')
  const quiz = read('./strapi/src/components/care/quiz.json')
  const question = read('./strapi/src/components/care/question.json')
  assert.equal(breed.attributes.quiz.component, 'care.quiz')
  assert.equal(quiz.attributes.questions.component, 'care.question')
  assert.ok(quiz.attributes.questions.repeatable)
  assert.deepEqual(breed.attributes.energy.enum, energies)
  for (const key of ['documentId', 'slug']) assert.equal(new Set(records.map(r => r[key])).size, records.length)
  for (const r of records) {
    for (const [key, field] of Object.entries(breed.attributes)) {
      if (field.required) assert.ok(r[key], key)
      if (field.enum) assert.ok(field.enum.includes(r[key]))
    }
    assert.match(r.slug, /^[a-z]+(-[a-z]+)*$/)
    assert.ok(r.photo.alternativeText && r.photo.height && r.photo.width)
    assert.ok(statSync(new URL('../' + r.photo.url, import.meta.url)).size <= 100 * 1024)
    assert.equal(validate(r), null)
    for (const q of r.quiz.questions) {
      assert.deepEqual(Object.keys(q).sort(), Object.keys(question.attributes).sort())
    }
  }
})

test('high-energy dog filters produce the two profiles in the film', () => {
  assert.deepEqual(findBreeds(records, dogs), [kelpie, shepherd])
  assert.deepEqual(findBreeds(records, { ...dogs, q: '  AUSTRALIAN   KeL ' }), [kelpie])
  assert.deepEqual(findBreeds(records, { ...dogs, size: 'Large' }), [])
  assert.equal(findBreeds(records, { species: 'Cat', size: 'Medium to large' })[0].name, 'British Shorthair')
  assert.equal(findBreeds(records, {}).length, 6)
})

test('profile URLs round-trip filters without leaking them into the canonical URL', () => {
  const values = { ...dogs, q: 'A & + ?' }
  const url = locationFor(base, values, kelpie.slug)
  const route = readRoute(url, records)
  assert.equal(route.view, 'profile')
  assert.equal(route.selected, kelpie)
  assert.deepEqual(route.values, values)
  assert.deepEqual(readRoute(locationFor(url, values), records).values, values)
  assert.equal(metadata(kelpie, url).url, base + '?breed=australian-kelpie')
  assert.equal(readRoute(base + '?breed=missing&energy=unsupported&tool=unknown', records).view, 'directory')
  assert.equal(readRoute(base + '?energy=unsupported', records).values.energy, '')
})

test('the selected breed follows the filter into the builder and checks', () => {
  const matches = findBreeds(records, { species: 'Cat' })
  for (const tool of ['builder', 'checks']) {
    const url = locationFor(base, { species: 'Cat' }, '', tool)
    const result = readRoute(url, records)
    assert.equal(result.view, tool)
    assert.equal(result.selected, matches[0])
  }
})

test('changes are isolated until applied and then update filters, metadata and answers', () => {
  const draft = editFields(kelpie)
  draft.energy = 'Low'
  const first = draft.quiz.questions[0]
  first.prompt = 'Which game?'
  first.correct = 'A'
  first.answerA = 'Search for a toy!'
  first.reason = 'The toy is hidden.'
  assert.notEqual(kelpie.quiz.questions[0].prompt, first.prompt)
  const record = { ...kelpie, ...draft }
  assert.equal(findBreeds([record], dogs).length, 0)
  const { schema, description } = metadata(record, base)
  assert.match(description, /^Low energy/)
  assert.equal(schema['@type'], 'FAQPage')
  assert.equal(schema.mainEntity[0].name, 'Which game?')
  assert.equal(schema.mainEntity[0].acceptedAnswer.text, 'Search for a toy! The toy is hidden.')
})

test('all correct, partial and missing answers are scored against the current key', () => {
  for (const { quiz } of records) {
    const answers = quiz.questions.map(q => q.correct)
    assert.equal(grade(quiz.questions, answers).score, answers.length)
    assert.equal(grade(quiz.questions, []).score, 0)
    answers[0] = answers[0] === 'A' ? 'B' : 'A'
    assert.equal(grade(quiz.questions, answers).score, answers.length - 1)
  }
})

test('the editor rejects invalid, duplicated, oversized or empty content', () => {
  for (const [field, value] of [['prompt', ' '], ['correct', 'C'], ['answerA', 'x'.repeat(101)], ['reason', '']]) {
    const draft = editFields(kelpie)
    draft.quiz.questions[1][field] = value
    assert.equal(validate(draft).index, 1)
  }
  const edit = editFields(kelpie)
  const q = edit.quiz.questions[0]
  edit.quiz.questions.push({ ...q })
  assert.equal(validate(edit).index, 2)
  edit.quiz.questions.pop()
  q.answerA = ' ' + q.answerB.toUpperCase()
  assert.equal(validate(edit).index, 0)
  edit.quiz.questions = []
  assert.ok(validate(edit))
  edit.quiz.questions = Array(11).fill(q)
  assert.ok(validate(edit))
  assert.ok(validate(null))
  assert.ok(validate({ ...editFields(kelpie), energy: 'Other' }))
})

test('unavailable byte counts never pass the performance checklist', () => {
  assert.equal(byteCheck(undefined, 60).pass, null)
  assert.equal(byteCheck(0, 60).pass, null)
  assert.equal(byteCheck(61440, 60).pass, true)
  assert.equal(byteCheck(61441, 60).pass, false)
})
