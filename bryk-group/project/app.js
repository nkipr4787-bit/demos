import {cents, money, compare, suite, policy, prompts, routes} from './repo/harness.mjs'

const $ = id=>document.getElementById(id)
const verdict = ok => ok?'Pass':'Fail'
const colour = ok => ok?'pass':'issue'
const readAmount = id => cents($(id).value.trim().replace(/^\$\s*/, ''))
let rule, added, results, selected
function focusPanel(id) {
  if (!matchMedia('(max-width:920px)').matches) return
  $(id).focus({preventScroll:true})
  $(id).scrollIntoView({block:'start'})
}
function showDetails() {
  $('trace').hidden=!selected
  if (!selected) return
  $('request').textContent='Request '+selected.id
  $('text').textContent=selected.message
  $('baseline').textContent='Expected · '+routes[selected.route]+(selected.amount===null?'':' · '+money(selected.amount))
  $('versions').replaceChildren()
  for (const version of Object.keys(prompts)) {
    const {actual,pass}=selected[version]
    const article=document.createElement('article')
    const title=document.createElement('h3')
    title.className=colour(pass)
    title.textContent=version.toUpperCase()+' · '+verdict(pass)
    const citation=document.createElement('p')
    citation.textContent=policy(rule,actual.policy)
    const output=document.createElement('pre')
    output.textContent=JSON.stringify(actual,null,2)
    article.append(title)
    if (!pass) {
      const reason=document.createElement('p')
      const shown=actual.amount_cents===null?'no amount':money(actual.amount_cents)
      const wanted=selected.amount===null?'no amount':money(selected.amount)
      reason.textContent=actual.amount_cents!==selected.amount ?
        `Extracted ${shown} instead of ${wanted}.` :
        `Chose “${actual.decision}” instead of “${routes[selected.route]}”.`
      article.append(reason)
    }
    article.append(citation,output)
    $('versions').append(article)
  }
}
function drawRows() {
  const filter=$('filter').value
  const shown=results.filter(r=>{
    if (filter==='fail') return !r.v1.pass || !r.v2.pass
    if (filter==='v2') return !r.v2.pass
    if (filter==='pass') return r.v1.pass && r.v2.pass
    return true
  })
  if (!shown.includes(selected)) selected=shown[0]
  $('empty').hidden=!!shown.length
  $('rows').innerHTML=shown.map(r=>`<tr class="${r===selected?'selected':''}">
    <th scope="row"><button class="link" aria-pressed="${r===selected}" data-id="${r.id}">${r.id}</button></th>
    <td>${routes[r.route]}${r.amount!==null?'<small>'+money(r.amount)+'</small>':''}</td>
    <td class="${colour(r.v1.pass)}">${verdict(r.v1.pass)}</td><td class="${colour(r.v2.pass)}">${verdict(r.v2.pass)}</td></tr>`).join('')
  showDetails()
}
function run(id) {
  results=[...suite(rule),...added].map(test=>compare(test,rule))
  selected=results.find(r=>r.id===id)
  const count = key=>results.filter(r=>r[key].pass).length
  const regressions=results.filter(r=>r.v1.pass&&!r.v2.pass).length
  const stats=[
    ['Requests',results.length],['V1 passed',count('v1')],['V2 passed',count('v2')],['New failures',regressions]
  ]
  $('metrics').innerHTML=stats.map(([name,n])=>`<div>${name}<strong>${n}</strong></div>`).join('')
  const failures=results.length-count('v2')
  $('summary').textContent=`Senior review ${rule.inclusive?'at or above':'over'} ${money(rule.limit)} · ${failures?`V2 failed ${failures} of ${results.length} tests.`:'V2 passed all tests.'}`
  $('clauses').innerHTML=Object.keys(routes).map(id=>`<p>${policy(rule,id)}</p>`).join('')
  drawRows()
}
function toggleAmount() {
  $('amountLabel').hidden=!['R1','R2'].includes($('expect').value)
}
function reset(){
  $('policy').reset()
  $('add').reset()
  toggleAmount()
  $('custom').open=$('guide').open=false
  $('filter').value=$('error').textContent=$('invalid').textContent=''
  rule={limit:20000,inclusive:false}
  added=[]
  run('02')
}
$('expect').innerHTML=Object.entries(routes).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')
$('prompts').innerHTML=Object.entries(prompts).map(([v,p])=>`<p><strong>Prompt ${v.toUpperCase()}</strong> · ${p}</p>`).join('')
$('expect').onchange=toggleAmount
$('rows').onclick=e=>{
  const button=e.target.closest('tr')?.querySelector('button')
  if (!button) return
  selected=results.find(r=>r.id===button.dataset.id)
  drawRows()
  $('rows').querySelector('[aria-pressed=true]').focus({preventScroll:true})
  focusPanel('trace')
}
$('back').onclick=()=>focusPanel('list')
$('filter').onchange=drawRows
$('clear').onclick=()=>{ $('filter').value=''; drawRows(); $('filter').focus() }
$('policy').oninput=()=>{ $('error').textContent='Run tests to apply your changes.' }
$('policy').onsubmit=e=>{
  e.preventDefault()
  const limit=readAmount('limit')
  if (limit===null || limit<2 || limit>99999999) {
    $('error').textContent='Enter an AUD limit between $0.02 and $999999.99 with up to two decimal places.'
    $('limit').focus()
    return
  }
  $('error').textContent=''
  $('limit').value=money(limit).slice(1)
  rule={limit,inclusive:$('operator').value==='inclusive'}
  $('filter').value=''
  run(selected?.id || '02')
}
$('add').onsubmit=e=>{
  e.preventDefault()
  const message=$('message').value.trim()
  const amount=$('amountLabel').hidden ? null : readAmount('amount')
  if (!message || (!$('amountLabel').hidden && !(amount>0))) {
    $('invalid').textContent=!message?'Enter a customer message.':'Enter a positive AUD amount with up to two decimal places.'
    $(!message?'message':'amount').focus()
    return
  }
  const id='C'+(added.length+1)
  added.push({id,message,amount,route:$('expect').value})
  $('filter').value=$('invalid').textContent=''
  $('add').reset()
  toggleAmount()
  $('custom').open=false
  run(id)
  $('trace').focus()
}
$('export').onclick=()=>{
  const file=new Blob([JSON.stringify({rule,prompts,results},null,2)],{type:'application/json'})
  const link=document.createElement('a')
  link.download='refund-checks.json'
  link.href=URL.createObjectURL(file)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
$('reset').onclick=reset
reset()
