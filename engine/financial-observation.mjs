// REG-010 candidate chronology checks. Run after structural schema validation.
// No source retrieval, authorization, licence verification or qualification.
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(\d{4}-\d{2}-\d{2})[Tt]([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.(\d{1,9}))?([Zz]|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
const DAY_MS = 86400000;
function day(value) {
  if(typeof value !== 'string' || !datePattern.test(value)) return null;
  const ms = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === value ? ms : null;
}
function instant(value) {
  if(typeof value !== 'string') return null;
  const match = timePattern.exec(value);
  if(!match || day(match[1])===null || match[6]==='-00:00') return null;
  const ms = Date.parse(match[1]+'T'+match[2]+':'+match[3]+':'+match[4]+match[6].toUpperCase());
  if(!Number.isFinite(ms)) return null;
  return BigInt(ms)*1000000n + BigInt((match[5]||'').padEnd(9,'0'));
}
function interval(value, label, issues) {
  const from = day(value?.from);
  const end = value?.toExclusive===null ? null : day(value?.toExclusive);
  if(from===null || (value?.toExclusive!==null && end===null)) issues.push(label+'_INVALID');
  else if(end!==null && end<=from) issues.push(label+'_EMPTY_OR_REVERSED');
}
export function checkFinancialObservationChronology(observation) {
  const issues=[], warnings=[];
  const base={qualification:'UNQUALIFIED',authorization:'NONE',activation:false};
  const result=()=>({...base,validChronology:issues.length===0,issues,warnings});
  if(!observation || typeof observation!=='object' || Array.isArray(observation)){
    issues.push('INVALID_OBSERVATION');return result();
  }
  const published=day(observation.publishedOn);
  const retrieved=instant(observation.retrievedAt);
  if(published===null) issues.push('INVALID_PUBLICATION_DATE');
  if(retrieved===null) issues.push('INVALID_RETRIEVAL_TIMESTAMP');
  if(observation.publishedAt!==undefined){
    const ts=instant(observation.publishedAt);
    if(ts===null) issues.push('INVALID_PUBLICATION_TIMESTAMP');
    else {
      if(observation.publishedAt.slice(0,10)!==observation.publishedOn) issues.push('PUBLICATION_DATE_INCONSISTENT');
      if(retrieved!==null && retrieved<ts) issues.push('COLLECTION_BEFORE_PUBLICATION');
    }
  }else{
    // Date-only evidence cannot prove ordering within a day. Allow timezone
    // uncertainty but reject a collection earlier than every UTC offset
    // permitted by the timestamp profile; do not invent a publication time.
    warnings.push('PUBLICATION_TIME_UNKNOWN');
    if(published!==null && retrieved!==null && retrieved<BigInt(published-DAY_MS)*1000000n)
      issues.push('COLLECTION_BEFORE_PUBLICATION_DATE');
  }
  const context=observation.context;
  switch(observation.kind){
    case 'USURY_LIMIT':
    case 'LEGAL_RATE':
      // Legal effective dates may precede publication; applicability is REGULA's responsibility.
      interval(context?.validity,'VALIDITY_PERIOD',issues);break;
    case 'MARKET_RATE':
    case 'FX_RATE':{
      const observed=day(context?.observedOn);
      if(observed===null) issues.push('INVALID_OBSERVATION_DATE');
      else if(published!==null && observed>published) issues.push('OBSERVATION_AFTER_PUBLICATION');
      break;
    }
    case 'ECONOMIC_INDEX':
      // A preliminary release can refer to an unfinished reporting period.
      interval(context?.referencePeriod,'REFERENCE_PERIOD',issues);break;
    default: issues.push('UNKNOWN_OBSERVATION_KIND');
  }
  return result();
}

// Shared exact timestamp parser for candidate revision history (UTC nanoseconds).
export { instant as parseFinancialTimestampNs };
