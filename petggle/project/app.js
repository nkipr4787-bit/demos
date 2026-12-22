import { filters, energies, readRoute, locationFor, findBreeds, editFields, validate,
  grade, metadata, byteCheck } from './repo/library.mjs'

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const escape = text => String(text).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c])
const names = { directory: 'Breed directory', builder: 'Quiz builder', checks: 'Page checks' }
const base = new URL('.', location.href)
const directoryDescription = $('meta[name="description"]').content
const form = $('#filters')
const edit = $('#edit')
const drafts = new Map()
let original, records, selected, view, values, draft, questionIndex
const key = r => 'petggle.v1.' + r.documentId

function loadSaved(record) {
  const copy = structuredClone(record)
  try {
    const saved = JSON.parse(sessionStorage.getItem(key(record)))
    if (!validate(saved)) Object.assign(copy, editFields(saved))
  } catch { /* Storage may be unavailable inside an embedded page. */ }
  return copy
}

function url(tool, record = selected) {
  return locationFor(base, values, tool === 'directory' ? '' : record.slug, tool)
}

function navLink(tool, label, primary = false, record = selected) {
  return `<a class="button${primary ? ' primary' : ''}" data-route href="${escape(url(tool, record))}">${label}</a>`
}

function renderNav() {
  const nav = $('nav')
  if (view === 'directory') {
    const first = findBreeds(records, values)[0] || records[0]
    nav.innerHTML = navLink('builder', 'Quiz builder', true, first) + navLink('checks', 'Page checks', false, first)
  } else {
    nav.innerHTML = navLink('directory', '<span>Back to </span>directory')
      + (view !== 'profile' ? navLink('profile', '<span>View </span>profile') : '')
      + (view !== 'builder' ? navLink('builder', 'Quiz builder', true) : '')
      + (view !== 'checks' ? navLink('checks', 'Page checks') : '')
  }
}

function image(record, lowPriority = false) {
  const { url, alternativeText, width, height } = record.photo
  return `<img class="${record.slug}" src="${url}" width="${width}" height="${height}"
    alt="${escape(alternativeText)}" decoding="async" fetchpriority="${lowPriority ? 'low' : 'high'}">`
}

function summary(record) {
  return `${record.size} ${record.species.toLowerCase()} · ${record.energy} energy`
}

function renderResults() {
  const found = findBreeds(records, values)
  $('#count').textContent = found.length === 0 ? 'No matches. Try a different filter.'
    : found.length === 1 ? '1 breed' : found.length + ' breeds'
  $('#cards').innerHTML = found.map((r, i) =>
    `<a data-route class="card" href="${escape(url('profile', r))}">
      ${image(r, i > 0)}
      <div><h2>${escape(r.name)}</h2><p>${summary(r)}</p></div>
    </a>`).join('')
  renderNav()
}

function setFilters() {
  values = Object.fromEntries(new FormData(form))
  history.replaceState(history.state, '', url('directory'))
  renderResults()
  syncFullScreen()
}

function displayMetadata(info) {
  const profile = view === 'profile'
  document.title = profile ? info.title : names[view] + ' | Petggle'
  $('meta[name="description"]').content = profile ? info.description : directoryDescription
  $('link[rel=canonical]')?.remove()
  $('#structuredData')?.remove()
  if (!profile) return
  const canonical = document.createElement('link')
  canonical.rel = 'canonical'
  canonical.href = info.url
  const data = document.createElement('script')
  data.id = 'structuredData'
  data.type = 'application/ld+json'
  data.textContent = JSON.stringify(info.schema).replaceAll('<', '\\u003c')
  document.head.append(canonical, data)
}

function showProfile(info) {
  $('#guide').innerHTML = `${image(selected)}
    <h2>${summary(selected)}</h2>
    <p>${escape(selected.guide)}</p>
    <h2>Care questions</h2>
    ${info.schema.mainEntity.map(item => `<details>
      <summary>${escape(item.name)}</summary>
      <p>${escape(item.acceptedAnswer.text)}</p>
    </details>`).join('')}`
  showQuiz($('#play'), selected.quiz)
}

function showQuiz(panel, quiz) {
  const questions = quiz.questions
  panel.innerHTML = `<h2>${escape(quiz.title)}</h2>
    <form>${questions.map((q, i) => `<fieldset>
      <legend>${i + 1}. ${escape(q.prompt)}</legend>
      ${['A', 'B'].map(letter => `<label><input type="radio" name="q${i}" value="${letter}" required>
      <span>${escape(q['answer' + letter])}</span></label>`).join('')}
      <p class="feedback"></p>
    </fieldset>`).join('')}
    <div class="actions"><button class="primary">Check answers</button>
      <strong role="status"></strong></div>
    </form>`
  const play = panel.querySelector('form')
  let checked = false
  play.onsubmit = e => {
    e.preventDefault()
    if (checked) {
      showQuiz(panel, quiz)
      panel.querySelector('input').focus()
      return
    }
    const data = new FormData(play)
    const result = grade(questions, questions.map((_, i) => data.get('q' + i)))
    play.querySelectorAll('fieldset').forEach((field, i) => {
      const q = questions[i]
      const feedback = field.querySelector('.feedback')
      const ok = result.matches[i]
      field.disabled = true
      feedback.classList.add(ok ? 'pass' : 'fail')
      feedback.textContent = (ok ? 'Correct. ' : 'The answer is “' + q['answer' + q.correct] + '”. ') + q.reason
      field.querySelectorAll('label')[q.correct === 'A' ? 0 : 1].classList.add('right')
    })
    checked = true
    play.querySelector('strong').textContent = result.score + ' of ' + result.total + ' correct'
    play.querySelector('button').textContent = 'Try again'
  }
}

function preview() {
  const error = validate(draft)
  if (error) {
    $('#preview').innerHTML = '<h2>Quiz preview</h2><p></p>'
    $('#preview p').textContent = (error.index == null ? '' : 'Question ' + (error.index + 1) + '. ') + error.message
    return
  }
  showQuiz($('#preview'), draft.quiz)
}

function showQuestion(index) {
  const questions = draft.quiz.questions
  questionIndex = index
  $('#current').replaceChildren(...questions.map((_, i) => new Option('Question ' + (i+1) + ' of ' + questions.length, i)))
  $('#current').value = index
  $('#remove').disabled = questions.length === 1
  $('#add').disabled = questions.length === 10
  for (const name of ['prompt', 'answerA', 'answerB', 'correct', 'reason']) {
    edit.elements[name].value = questions[index][name]
  }
}

function saveMessage(text, fail = false) {
  $('#saveStatus').classList.toggle('fail', fail)
  $('#saveStatus').textContent = text
}

function markDraft() {
  drafts.set(selected.slug, draft)
  saveMessage('Unsaved changes')
  preview()
}

function fillEditor(fields) {
  draft = fields
  edit.elements.energy.value = draft.energy
  edit.elements.title.value = draft.quiz.title
  showQuestion(0)
  preview()
  saveMessage(drafts.has(selected.slug) ? 'Unsaved changes' : 'Changes stay in this tab.')
}

edit.oninput = event => {
  const { name, value } = event.target
  if (!name) return
  if (name === 'energy') draft.energy = value
  else if (name === 'title') draft.quiz.title = value
  else draft.quiz.questions[questionIndex][name] = value
  markDraft()
}
$('#current').onchange = event => showQuestion(Number(event.target.value))
$('#add').onclick = () => {
  draft.quiz.questions.push({ prompt: '', answerA: '', answerB: '', correct: 'A', reason: '' })
  showQuestion(draft.quiz.questions.length - 1)
  markDraft()
  edit.elements.prompt.focus()
}
$('#remove').onclick = () => {
  draft.quiz.questions.splice(questionIndex, 1)
  showQuestion(Math.min(questionIndex, draft.quiz.questions.length - 1))
  markDraft()
}
$('#restore').onclick = () => {
  fillEditor(editFields(original.find(r => r.slug === selected.slug)))
  markDraft()
  saveMessage('Original fields restored. Save to apply them.')
}
edit.onsubmit = event => {
  event.preventDefault()
  const error = validate(draft)
  if (error) {
    if (error.index != null) showQuestion(error.index)
    saveMessage(error.message, true)
    if (edit.reportValidity()) (error.index == null ? edit.elements.title : edit.elements.prompt).focus()
    return
  }
  Object.assign(selected, editFields(draft))
  drafts.delete(selected.slug)
  try {
    sessionStorage.setItem(key(selected), JSON.stringify(draft))
    saveMessage('Saved in this tab. View the profile or run page checks.')
  } catch {
    saveMessage('Changes apply until you reload this page.')
  }
}

function resourceSize(src) {
  return performance.getEntriesByName(new URL(src, base).href, 'resource').at(-1)?.encodedBodySize
}

async function audit() {
  const photo = $('#searchPreview img')
  $('#total').textContent = 'Checking…'
  try { await photo.decode() } catch { /* A failed photo is reported below. */ }
  await document.fonts.ready
  if (!photo.isConnected) return
  const js = ['app.js', 'repo/library.mjs'].map(resourceSize)
  const reserved = photo.width > 0 && photo.hasAttribute('width') && photo.hasAttribute('height')
    && Number(photo.getAttribute('width')) === photo.naturalWidth
    && Number(photo.getAttribute('height')) === photo.naturalHeight
  const blocking = document.head.querySelectorAll('script[src]:not([type="module"]):not([async]):not([defer])').length
  const tests = [
    { name: 'Profile image', ...byteCheck(resourceSize(photo.src), 100) },
    { name: 'JavaScript', ...byteCheck(js.every(Boolean) ? js[0] + js[1] : 0, 60) },
    { name: 'Image dimensions', pass: reserved, detail: reserved ?
      photo.naturalWidth + ' × ' + photo.naturalHeight + ' px with matching dimensions' : 'Check width and height.' },
    { name: 'Script loading', pass: !blocking,
      detail: blocking + ' blocking scripts in the document head' },
    { name: 'Viewport', pass: document.documentElement.scrollWidth <= innerWidth,
      detail: document.documentElement.scrollWidth + ' px of ' + innerWidth + ' px' }
  ]
  $('#audit').innerHTML = tests.map(t => `<li><div>${t.name}<small>${t.detail}</small></div>
    <strong class="${t.pass ? 'pass' : 'fail'}">${t.pass == null ? 'Unknown' : t.pass ? 'Pass' : 'Review'}</strong></li>`).join('')
  $('#total').textContent = tests.filter(t => t.pass).length + ' of ' + tests.length + ' passed'
}

function showChecks(info) {
  $('#searchPreview').innerHTML = `<div>${image(selected)}
    <div><a data-route href="${escape(url('profile'))}">${escape(info.title)}</a>
    <small>${escape(info.url)}</small></div></div><p>${escape(info.description)}</p>`
  $('#json').textContent = JSON.stringify(info.schema, null, 2)
  $('#copyStatus').textContent = ''
  $('#download').download = selected.slug + '.json'
  $('#download').href = 'data:application/json;charset=utf-8,' +
    encodeURIComponent(JSON.stringify({ data: editFields(selected) }, null, 2))
  audit()
}

$('#run').onclick = audit
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#json').textContent)
    $('#copyStatus').textContent = 'JSON-LD copied.'
  } catch {
    const range = new Range()
    range.selectNodeContents($('#json'))
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    $('#copyStatus').textContent = 'Text selected. Use Copy to put it on your clipboard.'
  }
}

function syncFullScreen() {
  const link = window.frameElement?.parentElement.querySelector('.project-links a')
  if (link) link.href = location.search ? location.href : 'project/'
}

function render(focus = false) {
  const route = readRoute(location.href, records)
  selected = route.selected
  view = route.view
  values = route.values
  const info = metadata(selected, base)
  displayMetadata(info)
  for (const section of all('main > section')) section.hidden = section.id !== view
  $('h1').textContent = view === 'profile' ? selected.name : names[view]
  for (const select of all('.breeds')) select.value = selected.slug
  renderNav()
  if (view === 'directory') {
    for (const key of filters) form.elements[key].value = values[key]
    renderResults()
  } else if (view === 'profile') showProfile(info)
  else if (view === 'builder') fillEditor(drafts.get(selected.slug) || editFields(selected))
  else showChecks(info)
  syncFullScreen()
  if (focus) {
    $('h1').focus({ preventScroll: true })
    $('header').scrollIntoView({ block: 'start' })
  }
}

async function init() {
  const response = await fetch('repo/breeds.json')
  if (!response.ok) throw new Error('Breed data could not be read.')
  original = (await response.json()).data
  records = original.map(loadSaved)
  for (const key of ['species', 'size', 'energy']) {
    const options = key === 'energy' ? energies : [...new Set(records.map(r => r[key]))]
    if (key === 'size') options.sort((a, b) => {
      const sizes = ['Extra small', 'Small', 'Medium', 'Medium to large', 'Large']
      return sizes.indexOf(a) - sizes.indexOf(b)
    })
    for (const v of options) form.elements[key].add(new Option(v, v))
  }
  for (const v of energies) edit.elements.energy.add(new Option(v, v))
  for (const select of all('.breeds')) {
    for (const r of records) select.add(new Option(r.name, r.slug))
    select.onchange = () => {
      history.replaceState(history.state, '', locationFor(base, values, select.value, view))
      render()
    }
  }
  form.oninput = setFilters
  form.onsubmit = event => event.preventDefault()
  $('#clear').onclick = () => { form.reset(); setFilters(); form.elements.q.focus() }
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[data-route]')
    if (!anchor || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    history.pushState(null, '', anchor.href)
    render(true)
  })
  window.addEventListener('popstate', () => render(true))
  render()
}

init().catch(error => {
  $('#error').textContent = 'Couldn’t load the breed directory. Refresh the page to try again.'
  console.error(error)
})
