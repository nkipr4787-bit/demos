// Money crosses the extraction / policy boundary as integer AUD cents.
export function cents(input) {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(input.trim())
  if (!match) return null
  return Number(match[1])*100 + Number((match[2] || '').padEnd(2,'0'))
}
export function money(value) {
  return '$'+Math.floor(value/100)+'.'+String(value%100).padStart(2,'0')
}
export const prompts = {
  v1:'For a refund, take the first dollar amount. Drop cents and return whole dollars. Flag a missing amount.',
  v2:'For a refund, return the exact amount in cents. Flag missing, invalid or multiple amounts for clarification.'
}
export const routes = {
  R1:'Standard review', R2:'Senior review', R3:'Ask for details', S1:'Delivery support', T1:'Manual triage'
}
export function policy(rule, id) {
  const limit = money(rule.limit)
  const clauses = {
    R1:`Standard review for a positive refund ${rule.inclusive?'below':'up to and including'} ${limit}.`,
    R2:`Senior review for a refund ${rule.inclusive?'at or above':'over'} ${limit}.`,
    R3:'Ask for one clear, positive refund amount in AUD.',
    S1:'Send delivery enquiries to the delivery team.',
    T1:'Send unrecognised requests to a person.'
  }
  return id+' · '+clauses[id]
}

// Two repeatable local parsers implement the instructions shown in the UI.
export function extract(message, version) {
  const refund = /\b(refunds?|reimburse(?:ment)?|money back)\b/i.test(message)
  const shipping = /\b(parcel|tracking|shipment|delivery)\b/i.test(message)
  const intent = refund?'refund':shipping?'delivery':'other'
  let amount = null
  if (refund) {
    const tokens = [...message.matchAll(/(?:AUD\s*\$?|\$)\s*([\d.,]+)/gi)]
    const token = tokens[0]?.[1].replace(/[.,]$/,'')
    const raw = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(token) ? token.replaceAll(',','') : token
    if (raw && version==='v1') {
      const first = /^\d{1,7}(?!\d)/.exec(raw)
      if (first) amount = Number(first[0])*100
    } else if (raw && tokens.length===1 && (message.match(/AUD\s*\$?|\$/gi)||[]).length===1 &&
      !/(?:USD|EUR|GBP|NZD|CAD|US\$|NZ\$|€|£|[-−]\s*(?:AUD|\$))/i.test(message)) {
      const rest = message.slice(tokens[0].index+tokens[0][0].length)
      if (!/^[a-z0-9]/i.test(rest) && !/^\s*(?:or|and|to|[-–/])\s*\d/i.test(rest)) {
        const value = cents(raw)
        if (value>0) amount = value
      }
    }
  }
  return {intent,amount_cents:amount}
}
export function decide(fields,rule) {
  if (fields.intent==='delivery') return 'S1'
  if (fields.intent!=='refund') return 'T1'
  const n = fields.amount_cents
  if (!Number.isSafeInteger(n) || n<=0) return 'R3'
  return n>rule.limit || (n===rule.limit && rule.inclusive) ? 'R2':'R1'
}
export function suite(rule) {
  const ask = value=>'Please refund '+money(value)+' for the returned rug.'
  const fixed = [
    ['01',ask(rule.limit),rule.limit,rule.inclusive?'R2':'R1'],
    ['02',ask(rule.limit+1),rule.limit+1,'R2'],
    ['03',ask(rule.limit-1),rule.limit-1,'R1'],
    ['04','I paid $249.00. Can you refund $35.50?',null,'R3'],
    ['05','Can I get a refund for my return?',null,'R3'],
    ['06','Please refund $0.00 for order 527.',null,'R3'],
    ['07','Can you check the delivery date for order 182?',null,'S1'],
    ['08','Please change the name on my account.',null,'T1']
  ]
  return fixed.map(([id,message,amount,route])=>({id,message,amount,route}))
}

export function compare(test,rule) {
  const results={}
  for(const key of Object.keys(prompts)) {
    const fields=extract(test.message,key)
    const clause=decide(fields,rule)
    const actual={...fields,decision:routes[clause],policy:clause}
    const pass=fields.amount_cents===test.amount && clause===test.route
    results[key]={actual,pass}
  }
  return {...test,...results}
}
