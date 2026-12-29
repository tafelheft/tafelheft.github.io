/* Tafelbilder als PDF für die Schülerinnen und Schüler: von Hand oder automatisch als Datei in der eigenen Dropbox (fester Link).
   Einstellung je Klasse in plan.schuelerPdf = {zukunft, an, datei, link}. Eingefügte Schülerarbeiten bleiben ein graues Feld, bis sie freigegeben sind. */
const PDFBAU=(()=>{
 const masse=async b=>{const d=new DataView(await b.slice(0,65536).arrayBuffer());let p=2;while(p<d.byteLength-9){if(d.getUint8(p)!==0xff)break;const m=d.getUint8(p+1);if(m>=0xc0&&m<=0xcf&&![0xc4,0xc8,0xcc].includes(m))return{h:d.getUint16(p+5),w:d.getUint16(p+7)};p+=2+d.getUint16(p+2)}throw new Error('Ein Tafelbild konnte nicht gelesen werden.')};
 const text=t=>'<FEFF'+Array.from({length:t.length},(_,i)=>t.charCodeAt(i).toString(16).padStart(4,'0')).join('')+'>';
 /* seiten: JPEG-Blobs, marken: [{titel, seite}] */
 async function bauen(seiten,marken,titel){const teile=[],ort=[];let pos=0;const dazu=x=>{teile.push(x);pos+=typeof x==='string'?x.length:x.size},obj=(n,...t)=>{ort[n]=pos;dazu(n+' 0 obj\n');t.forEach(dazu);dazu('\nendobj\n')};
  const n=seiten.length,S=i=>5+3*i,M=i=>5+3*n+i;dazu('%PDF-1.4\n');
  obj(1,`<</Type/Catalog/Pages 2 0 R${marken.length?'/Outlines 3 0 R/PageMode/UseOutlines':''}>>`);
  obj(2,`<</Type/Pages/Count ${n}/Kids[${seiten.map((_,i)=>S(i)+' 0 R').join(' ')}]>>`);
  obj(3,marken.length?`<</Type/Outlines/Count ${marken.length}/First ${M(0)} 0 R/Last ${M(marken.length-1)} 0 R>>`:'<<>>');obj(4,`<</Title ${text(titel)}/Producer(Tafelheft)>>`);
  for(let i=0;i<n;i++){const{w,h}=await masse(seiten[i]),hoch=(842*h/w).toFixed(2),c=`q 842 0 0 ${hoch} 0 0 cm /B Do Q`;
   obj(S(i),`<</Type/Page/Parent 2 0 R/MediaBox[0 0 842 ${hoch}]/Resources<</XObject<</B ${S(i)+2} 0 R>>>>/Contents ${S(i)+1} 0 R>>`);
   obj(S(i)+1,`<</Length ${c.length}>>stream\n${c}\nendstream`);
   obj(S(i)+2,`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${seiten[i].size}>>stream\n`,seiten[i],'\nendstream')}
  marken.forEach((m,i)=>obj(M(i),`<</Title ${text(m.titel)}/Parent 3 0 R/Dest[${S(m.seite)} 0 R/Fit]${i?`/Prev ${M(i-1)} 0 R`:''}${i<marken.length-1?`/Next ${M(i+1)} 0 R`:''}>>`));
  const x=pos,z=ort.length;dazu(`xref\n0 ${z}\n0000000000 65535 f \n`+ort.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${z}/Root 1 0 R/Info 4 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(teile,{type:'application/pdf'})}
 return{bauen}})();

/* ---------- Seiten zeichnen: die Tafel in einem unsichtbaren zweiten Rahmen (tafel-kopf.html), sie speichert dort nie ---------- */
let TH_MALEN=null;window.malen=()=>TH_MALEN;
async function malerAuf(id){if(TH_MALEN)throw new Error('Es wird gerade schon ein PDF erstellt. Bitte warte kurz.');
 const urls=[],r=document.createElement('iframe');r.id='malen';r.tabIndex=-1;r.setAttribute('aria-hidden','true');const zu=()=>{TH_MALEN=null;r.remove();urls.forEach(u=>URL.revokeObjectURL(u))};
 TH_MALEN={start:()=>null,nurStift:()=>true,speichere(){},bild(){},zurueck(){},neueStunde(){}};
 try{await SCHREIB.catch(()=>{});const e=await DB.lies('tafeln',id);if(!e)throw new Error('In dieser Klasse gibt es noch keine Tafelbilder.');
  const d=JSON.parse(e.text),da=new Set();d.bilder={};d.bilderAusDateien=true;for(const[n,b]of await DB.bilder(id)){const u=URL.createObjectURL(b);urls.push(u);d.bilder[n]=u;da.add(n)}
  const start=JSON.stringify(d);TH_MALEN.start=()=>start;
  await new Promise((ja,nein)=>{const uhr=setTimeout(()=>nein(new Error('Die Tafel konnte nicht geladen werden.')),20000);TH_MALEN.bereit=()=>{clearTimeout(uhr);ja()};r.src='tafel.html';document.body.append(r)});
  const T=r.contentWindow.__tafel,p=klasse(id).plan;if(p.themen.length)T.planAbgleich(themenNamen(p));
  return{zu,da,text:T.jetztSpeichern(),schluessel:l=>T.seitenSchluessel(l),bild:async i=>dataZuBlob((await T.seitenBilder([i],1600,.82,false,true))[0])}}catch(x){zu();throw x}}

const fehltText=n=>n?`<p><b>Achtung:</b> ${n===1?'Ein Bild fehlt':n+' Bilder fehlen'} auf diesem Gerät. Die Stellen sind im PDF leer.</p>`:'';
const kommtNoch=s=>!s.datum||s.datum>iso(new Date());
/* was: 'alle' | 's:<Stunde>' | 't:<Thema>'. Alle Stunden: die neueste zuerst; ein Thema: der Reihe nach. */
function pdfAuswahl(text,was,zukunft){const d=JSON.parse(text),l=stundenAus(text).filter(s=>was==='alle'||(was[0]==='s'?s.id===was.slice(2):s.tid===was.slice(2))).filter(s=>was[0]==='s'||zukunft||!kommtNoch(s)).sort((a,b)=>(a.datum||'9')<(b.datum||'9')?-1:a.datum===b.datum?a.seite-b.seite:1);
 if(was==='alle')l.reverse();
 return l.map(s=>({s,seiten:Array.from({length:s.seiten},(_,i)=>s.seite+i).filter(i=>d.pages[i].img||(d.pages[i].strokes||[]).length)})).filter(x=>x.seiten.length)}
/* o: {was, zukunft, merken (gezeichnete Seiten aufheben), alt (Abdruck der letzten Fassung), weg() (abbrechen?), stand(n, von), ganz (nur zeichnen, wenn kein Bild fehlt)} → {blob, abdruck, fehlt} oder null */
async function pdfErzeugen(id,o){const M=await malerAuf(id);try{const l=pdfAuswahl(M.text,o.was,o.zukunft),nr=l.flatMap(x=>x.seiten);if(!nr.length)throw new Error('Dafür gibt es noch keine Tafelbilder.');
  const seiten=JSON.parse(M.text).pages,fehlt=i=>[...bildIds(JSON.stringify({pages:[seiten[i]]}))].filter(b=>!M.da.has(b)),keys=M.schluessel(nr).map((k,i)=>TM.hash(k+'|1600|'+fehlt(nr[i]).join())),titel='Tafelbilder '+klasse(id).plan.kurs;
  const luecken=new Set(nr.flatMap(fehlt)).size;if(o.ganz&&luecken)return{fehlt:luecken};
  const marken=[];let n=0;for(const x of l){marken.push({titel:[kurzDatum(x.s.datum),x.s.titel].filter(Boolean).join(' ')||'Stunde',seite:n});n+=x.seiten.length}
  const abdruck=TM.hash(JSON.stringify([keys,marken,titel]));if(o.alt===abdruck)return{abdruck,fehlt:luecken};
  const blobs=[],V='pdfseite/'+id;for(const[i,s]of nr.entries()){if(o.weg&&o.weg())return null;if(o.stand)o.stand(i+1,nr.length);
   let b=o.merken&&await DB.lies('werte',V+'/'+keys[i]);if(!b){b=await M.bild(s);if(o.merken)await DB.setze('werte',b,V+'/'+keys[i])}blobs.push(b)}
  if(o.merken){const gut=new Set(keys.map(k=>V+'/'+k));for(const k of await DB.tasten('werte',V))if(!gut.has(k))await DB.weg('werte',k)}
  return{abdruck,fehlt:luecken,blob:await PDFBAU.bauen(blobs,marken,titel)}}finally{M.zu()}}

/* ---------- Fenster „Für Schüler“ ---------- */
const pdfDatei=t=>t.replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/Ä/g,'Ae').replace(/Ö/g,'Oe').replace(/Ü/g,'Ue').replace(/ß/g,'ss').normalize('NFD').replace(/[^A-Za-z0-9 ._-]/g,'').replace(/\s+/g,' ').trim()||'Klasse';
/* Der Abgleich kann das Klassen-Objekt ersetzen: immer das aktuelle nehmen */
const pdfPlan=async(k,neu)=>{k=klasse(k.id)||k;k.plan.schuelerPdf=Object.assign({},k.plan.schuelerPdf,neu);await klasseSichern(k)};
const zukunftFeld=(k,an)=>{const n=stunden(k.id).filter(kommtNoch).length;return`<label class="f"><input type="checkbox" name="zukunft" ${an?'checked':''}><span class="lang">Auch Stunden zeigen, die erst noch kommen${n?` (zurzeit ${n})`:''}</span></label>`};
async function schuelerFenster(k){const p=k.plan,c=p.schuelerPdf||{},l=stunden(k.id),s=letzte(k.id),db=CLOUD.zustand().dienst==='dropbox';
 const o=[['s:'+s.id,(s.datum===iso(new Date())?'Heute: ':'Letzte Stunde: ')+[kurzDatum(s.datum),s.titel].filter(Boolean).join(' ')],...p.themen.filter(t=>l.some(x=>x.tid===t.id)).map(t=>['t:'+t.id,'Thema: '+t.name]),['alle','Alle Stunden']];
 const r=await frage('Für Schüler · '+p.kurs,`<label class="f"><span>Was?</span>${wahl('was',o,o[0][0])}</label>${zukunftFeld(k,c.zukunft)}<p class="neben">Das PDF kannst du zum Beispiel bei itslearning hochladen.${c.an?' Das Häkchen gilt auch für den festen Dropbox-Link.':''}</p>`,[{t:'Abbrechen',w:0},...(db?[{t:c.an?'Dropbox-Link':'Fester Dropbox-Link …',w:2}]:[]),{t:'PDF erstellen',w:1,art:'voll'}]);
 if(!r||!r.wahl)return;if(!!r.zukunft!==!!c.zukunft)await pdfPlan(k,{zukunft:r.zukunft});
 if(r.wahl===2)return linkFenster(k);
 const e=await pdfErzeugen(k.id,{was:r.was,zukunft:r.zukunft,stand:(n,v)=>hinweis(`Seite ${n} von ${v} …`)}),t=p.themen.find(x=>'t:'+x.id===r.was),d=new File([e.blob],pdfDatei('Tafelbilder '+p.kurs+(t?' '+t.name:r.was==='alle'?'':' '+s.datum))+'.pdf',{type:'application/pdf'});
 const a=await frage('Das PDF ist fertig',`<p>${h(d.name)}, ${(d.size/1e6).toFixed(1).replace('.',',')} MB</p>${fehltText(e.fehlt)}<ol><li>Tippe unten auf „Teilen“.</li><li>Wähle „In Dateien sichern“ und einen Ordner.</li><li>Lade die Datei dann dort hoch, wo deine Klasse sie findet.</li></ol>`,[{t:'Abbrechen',w:0},{t:'Teilen',w:1,art:'voll'}]);if(a&&a.wahl)await dateiTeilen(d)}

/* ---------- Fester Link: eine PDF je Klasse in der eigenen Dropbox (App-Ordner, Schueler/) ---------- */
let PDF_LAEUFT=false;
const pdfStand=id=>DB.lies('werte','pdfstand/'+id);
async function pdfHochladen(k,o){const c=k.plan.schuelerPdf,alt=o.neu?null:(await pdfStand(k.id)||{}).abdruck;PDF_LAEUFT=true;
 try{const e=await pdfErzeugen(k.id,{was:'alle',zukunft:c.zukunft,merken:true,alt,weg:o.weg,stand:o.stand,ganz:o.ganz});if(!e)return false;
  /* Hier fehlen Bilder: die gute Fassung in der Dropbox nicht durch eine leere ersetzen */if(o.ganz&&e.fehlt){await DB.setze('werte',Object.assign(await pdfStand(k.id)||{},{fehlt:e.fehlt}),'pdfstand/'+k.id);return true}
  if(e.blob){if(o.stand)hinweis('Wird in die Dropbox gelegt …');await CLOUD.pdf.hoch(c.datei,e.blob);await DB.setze('werte',{abdruck:e.abdruck,zeit:Date.now(),quelle:o.quelle,fehlt:e.fehlt},'pdfstand/'+k.id)}
  else await DB.setze('werte',Object.assign(await pdfStand(k.id),{quelle:o.quelle,fehlt:e.fehlt}),'pdfstand/'+k.id);return true}finally{PDF_LAEUFT=false}}
async function linkFenster(k){k=klasse(k.id)||k;const c=k.plan.schuelerPdf||{};
 if(!c.an){const r=await frage('Fester Dropbox-Link · '+k.plan.kurs,`<p>Tafelheft legt ein PDF mit allen Tafelbildern dieser Klasse in deine Dropbox und erneuert es von selbst. Der Link bleibt gleich: Du gibst ihn der Klasse einmal, zum Beispiel bei itslearning.</p>${zukunftFeld(k,c.zukunft)}<p><b>Wichtig:</b> Jeder, der den Link hat, kann das PDF öffnen. Schalte ihn nicht ein, wenn an der Tafel Namen, Fotos von Schülern oder ganze Schulbuchseiten stehen.</p>`,[{t:'Abbrechen',w:0},{t:'Einschalten',w:1,art:'voll'}]);if(!r||!r.wahl)return;
  if(PDF_LAEUFT)throw new Error('Es wird gerade schon ein PDF erstellt. Bitte warte kurz.');
  const vergeben=new Set(KLASSEN.filter(x=>x!==k&&x.plan.schuelerPdf).map(x=>x.plan.schuelerPdf.datei)),b=pdfDatei('Tafelbilder '+k.plan.kurs);let d=b+'.pdf',n=2;while(vergeben.has(d))d=b+' '+n++ +'.pdf';
  await pdfPlan(k,{zukunft:r.zukunft,an:true,datei:c.datei||d,link:''});return linkErneuern(k,true)}
 const s=await pdfStand(k.id),r=await frage('Dropbox-Link · '+k.plan.kurs,`<p>${s&&s.zeit?'Zuletzt erneuert: '+new Date(s.zeit).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' Uhr. ':''}${c.zukunft?'Künftige Stunden sind dabei.':'Künftige Stunden sind nicht dabei.'}</p>${s&&s.fehlt?`<p><b>Achtung:</b> Auf diesem Gerät ${s.fehlt===1?'fehlt ein Bild':'fehlen '+s.fehlt+' Bilder'}. Darum erneuert Tafelheft das PDF hier nicht von selbst.</p>`:''}${c.link?`<label class="f"><span>Link</span><input readonly value="${h(c.link)}"></label><p class="neben">Nimm immer diesen Link, nicht die Adresse oben in Safari. Die ist nur eine Momentaufnahme. Das Neueste kommt, wenn man den Link neu antippt; Neuladen der offenen Seite reicht nicht.</p>`:'<p>Der Link fehlt noch. Tippe auf „Link holen“.</p>'}`,[{t:'Schließen',w:0},{t:'Ausschalten',w:3,art:'rot'},{t:'Jetzt erneuern',w:2},{t:c.link?'Link kopieren':'Link holen',w:1,art:'voll'}]);
 if(!r||!r.wahl)return;if(r.wahl===2)return linkErneuern(k);
 if(r.wahl===3){if(!await sicher('Link ausschalten?','Das PDF wird aus deiner Dropbox gelöscht und der Link geht nicht mehr. Schaltest du ihn später wieder ein, bekommst du einen neuen Link.','Ausschalten'))return;await linkAus(k);return hinweis('Der Link ist ausgeschaltet.')}
 if(!c.link)return linkErneuern(k);
 try{await navigator.clipboard.writeText(c.link);hinweis('Link kopiert.')}catch(_){hinweis('Bitte markiere den Link und kopiere ihn von Hand.')}}
async function linkAus(k){const c=k.plan.schuelerPdf;await CLOUD.pdf.weg(c.datei);await pdfPlan(k,{an:false,link:''});await DB.weg('werte','pdfstand/'+k.id);await DB.weg('werte',DB.bereich('pdfseite/'+k.id))}
async function linkErneuern(k,neu){k=klasse(k.id)||k;if(PDF_LAEUFT)throw new Error('Das PDF wird gerade schon erneuert. Bitte warte kurz.');
 await pdfHochladen(k,{neu,stand:(n,v)=>hinweis(`Seite ${n} von ${v} …`)});k=klasse(k.id)||k;const c=k.plan.schuelerPdf;
 if(!c.link)try{await pdfPlan(k,{link:await CLOUD.pdf.link(c.datei)})}catch(e){if(e.art!=='recht')throw e;
  const r=await frage('Dropbox braucht noch deine Erlaubnis','<p>Das PDF liegt schon in deiner Dropbox. Damit Tafelheft den Link dazu holen darf, melde dich bitte einmal neu bei Dropbox an und stimme zu.</p>',[{t:'Später',w:0},{t:'Bei Dropbox anmelden',w:1,art:'voll'}]);if(r&&r.wahl){sessionStorage.setItem('th.ziel',k.id);return TUN.anmelden({d:'dropbox'})}return}
 hinweis('Das PDF ist aktuell.');return linkFenster(k)}
/* Von selbst: nach dem Abgleich, nur bei geschlossener Tafel, höchstens alle 30 Minuten je Klasse */
let pdfT=0;const pdfBald=()=>{clearTimeout(pdfT);pdfT=setTimeout(()=>pdfAutomatik().catch(e=>console.warn('PDF:',e.message)),6000)};
async function pdfAutomatik(){const z=CLOUD.zustand(),frei=()=>!TAFEL&&!document.hidden&&!$('frage').open;if(z.dienst!=='dropbox'||z.laeuft||z.fehler||PDF_LAEUFT||TH_MALEN||!navigator.onLine||!frei())return;
 for(const k of aktive()){const c=k.plan.schuelerPdf;if(!c||!c.an||!stunden(k.id).length)continue;const s=await pdfStand(k.id)||{};
  const e=await DB.lies('tafeln',k.id),quelle=TM.hash(JSON.stringify([tafelAbdruck(e&&e.text),(await DB.bildNamen(k.id)).length,k.plan.kurs,k.plan.themen,!!c.zukunft,c.zukunft?0:stunden(k.id).filter(kommtNoch).length]));
  if(s.quelle===quelle||Date.now()-(s.zeit||0)<18e5)continue;if(!frei()||PDF_LAEUFT||TH_MALEN)return;
  try{if(!await pdfHochladen(k,{quelle,ganz:true,weg:()=>!frei()}))return}catch(x){console.warn('PDF:',x.message);if(['netz','anmelden','warten','voll'].includes(x.art))return}}}
