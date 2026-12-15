'use strict'

function isDate(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false
  const date=new Date(value+'T00:00:00Z')
  return Number.isFinite(+date)&&date.toISOString().slice(0,10)===value
}
function fraction(source){
  const values=[source.held,source.issued].map(n=>String(n??'').trim())
  if(!values.every(n=>/^\d{1,12}$/.test(n)))return null
  const [held,issued]=values.map(Number)
  if(!issued||held>issued)return null
  return {held,issued,percent:100*held/issued}
}
function compare(profile,extract){
  const before=fraction(profile),after=fraction(extract)
  const hold=reason=>({kind:'hold',reason,before,after})
  if(!profile.entity||profile.entity!==extract.entity)return hold('The company references differ. Verify the entity.')
  if(!profile.holder||profile.holder!==extract.holder)return hold('The holder references differ. Verify the shareholder.')
  if(!before||!after)return hold('Use whole shares up to the issued total. The total must be positive.')
  if(!isDate(profile.date)||!isDate(extract.date))return hold('Check both source dates.')
  if(extract.date<=profile.date)return hold('The extract is not newer than the profile. Request a current copy for review.')
  // Cross multiplication keeps tiny differences and equal fractions exact.
  const numerator=BigInt(after.held)*BigInt(before.issued)-BigInt(before.held)*BigInt(after.issued)
  const delta=100*Number(numerator)/(before.issued*after.issued)
  return {kind:numerator===0n?'match':'change',delta,before,after}
}

module.exports = { compare, fraction }
