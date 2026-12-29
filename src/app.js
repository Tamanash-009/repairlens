import {categories,safetyOptions,conditionOptions,currencies,uid,blankLine,blankQuote,blankCase,demoCase,parseMoney,money,calculateQuote,quoteComparison,warnings,readiness,makeReport,photoProblem,withoutCase,normalizeStore} from './core.js';
const $=id=>document.getElementById(id);
const key='repairlens.v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let store;
let readFailed=false;
try {let raw=localStorage.getItem(key); if(raw){store=normalizeStore(JSON.parse(raw));if(!store)readFailed=true;}} catch {readFailed=true;}
if(!store){const first=demoCase(); store={cases:[first],active:first.id};}
const active=()=>store.cases.find(c=>c.id===store.active);
let page='intake', includeQuotes=true, toastTimer, installPrompt;
// Keep photo feedback beside the actual input, including after switching steps.
const photoFeedback=new Map(), photoBusy=new Set();
function showPhotoFeedback(c,message=''){
 if(message)photoFeedback.set(c.id,message);else photoFeedback.delete(c.id);
 if(active().id===c.id)refreshPhotoFeedback();
}
function refreshPhotoFeedback(){
 const c=active(), el=$('photoFeedback');
 if(el)el.textContent=photoFeedback.get(c.id)||'';
 if($('photoInput'))$('photoInput').disabled=photoBusy.has(c.id);
}
function toast(message){$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',4000);}
function save(){
 if(readFailed){$('saveState').innerHTML='<i></i> Unsaved workspace';return false;}
 try {localStorage.setItem(key,JSON.stringify(store));$('saveState').innerHTML='<i></i> Saved on device';return true;}
 catch {$('saveState').innerHTML='<i></i> Unsaved changes';toast('Storage unavailable or full. Your changes are in memory; export before closing.');return false;}
}
if(!readFailed)save();
const opts=(values,chosen)=>values.map(v=>`<option${v===chosen?' selected':''} value="${esc(v)}">${esc(v)}</option>`).join('');
const input=(key,label,value,placeholder='',extra='')=>`<div class="field"><label for="${key}">${label}</label><input id="${key}" data-field="${key}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${extra}></div>`;
const area=(key,label,value,placeholder='')=>`<div class="field"><label for="${key}">${label}</label><textarea id="${key}" data-field="${key}" placeholder="${esc(placeholder)}" maxlength="1400">${esc(value)}</textarea></div>`;
const select=(key,label,value,values)=>`<div class="field"><label for="${key}">${label}</label><select id="${key}" data-field="${key}">${opts(values,value)}</select></div>`;
function tags(values,c,key){return values.map(v=>`<label class="tag"><input type="checkbox" data-array="${key}" value="${esc(v)}" ${c[key].includes(v)?'checked':''}>${esc(v)}</label>`).join('')}
function renderSidebar(){
 $('caseSelect').innerHTML=store.cases.map(c=>`<option value="${esc(c.id)}" ${c.id===store.active?'selected':''}>${esc(c.title||'Untitled repair case')}</option>`).join('');
 $('caseStatus').textContent=store.cases.length+' saved case'+(store.cases.length!==1?'s':'')+' · Local only';
 $('caseLabel').textContent=active().sample?'SAMPLE CASE':'CASE WORKSPACE'; $('sampleStart').hidden=!active().sample;
}
function summary(){
 const c=active(),p=readiness(c),comparison=quoteComparison(c.quotes,c.budget);
 $('summary').innerHTML=`<div class="summary-card"><div class="summary-kicker">CASE AT A GLANCE</div><h2>${esc(c.title||'Untitled repair')}</h2><p class="summary-sub">${esc(c.model||c.device)} · ${c.photos.length} local photo${c.photos.length!==1?'s':''}</p><div class="summary-line"><span>Handoff readiness</span><span>${p.done} / ${p.total}</span></div><div class="progress" role="progressbar" aria-label="Documentation complete" aria-valuenow="${p.done}" aria-valuemin="0" aria-valuemax="${p.total}"><div style="width:${p.done/p.total*100}%"></div></div><div class="checklist">${p.checks.map(([name,done])=>`<div class="check ${done?'done':''}"><span class="dot" aria-label="${done?'Recorded':'Missing'}">${done?'✓':'·'}</span>${esc(name)}</div>`).join('')}</div><button class="primary" data-jump="handoff">Preview handoff →</button><p class="tiny">The checklist measures documentation only, not repair safety or likelihood of success.</p></div>
 <div class="summary-card"><div class="summary-kicker">QUOTED COST</div><h2>${comparison.min==null?'Not confirmed':esc(money(comparison.min,c.currency))}</h2><p class="summary-sub">${comparison.min==null?'No complete total recorded':'Lowest complete quote · '+comparison.unresolved+' incomplete'}</p><div class="summary-line"><span>Target budget</span><span>${esc(money(comparison.budget,c.currency))}</span></div><p class="tiny">Prices are entered by you. An estimate is not a recommendation.</p></div>`;
}
function intake(){
 const c=active();
 $('page').innerHTML=`<div class="panel"><div class="panel-head"><div><h2>Device & symptoms</h2><p>Describe what happened, not what you think caused it.</p></div><span class="sectioncode">01 / FACTS</span></div>
 ${input('title','Case name',c.title,'e.g. Laptop display check','maxlength="80"')}
 <div class="fields-2">${select('device','Device type',c.device,['Laptop','Phone','Tablet','Desktop','Camera','Other'])}${input('model','Model (without serial no.)',c.model,'e.g. 14-inch notebook','maxlength="100"')}</div>
 ${area('symptoms','Observed symptoms',c.symptoms,'When does the issue occur? Any error messages?')}
 ${area('context','History & visible condition',c.context,'When did it start? Any visible damage or prior repair?')}
 <span class="label">Visible condition</span><div class="tag-list">${tags(conditionOptions,c,'condition')}</div>
 <div class="fields-2">${select('priority','Your repair priority',c.priority,['Restore function','Preserve existing data','Minimize total cost','Understand repair options'])}${input('budget','Target budget (optional)',c.budget,'e.g. 5000','inputmode="decimal" maxlength="13"')}</div>
 ${select('currency','Currency for all quotes',c.currency,currencies)}</div>
 <div class="panel"><div class="panel-head"><div><h2>Safety & condition evidence</h2><p>Record observations only. Do not open the device or attempt unsafe tests.</p></div><span class="sectioncode">02 / RECORD</span></div>
 <fieldset style="border:0;margin:0;padding:0"><legend class="label">Anything that needs additional caution?</legend><div class="hazard-list">${safetyOptions.map(([v,label])=>`<label><input type="checkbox" data-array="hazards" value="${v}" ${c.hazards.includes(v)?'checked':''}>${esc(label)}</label>`).join('')}</div></fieldset>
 <div id="safetyMessage"></div><div class="field" style="margin-top:22px"><label for="photoInput">Condition photos <small>Optional · private · not in export</small></label><div class="file-drop"><span>Up to 4 JPEG, PNG or WebP images.<br>12 MB max input each; resized on device.</span><label for="photoInput">＋ Add photo</label><input id="photoInput" class="sr-only" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Add condition photos" aria-describedby="photoFeedback" multiple></div><p id="photoFeedback" class="photo-feedback" role="status" aria-live="polite" aria-atomic="true"></p><div id="gallery" class="gallery"></div></div><p class="hint">Avoid photographing account details, serial numbers, ID cards, or other private information.</p>
 </div><div class="next-row"><button class="primary" data-jump="quotes">Next: compare quotes →</button></div>`;
 refreshSafety();refreshGallery();refreshPhotoFeedback();
}
function refreshSafety(){if(!$('safetyMessage'))return;const messages=warnings(active());$('safetyMessage').innerHTML=messages.length?`<div role="alert" class="callout danger">${messages.map(x=>'<p>'+esc(x)+'</p>').join('')}</div>`:'<div class="callout">No safety flags selected. This does not certify that the device is safe. If unsure, consult a qualified repair provider.</div>';}
function refreshGallery(){if(!$('gallery'))return;$('gallery').innerHTML=active().photos.map((p,i)=>`<div class="photo"><img src="${esc(p.data)}" alt="Condition photo ${i+1}"><button data-remove-photo="${esc(p.id)}">Remove photo ${i+1}</button></div>`).join('');}
function quoteCard(q,i){
 const lineHTML=q.items.map((l,j)=>`<div class="line-row" data-line="${esc(l.id)}"><div><label for="desc-${esc(l.id)}">Line ${j+1} description</label><input id="desc-${esc(l.id)}" data-linefield="description" value="${esc(l.description)}" maxlength="100" placeholder="Display part"></div><div><label for="cat-${esc(l.id)}">Category</label><select id="cat-${esc(l.id)}" data-linefield="category">${opts(categories,l.category)}</select></div><div><label for="amount-${esc(l.id)}">Amount</label><input id="amount-${esc(l.id)}" data-linefield="amount" value="${esc(l.amount)}" inputmode="decimal" maxlength="13" placeholder="Unknown"></div><button data-remove-line="${esc(l.id)}" aria-label="Remove line ${j+1}">×</button></div>`).join('');
 return `<article class="quote-card" data-quote="${esc(q.id)}"><div class="quote-title"><strong>QUOTE ${String(i+1).padStart(2,'0')}</strong><button class="text-btn" data-remove-quote="${esc(q.id)}">Remove quote</button></div><div class="field"><label for="name-${esc(q.id)}">Provider name or alias</label><input id="name-${esc(q.id)}" data-qfield="name" value="${esc(q.name)}" maxlength="80" placeholder="Shop A"></div>${lineHTML}<button class="add-row" data-add-line="${esc(q.id)}">＋ Add line item</button><div class="fields-2"><div class="field"><label for="tax-${esc(q.id)}">Tax status</label><select id="tax-${esc(q.id)}" data-qfield="taxMode"><option value="unknown" ${q.taxMode==='unknown'?'selected':''}>Not confirmed</option><option value="included" ${q.taxMode==='included'?'selected':''}>Included in listed prices</option><option value="extra" ${q.taxMode==='extra'?'selected':''}>Separate amount</option></select></div><div class="field" data-tax-field ${q.taxMode==='extra'?'':'hidden'}><label for="taxval-${esc(q.id)}">Additional tax</label><input id="taxval-${esc(q.id)}" data-qfield="tax" value="${esc(q.tax)}" inputmode="decimal" maxlength="13" placeholder="Unknown"></div></div>
 <div class="quote-totals" data-totals></div><p class="quote-flags" data-qflags></p>
 <div class="fields-2"><div class="field"><label for="warranty-${esc(q.id)}">Warranty (as stated)</label><input id="warranty-${esc(q.id)}" data-qfield="warranty" value="${esc(q.warranty)}" maxlength="80" placeholder="Not specified"></div><div class="field"><label for="days-${esc(q.id)}">Turnaround (days)</label><input id="days-${esc(q.id)}" data-qfield="days" value="${esc(q.days)}" inputmode="numeric" maxlength="4" placeholder="Not specified"></div></div><div class="field" style="margin-bottom:0"><label for="notes-${esc(q.id)}">Scope, caveats & questions</label><textarea id="notes-${esc(q.id)}" data-qfield="notes" maxlength="600" placeholder="What's included or still uncertain?">${esc(q.notes)}</textarea></div></article>`;
}
function quotes(){
 const c=active();
 $('page').innerHTML=`<div class="panel"><div class="panel-head"><div><h2>Cost comparison</h2><p>Compare like with like. Unknown prices are never counted as zero.</p></div><span class="sectioncode">03 / REVIEW</span></div><div id="comparison"></div></div><div class="panel"><div class="panel-head"><div><h2>Written quotes</h2><p>Add the prices and terms a provider gave you. Currency: ${esc(c.currency)}.</p></div><button class="secondary" id="addQuote">＋ Quote</button></div>${c.quotes.length?c.quotes.map(quoteCard).join(''):'<div class="empty"><strong>No quotes yet</strong>Add a quote when a provider gives you an estimate. You can still prepare a handoff without prices.</div>'}</div><div class="next-row"><button class="secondary" data-jump="intake">← Document</button><button class="primary" data-jump="handoff">Next: handoff →</button></div>`;
 refreshQuotes();
}
function refreshQuotes(){
 const c=active(),r=quoteComparison(c.quotes,c.budget);
 if(!$('comparison'))return;
 $('comparison').innerHTML=r.rows.length?`<div class="compare-list">${r.rows.map(row=>`<div class="compare-row ${row.complete&&r.rankable&&row.total===r.min?'lowest':''}"><div><strong>${esc(row.name)}</strong><span>${row.complete?(r.rankable&&row.total===r.min?'Lowest complete quote':'Complete total'):'Incomplete total'}${r.budget!==null&&row.complete?(row.total>r.budget?' · Over budget':' · Within budget'):''}</span></div><div class="compare-price">${row.complete?esc(money(row.total,c.currency)):esc(money(row.subtotal,c.currency))+'<span>known only</span>'}</div></div>`).join('')}</div><p class="hint">${r.delta===null?'Two complete quotes are needed to calculate the price spread.':'Spread between complete totals: '+esc(money(r.delta,c.currency))+'.'} ${r.unresolved?' '+r.unresolved+' incomplete quote(s) are excluded from the lowest-price calculation.':''} A lower price does not prove equal parts, work quality or warranty.</p>`:'<div class="empty"><strong>Ready for your first quote</strong>Enter prices below to see confirmed totals, budget fit and a comparison.</div>';
 for(const el of document.querySelectorAll('[data-quote]')){
 const q=c.quotes.find(q=>q.id===el.dataset.quote); if(!q)continue;
 const t=calculateQuote(q);
 el.querySelector('[data-totals]').innerHTML=`<div><span>Known subtotal</span><strong>${esc(money(t.subtotal,c.currency))}</strong></div><div style="text-align:right"><span>${t.complete?'Complete total':'Total pending'}</span><strong>${t.complete?esc(money(t.total,c.currency)):'—'}</strong></div>`;
 el.querySelector('[data-qflags]').textContent=[t.unknown?'Missing or invalid amount(s): '+t.unknown:'',t.tax===null?'Tax unresolved':'',t.invalid?'Use a nonnegative amount with up to 2 decimals':''].filter(Boolean).join(' · ');
 el.querySelector('[data-tax-field]').hidden=q.taxMode!=='extra';
 }
}
function handoff(){
 const c=active();
 $('page').innerHTML=`<div class="panel"><div class="panel-head"><div><h2>Share the repair facts</h2><p>A readable owner record you can take to a technician, without creating an account.</p></div><span class="sectioncode">04 / EXPORT</span></div>
 <div class="callout">Review every field before sharing. Private photos stay on this device and are not exported. Do not include serial numbers, passwords, contact details, or payment information.</div>
 <label class="tag" style="margin:14px 0"><input id="includeQuotes" type="checkbox" ${includeQuotes?'checked':''}> Include quote comparison and budget</label>
 <p class="label">Text preview</p><pre id="report" class="report"></pre><div class="next-row"><button class="secondary" id="copyReport">Copy text</button><button class="primary" id="downloadReport">Download .md ↓</button></div><p class="hint">Copy or download only. Nothing is automatically sent to a repair provider.</p>
 </div><div class="panel"><div class="panel-head"><div><h2>Before you authorize work</h2><p>Use these questions as a conversation guide, not repair instructions.</p></div></div><div class="checklist"><div class="check"><span class="dot">?</span>Is the work necessary, and can it preserve my data?</div><div class="check"><span class="dot">?</span>Are parts, labour, diagnosis and tax included?</div><div class="check"><span class="dot">?</span>What warranty applies? How will additional charges be approved?</div></div><div class="next-row"><button class="secondary" data-jump="quotes">← Review quotes again</button></div></div>`;
 refreshReport();
}
function refreshReport(){if($('report'))$('report').textContent=makeReport(active(),{includeQuotes});}
const titles={intake:['Before the repair.','Capture the facts so the next conversation is clearer.'],quotes:['Know the full cost.','See what is confirmed, unknown and over your budget.'],handoff:['Make it clear.','Take a concise, owner-written record to the repair provider.']};
function render(){renderSidebar();$('heading').textContent=titles[page][0];$('subheading').textContent=titles[page][1];document.querySelectorAll('[data-page]').forEach(b=>{if(b.dataset.page===page)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});({intake,quotes,handoff}[page])();summary();}
function jump(to){page=to;render();window.scrollTo({top:0,behavior:'instant'});$('heading').setAttribute('tabindex','-1');$('heading').focus({preventScroll:true});}
function mutate(nextPage){const saved=save();renderSidebar();summary();if(nextPage)({intake,quotes,handoff}[page])();else {refreshQuotes();refreshSafety();refreshReport();}return saved;}
function openCase(c){store.cases.push(c);store.active=c.id;save();jump('intake');toast('Case opened. Other saved cases are unchanged.');}
$('menu').onclick=()=>{const open=$('dropdown').hidden;$('dropdown').hidden=!open;$('menu').setAttribute('aria-expanded',String(open));};
function closeMenu(){$('dropdown').hidden=true;$('menu').setAttribute('aria-expanded','false');}
$('caseSelect').onchange=e=>{store.active=e.target.value;save();jump('intake');};
$('sampleStart').onclick=$('asideNew').onclick=$('newCase').onclick=()=>{closeMenu();openCase(blankCase());};
$('demo').onclick=()=>{closeMenu();openCase(demoCase());};
$('deleteCase').onclick=()=>{
 closeMenu();
 const c=active();
 if(readFailed){toast('Saved data could not be opened. No case was deleted.');return;}
 if(photoBusy.has(c.id)){toast('Wait for photo processing before removing this case.');return;}
 if(!confirm('Delete the selected case from this browser, including its stored photos? Other cases are unchanged. Export anything you need first.'))return;
 const candidate=withoutCase(store,c.id);
 // Commit storage first; do not claim deletion or change in-memory records if persistence fails.
 try{
  if(localStorage.getItem(key)!==JSON.stringify(store)){toast('Saved data changed or was not saved. No case was deleted. Reload before trying again.');return;}
  localStorage.setItem(key,JSON.stringify(candidate));
 }
 catch{toast('Could not save the deletion. No case was deleted.');return;}
 store=candidate;photoFeedback.delete(c.id);jump('intake');$('saveState').innerHTML='<i></i> Saved on device';toast('Selected local case removed. Other cases are unchanged.');
};
const about=`<h2>How RepairLens works</h2><p>Prepare a clear conversation with a repair shop. Start with facts, record estimates, then export a concise handoff.</p><ol><li><strong>Document</strong> the device, symptoms and visible condition. Add optional photos, never serial numbers.</li><li><strong>Compare</strong> itemized estimates. Unknown prices and taxes stay unknown, not zero.</li><li><strong>Handoff</strong> a reviewed text file or copy it. Photos never leave the workspace automatically.</li></ol><p>The sample is fictional and prices are illustrative. Start a new case for your device. You can switch cases anytime.</p>`;
const privacy=`<h2>Privacy & safety</h2><p>Records live in this browser's local storage. Photos are resized on-device and stored in the same workspace; they are not included in exports. No backend, account, analytics, AI calls or synchronization. Use Menu → Delete selected local case to explicitly remove that case and its stored photos. Other cases are unchanged. Clearing site data or using private browsing may remove records.</p><p>This browser-level storage is not encryption. Anyone with access to your browser profile may see your records. Do not enter credentials, personal IDs, financial information or serial numbers. Always review exported text.</p><p>This app does not diagnose faults, authorize repairs, set market prices or certify device safety. Seek qualified service for electrical hazards, battery damage, liquid exposure or critical data.</p>`;
function info(html){closeMenu();$('infoContent').innerHTML=html;$('infoDialog').showModal();}
$('overview').onclick=()=>info(about);$('privacy').onclick=$('helpLink').onclick=()=>info(privacy);$('closeInfo').onclick=()=>$('infoDialog').close();
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.header-actions'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.page||b.dataset.jump){jump(b.dataset.page||b.dataset.jump);return;}
 const c=active();
 if(b.id==='addQuote'){if(c.quotes.length>=8){toast('Maximum 8 quotes per case.');return;}c.quotes.push(blankQuote());mutate(true);document.querySelector('[data-quote]:last-child input')?.focus();}
 if(b.dataset.addLine){const q=c.quotes.find(q=>q.id===b.dataset.addLine);if(q.items.length>=20){toast('Maximum 20 line items per quote.');return;}q.items.push(blankLine());mutate(true);}
 if(b.dataset.removeLine){const q=c.quotes.find(q=>q.id===b.closest('[data-quote]').dataset.quote);if(confirm('Remove this line item from the current quote?')){q.items=q.items.filter(l=>l.id!==b.dataset.removeLine);mutate(true);}}
 if(b.dataset.removeQuote&&confirm('Remove this quote from the current case?')){c.quotes=c.quotes.filter(q=>q.id!==b.dataset.removeQuote);mutate(true);}
 if(b.dataset.removePhoto&&confirm('Remove this local photo from the current case?')){c.photos=c.photos.filter(p=>p.id!==b.dataset.removePhoto);mutate();refreshGallery();}
 if(b.id==='downloadReport'){const blob=new Blob([makeReport(c,{includeQuotes})],{type:'text/markdown;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='repairlens-handoff.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Handoff downloaded. Review it before sharing.');}
 if(b.id==='copyReport')navigator.clipboard?.writeText(makeReport(c,{includeQuotes})).then(()=>toast('Handoff copied. Review it before sharing.'),()=>toast('Clipboard unavailable. Download the file instead.'))??toast('Clipboard unavailable. Download the file instead.');
});
document.addEventListener('input',e=>{
 const t=e.target,c=active();if(t.matches('input[type=checkbox],input[type=file]'))return;
 if(t.dataset.field){if(t.dataset.field==='currency'&&c.quotes.length&&t.value!==c.currency&&!confirm('Changing currency only changes the displayed currency. No conversion is performed. Continue?')){t.value=c.currency;return;}c[t.dataset.field]=t.value;mutate();}
 if(t.dataset.qfield){const q=c.quotes.find(q=>q.id===t.closest('[data-quote]').dataset.quote);q[t.dataset.qfield]=t.dataset.qfield==='days'?t.value.replace(/\D/g,''):t.value;if(t.dataset.qfield==='days')t.value=q.days;mutate();}
 if(t.dataset.linefield){const q=c.quotes.find(q=>q.id===t.closest('[data-quote]').dataset.quote),l=q.items.find(l=>l.id===t.closest('[data-line]').dataset.line);l[t.dataset.linefield]=t.value;mutate();}
});
document.addEventListener('change',async e=>{
 const t=e.target,c=active();
 if(t.dataset.array){const a=c[t.dataset.array];c[t.dataset.array]=t.checked?[...new Set([...a,t.value])]:a.filter(x=>x!==t.value);mutate();}
 if(t.id==='includeQuotes'){includeQuotes=t.checked;refreshReport();}
 if(t.id==='photoInput'){
  const files=[...t.files];t.value='';
  if(!files.length)return;
  if(photoBusy.has(c.id))return;
  if(c.photos.length+files.length>4){showPhotoFeedback(c,'No photos added. Use up to four photos per case. Existing photos are unchanged.');return;}
  photoBusy.add(c.id);showPhotoFeedback(c,'Checking selected photos…');
  let added=0;
  const rejected=[];
  try{
   for(let i=0;i<files.length;i++){
    const file=files[i], reason=photoProblem(file);
    if(reason){rejected.push('Photo '+(i+1)+': '+reason);continue;}
    try{const data=await compressPhoto(file);if(c.photos.length>=4){rejected.push('Photo '+(i+1)+': four-photo limit reached.');continue;}c.photos.push({id:uid(),data});added++;}
    catch{rejected.push('Photo '+(i+1)+': could not read the image. Try another JPEG, PNG or WebP.');}
   }
   const saved=added?mutate():true;
   if(active().id===c.id)refreshGallery();
   showPhotoFeedback(c,[added?added+' photo'+(added===1?'':'s')+' added'+(saved?'.':' in memory; storage was not saved.'):'No photos added. Existing photos are unchanged.',...rejected].join(' '));
  }finally{photoBusy.delete(c.id);if(active().id===c.id)refreshPhotoFeedback();}
 }
});
async function compressPhoto(file){
 const img=await createImageBitmap(file);const scale=Math.min(1,1000/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();return canvas.toDataURL('image/jpeg',0.68);
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});
$('install').onclick=async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('install').hidden=true;}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
render();
if(readFailed){$('saveState').innerHTML='<i></i> Unsaved workspace';toast('Existing saved data could not be opened. It has not been overwritten. Export any new notes before closing.');}
requestAnimationFrame(()=>setTimeout(()=>$('boot').classList.add('done'),220));
