import test from 'node:test';
import assert from 'node:assert/strict';
import {checkFinancialObservationChronology as check} from './financial-observation.mjs';
const b={kind:'USURY_LIMIT',publishedOn:'2027-01-02',publishedAt:'2027-01-02T10:00:00.123456789Z',retrievedAt:'2027-01-02T10:00:00.123456789Z',context:{validity:{from:'2027-01-01',toExclusive:'2027-04-01'}}};
test('retroactive validity and exact timestamps allowed, not authorization',()=>{
 const r=check(b);assert.equal(r.validChronology,true);assert.equal(r.qualification,'UNQUALIFIED');assert.equal(r.authorization,'NONE');assert.equal(r.activation,false);
});
for(const [name,patch,issue] of [
 ['reversed interval',{context:{validity:{from:'2027-04-01',toExclusive:'2027-01-01'}}},'VALIDITY_PERIOD_EMPTY_OR_REVERSED'],
 ['empty interval',{context:{validity:{from:'2027-01-01',toExclusive:'2027-01-01'}}},'VALIDITY_PERIOD_EMPTY_OR_REVERSED'],
 ['invalid date',{publishedOn:'2027-02-31'},'INVALID_PUBLICATION_DATE'],
 ['invalid timestamp',{retrievedAt:'2027-01-02'},'INVALID_RETRIEVAL_TIMESTAMP'],
 ['unknown timezone',{retrievedAt:'2027-01-02T10:00:00-00:00'},'INVALID_RETRIEVAL_TIMESTAMP'],
 ['one nanosecond early',{retrievedAt:'2027-01-02T10:00:00.123456788Z'},'COLLECTION_BEFORE_PUBLICATION'],
 ['publication local date mismatch',{publishedOn:'2027-01-01'},'PUBLICATION_DATE_INCONSISTENT'],
 ['collection more than prior day',{publishedAt:undefined,retrievedAt:'2026-12-31T23:59:59Z'},'COLLECTION_BEFORE_PUBLICATION_DATE'],
 ['future observation',{kind:'MARKET_RATE',context:{observedOn:'2027-01-03'}},'OBSERVATION_AFTER_PUBLICATION'],
 ['invalid economic period',{kind:'ECONOMIC_INDEX',context:{referencePeriod:{from:'2027-02-01',toExclusive:'2027-01-01'}}},'REFERENCE_PERIOD_EMPTY_OR_REVERSED'],
 ['unknown kind',{kind:'OTHER'},'UNKNOWN_OBSERVATION_KIND']
]){
 test(name,()=>{const r=check({...b,...patch});assert.equal(r.validChronology,false);assert.ok(r.issues.includes(issue));assert.equal(r.authorization,'NONE');});
}
test('offset equivalent instants',()=>assert.equal(check({...b,retrievedAt:'2027-01-02T11:00:00.123456789+01:00'}).validChronology,true));
test('date-only does not invent time',()=>{const r=check({...b,publishedAt:undefined});assert.equal(r.validChronology,true);assert.ok(r.warnings.includes('PUBLICATION_TIME_UNKNOWN'));assert.equal(r.authorization,'NONE');});
test('open-ended validity',()=>assert.equal(check({...b,context:{validity:{from:'2027-01-01',toExclusive:null}}}).validChronology,true));
test('economic flash observation may precede period end',()=>assert.equal(check({...b,kind:'ECONOMIC_INDEX',context:{referencePeriod:{from:'2027-01-01',toExclusive:'2027-02-01'}}}).validChronology,true));
test('invalid input denied',()=>assert.equal(check(null).validChronology,false));
