import test from 'node:test';
import assert from 'node:assert/strict';
import {selectFinancialRevision as select} from './financial-revisions.mjs';
const base={schemaVersion:1,seriesId:'DEMO-SERIES',observationId:'DEMO-1',revision:1,qualification:'UNQUALIFIED',authorization:'NONE',activation:false,usageRights:'UNVERIFIED',kind:'USURY_LIMIT',value:'4.1234',unit:'PERCENT',publishedOn:'2027-01-02',publishedAt:'2027-01-02T10:00:00Z',retrievedAt:'2027-01-02T10:01:00Z',source:{sourceId:'DEMO',documentRef:'synthetic',evidenceRef:'DEMO-E1'},context:{scope:{jurisdiction:'DEMO',regimeId:'R',regimeVersion:1,categoryId:'C',categoryVersion:1},validity:{from:'2027-01-01',toExclusive:'2027-04-01'},comparisonRate:'TAEG',currency:'EUR'}};
const second={...base,observationId:'DEMO-2',revision:2,supersedesObservationId:'DEMO-1',value:'4.23',publishedOn:'2027-01-03',publishedAt:'2027-01-03T10:00:00Z',retrievedAt:'2027-01-03T10:05:00Z'};
const now='2027-01-04T00:00:00Z';
const denied=(records,reason,knownAt=now)=>{const r=select(records,knownAt);assert.equal(r.status,'INDETERMINATE');assert.equal(r.reason,reason);assert.equal(r.authorization,'NONE');assert.equal('value' in r,false);assert.equal('observationId' in r,false);};
test('original known until correction collected, even after its publication',()=>{
 const r=select([second,base],'2027-01-03T10:04:59.999999999Z');assert.equal(r.observationId,'DEMO-1');assert.equal(r.revision,1);assert.equal(r.authorization,'NONE');assert.equal(r.qualification,'UNQUALIFIED');assert.equal(r.activation,false);assert.equal('value' in r,false);
});
test('correction becomes known at collection boundary',()=>assert.equal(select([base,second],second.retrievedAt).observationId,'DEMO-2'));
test('not known before first collection',()=>denied([base,second],'NOT_YET_KNOWN','2027-01-02T10:00:00Z'));
test('identical duplicate idempotent including key order',()=>assert.equal(select([base,second,Object.fromEntries(Object.entries(base).reverse())],now).revision,2));
test('same id different content rejected',()=>denied([base,{...base,value:'5'}],'OBSERVATION_ID_CONFLICT'));
test('two different ids at same revision rejected',()=>denied([base,{...base,observationId:'FORK'}],'REVISION_CONFLICT'));
test('forked revision rejected even before fork known',()=>denied([base,second,{...second,observationId:'FORK'}],'REVISION_CONFLICT',base.retrievedAt));
test('gap rejected',()=>denied([base,{...second,revision:3}],'REVISION_GAP'));
test('missing root rejected',()=>denied([second],'REVISION_GAP'));
test('root must not claim predecessor',()=>denied([{...base,supersedesObservationId:'UNKNOWN'}],'UNEXPECTED_PREDECESSOR'));
test('incorrect predecessor rejected',()=>denied([base,{...second,supersedesObservationId:'UNKNOWN'}],'INVALID_PREDECESSOR'));
test('retrieval chronology cannot regress',()=>denied([base,{...second,publishedOn:base.publishedOn,publishedAt:base.publishedAt,retrievedAt:base.publishedAt}],'REVISION_CHRONOLOGY_CONFLICT'));
test('publication chronology cannot regress',()=>denied([base,{...second,publishedOn:'2027-01-01',publishedAt:'2027-01-01T10:00:00Z'}],'REVISION_CHRONOLOGY_CONFLICT'));
test('different series cannot share a revision chain',()=>denied([base,{...second,seriesId:'OTHER'}],'MIXED_OBSERVATION_IDENTITY'));
test('category or effective start change requires distinct chain',()=>{
 denied([base,{...second,context:{...second.context,scope:{...second.context.scope,categoryId:'OTHER'}}}],'MIXED_OBSERVATION_IDENTITY');
 denied([base,{...second,context:{...second.context,validity:{...second.context.validity,from:'2027-01-02'}}}],'MIXED_OBSERVATION_IDENTITY');
});
test('legal period end correction stays in same identity',()=>assert.equal(select([base,{...second,context:{...second.context,validity:{...second.context.validity,toExclusive:'2027-03-01'}}}],now).revision,2));
test('authorization and commercial claims rejected',()=>{
 for(const patch of [{authorization:'ALLOW'},{activation:true},{qualification:'QUALIFIED'},{usageRights:'COMMERCIAL'}])denied([{...base,...patch}],'INVALID_CANDIDATE');
});
test('restricted candidate returns only non-authorizing reference',()=>{
 const r=select([{...base,usageRights:'RESTRICTED'}],now);assert.equal(r.usageRights,'RESTRICTED');assert.equal(r.authorization,'NONE');assert.equal('value' in r,false);
});
test('invalid cutoff and empty chain rejected',()=>{denied([base],'INVALID_KNOWLEDGE_TIMESTAMP','2027-01-02');denied([],'INVALID_OR_EMPTY_CHAIN');});
test('input immutable and results deterministic',()=>{
 const before=JSON.stringify([base,second]);assert.deepEqual(select([base,second],now),select([second,base],now));assert.equal(JSON.stringify([base,second]),before);
});
