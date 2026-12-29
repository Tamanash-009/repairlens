export const categories = ['Part','Labour','Diagnostic','Other'];
export const safetyOptions = [
  ['heat','Unusual heat, burning smell or smoke'],
  ['battery','Physical swelling, leaking battery or damaged enclosure'],
  ['liquid','Recent liquid exposure'],
  ['data','Irreplaceable data or lack of backup']
];
export const conditionOptions = ['Scratches','Cracked glass','Dents','Loose hinge','Chipped casing','Missing screws','Visible liquid marks'];
export const currencies = ['INR','USD','EUR','GBP'];
export function uid(){ return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2); }
export function blankLine(){return {id:uid(),description:'',category:'Part',amount:''};}
export function blankQuote(){return {id:uid(),name:'',items:[blankLine()],taxMode:'unknown',tax:'',warranty:'',days:'',notes:''};}
export function blankCase(){ return {id:uid(),sample:false,title:'',device:'Laptop',model:'',symptoms:'',context:'',condition:[],hazards:[],priority:'Restore function',budget:'',currency:'INR',photos:[],quotes:[],created:new Date().toISOString()}; }
export function demoCase(){let c=blankCase();return {...c,sample:true,title:'Laptop display check',device:'Laptop',model:'Example 14-inch notebook',symptoms:'Screen flickers when the lid moves. External display worked during normal use. No recent software changes noticed.',context:'Started three days ago. Small dent on the left corner from earlier use.',condition:['Dents'],priority:'Preserve existing data',budget:'5500',quotes:[
 {...blankQuote(),name:'Sample shop A',items:[{...blankLine(),description:'Display cable',category:'Part',amount:'1900'},{...blankLine(),description:'Fitting & inspection',category:'Labour',amount:'900'}],taxMode:'included',warranty:'30 days',days:'2',notes:'Cable compatibility to be confirmed.'},
 {...blankQuote(),name:'Sample shop B',items:[{...blankLine(),description:'Display assembly',category:'Part',amount:'3600'},{...blankLine(),description:'Installation',category:'Labour',amount:'650'}],taxMode:'extra',tax:'765',warranty:'90 days',days:'4',notes:'Panel replacement quoted; confirm why necessary.'}
 ]};}
export function parseMoney(value){
 const s = String(value ?? '').trim();
 if (!/^(?:\d{1,10})(?:\.\d{1,2})?$/.test(s)) return null;
 const [a,b='']=s.split('.');
 const n=Number(a)*100+Number(b.padEnd(2,'0'));
 return Number.isSafeInteger(n)?n:null;
}
export function money(cents,currency='INR'){if(cents==null)return 'Not specified'; return new Intl.NumberFormat('en-IN',{style:'currency',currency:currencies.includes(currency)?currency:'INR',maximumFractionDigits:2}).format(cents/100);}
export function calculateQuote(q){
 let subtotal=0,unknown=0,invalid=0;
 for(const line of q.items??[]){ let a=parseMoney(line.amount); if(a===null){unknown++;if(String(line.amount??'').trim())invalid++;} else subtotal+=a; }
 if(!(q.items??[]).length)unknown++;
 const taxMode=q.taxMode??'unknown';
 let tax=taxMode==='included'?0:taxMode==='extra'?parseMoney(q.tax):null;
 const total=unknown||tax===null?null:subtotal+tax;
 return {subtotal,unknown,invalid,tax,total,complete:total!==null};
}
export function quoteComparison(quotes,budget){
 const b=parseMoney(budget);
 let rows=quotes.map(q=>({...calculateQuote(q),id:q.id,name:q.name.trim()||'Unnamed quote'}));
 let complete=rows.filter(r=>r.complete);
 let min=complete.length?Math.min(...complete.map(r=>r.total)):null;
 return {rows,min,budget:b,rankable:complete.length>1,unresolved:rows.length-complete.length,delta:complete.length>1?Math.max(...complete.map(r=>r.total))-min:null};
}
export function warnings(c){
 const messages=[];
 if(c.hazards.includes('heat')||c.hazards.includes('battery'))messages.push('Stop using or charging the device. Keep away from flammable materials if safe to do so, and seek qualified help. If smoke or fire is present, move away and contact local emergency services.');
 if(c.hazards.includes('liquid'))messages.push('Do not charge or power on a liquid-exposed device to test it. Seek a qualified service provider.');
 if(c.hazards.includes('data'))messages.push('Tell the technician data preservation is important. Ask whether work may erase data; do not reset or share account credentials.');
 return messages;
}
export function readiness(c){
 const checks=[
  ['Device identified',Boolean(c.title.trim()&&c.model.trim())],
  ['Symptoms described',Boolean(c.symptoms.trim())],
  ['Repair priority selected',Boolean(c.priority)],
  ['Condition recorded',c.condition.length>0||Boolean(c.context.trim())],
  ['At least one complete quote',c.quotes.some(q=>calculateQuote(q).complete)]
 ];
 return {checks,done:checks.filter(([,yes])=>yes).length,total:checks.length};
}
export function makeReport(c,{includeQuotes=true}={}){
 const lines=['# RepairLens handoff','',`Device: ${c.device}`,`Model: ${c.model.trim()||'Not specified'}`,`Case: ${c.title.trim()||'Untitled'}`,'','## Reported symptoms',c.symptoms.trim()||'Not recorded','','## Context and visible condition',c.context.trim()||'No contextual notes',c.condition.length?c.condition.join(', '):'No condition tags recorded','','## Priorities',c.priority,...(includeQuotes?[`Budget: ${money(parseMoney(c.budget),c.currency)}`]:[]),'','## Safety flags'];
 if(c.hazards.length)lines.push(...c.hazards.map(h=>'- '+(safetyOptions.find(([id])=>h===id)?.[1]??h)),...warnings(c));else lines.push('No flags selected (not a safety certification).');
 if(includeQuotes){lines.push('','## Repair quotes (user-entered; not verified)');
 for(const q of c.quotes){const r=calculateQuote(q);lines.push('',`### ${q.name.trim()||'Unnamed quote'}`,...q.items.map(l=>`- ${l.description.trim()||l.category} (${l.category}): ${money(parseMoney(l.amount),c.currency)}`),`Known subtotal: ${money(r.subtotal,c.currency)}`,`Additional tax: ${q.taxMode==='included'?'Included in listed prices':r.tax==null?'Unknown':money(r.tax,c.currency)}`,`Total: ${r.complete?money(r.total,c.currency):'Incomplete — confirm missing amounts or tax'}`,`Warranty: ${q.warranty.trim()||'Not specified'}`,`Turnaround: ${q.days? q.days+' days':'Not specified'}`,q.notes.trim()? 'Quote notes: '+q.notes.trim():'');}
 if(!c.quotes.length)lines.push('No quotes recorded.');}
 lines.push('','## Questions to confirm','- Is the proposed work necessary, and can it preserve my data?','- Are all parts, labour, taxes and diagnostic fees included?','- Is there a written warranty and a process for additional charges?','','Photos are not included in this export. Review all text before sharing. Do not include passwords, passcodes, serial numbers or contact information.','This is an owner-supplied record, not a diagnosis or authorization to repair.');
 return lines.join('\n');
}
export function photoProblem(file){
 if(!file||!Number.isFinite(file.size)||file.size<=0)return 'Empty or unreadable image.';
 if(file.size>12*1024*1024)return 'File exceeds the 12 MB limit.';
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))return 'Unsupported image type. Use JPEG, PNG or WebP.';
 return '';
}
export function validatePhonePhoto(file){return photoProblem(file)==='';}
export function withoutCase(store,id){
 const cases=store.cases.filter(c=>c.id!==id);
 if(cases.length===store.cases.length)return store;
 if(!cases.length)cases.push(blankCase());
 return {cases,active:cases.some(c=>c.id===store.active)?store.active:cases[0].id};
}
export function normalizeStore(v){
 if(!v||typeof v!=='object'||!Array.isArray(v.cases))return null;
 if(!v.cases.length)return null;
 // Validate before accepting local persistence, including quote structure.
 if(!v.cases.every(c=>c&&typeof c.id==='string'&&['title','device','model','symptoms','context','priority','budget','currency'].every(k=>typeof c[k]==='string')&&Array.isArray(c.condition)&&Array.isArray(c.hazards)&&Array.isArray(c.photos)&&c.photos.every(p=>typeof p.id==='string'&&typeof p.data==='string'&&p.data.startsWith('data:image/jpeg;base64,'))&&Array.isArray(c.quotes)&&c.quotes.every(q=>typeof q.id==='string'&&['name','taxMode','tax','warranty','days','notes'].every(k=>typeof q[k]==='string')&&Array.isArray(q.items)&&q.items.every(l=>typeof l.id==='string'&&['description','category','amount'].every(k=>typeof l[k]==='string')))))return null;
 return v.cases.some(c=>c.id===v.active)?v:{cases:v.cases,active:v.cases[0].id};
}
