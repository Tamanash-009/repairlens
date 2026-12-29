import test from 'node:test';
import assert from 'node:assert/strict';
import {blankCase,blankQuote,blankLine,demoCase,parseMoney,money,calculateQuote,quoteComparison,warnings,readiness,makeReport,normalizeStore,validatePhonePhoto,photoProblem,withoutCase} from '../src/core.js';
test('decimal input converts to exact minor units; rejects negatives, malformed and excessive precision',()=>{
 assert.equal(parseMoney('001.09'),109);assert.equal(parseMoney('10.1'),1010);assert.equal(parseMoney('0'),0);
 for(const s of ['','-2','1.234','five','1e3','1,000',null,'10000000000'])assert.equal(parseMoney(s),null);
});
test('known included tax and separate tax produce exact totals',()=>{
 const c=demoCase();assert.equal(calculateQuote(c.quotes[0]).total,280000);assert.equal(calculateQuote(c.quotes[1]).total,501500);
});
test('unquoted tax prevents final total and missing price never treated as zero',()=>{
 const q=blankQuote();q.items[0].amount='12.34';assert.equal(calculateQuote(q).subtotal,1234);assert.equal(calculateQuote(q).total,null);
 q.taxMode='included';q.items.push(blankLine());assert.equal(calculateQuote(q).total,null);assert.equal(calculateQuote(q).unknown,1);
});
test('free quoted item is valid but empty line list is incomplete',()=>{
 const q=blankQuote();q.taxMode='included';q.items[0].amount='0';assert.equal(calculateQuote(q).total,0);
 q.items=[];assert.equal(calculateQuote(q).total,null);
});
test('incomplete lower quote excluded from ranking and spread',()=>{
 const c=demoCase(),q=blankQuote();q.items[0].amount='1';c.quotes.push(q);
 const r=quoteComparison(c.quotes,c.budget);assert.equal(r.min,280000);assert.equal(r.delta,221500);assert.equal(r.unresolved,1);
});
test('one complete quote cannot rank against incomplete quotes',()=>{const c=demoCase();c.quotes[1].taxMode='unknown';let r=quoteComparison(c.quotes,'');assert.equal(r.rankable,false);assert.equal(r.delta,null);});
test('safety flags show cautious messages without diagnosis',()=>{const c=blankCase();c.hazards=['battery','liquid','data'];const w=warnings(c);assert.equal(w.length,3);assert.match(w[0],/Stop using or charging/);assert.match(w[1],/Do not charge or power on/);});
test('report omits photos, IDs, quote and budget when opt-out chosen',()=>{
 const c=demoCase();c.photos=[{id:'photo-id-private',data:'data:image/jpeg;base64,PRIVATEVALUE'}];const full=makeReport(c);assert.match(full,/Sample shop A/);assert.doesNotMatch(full,/PRIVATEVALUE|photo-id-private/);
 const minimal=makeReport(c,{includeQuotes:false});assert.doesNotMatch(minimal,/Sample shop|Budget:/);
});
test('readiness counts documentation, not safety',()=>{assert.equal(readiness(blankCase()).done,1);assert.equal(readiness(demoCase()).done,5);});
test('invalid storage is rejected; valid records preserve cases',()=>{const c=demoCase();assert.equal(normalizeStore({cases:[{}]}),null);assert.equal(normalizeStore({cases:[c],active:'missing'}).active,c.id);assert.equal(normalizeStore({cases:[c],active:c.id}).cases.length,1);});
test('photo type and size validation',()=>{assert.equal(validatePhonePhoto({type:'image/svg+xml',size:100}),false);assert.equal(validatePhonePhoto({type:'image/png',size:13*1024*1024}),false);assert.equal(validatePhonePhoto({type:'image/png',size:123}),true);});

test('photo error reasons distinguish empty, type and over-size without silently accepting',()=>{
 assert.match(photoProblem({type:'image/png',size:0}),/Empty/);
 assert.match(photoProblem({type:'image/png',size:12*1024*1024+1}),/12 MB/);
 assert.match(photoProblem({type:'image/svg+xml',size:100}),/Unsupported/);
 assert.equal(photoProblem({type:'image/webp',size:12*1024*1024}),'');
});
test('remove one explicitly selected local case preserves unrelated records and their photos',()=>{
 const a=blankCase(),b=blankCase();a.photos=[{id:'a',data:'data:image/jpeg;base64,syntheticA'}];b.photos=[{id:'b',data:'data:image/jpeg;base64,syntheticB'}];
 const prior={active:a.id,cases:[a,b]},after=withoutCase(prior,a.id);
 assert.deepEqual(after.cases,[b]);assert.equal(after.active,b.id);assert.equal(prior.cases.length,2);assert.equal(prior.cases[0].photos.length,1);
 assert.equal(withoutCase(prior,'missing'),prior);
});
test('deleting final case creates an empty workspace with a valid active id',()=>{
 const a=demoCase(),after=withoutCase({cases:[a],active:a.id},a.id);
 assert.equal(after.cases.length,1);assert.equal(after.cases[0].sample,false);assert.equal(after.cases[0].photos.length,0);assert.equal(after.cases[0].quotes.length,0);assert.equal(after.active,after.cases[0].id);assert.ok(normalizeStore(after));
});
