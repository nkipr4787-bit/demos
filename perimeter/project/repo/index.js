'use strict'

// Values in the store are integers in cents. No floating point money.
const keyParts = {
  proposed: ({invoice})=>[invoice],
  revised: ({org,supplier,invoice})=>[org,supplier,invoice]
}

function cents(value){
  const match=/^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(String(value).trim())
  if(!match)return null
  const amount=100*Number(match[1])+Number((match[2]||'').padEnd(2,'0'))
  return amount||null
}

function normalise(row){
  const parts=['org','supplier','invoice'].map(k=>String(row?.[k]??'').trim().toUpperCase())
  const amount=cents(row?.amount)
  if(parts.some(x=>!x)||!amount)return null
  const [org,supplier,invoice]=parts
  return {org,supplier,invoice,amount}
}

function createLedger(key){
  const bills=new Map()
  return function post(row){
    const bill=normalise(row)
    if(!bill)return {action:'invalid',size:bills.size}
    // JSON tuples avoid collisions from delimiters inside an invoice number.
    const id=JSON.stringify(key(bill))
    const previous=bills.get(id)
    if(!previous){
      const ref='B'+(7001+bills.size)
      bills.set(id,{...bill,ref})
      return {action:'created',ref,size:bills.size,key:id}
    }
    const {org,supplier,invoice,amount,ref}=previous
    const action=org!==bill.org||supplier!==bill.supplier||invoice!==bill.invoice
      ?'collision':amount!==bill.amount?'conflict':'reused'
    return {action,ref,size:bills.size,key:id}
  }
}

function replay({first,retryAmount,next}){
  function simulate(strategy){
    const post=createLedger(strategy)
    const start=post(first)
    // The ledger accepted the write but the caller never saw its response.
    const retry=post({...first,amount:retryAmount})
    const another=post(next)
    const passed=start.action==='created'&&retry.action==='reused'&&
      start.ref===retry.ref&&another.action==='created'&&another.size===2
    return {start,retry,another,passed}
  }
  return {proposed:simulate(keyParts.proposed),revised:simulate(keyParts.revised)}
}

module.exports = { cents, keyParts, createLedger, replay }
