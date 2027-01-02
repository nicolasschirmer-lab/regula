// REG-010. Pure internal candidate revision-chain validator/selector.
// Caller must first validate every input with the candidate JSON Schema.
// Returns reference metadata only, never a rate value or authorization.
import {checkFinancialObservationChronology,parseFinancialTimestampNs} from './financial-observation.mjs';
const token=/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/;
const decimal=/^-?(?:0|[1-9][0-9]{0,17})(?:\.[0-9]{1,12})?$/;
const flags={qualification:'UNQUALIFIED',authorization:'NONE',activation:false};
function canonical(value){
  if(value===null || typeof value==='string' || typeof value==='boolean')return JSON.stringify(value);
  if(typeof value==='number' && Number.isFinite(value))return JSON.stringify(value);
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  if(value && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype)
    return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  throw new TypeError('Expected JSON value');
}
const obj=x=>x!==null && typeof x==='object' && !Array.isArray(x);
const text=x=>typeof x==='string' && token.test(x);
function identity(r){
  const c=r.context;
  if(!obj(c))return null;
  let dimensions;
  switch(r.kind){
    case 'USURY_LIMIT':
    case 'LEGAL_RATE':
      if(!obj(c.scope)||!obj(c.validity)||!text(c.currency)||r.unit!=='PERCENT')return null;
      dimensions=[c.scope,c.validity.from,c.currency];
      if(r.kind==='USURY_LIMIT'){
        if(!['TAEG','TEG','OTHER_LEGAL_RATE'].includes(c.comparisonRate))return null;
        dimensions.push(c.comparisonRate);
      }
      break;
    case 'MARKET_RATE':
    case 'FX_RATE':
      if(!obj(c.benchmark)||r.unit!==(r.kind==='FX_RATE'?'QUOTE_PER_BASE':'PERCENT'))return null;
      dimensions=[c.benchmark,c.observedOn];break;
    case 'ECONOMIC_INDEX':
      if(!obj(c.benchmark)||!obj(c.referencePeriod)||r.unit!=='INDEX_POINTS')return null;
      dimensions=[c.benchmark,c.referencePeriod];break;
    default:return null;
  }
  return canonical([r.seriesId,r.kind,r.unit,dimensions]);
}
const denial=reason=>({...flags,status:'INDETERMINATE',reason});
export function selectFinancialRevision(records,knownAt){
  const cutoff=parseFinancialTimestampNs(knownAt);
  if(cutoff===null)return denial('INVALID_KNOWLEDGE_TIMESTAMP');
  if(!Array.isArray(records)||records.length===0||records.length>10000)return denial('INVALID_OR_EMPTY_CHAIN');
  const byId=new Map(), byRevision=new Map();
  let key;
  for(const record of records){
    try{
      if(!obj(record)||record.schemaVersion!==1||!text(record.seriesId)||!text(record.observationId)||
         !Number.isSafeInteger(record.revision)||record.revision<1||record.qualification!=='UNQUALIFIED'||
         record.authorization!=='NONE'||record.activation!==false||!['UNVERIFIED','RESTRICTED'].includes(record.usageRights)||
         typeof record.value!=='string'||!decimal.test(record.value)||!obj(record.source)||!text(record.source.sourceId)||
         !text(record.source.evidenceRef)||!checkFinancialObservationChronology(record).validChronology)
        return denial('INVALID_CANDIDATE');
      const currentKey=identity(record);
      if(currentKey===null)return denial('INVALID_OBSERVATION_IDENTITY');
      if(key!==undefined&&key!==currentKey)return denial('MIXED_OBSERVATION_IDENTITY');
      key=currentKey;
      const fingerprint=canonical(record);
      const old=byId.get(record.observationId);
      if(old){if(old.fingerprint!==fingerprint)return denial('OBSERVATION_ID_CONFLICT');continue;}
      if(byRevision.has(record.revision))return denial('REVISION_CONFLICT');
      const entry={record,fingerprint,retrieved:parseFinancialTimestampNs(record.retrievedAt),
                   published:record.publishedAt===undefined?null:parseFinancialTimestampNs(record.publishedAt)};
      byId.set(record.observationId,entry);byRevision.set(record.revision,entry);
    }catch{return denial('INVALID_CANDIDATE');}
  }
  const chain=[...byRevision.values()].sort((a,b)=>a.record.revision-b.record.revision);
  let selected=null;
  for(let i=0;i<chain.length;i++){
    const current=chain[i], r=current.record, previous=chain[i-1];
    if(r.revision!==i+1)return denial('REVISION_GAP');
    if(i===0){
      if(Object.hasOwn(r,'supersedesObservationId'))return denial('UNEXPECTED_PREDECESSOR');
    }else{
      if(r.supersedesObservationId!==previous.record.observationId)return denial('INVALID_PREDECESSOR');
      if(current.retrieved<previous.retrieved||r.publishedOn<previous.record.publishedOn||
         (current.published!==null&&previous.published!==null&&current.published<previous.published))
        return denial('REVISION_CHRONOLOGY_CONFLICT');
    }
    if(current.retrieved<=cutoff)selected=r;
  }
  if(!selected)return denial('NOT_YET_KNOWN');
  return {...flags,status:'CANDIDATE_REFERENCE',seriesId:selected.seriesId,observationId:selected.observationId,
          revision:selected.revision,knownAt,retrievedAt:selected.retrievedAt,usageRights:selected.usageRights};
}
