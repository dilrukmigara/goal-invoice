const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog'),key='goalInvoiceV1',esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),money=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),day=n=>new Date(Date.now()+19800000+n*86400000).toISOString().slice(0,10),copy=structuredClone
let db=JSON.parse(localStorage.getItem(key)||'null')||{biz:'Goal Digitals',contact:'071 018 0110\ngoaldigitals@gmail.com',docs:[],INV:1,QUO:1},d=db.draft,timer
function save(){db.draft=d;try{localStorage.setItem(key,JSON.stringify(db));return true}catch{alert('Storage full or unavailable. Export a backup now.');return false}}
function msg(m){$('#toast').hidden=false;$('#toast').textContent=m;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,2500)}
function fresh(t='INV'){return {t,name:'',info:'',date:day(0),due:day(14),lines:[['',1,'']],discount:0,paid:0,note:db.defaultNote??'Thank you for your business!',...branding()}}
function num(x){return x.id||x.t+'-'+String(db[x.t]).padStart(4,'0')}
function newDocument(t){if(d?.dirty&&!confirm('Replace current edits?'))return;d=fresh(t);edit()}
function tab(n){document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===n));scrollTo(0,0)}
function field(k,l,type='text',attr=''){return '<label>'+l+'<input name="'+k+'" type="'+type+'" value="'+esc(d[k])+'" '+attr+'></label>'}
function lines(){$('#items').innerHTML=d.lines.map((r,i)=>'<div class=line>'+r.map((v,j)=>'<label>'+(i?'':['Description','Qty','Rate (Rs.)'][j])+'<input required aria-label="'+['Description','Quantity','Rate'][j]+'" name="line'+i+'_'+j+'" value="'+esc(v)+'" '+(j?'type=number inputmode=decimal step=.01 min='+(j===1?'.01':'0'):'placeholder="Item or service"')+'></label>').join('')+'<button type=button class=plain aria-label="Remove item" onclick="removeLine('+i+')">×</button></div>').join('')}
function removeLine(i){d.lines.splice(i,1);if(!d.lines.length)d.lines.push(['',1,'']);lines();change()}
function add(){d.lines.push(['',1,'']);lines();change();$('.line:last-child input').focus()}
function change(){d.dirty=true;preview();save()}
function edit(){
d??=fresh();tab(0);let q=d.t==='QUO',title=q?'Quotation':'Invoice'
main.innerHTML=`<div class="row between top"><h1>${d.id?'Edit':'New'} ${title.toLowerCase()}</h1><div class=row><button class=mobile onclick="$('aside').scrollIntoView()">Preview</button><button onclick="printBill()">Print / PDF</button><button class=gold form=editor>Save ${title.toLowerCase()}</button></div></div>
<div class=grid><form class=card id=editor><div class="row between"><h3 style="margin:0">Document details</h3><button type=button class=plain onclick="newDocument('INV')">＋ New</button></div>
<div class=fields><label>Document type<select name=t ${d.id?'disabled':''}><option value=INV>Invoice</option><option value=QUO ${q?'selected':''}>Quotation</option></select></label><label>Number<input disabled value="${esc(num(d))}"></label>${field('date','Issue date','date','required')+field('due',q?'Valid until':'Due date','date','required')}</div>
<hr><h3>Client details</h3>${field('name','Bill to','text','placeholder="Client or company name" required list=clients')}<datalist id=clients>${[...new Set(db.docs.map(x=>x.name))].map(n=>'<option value="'+esc(n)+'">').join('')}</datalist><br>${field('info','Contact details (optional)','text','placeholder="Phone, email or address"')}
<hr><h3>Line items</h3><div id=items></div><button type=button class=add onclick=add()>＋ Add item</button><div class=fields>${field('discount','Discount (Rs.)','number','min=0 step=.01 inputmode=decimal')+(q?'':field('paid','Amount paid (Rs.)','number','min=0 step=.01 inputmode=decimal'))}</div><label>Notes & payment details<textarea name=note rows=3>${esc(d.note)}</textarea></label><br><div class="row between wrap"><button class=gold>Save ${title.toLowerCase()}</button>${q?'<button type=button onclick=convert()>Convert to invoice →</button>':''}${d.id?'<button type=button class="plain danger" onclick=erase()>Delete</button>':''}</div></form>
<aside><div class="row between"><b>Live preview</b><small><span class=dot>●</span> <span id=status></span></small></div><article class=paper></article></aside></div>`
lines();preview();save()
$('#editor').oninput=e=>{let {name:k,value:v}=e.target;if(!k)return;if(k.startsWith('line')){let [i,j]=k.slice(4).split('_');d.lines[i][j]=v}else{d[k]=v;if(k==='name'){let c=db.docs.find(x=>x.name===v);if(c)$('[name=info]').value=d.info=c.info}if(k==='t'){d.paid=0;d.dirty=true;edit();return}}change()}
$('#editor').onsubmit=e=>{e.preventDefault();if(commit())msg(title+' saved')}
}
const cents=v=>Math.round((Number(v)||0)*100),amount=r=>Math.round(cents(r[2])*cents(r[1])/100),subtotal=x=>x.lines.reduce((s,r)=>s+amount(r),0),total=x=>subtotal(x)-cents(x.discount),balance=x=>total(x)-cents(x.paid)
function preview(){
let q=d.t==='QUO';document.title=num(d)+' · Goal Invoice';$('#status').textContent=d.id&&!d.dirty?'Saved':'Local draft'
$('.paper').innerHTML=`<div class="row between"><div><div class=brand>${brand(d)}</div><br><small class=pre>${esc([d.contact,d.address,d.website].filter(Boolean).join('\n'))}</small></div><div class=right><h2>${q?'QUOTATION':'INVOICE'}</h2><small>#${esc(num(d))}</small></div></div>
<section class="row between"><div><div class=muted>BILL TO</div><br><b>${esc(d.name)||'Client name'}</b><br><small>${esc(d.info)}</small></div><div class=right><small>Issued &nbsp; ${esc(d.date)}<br>${q?'Valid until':'Due'} &nbsp; ${esc(d.due)}</small></div></section>
<table><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${d.lines.map(r=>'<tr><td>'+esc(r[0]||'Item or service')+'</td><td>'+esc(r[1])+'</td><td>'+money(cents(r[2]))+'</td><td>'+money(amount(r))+'</td></tr>').join('')}</tbody></table>
<div class=sum><div class="row between">Subtotal<span>${money(subtotal(d))}</span></div><div class="row between">Discount<span>− ${money(cents(d.discount))}</span></div>${cents(d.paid)?'<div class="row between">Paid<span>− '+money(cents(d.paid))+'</span></div>':''}<div class="row between total">${q?'Total':balance(d)===0&&total(d)>0?'Paid in full':'Balance due'}<span>LKR ${money(balance(d))}</span></div></div>
${d.note?'<section><div class=muted>NOTES</div><p class=pre>'+esc(d.note)+'</p></section>':''}`
}
function valid(){if(!$('#editor').reportValidity())return false;if(!d.name.trim()||d.lines.some(r=>!r[0].trim())||d.due<d.date||balance(d)<0||!Number.isSafeInteger(total(d))){alert('Check names, dates, discount and payment amounts.');return false}return true}
function printBill(){if(commit())window.print()}
function commit(){if(!valid())return false;if(!d.id){d.id=num(d);db[d.t]++}d.dirty=false;db.docs=[copy(d),...db.docs.filter(x=>x.id!==d.id)];edit();return save()}
function convert(){if(!commit())return;let old=db.docs.find(x=>x.from===d.id);if(old){d=copy(old);edit();msg('Existing invoice opened');return}d={...d,from:d.id,id:null,t:'INV',date:day(0),due:day(14),dirty:true};edit();msg('Quotation saved. Review and save invoice.')}
function erase(){if(confirm('Delete '+d.id+'?')){db.docs=db.docs.filter(x=>x.id!==d.id);let t=d.t;d=fresh(t);save();list(t)}}
function openDoc(i){if(d.dirty&&!confirm('Replace current edits?'))return;d=copy(db.docs[i]);edit()}
function list(t){tab(t==='INV'?1:2);let title=t==='INV'?'Invoice':'Quotation';main.innerHTML='<div class="row between"><h1>'+title+'s</h1><button class=gold>＋ New '+title.toLowerCase()+'</button></div><br><input id=search placeholder="Search by client or number"><div id=results></div>';$('.gold').onclick=()=>newDocument(t);$('#search').oninput=()=>{$('#results').innerHTML=db.docs.map((x,i)=>x.t===t&&(x.name+' '+x.id).toLowerCase().includes($('#search').value.toLowerCase())?'<button class="row between card record" onclick="openDoc('+i+')"><span>'+esc(x.name)+'<br><small>'+esc(x.id)+' · '+esc(x.date)+'</small></span><span class=right>LKR '+money(total(x))+'<br><small>'+(t==='QUO'?'Valid until '+esc(x.due):balance(x)?'Due '+money(balance(x)):'Paid')+'</small></span></button>':'').join('')||'<p>No matching records</p>'};$('#search').oninput()}
let profileLogo,loading=false
function validLogo(v){return typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(v)}
function logoFor(x){let v=db.logos?.[x.logo];return x.logo==='default'?'180.png':validLogo(v)?v:x.logo===undefined&&x.biz==='Goal Digitals'?'180.png':''}
function brand(x){let src=logoFor(x);return (src?'<img class=businessLogo src="'+src+'" alt="">':'')+'<span>'+esc(x.biz)+'</span>'}
function showLogo(){$('#logoBox').innerHTML=profileLogo?'<img src="'+profileLogo+'">':'＋';$('#removeLogo').hidden=!profileLogo}
async function uploadLogo(file){
if(!file)return
loading=true;$('#saveProfile').disabled=true
let url=URL.createObjectURL(file)
try{
let im=new Image();im.src=url;await im.decode()
let c=document.createElement('canvas'),scale=Math.min(1,560/im.naturalWidth,420/im.naturalHeight)
c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale))
c.getContext('2d').drawImage(im,0,0,c.width,c.height)
let result=c.toDataURL('image/png')
if(result.length>200000)result=c.toDataURL('image/webp',.85)
if(!validLogo(result)||result.length>650000)throw Error()
profileLogo=result;showLogo()
}catch{alert('Please choose a smaller PNG or JPG image.')}
finally{URL.revokeObjectURL(url);loading=false;$('#saveProfile').disabled=false;$('#logoInput').value=''}
}
function settings(){
profileLogo=logoFor(db)
dlg.innerHTML=`<div class="row between"><h2>Business profile</h2><button class=plain onclick="dlg.close()">✕</button></div>
<div class=row><button id=logoBox onclick="$('#logoInput').click()" aria-label="Choose logo"></button><div><button onclick="$('#logoInput').click()">Upload logo</button><button id=removeLogo class="plain danger" onclick="profileLogo='';showLogo()">Remove</button><br><small>Choose a photo or image file</small></div></div>
<input type=file accept="image/*" id=logoInput hidden style="display:none" onchange="uploadLogo(this.files[0])">
<form id=profileForm><br><label>Business name<input required id=biz value="${esc(db.biz)}"></label><br><label>Contact details<textarea rows=2 id=contact placeholder="Phone and email">${esc(db.contact)}</textarea></label>
<br><label>Business address<textarea rows=2 id=address>${esc(db.address)}</textarea></label>
<br><label>Website<input id=website value="${esc(db.website)}"></label>
<br><label>Default notes & payment details<textarea rows=3 id=defaultNote>${esc(db.defaultNote??'Thank you for your business!')}</textarea></label>
${d.id?'<p><label><input type=checkbox id=applyCurrent style="display:inline;width:auto"> Update branding on '+esc(d.id)+' too</label></p>':''}
<p class=sub>Used on new invoices and quotations. Saved documents keep their original branding.</p>
<button class=gold id=saveProfile>Save profile</button></form><hr><h3>Local data</h3><p>Records stay on this device. Export regularly.</p><div class=row><button onclick=backup()>Export backup</button><button onclick="$('#file').click()">Restore</button></div><input style="display:none" type=file id=file onchange="restore(this.files[0])">`
showLogo();$('#profileForm').onsubmit=e=>{e.preventDefault();business()};dlg.showModal();dlg.scrollTop=0
}
function branding(){let {biz,contact,logo,address,website}=db;return {biz,contact,logo,address,website}}
function business(){
if(loading||!$('#biz').value.trim())return
let old=copy(db),previous=copy(d),logo=null
db.logos??={}
if(profileLogo==='180.png'&&$('#biz').value.trim()!=='Goal Digitals')profileLogo='';if(profileLogo==='180.png')logo='default'
else if(profileLogo){logo=Object.keys(db.logos).find(k=>db.logos[k]===profileLogo)||crypto.randomUUID();db.logos[logo]=profileLogo}
Object.assign(db,{biz:$('#biz').value.trim(),contact:$('#contact').value.trim(),logo,address:$('#address').value.trim(),website:$('#website').value.trim(),defaultNote:$('#defaultNote').value})
if(!d.id||$('#applyCurrent')?.checked){
Object.assign(d,branding())
if(!d.id&&d.note===(old.defaultNote??'Thank you for your business!'))d.note=db.defaultNote
if(d.id)Object.assign(db.docs.find(x=>x.id===d.id),branding())
}
let used=new Set([db,d,...db.docs].map(x=>x.logo));for(let k in db.logos)if(!used.has(k))delete db.logos[k]
if(!save()){db=old;d=previous;return}
dlg.close();edit();msg('Business profile saved')
}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='Goal-Invoice-'+day(0)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
async function restore(f){try{let b=JSON.parse(await f.text());if(!Array.isArray(b.docs)||![b.INV,b.QUO].every(n=>Number.isSafeInteger(n)&&n>0)||![...b.docs,b.draft].every(x=>['INV','QUO'].includes(x.t)&&typeof x.name==='string'&&Array.isArray(x.lines)&&x.lines.length&&x.lines.every(r=>Array.isArray(r)&&r.length===3)))throw Error();if(confirm('Replace all local records with backup?')){localStorage.setItem(key,JSON.stringify(b));location.reload()}}catch{alert('Could not restore backup')}}
edit()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>msg('Offline setup unavailable'))
