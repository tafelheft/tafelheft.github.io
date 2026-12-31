/* Tafelheft im Browser – Oberfläche */
const $=id=>document.getElementById(id),h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let KLASSEN=[],PLAN=null,EINST={nurStift:true},STUNDEN=new Map(),ORT={art:'start'},WOCHE=montag(new Date()),PLANBEARB=false,NEUFASSUNG=null,GESCHUETZT=true;
const klasse=id=>KLASSEN.find(k=>k.id===id),aktive=()=>KLASSEN.filter(k=>!k.geloescht).sort((a,b)=>a.plan.kurs.localeCompare(b.plan.kurs,'de',{numeric:true}));
/* plan.ohneTafel = Klasse steht nur im Stundenplan, ohne Heft und Tafelbilder */
const hefte=()=>aktive().filter(k=>!k.plan.ohneTafel),ohneTafel=id=>{const k=klasse(id);return!!k&&!!k.plan.ohneTafel};
const lebt=id=>{const k=klasse(id);return!!k&&!k.geloescht};
let hT=0;function hinweis(t){$('hinweis').textContent=t;$('hinweis').classList.add('an');clearTimeout(hT);hT=setTimeout(()=>$('hinweis').classList.remove('an'),3500)}
const fehler=e=>{console.error(e);hinweis(e&&e.name==='QuotaExceededError'?'Der Speicher auf diesem Gerät ist voll.':(e&&e.message)||'Das hat nicht geklappt.')};

/* ---------- Symbole, Farben, Texte (aus der iPad-App) ---------- */
const symbol=(n,nr)=>{const z=/^nr(\d+)$/.exec(n||'');if(z)nr=+z[1];return`<svg class="s" viewBox="0 0 40 40" aria-hidden="true">${nr&&(z||!SYMBOLE[n])?`<text class="zahl" x="20" y="29">${nr}</text>`:SYMBOLE[n]||SYMBOLE.link}</svg>`};
const themaSymbol=(p,i)=>p.reiter==='nummern'&&!/^nr/.test(p.themen[i].symbol)?symbol('',i+1):symbol(p.themen[i].symbol,i+1);
const FARBEN={graublau:['Graublau','#0f5c63','#4a6378'],altrosa:['Altrosa','#8e2b3f','#6b5254'],salbei:['Salbei','#255a41','#4a6656'],sand:['Sand','#7a4e10','#6e5a3c'],flieder:['Flieder','#4e3369','#5c5175']};
const SCHRIFT={madi:['Schwungschrift','Madi',1],schreib:['Schulschrift','Schulschrift',.62],locker:['Locker','Locker',.98],hand:['Handschrift','Hand',.85],schmal:['Schmal','Pompiere',1.05],klar:['Klar','Klar',.72]};
const schwung=(s,t,klasse_)=>{const f=SCHRIFT[s]||SCHRIFT.madi;return`<div class="schwung ${klasse_}" style="--ue:${f[1]}"><span style="font-size:${f[2]}em">&nbsp;${h(t)}&nbsp;</span>`};
const SPRACHEN={de:'Deutsch',da:'Dänisch',fr:'Französisch',en:'Englisch',la:'Latein'};
const GRUSS={de:['Guten Morgen!','Guten Tag!','Guten Abend!'],da:['Godmorgen!','Goddag!','Godaften!'],fr:['Bonjour !','Bonjour !','Bonsoir !'],en:['Good morning!','Good afternoon!','Good evening!'],la:['Salvete!','Salvete!','Salvete!']};
const gruss=t=>{const z=Object.values(GRUSS).find(g=>g[0]===String(t).trim()),s=new Date().getHours();return z?z[s>=5&&s<11?0:s>=11&&s<18?1:2]:t};
const WORT={de:['Heute wichtig:','Fahrplan','Kursplan'],da:['Vigtigt i dag:','Køreplan','Kursusplan'],fr:['Important aujourd’hui :','Feuille de route','Programme'],en:['Important today:','Roadmap','Course plan'],la:['Hodie notanda:','Iter','Cursus']};
const oberstufe=k=>/(^|[^a-z0-9])(ga|ea|lk|gk|q1|q2|oberstufe)($|[^a-z0-9])/i.test(k)||(String(k).match(/\d+/g)||[]).some(z=>z>=11&&z<=13);
const planWort=p=>(WORT[p.sprache]||WORT.de)[(p.planArt||(oberstufe(p.kurs)?'kursplan':'fahrplan'))==='kursplan'?2:1];
const aktuellesThema=p=>p.themen.find(t=>t.unterthemen.some(u=>u.aktuell))||p.themen.find(t=>t.unterthemen.some(u=>!u.erledigt));

/* ---------- Speichern ---------- */
async function klasseSichern(k){geandert();k.geaendert=Math.max(Date.now(),(k.geaendert||0)+1);await DB.setze('klassen',k);baldAbgleichen()}
async function planSichern(){geandert();PLAN.geaendert=Math.max(Date.now(),(PLAN.geaendert||0)+1);await DB.setze('werte',PLAN,'stundenplan');baldAbgleichen()}
let abT=0;function baldAbgleichen(){clearTimeout(abT);abT=setTimeout(()=>CLOUD.abgleich(),15000)}
const APP={klasse,klassenAlle:()=>KLASSEN,stundenplan:()=>PLAN,cloudGeaendert:()=>{wolkeNeu();if(!CLOUD.zustand().laeuft)pdfBald();if(ORT.art==='einst'&&!$('frage').open)zeichnen();
  /* Startseite: Hinweis „neu anmelden“ zeigen oder wegnehmen */else if(ORT.art==='start'&&(CLOUD.zustand().fehler==='anmelden')!==!!document.querySelector('[data-t="anmelden"]'))neuZeichnen()},
 klasseUebernehmen:async j=>{const k={id:j.id,plan:planBereit(j.plan),geaendert:j.geaendert||0};if(j.geloescht)k.geloescht=j.geloescht;const i=KLASSEN.findIndex(x=>x.id===k.id);
  if(k.geloescht&&TAFEL&&TAFEL.id===k.id)throw new CloudFehler('spaeter');
  if(k.geloescht){await DB.klasseLeeren(k);STUNDEN.delete(k.id)}else await DB.setze('klassen',k);if(i<0)KLASSEN.push(k);else KLASSEN[i]=k;neuZeichnen()},
 stundenplanUebernehmen:async p=>{PLAN=planPruefen(p);await DB.setze('werte',PLAN,'stundenplan');neuZeichnen()},
 /* Seiten aus der Cloud mit den hiesigen zusammenführen; ist die Klasse offen, macht das die Tafel selbst. */
 tafelZusammenfuehren:async(id,fern)=>{TM.bereit(JSON.parse(fern));
  for(let i=0;i<5;i++){
   if(TAFEL&&TAFEL.id===id){const T=TAFEL,f=T.bereit&&$('tafel').contentWindow.__tafel;if(!f)throw new CloudFehler('spaeter');
    const da=new Set(f.bilderDa()),neu={};for(const b of bildIds(fern))if(!da.has(b)){const x=await DB.lies('bilder',id+'/'+b);if(x)neu[b]=T.url(x)}
    if(TAFEL!==T)continue;if(f.uebernehmen(fern,neu)==='spaeter')throw new CloudFehler('spaeter');await tafelSpeichern(id,f.jetztSpeichern());return}
   const e=await DB.lies('tafeln',id),alt=e?e.text:null,neu=alt?JSON.parse(TM.textMischen(alt,fern)).text:fern;
   if(!(TAFEL&&TAFEL.id===id)&&await DB.tauscheTafel(id,alt,neu)){STUNDEN.set(id,stundenAus(neu));neuZeichnen();return}}
  throw new CloudFehler('spaeter')}};
function planPruefen(p){const v=PLAN_VORGABE();if(!p||!Array.isArray(p.zeitfenster)||!Array.isArray(p.eintraege))return v;return Object.assign(v,p)}
const neuZeichnen=()=>{if(!$('frage').open&&!TAFEL&&!(document.activeElement&&document.activeElement.matches('input,select')))zeichnen()};

/* ---------- Tafel (eigener Rahmen) ---------- */
let TAFEL=null;
const leereTafel=t=>{const d=JSON.parse(t);return d.pages.every(p=>!p.st&&!p.img&&!(p.strokes||[]).length)&&!Object.keys(d.weg||{}).length};
let SCHREIB=Promise.resolve();
function tafelSpeichern(id,text){SCHREIB=SCHREIB.catch(()=>{}).then(async()=>{if(!STUNDEN.has(id)&&leereTafel(text))return;await DB.setze('tafeln',{id,text});STUNDEN.set(id,stundenAus(text))});return SCHREIB}
const TH={
 start:()=>TAFEL&&TAFEL.start,nurStift:an=>{if(an!==undefined){EINST.nurStift=an;DB.setze('werte',EINST,'einst').catch(fehler)}return EINST.nurStift},
 speichere:t=>{const T=TAFEL;if(!T||!T.bereit)return;T.geaendert=true;geandert();tafelSpeichern(T.id,t).catch(e=>{fehler(e);T.fehler=true})},
 bild:(id,d)=>{const T=TAFEL;if(!T)return;SCHREIB=SCHREIB.catch(()=>{}).then(async()=>DB.setze('bilder',await dataZuBlob(d),T.id+'/'+id));SCHREIB.catch(fehler)},
 bereit:()=>{const T=TAFEL;if(!T||T.bereit)return;T.bereit=true;const f=$('tafel').contentWindow.__tafel;if(T.neu)f.stundeNeu(T.neu);else if(T.seite!=null)f.seite(T.seite);clearTimeout(T.uhr);$('tafel').contentWindow.focus()},
 zurueck:()=>tafelZu(),hilfe:()=>hilfeAuf('tafel'),
 neueStunde:async()=>{const T=TAFEL,st=await stundeFragen(T.id,{datum:iso(new Date())});if(st&&TAFEL===T)$('tafel').contentWindow.__tafel.stundeNeu(st)}};
window.TH=TH;
async function tafelAuf(id,ziel){if(TAFEL)return;const urls=[],T=TAFEL={id,bereit:false,url:b=>{const u=URL.createObjectURL(b);urls.push(u);return u},urls,...ziel};
 try{
  /* Dieselbe Klasse nicht in zwei Fenstern zugleich */
  if(navigator.locks){const frei=await new Promise(ja=>{navigator.locks.request('tafel-'+id,{ifAvailable:true},l=>{if(!l){ja(false);return}ja(true);return new Promise(los=>T.los=los)}).catch(()=>ja(true))});
   if(!frei){TAFEL=null;hinweis('Diese Klasse ist schon in einem anderen Fenster offen.');return}}
  await SCHREIB.catch(()=>{});
  const e=await DB.lies('tafeln',id);T.start=null;
  if(e){const d=JSON.parse(e.text);d.bilder={};d.bilderAusDateien=true;for(const[n,b]of await DB.bilder(id))d.bilder[n]=T.url(b);T.start=JSON.stringify(d)}
  $('tafel').hidden=false;document.body.classList.add('an-tafel');$('tafel').src='tafel.html';
  T.uhr=setTimeout(()=>{if(TAFEL===T&&!T.bereit){tafelWeg(T);hinweis('Die Tafel konnte nicht geladen werden. Bitte noch einmal versuchen.')}},20000)
 }catch(x){tafelWeg(T);fehler(x)}}
function tafelWeg(T){clearTimeout(T.uhr);TAFEL=null;$('tafel').hidden=true;$('tafel').src='about:blank';document.body.classList.remove('an-tafel');T.urls.forEach(u=>URL.revokeObjectURL(u));if(T.los)T.los();zeichnen()}
async function tafelZu(){const T=TAFEL;if(!T||!T.bereit||T.zu)return;T.zu=true;
 try{await tafelSpeichern(T.id,$('tafel').contentWindow.__tafel.jetztSpeichern())}catch(e){T.zu=false;fehler(e);return}
 ORT=ORT.art==='heft'&&ORT.id===T.id?{...ORT}:{art:'heft',id:T.id,teil:'start'};tafelWeg(T);CLOUD.abgleich(T.id)}
function tafelJetzt(){const T=TAFEL;if(T&&T.bereit&&!T.zu)try{const w=$('tafel').contentWindow;/* offene Textfelder nicht schließen: der Stand ist höchstens 0,4 s alt */if(w.document.activeElement&&w.document.activeElement.matches('textarea,input,[contenteditable]'))return;tafelSpeichern(T.id,w.__tafel.jetztSpeichern()).catch(fehler)}catch(_){}}

/* ---------- Fenster ---------- */
function frage(titel,innen,knoepfe){const d=$('frage');return new Promise(ja=>{
 d.innerHTML=`<form method="dialog"><h2>${h(titel)}</h2>${innen}<div class="ende">${knoepfe.map((k,i)=>`<button type="${k.art==='voll'?'submit':'button'}" class="knopf ${k.art||''}" data-w="${i}">${h(k.t)}</button>`).join('')}</div></form>`;
 const f=d.firstChild,fertig=i=>{const w={};for(const x of f.elements)if(x.name)w[x.name]=x.type==='checkbox'?x.checked:x.value.trim();d.onclose=null;if(d.open)d.close();ja(i<0?null:Object.assign(w,{wahl:knoepfe[i].w}))};
 f.onsubmit=e=>{e.preventDefault();fertig(knoepfe.findIndex(k=>k.art==='voll'))};
 f.onclick=e=>{const b=e.target.closest('[data-w]');if(b&&b.type==='button')fertig(+b.dataset.w)};/* das Schließen des vorigen Fensters meldet sich verspätet: nur zählen, wenn dieses wirklich zu ist */d.onclose=()=>{if(!d.open)ja(null)};d.showModal()})}
const sicher=async(t,text,knopf)=>{const r=await frage(t,`<p>${h(text)}</p>`,[{t:'Abbrechen',w:0},{t:knopf,w:1,art:'rot'}]);return!!(r&&r.wahl)};
const wahl=(name,l,an)=>`<select name="${name}">${l.map(([w,t])=>`<option value="${h(w)}"${w===an?' selected':''}>${h(t)}</option>`).join('')}</select>`;
const farbWahl=an=>`<label class="f"><span>Farbe</span>${wahl('farbe',Object.entries(FARBEN).map(([k,f])=>[k,f[0]]),an)}</label>`;
async function klasseAnlegen(){const r=await frage('Neue Klasse',`<label class="f"><span>Name</span><input name="kurs" required placeholder="z. B. Mathe 7b" autocomplete="off"></label><label class="f"><span>Schuljahr</span><input name="jahr" value="${schuljahr()}" autocomplete="off"></label>${farbWahl('graublau')}<label class="f"><span>Sprache im Heft</span>${wahl('sprache',Object.entries(SPRACHEN),'de')}</label><label class="f"><input type="checkbox" name="ohne"><b>Nur für den Stundenplan (ohne Tafelbilder)</b></label>`,[{t:'Abbrechen',w:0},{t:'Anlegen',w:1,art:'voll'}]);
 if(!r||!r.wahl||!r.kurs)return;if(r.ohne){await ohneAnlegen(r.kurs,r.farbe,r.jahr);ORT={art:'plan'};PLANBEARB=true;zeichnen();return hinweis('Tippe jetzt auf ein Feld und wähle die Klasse aus.')}const k={id:kennung(r.kurs),plan:planBereit({kurs:r.kurs,schuljahr:r.jahr,farbschema:r.farbe,sprache:r.sprache,begruessung:GRUSS[r.sprache][0]})};KLASSEN.push(k);await klasseSichern(k);ORT={art:'heft',id:k.id,teil:'start'};zeichnen()}
async function ohneAnlegen(kurs,farbe,jahr){const k={id:kennung(kurs),plan:planBereit({kurs,schuljahr:jahr||schuljahr(),farbschema:farbe,ohneTafel:true})};KLASSEN.push(k);await klasseSichern(k);return k}
/* Klasse ohne Tafelbilder angetippt: Name, Farbe, doch ein Heft anlegen oder löschen */
async function ohneFenster(k){const p=k.plan,r=await frage(p.kurs,`<p class="neben">Diese Klasse steht nur im Stundenplan. Sie hat kein Heft und keine Tafelbilder.</p><label class="f"><span>Name</span><input name="kurs" required value="${h(p.kurs)}" autocomplete="off"></label>${farbWahl(p.farbschema)}<label class="f"><input type="checkbox" name="heft"><b>Doch ein Heft mit Tafelbildern anlegen</b></label>`,[{t:'Löschen',w:2,art:'rot'},{t:'Abbrechen',w:0},{t:'Sichern',w:1,art:'voll'}]);
 if(!r||!r.wahl)return;
 if(r.wahl===2){if(!await sicher(p.kurs+' löschen?','Die Klasse verschwindet aus deinem Stundenplan.','Löschen'))return;await klasseLoeschen(k);return zeichnen()}
 if(r.kurs)p.kurs=r.kurs;p.farbschema=r.farbe;if(r.heft){delete p.ohneTafel;ORT={art:'heft',id:k.id,teil:'start'}}await geaendert(k)}
async function klasseLoeschen(k){k.geloescht=Date.now();k.geaendert=Math.max(Date.now(),k.geaendert+1);await DB.klasseLeeren(k);STUNDEN.delete(k.id);baldAbgleichen()}
const schuljahr=()=>{const d=new Date(),j=d.getFullYear()-(d.getMonth()<6?1:0);return`${j}/${zwei((j+1)%100)}`};
/* Fenster „Neue Stunde“ → Kopf der Stunde für die Tafel */
async function stundeFragen(id,v){const p=klasse(id).plan,a=aktuellesThema(p),au=a&&(a.unterthemen.find(u=>u.aktuell)||a.unterthemen.find(u=>!u.erledigt)),vor=v.ut||(a?a.id+'|'+(au?au.id:''):'');
 const o=[['','ohne Thema']];for(const t of p.themen){o.push([t.id+'|',t.name]);for(const u of t.unterthemen)o.push([t.id+'|'+u.id,'– '+u.name])}
 const r=await frage('Neue Stunde · '+p.kurs,`<label class="f"><span>Stundenthema</span><input name="titel" placeholder="Worum geht es?" autocomplete="off"></label><label class="f"><span>Datum</span><input type="date" name="datum" required value="${h(v.datum)}"></label>${p.themen.length?`<label class="f"><span>Thema</span>${wahl('ut',o,vor)}</label>`:''}`,[{t:'Abbrechen',w:0},...(v.letzte?[{t:'Letztes Tafelbild öffnen',w:2}]:[]),{t:'Tafelbild anlegen',w:1,art:'voll'}]);
 if(!r||!r.wahl)return null;if(r.wahl===2)return'letzte';
 const[ti,ui]=(r.ut||'|').split('|'),t=p.themen.find(x=>x.id===ti),u=t&&t.unterthemen.find(x=>x.id===ui),f=FARBEN[p.farbschema]||FARBEN.graublau;
 return{id:crypto.randomUUID(),datum:r.datum||iso(new Date()),titel:r.titel||(u||t||{}).name||'Stunde',thema:t?t.name:'',unterthema:u?u.name:'',tid:t?t.id:'',uid:u?u.id:'',ord:t?p.themen.indexOf(t):0,fk:f[1],fl:f[2]}}
const stunden=id=>STUNDEN.get(id)||[];
const heutige=(id,datum)=>stunden(id).filter(s=>s.datum===datum);
const letzte=id=>{const l=stunden(id),t=iso(new Date());return l.filter(s=>s.datum&&s.datum<=t).reduce((a,s)=>a&&a.datum>s.datum?a:s,null)||l[0]||null};
/* Stundenplan angetippt: das Tafelbild dieser Stunde öffnen, sonst anlegen */
async function blockAuf(id,datum,nr){if(ohneTafel(id))return ohneFenster(klasse(id));const s=heutige(id,datum)[nr];if(s)return tafelAuf(id,{seite:s.seite});neueStunde(id,{datum})}
async function neueStunde(id,v){const l=letzte(id),st=await stundeFragen(id,Object.assign({letzte:!!l&&!v.ut},v));if(st==='letzte')tafelAuf(id,{seite:l.seite});else if(st)tafelAuf(id,{neu:st})}

/* ---------- Sicherung als Datei ----------
   alles = Gesamtsicherung: immer derselbe Dateiname, damit das iPad „Ersetzen“ anbietet. Still überschreiben darf eine Web-App in Safari nicht. */
const gesichertText=()=>{const g=EINST.gesichert;if(!g)return'Noch nie als Datei gesichert';const d=new Date(g.zeit),t=iso(d),heute=new Date();return'Als Datei gesichert: '+(t===iso(heute)?'heute':t===iso(plusTage(heute,-1))?'gestern':d.toLocaleDateString('de-DE',{day:'numeric',month:'long'}))+', '+d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr'};
/* EINST.offen = Zeitpunkt der ersten Änderung seit der letzten Sicherung (fehlt: nichts Neues) */
const geandert=()=>{if(!EINST.offen){EINST.offen=Date.now();DB.setze('werte',EINST,'einst').catch(fehler)}};
/* Alter der ungesicherten Änderungen in Stunden; wer noch nie gesichert hat und schon länger dabei ist, gilt als überfällig */
const offenStunden=()=>EINST.offen?(Date.now()-EINST.offen)/36e5:EINST.gesichert||!aktive().length?0:36;
const sicherungFaellig=()=>!CLOUD.zustand().dienst&&aktive().length>0&&offenStunden()>=36;
/* Wolke oben rechts. art: gut, ruhig (Neues, noch nicht dringend), laeuft, bald (gelb), dringend (orange, ab 5 Tagen) */
function wolkeStand(){const c=CLOUD.zustand();
 if(c.dienst){const alt=(Date.now()-c.zuletzt)/36e5,wann=c.zuletzt?'Zuletzt abgeglichen: '+new Date(c.zuletzt).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' Uhr.':'Noch nicht abgeglichen.';
  if(c.laeuft)return{art:'laeuft',text:c.name+' wird gerade abgeglichen.'};
  if(c.fehler==='anmelden')return{art:'bald',text:c.name+': Bitte neu anmelden, damit weiter gesichert wird. '+wann,anmelden:c.dienst};
  if(c.fehler)return{art:alt>120?'dringend':alt>36?'bald':'ruhig',text:c.name+': '+c.fehler+' '+wann};
  return{art:!c.zuletzt||alt>36?alt>120&&c.zuletzt?'bald':'ruhig':'gut',text:c.name+' ist verbunden. '+wann}}
 const s=offenStunden();return{art:s>=120?'dringend':s>=36?'bald':s>0?'ruhig':'gut',text:gesichertText()+'.'+(s>0?' Seitdem gibt es Neues.':'')}}
const WOLKE={gut:'<path d="M15.5 22.5l3.5 3.5 6.500-7"/>',ruhig:'',laeuft:'<path d="M20 27v-9M16 21.500l4-4 4 4"/>',bald:'<path d="M20 17v6M20 26.500v.1"/>',dringend:'<path d="M20 17v6M20 26.500v.1"/>'};
function wolke(){if(!aktive().length&&!CLOUD.zustand().dienst)return'';const w=wolkeStand();return`<button class="wolke ${w.art}" data-t="wolke" aria-label="Sicherung. ${h(w.text)}" title="${h(w.text)}"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 31a7.500 7.500 0 0 1-.8-14.950A9.500 9.500 0 0 1 29.600 15.200 8 8 0 0 1 29 31z"/>${WOLKE[w.art]}</svg></button>`}
const wolkeNeu=()=>{const e=document.querySelector('.wolke');if(e)e.outerHTML=wolke()};
async function dateiSichern(ids,alles){let r,ohneBild=0;try{hinweis('Die Datei wird vorbereitet …');const l=[],namen=new Set();
  for(const id of ids){const k=klasse(id);let o=k.plan.kurs.replace(/[\\/:*?"<>|]/g,'-').trim()||'Klasse',n=2,b=o;while(namen.has(o))o=b+' '+n++;namen.add(o);
   l.push({name:o+'/jahresplan.json',blob:new Blob([JSON.stringify(k.plan,null,1)])});const e=await DB.lies('tafeln',id);
   if(e){l.push({name:o+'/tafel.json',blob:new Blob([e.text])});const nutzt=new Set(bildIds(e.text));for(const[n,x]of await DB.bilder(id))if(nutzt.delete(n))l.push({name:o+'/bilder/'+bildDatei(n),blob:x});ohneBild+=nutzt.size}}
  if(alles)l.push({name:'stundenplan-web.json',blob:new Blob([JSON.stringify({plan:PLAN,klassen:Object.fromEntries([...ids].map((id,i)=>[id,[...namen][i]]))})])});
  const z=await ZIP.schreiben(l,x=>hinweis(`Die Datei wird vorbereitet … ${Math.round(x*100)} %`)),name=alles?'Tafelheft Sicherung.zip':`Tafelheft ${[...namen][0]} ${iso(new Date())}.zip`;r=new File([z],name,{type:'application/zip'});
  /* sie ersetzt gleich die alte: vorher nachsehen, ob sie vollständig ist */if((await ZIP.inhalt(r)).length!==l.length)throw new Error('Die Sicherung ist unvollständig. Bitte noch einmal versuchen.')}catch(e){return fehler(e)}
 const a=await frage('Die Sicherung ist fertig',`<p>${ids.length===1?'Eine Klasse':ids.length+' Klassen'}, ${(r.size/1e6).toFixed(1).replace('.',',')} MB</p>${alles&&EINST.gesichert&&ids.length<EINST.gesichert.n?`<p><b>Achtung:</b> In der letzten Sicherung waren ${EINST.gesichert.n} Klassen. Ersetze sie nur, wenn das so stimmt.</p>`:''}${ohneBild?`<p><b>Achtung:</b> ${ohneBild===1?'Ein Bild fehlt':ohneBild+' Bilder fehlen'} auf diesem Gerät und damit auch in der Datei.</p>`:''}<ol><li>Tippe unten auf „Sichern“.</li><li>Wähle „In Dateien sichern“.</li><li>Wähle einen Ordner: auf dem iPad, in deiner Online-Dateiablage oder auf einem USB-Stick.</li>${alles?'<li>Fragt das iPad nach der alten Datei, tippe auf „Ersetzen“.</li>':''}</ol><p class="neben">Online-Dateiablage der Schule: Öffne „Persönlicher Speicher“ und darin einen Ordner, zum Beispiel „Dokumente“. Direkt in „Persönlicher Speicher“ geht es nicht.</p>`,[{t:'Abbrechen',w:0},{t:'Sichern',w:1,art:'voll'}]);if(!a||!a.wahl)return;
 if(await dateiTeilen(r)&&alles){EINST.gesichert={zeit:Date.now(),n:ids.length};delete EINST.offen;await DB.setze('werte',EINST,'einst');hinweis('Gesichert.');neuZeichnen()}}
/* Teilen-Menü, sonst Download. false = abgebrochen */
async function dateiTeilen(r){
 if(navigator.canShare&&navigator.canShare({files:[r]}))try{await navigator.share({files:[r]});return true}catch(e){if(e.name==='AbortError')return false}
 const u=URL.createObjectURL(r),l=document.createElement('a');l.href=u;l.download=r.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),60000);return true}
async function dateiHolen(datei){try{hinweis('Die Datei wird gelesen …');const e=await ZIP.inhalt(datei),f=[];
  for(const x of e){if(!/(^|\/)jahresplan\.json$/.test(x.name)||x.name.startsWith('__MACOSX'))continue;f.push({pfad:x.name.slice(0,-15),plan:planBereit(JSON.parse(new TextDecoder().decode(await ZIP.daten(x,datei))))})}
  if(!f.length)throw new Error('In dieser Datei sind keine Klassen aus Tafelheft.');
  const r=await frage('Klassen aus der Datei holen',f.map((x,i)=>`<label class="f"><input type="checkbox" name="k${i}" checked><b>${h(x.plan.kurs)}</b> ${h(x.plan.schuljahr)}</label>`).join('')+'<p>Vorhandene Klassen werden dabei nie ersetzt.</p>',[{t:'Abbrechen',w:0},{t:'Holen',w:1,art:'voll'}]);if(!r||!r.wahl)return;
  const neu={};let n=0,fehlend=0;
  for(const[i,x]of f.entries()){if(!r['k'+i])continue;const teil=q=>e.find(y=>y.name===x.pfad+q);let text=null;const bilder=[];
   if(teil('tafel.json')){const d=TM.bereit(JSON.parse(new TextDecoder().decode(await ZIP.daten(teil('tafel.json'),datei))));delete d.bilder;text=JSON.stringify(d);
    const ids=[...bildIds(text)];for(const[j,b]of ids.entries()){hinweis(`${x.plan.kurs}: Bild ${j+1} von ${ids.length}`);const y=teil('bilder/'+bildDatei(b));if(y)bilder.push([b,new Blob([await ZIP.daten(y,datei)],{type:'image/jpeg'})]);else fehlend++}}
   if(aktive().some(k=>k.plan.kurs===x.plan.kurs))x.plan.kurs+=' (aus Datei)';delete x.plan.archiviert;
   const k={id:kennung(x.plan.kurs),plan:x.plan,geaendert:Date.now()};await DB.klasseNeu(k,text,bilder);KLASSEN.push(k);geandert();if(text)STUNDEN.set(k.id,stundenAus(text));neu[x.pfad.split('/').filter(Boolean).pop()||'']=k.id;n++}
  const sp=e.find(x=>x.name==='stundenplan-web.json');if(sp&&!PLAN.eintraege.length){const j=JSON.parse(new TextDecoder().decode(await ZIP.daten(sp,datei))),p=planPruefen(j.plan);p.eintraege=p.eintraege.map(x=>Object.assign({},x,{klasse:neu[(j.klassen||{})[x.klasse]]})).filter(x=>x.klasse);PLAN=p;await planSichern()}
  hinweis((n===1?'Eine Klasse geholt.':n+' Klassen geholt.')+(fehlend?` Achtung: ${fehlend} Bilder fehlen in der Datei.`:''));baldAbgleichen();zeichnen()}catch(e){fehler(e)}}

/* ---------- Seiten zeichnen ---------- */
function zeichnen(){if(ORT.id&&!lebt(ORT.id))ORT={art:'start'};const k=ORT.id&&klasse(ORT.id),a=$('app'),rolle=[...a.querySelectorAll('.rolle')].map(x=>x.scrollTop),gleich=a.dataset.ort===JSON.stringify(ORT);
 if(k)document.body.dataset.farbe=k.plan.farbschema;else delete document.body.dataset.farbe;
 document.querySelector('meta[name=theme-color]').content=k?getComputedStyle(document.body).getPropertyValue('--grund').trim():'#26333e';
 a.innerHTML=(NEUFASSUNG?'<div class="balken"><span>Eine neue Fassung von Tafelheft ist da.</span><button class="knopf" data-t="neufassung">Jetzt laden</button></div>':'')+(ORT.art==='start'?startSeite():ORT.art==='plan'?planSeite():ORT.art==='einst'?einstSeite():ORT.art==='bearb'?bearbSeite(k):heftSeite(k));
 a.dataset.ort=JSON.stringify(ORT);if(gleich)a.querySelectorAll('.rolle').forEach((x,i)=>x.scrollTop=rolle[i]||0)}
const kopf=an=>`<nav class="leiste haupt"><span class="marke"><img src="symbol-180.png" alt="">Tafelheft</span>${[['start','Startseite'],['plan','Stundenplan'],['einst','Einstellungen']].map(([a,t])=>`<button class="knopf ${a===an?'an':''}" data-t="gehe" data-a="${a}">${t}</button>`).join('')}<button class="knopf" data-t="hilfe">Hilfe</button><span class="luecke"></span>${wolke()}`;
const farbe=id=>`data-farbe="${h(klasse(id).plan.farbschema)}"`;
function startSeite(){const l=hefte(),heute=new Date(),t=iso(heute),bl=SP.bloecke(PLAN,heute,lebt),u=uhrJetzt(),i=bl.findIndex(b=>u<b.ende),c=CLOUD.zustand();
 return kopf('start')+`</nav>${c.fehler==='anmelden'?`<div class="balken"><span>${h(c.name)}: Bitte neu anmelden, damit weiter gesichert wird.</span><button class="knopf" data-t="anmelden" data-d="${c.dienst}">Anmelden</button></div>`:''}<div class="datum">${TAGLANG[heute.getDay()]}, ${heute.toLocaleDateString('de-DE',{day:'numeric',month:'long'})}${sicherungFaellig()?`<span class="gesichert"><span>${h(gesichertText())}</span><button class="knopf" data-t="sichern">Jetzt sichern</button></span>`:''}</div>
 <div class="start"><section class="karte"><h2>Heute im Stundenplan</h2><div class="liste rolle">${bl.map((b,j)=>{const s=heutige(b.klasse,t)[b.nr];return`<button class="stunde ${j===i?'jetzt':''}" ${farbe(b.klasse)} data-t="block" data-id="${b.klasse}" data-d="${t}" data-n="${b.nr}"><time>${b.beginn}<br>${b.ende}</time><span><b>${h(klasse(b.klasse).plan.kurs)}</b><span>${h([s?s.titel:ohneTafel(b.klasse)?'':'Noch kein Tafelbild',b.raum].filter(Boolean).join(' · '))}</span></span>${j===i?`<em>${u>=b.beginn?'Jetzt':'Nächste'}</em>`:''}</button>`}).join('')||`<p class="neben">${PLAN.eintraege.length?'Heute steht kein Unterricht im Stundenplan.':'Trage deinen Stundenplan ein. Dann öffnet ein Tipp hier gleich das richtige Tafelbild.'}</p>${PLAN.eintraege.length?'':'<button class="knopf voll" data-t="planBearb">Stundenplan eintragen</button>'}`}</div></section>
 <section class="karte"><h2>Meine Klassen</h2><div class="kacheln rolle">${l.map(k=>{const s=letzte(k.id);return`<button class="kachel" ${farbe(k.id)} data-t="heft" data-id="${k.id}"><b>${h(k.plan.kurs)}</b><span>${s?h(kurzDatum(s.datum)+' '+s.titel):'Noch keine Stunde'}</span></button>`}).join('')}<button class="kachel neu" data-t="klasseNeu">Neue Klasse</button><button class="kachel neu" data-t="holen">Klassen aus Datei holen</button></div></section></div>`}

function planSeite(){const f=SP.fenster(PLAN),w=SP.woche(PLAN,WOCHE),hier=iso(new Date()),ab=PLAN.eintraege.some(e=>e.woche);
 let g='<div></div>';for(let t=0;t<5;t++){const d=plusTage(WOCHE,t);g+=`<div class="tag ${iso(d)===hier?'heute':''}" style="grid-column:${t+2};grid-row:1">${TAGE[d.getDay()]}<small>${zwei(d.getDate())}.${zwei(d.getMonth()+1)}.</small></div>`}
 f.forEach((z,i)=>g+=`<div class="uhr" style="grid-column:1;grid-row:${i+2}">${h(z.beginn)}<br>${h(z.ende)}</div>`);
 for(let t=0;t<5;t++){const d=plusTage(WOCHE,t),dt=iso(d);
  if(PLANBEARB)f.forEach((z,i)=>{const e=SP.eintrag(PLAN,t+1,z.id,w),k=e&&lebt(e.klasse);g+=`<button class="feld ${k?'block':''}" ${k?farbe(e.klasse):''} style="grid-column:${t+2};grid-row:${i+2}" data-t="feld" data-tag="${t+1}" data-f="${z.id}" aria-label="${TAGLANG[t+1]} ${h(z.beginn)}">${k?`<b>${h(klasse(e.klasse).plan.kurs)}</b><span>${h([e.raum,e.woche&&e.woche+'-Woche'].filter(Boolean).join(' · '))}</span>`:'+'}</button>`});
  else{const b=SP.bloecke(PLAN,d,lebt),voll=new Set();for(const x of b){for(let i=x.vonI;i<=x.bisI;i++)voll.add(i);const s=heutige(x.klasse,dt)[x.nr];g+=`<button class="feld block ${s?'da':''}" ${farbe(x.klasse)} style="grid-column:${t+2};grid-row:${x.vonI+2}/${x.bisI+3}" data-t="block" data-id="${x.klasse}" data-d="${dt}" data-n="${x.nr}"><b>${h(klasse(x.klasse).plan.kurs)}</b><span>${h(s?s.titel:'')}</span><span>${h(x.raum)}</span></button>`}
   f.forEach((z,i)=>{if(!voll.has(i))g+=`<div class="feld" style="grid-column:${t+2};grid-row:${i+2}"></div>`})}}
 return kopf('plan')+(PLANBEARB?`<button class="knopf neben2" data-t="zeiten">Uhrzeiten</button><button class="knopf neben2" data-t="abWoche">Diese Woche ist ${w}</button><button class="knopf voll" data-t="planFertig">Fertig</button>`:`${ab?`<b>${w}-Woche</b>`:''}<button class="knopf neben2" data-t="woche" data-n="-7" aria-label="Woche zurück">‹</button><button class="knopf neben2" data-t="woche" data-n="0">Diese Woche</button><button class="knopf neben2" data-t="woche" data-n="7" aria-label="Woche vor">›</button><button class="knopf neben2" data-t="planBearb">Bearbeiten</button>`)+`</nav><div class="plan rolle"><div class="gitter" style="grid-template-rows:auto repeat(${f.length},minmax(52px,1fr))">${g}</div></div>`}

function heftSeite(k){const p=k.plan,teil=ORT.teil,ti=p.themen.findIndex(t=>t.id===teil),t=p.themen[ti];if(!t&&teil!=='stunden')ORT.teil='start';
 const r=[['start','Startseite',symbol('haus')],['stunden','Alle Stunden',symbol('kalender')],...p.themen.map((x,i)=>[x.id,x.name,themaSymbol(p,i)])];
 let innen;if(t)innen=themaTeil(k,t);else if(teil==='stunden')innen=stundenTeil(k);else innen=heftStart(k);
 return`<nav class="leiste"><button class="knopf" data-t="gehe" data-a="start">‹ Alle Klassen</button><button class="knopf" data-t="hilfe">Hilfe</button><span class="luecke"></span>${stunden(k.id).length?'<button class="knopf" data-t="schueler">Für Schüler</button>':''}<button class="knopf voll" data-t="neueStunde" data-id="${k.id}">Neue Stunde</button><button class="knopf" data-t="bearb" data-id="${k.id}">Bearbeiten</button></nav>
 <div class="heft"><div class="blatt">${innen}</div><div class="reiter">${r.map(x=>`<button class="${x[0]===ORT.teil?'an':''}" data-t="teil" data-a="${x[0]}" aria-label="${h(x[1])}" title="${h(x[1])}">${x[2]}</button>`).join('')}</div></div>`}
function heftStart(k){const p=k.plan,w=WORT[p.sprache]||WORT.de,akt=aktuellesThema(p),hier=iso(new Date()),s=heutige(k.id,hier)[0]||letzte(k.id);let n=0;
 const kl=p.klausuren.map(x=>{if(!x.titel)n++;return Object.assign({name:x.titel||`${n}. ${p.pruefung}`},x)}).filter(x=>!x.datum||x.datum>=hier).sort((a,b)=>(a.datum||'9')<(b.datum||'9')?-1:1),mon=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
 return schwung(p.schriftTitel,gruss(p.begruessung),'titel')+`<small>${h(p.kurs)}</small></div><div class="heftstart"><section class="karte inhalt">${schwung(p.schriftUeberschrift,planWort(p),'zw')}</div><div class="liste rolle">${p.themen.map((t,i)=>`<button class="eintrag ${t===akt?'an':''}" data-t="teil" data-a="${t.id}"><span class="k">${themaSymbol(p,i)}</span><span>${h(t.name)}</span></button>`).join('')||'<p class="neben">Noch keine Themen.</p><button class="knopf voll" data-t="bearb" data-id="'+k.id+'">Themen anlegen</button>'}</div></section>
 <section class="karte rolle"${p.links.length?'':' style="grid-row:1/3"'}>${schwung(p.schriftUeberschrift,w[0],'zw')}</div>${s?`<button class="eintrag" data-t="seite" data-id="${k.id}" data-n="${s.seite}"><span class="k eck">${symbol('tafel')}</span><span>Aktuelles Tafelbild<small>${h([langDatum(s.datum),s.titel].filter(Boolean).join(' · '))}</small></span></button>`:`<button class="eintrag" data-t="neueStunde" data-id="${k.id}"><span class="k eck">${symbol('tafel')}</span><span>Erstes Tafelbild anlegen</span></button>`}
 ${kl.map(x=>{const d=vonIso(x.datum);return`<div class="eintrag">${d?`<span class="kal">${d.getDate()}<i>${mon[d.getMonth()]}</i></span>`:'<span class="kal leer">?</span>'}<span>${h(x.name)}${d?': '+langDatum(x.datum):''}<small>${h(d?[x.stunde,x.raum].filter(Boolean).join(' · '):'Termin folgt')}</small></span></div>`}).join('')}</section>
 ${p.links.length?`<section class="karte links">${p.links.map(l=>`<a class="eintrag" ${/^https?:\/\//i.test(l.url)?`href="${h(l.url)}" target="_blank" rel="noopener noreferrer"`:''}><span class="k">${symbol(l.symbol||'link')}</span><span>${h(l.titel)}</span></a>`).join('')}</section>`:''}</div>`}
function themaTeil(k,t){const p=k.plan,chip=s=>`<button class="chip" data-t="seite" data-id="${k.id}" data-n="${s.seite}">${h([kurzDatum(s.datum),s.titel].filter(Boolean).join(' '))}</button>`,ids=new Set(t.unterthemen.map(u=>u.id)),rest=stunden(k.id).filter(s=>s.tid===t.id&&!ids.has(s.uid));
 return schwung(p.schriftUeberschrift,t.name,'titel')+`</div><section class="karte thema rolle">${t.unterthemen.map(u=>`<div class="ut ${u.aktuell?'an':u.erledigt?'fertig':''}"><button class="kr" data-t="haken" data-u="${u.id}" aria-label="${h(u.name)} abhaken">${u.erledigt&&!u.aktuell?'<svg class="s" viewBox="0 0 24 24"><path d="M4 12.5l5.5 5.5L21 5"/></svg>':''}</button><span class="name">${h(u.name)}</span><span class="chips">${stunden(k.id).filter(s=>s.uid===u.id).map(chip).join('')}<button class="chip plus" data-t="neueStunde" data-id="${k.id}" data-ut="${t.id}|${u.id}">+ Stunde</button></span></div>`).join('')}
 ${rest.length?`<div class="ut"><span class="name">Weitere Stunden</span><span class="chips">${rest.map(chip).join('')}</span></div>`:''}${t.unterthemen.length||rest.length?'':'<p class="neben">Noch keine Unterthemen. Du kannst sie unter „Bearbeiten“ eintragen.</p>'}</section>`}
/* „Alle Stunden“ wie in der iPad-App: oben die Monate des Schuljahrs (August bis Juli), darunter die Stunden des Monats in zwei Spalten */
const MONATE={de:['Januar Februar März April Mai Juni Juli August September Oktober November Dezember','Jan Feb Mär Apr Mai Jun Jul Aug Sep Okt Nov Dez'],da:['Januar Februar Marts April Maj Juni Juli August September Oktober November December','Jan Feb Mar Apr Maj Jun Jul Aug Sep Okt Nov Dec'],fr:['Janvier Février Mars Avril Mai Juin Juillet Août Septembre Octobre Novembre Décembre','Janv Févr Mars Avr Mai Juin Juil Août Sept Oct Nov Déc'],en:['January February March April May June July August September October November December','Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'],la:['Ianuarius Februarius Martius Aprilis Maius Iunius Iulius Augustus September October November December','Ian Feb Mar Apr Mai Iun Iul Aug Sep Oct Nov Dec']};
/* Platz im Schuljahr: 0 = August … 11 = Juli; 12 = ohne Datum oder aus einem anderen Schuljahr */
function monatsPlatz(p,datum){const m=/^(\d{4})-(\d{2})/.exec(datum||''),b=+String(p.schuljahr).slice(0,4),h=new Date(),j=b>2000?b:h.getFullYear()-(h.getMonth()<7?1:0),i=m?(m[1]-j)*12+ +m[2]-8:12;return i>=0&&i<12?i:12}
function stundenTeil(k){const p=k.plan,f=Array.from({length:13},()=>[]),[lang,kurz]=(MONATE[p.sprache]||MONATE.de).map(x=>x.split(' ')),akt=letzte(k.id);
 for(const s of stunden(k.id))f[monatsPlatz(p,s.datum)].push(s);
 f.forEach(l=>l.sort((a,b)=>a.datum===b.datum?a.seite-b.seite:(a.datum||'9')<(b.datum||'9')?-1:1));
 let m=ORT.monat;if(m==null||m===12&&!f[12].length){m=monatsPlatz(p,iso(new Date()));if(!f[m].length&&akt)m=monatsPlatz(p,akt.datum);if(m===12&&!f[12].length)m=0}
 const name=i=>i===12?'Weitere':lang[(i+7)%12],l=f[m];
 return schwung(p.schriftUeberschrift,m===12?'Weitere Stunden':name(m),'titel')+`</div><div class="monate">${f.map((x,i)=>i===12&&!x.length?'':`<button class="${i===m?'an':x.length?'':'leer'}" data-t="monat" data-n="${i}" aria-label="${name(i)}"${i===m?' aria-current="true"':''}>${i===12?'Weitere':kurz[(i+7)%12]}</button>`).join('')}</div>
 <section class="karte thema rolle">${l.length?`<div class="register" style="--zeilen:${Math.max(8,Math.ceil(l.length/2))}">${l.map(s=>`<button class="${s===akt?'an':''}" data-t="seite" data-id="${k.id}" data-n="${s.seite}"><time>${m===12?langDatum(s.datum):kurzDatum(s.datum)}</time><span>${h(s.titel)}</span></button>`).join('')}</div>`:`<p class="keine">${stunden(k.id).length?'In diesem Monat gibt es keine Stunden.':'Noch keine Stunden.'}</p>`}
 <button class="vorn" data-t="seite" data-id="${k.id}" data-n="0">Tafel von vorn öffnen</button></section>`}

const klein=(t,a,zeichen,name,mehr='')=>`<button class="klein ${mehr}" data-t="${t}" ${a} aria-label="${name}" title="${name}">${zeichen}</button>`;
function bearbSeite(k){const p=k.plan,feld=(n,t,s)=>`<label class="f"><span>${t}</span>${s||`<input data-p="${n}" value="${h(p[n])}" autocomplete="off">`}</label>`,aus=(n,l)=>wahl('',l,p[n]).replace('<select','<select data-p="'+n+'"');
 return`<nav class="leiste"><button class="knopf voll" data-t="heft" data-id="${k.id}">Fertig</button><b style="font-size:20px">${h(p.kurs)}</b></nav><div class="seite rolle">
 <section class="karte"><h2>Themen</h2>${p.themen.map((t,i)=>`<div class="themaK"><div class="reihe">${klein('symbol',`data-i="${i}"`,themaSymbol(p,i),'Symbol wählen')}<input class="breit" data-th="${i}" value="${h(t.name)}" aria-label="Thema">${klein('themaHoch',`data-i="${i}"`,'↑','Nach oben')}${klein('themaRunter',`data-i="${i}"`,'↓','Nach unten')}${klein('themaWeg',`data-i="${i}"`,'✕','Thema löschen','rot')}</div>
  <div class="unter">${t.unterthemen.map((u,j)=>`<div class="reihe"><input class="breit" data-th="${i}" data-un="${j}" value="${h(u.name)}" aria-label="Unterthema"><select data-th="${i}" data-st="${j}" aria-label="Stand">${[['','kommt noch'],['a','aktuell'],['e','erledigt']].map(o=>`<option value="${o[0]}" ${(u.aktuell?'a':u.erledigt?'e':'')===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select>${klein('unterHoch',`data-i="${i}" data-j="${j}"`,'↑','Nach oben')}${klein('unterWeg',`data-i="${i}" data-j="${j}"`,'✕','Unterthema löschen','rot')}</div>`).join('')}<button class="knopf rand" data-t="unterNeu" data-i="${i}">+ Unterthema</button></div></div>`).join('')}<button class="knopf voll" data-t="themaNeu">+ Thema</button></section>
 <section class="karte"><h2>${h(p.pruefung)}en und Termine</h2>${p.klausuren.map((x,i)=>`<div class="reihe"><input type="date" data-kl="${i}" data-f="datum" value="${h(x.datum)}" aria-label="Datum"><input data-kl="${i}" data-f="titel" value="${h(x.titel)}" placeholder="${i+1}. ${h(p.pruefung)}" class="breit" aria-label="Name"><input data-kl="${i}" data-f="stunde" value="${h(x.stunde)}" placeholder="Stunde" size="12" aria-label="Stunde"><input data-kl="${i}" data-f="raum" value="${h(x.raum)}" placeholder="Raum" size="7" aria-label="Raum">${klein('klausurWeg',`data-i="${i}"`,'✕','Löschen','rot')}</div>`).join('')}<button class="knopf rand" data-t="klausurNeu">+ Termin</button></section>
 <section class="karte"><h2>Links auf der Startseite</h2>${p.links.map((x,i)=>`<div class="reihe"><input data-li="${i}" data-f="titel" value="${h(x.titel)}" placeholder="Name" aria-label="Name"><input data-li="${i}" data-f="url" value="${h(x.url)}" placeholder="https://…" class="breit" inputmode="url" autocapitalize="off" aria-label="Adresse">${klein('linkWeg',`data-i="${i}"`,'✕','Löschen','rot')}</div>`).join('')}<button class="knopf rand" data-t="linkNeu">+ Link</button></section>
 <section class="karte"><h2>Aussehen</h2>${feld('kurs','Name')}${feld('schuljahr','Schuljahr')}<div class="f reihe"><b style="width:150px">Farbe</b><div class="farben">${Object.entries(FARBEN).map(([n,f])=>`<button data-farbe="${n}" class="${p.farbschema===n?'an':''}" data-t="farbe" data-a="${n}" aria-label="${f[0]}" title="${f[0]}"></button>`).join('')}</div></div>
 ${feld('begruessung','Begrüßung')}${feld('','Sprache im Heft',aus('sprache',Object.entries(SPRACHEN)))}${feld('','Schrift Begrüßung',aus('schriftTitel',Object.entries(SCHRIFT).map(([a,b])=>[a,b[0]])))}${feld('','Schrift Titel',aus('schriftUeberschrift',Object.entries(SCHRIFT).map(([a,b])=>[a,b[0]])))}${feld('','Reiter',aus('reiter',[['symbole','Symbole'],['nummern','Nummern']]))}${feld('','Prüfungen heißen',aus('pruefung',[['Klausur','Klausur'],['Klassenarbeit','Klassenarbeit'],['Lernkontrolle','Lernkontrolle'],...(['Klausur','Klassenarbeit','Lernkontrolle'].includes(p.pruefung)?[]:[[p.pruefung,p.pruefung]])]))}</section>
 <section class="karte"><h2>Klasse</h2><div class="reihe"><button class="knopf rand" data-t="sichern" data-id="${k.id}">Als Datei sichern</button>${stunden(k.id).length?'':`<button class="knopf rand" data-t="nurPlan">Nur im Stundenplan zeigen</button>`}<button class="knopf rand rot" data-t="klasseWeg" data-id="${k.id}">Klasse löschen</button></div></section></div>`}

function einstSeite(){const c=CLOUD.zustand(),D=[['dropbox','Dropbox'],['onedrive','OneDrive'],['google','Google Drive'],['nextcloud','Nextcloud']],zeit=c.zuletzt?new Date(c.zuletzt).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
 return kopf('einst')+`</nav><div class="seite rolle"><section class="karte"><h2>Cloud-Speicher</h2><p>Deine Hefte liegen auf diesem Gerät. Mit deinem eigenen Cloud-Speicher sind sie zusätzlich gesichert und auf deinen anderen Geräten da. Hochgeladen wird nur, was sich geändert hat. Bilder werden nur einmal übertragen.</p>
 ${c.dienst?`<div class="dienst"><span><b>${h(c.name)}</b>${h(c.laeuft?c.text:c.fehler==='anmelden'?'Bitte neu anmelden.':c.fehler||(zeit?'Zuletzt abgeglichen: '+zeit:'Verbunden'))}</span>${c.fehler==='anmelden'?`<button class="knopf voll" data-t="anmelden" data-d="${c.dienst}">Anmelden</button>`:`<button class="knopf voll" data-t="abgleich" ${c.laeuft?'disabled':''}>Jetzt abgleichen</button>`}<button class="knopf rand" data-t="trennen">Trennen</button></div>`
 :/* nur Dienste mit Kennung in konfig.js; OneDrive und Google Drive ruhen */D.filter(([d])=>CLOUD.frei(d)).map(([d,n])=>`<div class="dienst"><span><b>${n}</b>${d==='nextcloud'?'Nur wenn deine Schule Web-Apps erlaubt.':''}</span><button class="knopf voll" data-t="anmelden" data-d="${d}">Verbinden</button></div>`).join('')}</section>
 <section class="karte"><h2>Sicherung als Datei</h2><p>Eine Datei mit allen Klassen, für die Dateien-App, deine Online-Dateiablage oder einen USB-Stick. Sie heißt immer gleich, damit du die alte ersetzen kannst. Du kannst sie auch in der iPad-App Tafelheft öffnen und umgekehrt.</p>${aktive().length?`<p class="neben">${h(gesichertText())}</p>`:''}<div class="reihe"><button class="knopf voll" data-t="sichern" ${aktive().length?'':'disabled'}>Alle Klassen sichern</button><button class="knopf rand" data-t="holen">Klassen aus Datei holen</button></div></section>
 <section class="karte"><h2>Schreiben</h2><label class="f"><input type="checkbox" data-e="nurStift" ${EINST.nurStift?'checked':''}><b>Nur der Stift zeichnet</b></label><p class="neben">Dann kannst du die Hand auflegen und mit dem Finger blättern.</p></section>
 <section class="karte"><h2>Über Tafelheft</h2><p>Fassung ${h(window.TH_FASSUNG||'')}. ${GESCHUETZT?'Der Speicher ist geschützt.':'<b>Der Speicher ist noch nicht geschützt.</b> Lege Tafelheft über „Teilen“ und „Zum Home-Bildschirm“ auf deinen Home-Bildschirm. Sonst kann Safari die Hefte nach einiger Zeit löschen.'}</p><p>Bitte trage keine Schülernamen ein. Tafelheft hat keinen eigenen Server: Deine Daten liegen nur auf deinem Gerät und in dem Cloud-Speicher, den du verbindest.</p></section></div>`}

/* ---------- Bedienung ---------- */
const tausch=(l,i,j)=>{if(l[i]&&l[j])[l[i],l[j]]=[l[j],l[i]]};
async function geaendert(k){await klasseSichern(k);zeichnen()}
const TUN={
 gehe:d=>{ORT={art:d.a};PLANBEARB=false;zeichnen()},heft:d=>{ORT={art:'heft',id:d.id,teil:'start'};zeichnen()},teil:d=>{ORT.teil=d.a;delete ORT.monat;zeichnen()},monat:d=>{ORT.monat=+d.n;zeichnen()},bearb:d=>{ORT={art:'bearb',id:d.id};zeichnen()},
 hilfe:()=>hilfeAuf(),klasseNeu:klasseAnlegen,holen:()=>$('dateiwahl').click(),schueler:(d,k)=>schuelerFenster(k),sichern:d=>d.id?dateiSichern([d.id]):dateiSichern(aktive().map(k=>k.id),true),
 block:d=>blockAuf(d.id,d.d,+d.n),seite:d=>tafelAuf(d.id,{seite:+d.n}),neueStunde:d=>neueStunde(d.id,{datum:iso(new Date()),ut:d.ut}),
 haken:async(d,k)=>{for(const t of k.plan.themen)for(const u of t.unterthemen)if(u.id===d.u){u.erledigt=!u.erledigt;u.aktuell=false}await geaendert(k)},
 woche:d=>{WOCHE=+d.n?plusTage(WOCHE,+d.n):montag(new Date());zeichnen()},planBearb:()=>{ORT={art:'plan'};PLANBEARB=true;zeichnen()},planFertig:()=>{PLANBEARB=false;zeichnen()},
 abWoche:async()=>{const w=SP.woche(PLAN,WOCHE);PLAN.aWocheMontag=iso(w==='A'?plusTage(WOCHE,7):WOCHE);await planSichern();zeichnen()},
 feld:async d=>{const w=SP.woche(PLAN,WOCHE),f=SP.fenster(PLAN),i=f.findIndex(z=>z.id===d.f),tag=+d.tag,e=SP.eintrag(PLAN,tag,d.f,w);
  const r=await frage(`${TAGLANG[tag]}, ${f[i].beginn} Uhr`,`<label class="f"><span>Klasse</span>${wahl('klasse',[...aktive().map(k=>[k.id,k.plan.kurs]),['+','Neue Klasse ohne Tafelbilder …']],e?e.klasse:'')}</label><label class="f"><span>Raum</span><input name="raum" value="${h(e&&e.raum)}" autocomplete="off"></label><label class="f"><span>Wann</span>${wahl('woche',[['','jede Woche'],['A','nur A-Woche'],['B','nur B-Woche']],e&&e.woche||'')}</label>${f[i+1]?`<label class="f"><input type="checkbox" name="doppel"><b>Doppelstunde (auch ${h(f[i+1].beginn)} Uhr)</b></label>`:''}`,[...(e?[{t:'Leeren',w:2,art:'rot'}]:[]),{t:'Abbrechen',w:0},{t:'Eintragen',w:1,art:'voll'}]);
  if(!r||!r.wahl)return;if(r.wahl===2)PLAN.eintraege=PLAN.eintraege.filter(x=>x!==e);else{if(r.klasse==='+'){const x=await frage('Neue Klasse ohne Tafelbilder',`<p class="neben">Sie steht nur im Stundenplan und bekommt kein Heft.</p><label class="f"><span>Name</span><input name="kurs" required placeholder="z. B. Sport 7b" autocomplete="off"></label>${farbWahl('sand')}`,[{t:'Abbrechen',w:0},{t:'Eintragen',w:1,art:'voll'}]);if(!x||!x.wahl||!x.kurs)return;r.klasse=(await ohneAnlegen(x.kurs,x.farbe)).id}
   const n={klasse:r.klasse,raum:r.raum,woche:r.woche};if(e&&!n.woche)PLAN.eintraege=PLAN.eintraege.filter(x=>x!==e);SP.setze(PLAN,tag,d.f,n);if(r.doppel)SP.setze(PLAN,tag,f[i+1].id,n)}await planSichern();zeichnen()},
 zeiten:async()=>{const f=SP.fenster(PLAN);const r=await frage('Uhrzeiten',f.concat([{id:'neu',beginn:'',ende:''}]).map((z,i)=>`<div class="reihe"><b style="width:74px">${z.id==='neu'?'Neu':i+1+'. Std.'}</b><input type="time" name="b_${z.id}" value="${h(z.beginn)}"> bis <input type="time" name="e_${z.id}" value="${h(z.ende)}"></div>`).join('')+'<p class="neben">Zum Löschen beide Zeiten leeren.</p>',[{t:'Abbrechen',w:0},{t:'Sichern',w:1,art:'voll'}]);if(!r||!r.wahl)return;
  PLAN.zeitfenster=[...f.map(z=>({id:z.id,beginn:r['b_'+z.id],ende:r['e_'+z.id]})),{id:neueId(),beginn:r.b_neu,ende:r.e_neu}].filter(z=>z.beginn&&z.ende);const da=new Set(PLAN.zeitfenster.map(z=>z.id));PLAN.eintraege=PLAN.eintraege.filter(e=>da.has(e.fenster));await planSichern();zeichnen()},
 themaNeu:async(d,k)=>{k.plan.themen.push({id:neueId(),name:'',symbol:'',unterthemen:[]});await geaendert(k);[...document.querySelectorAll('[data-th]:not([data-un]):not([data-st])')].pop().focus()},
 themaHoch:(d,k)=>{tausch(k.plan.themen,+d.i,d.i-1);return geaendert(k)},themaRunter:(d,k)=>{tausch(k.plan.themen,+d.i,+d.i+1);return geaendert(k)},
 themaWeg:async(d,k)=>{const t=k.plan.themen[d.i];if((t.name||t.unterthemen.length)&&!await sicher('Thema löschen?',`„${t.name}“ und seine Unterthemen verschwinden aus dem Heft. Die Tafelbilder bleiben unter „Alle Stunden“.`,'Löschen'))return;k.plan.themen=k.plan.themen.filter(x=>x!==t);await geaendert(k)},
 unterNeu:async(d,k)=>{k.plan.themen[d.i].unterthemen.push({id:neueId(),name:'',erledigt:false,aktuell:false});await geaendert(k);[...document.querySelectorAll(`[data-th="${d.i}"][data-un]`)].pop().focus()},
 unterHoch:(d,k)=>{tausch(k.plan.themen[d.i].unterthemen,+d.j,d.j-1);return geaendert(k)},
 unterWeg:async(d,k)=>{const l=k.plan.themen[d.i].unterthemen,u=l[d.j];if(u.name&&!await sicher('Unterthema löschen?',`„${u.name}“ verschwindet aus dem Heft. Die Tafelbilder bleiben.`,'Löschen'))return;k.plan.themen[d.i].unterthemen=l.filter(x=>x!==u);await geaendert(k)},
 symbol:async(d,k)=>{const t=k.plan.themen[d.i];let neu=t.symbol;const p=frage('Symbol für „'+t.name+'“',`<div class="symbole rolle">${SYMBOLGRUPPEN.map(g=>`<h3>${h(g[0])}</h3>`+g[1].map(s=>`<button type="button" data-s="${s}" class="${s===neu?'an':''}">${symbol(s)}</button>`).join('')).join('')}<h3>Zahlen</h3>${Array.from({length:12},(_,i)=>`<button type="button" data-s="nr${i+1}" class="${'nr'+(i+1)===neu?'an':''}">${symbol('nr'+(i+1))}</button>`).join('')}</div>`,[{t:'Abbrechen',w:0},{t:'Übernehmen',w:1,art:'voll'}]);
  $('frage').querySelector('.symbole').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;neu=b.dataset.s;$('frage').querySelectorAll('[data-s]').forEach(x=>x.classList.toggle('an',x===b))};const r=await p;if(r&&r.wahl){t.symbol=neu;await geaendert(k)}},
 klausurNeu:(d,k)=>{k.plan.klausuren.push({id:neueId()});return geaendert(k)},klausurWeg:(d,k)=>{k.plan.klausuren.splice(d.i,1);return geaendert(k)},
 linkNeu:(d,k)=>{k.plan.links.push({id:neueId(),titel:'',url:'',symbol:''});return geaendert(k)},linkWeg:(d,k)=>{k.plan.links.splice(d.i,1);return geaendert(k)},
 farbe:async(d,k)=>{k.plan.farbschema=d.a;await geaendert(k)},
 nurPlan:async(d,k)=>{if(!await sicher('Nur im Stundenplan zeigen?','Die Klasse verschwindet von der Startseite und steht nur noch im Stundenplan. Tippst du sie dort an, kannst du das wieder ändern.','Nur im Stundenplan'))return;k.plan.ohneTafel=true;ORT={art:'plan'};await geaendert(k)},
 klasseWeg:async d=>{const k=klasse(d.id),c=CLOUD.zustand().dienst;if(!await sicher(k.plan.kurs+' löschen?',`Alle ${stunden(k.id).length} Stunden dieser Klasse werden von diesem Gerät gelöscht. Das lässt sich hier nicht rückgängig machen.${c?' Auch auf deinen anderen verbundenen Geräten verschwindet die Klasse. Die Dateien in deinem Cloud-Speicher bleiben liegen.':' Sichere die Klasse vorher als Datei, wenn du sie vielleicht noch brauchst.'}`,'Endgültig löschen'))return;
  if(k.plan.schuelerPdf&&k.plan.schuelerPdf.an&&c==='dropbox')await linkAus(k);
  await klasseLoeschen(k);ORT={art:'start'};zeichnen()},
 anmelden:async d=>{if(d.d==='nextcloud'){const r=await frage('Nextcloud verbinden','<p>Erstelle in Nextcloud unter „Einstellungen → Sicherheit“ ein <b>App-Passwort</b> und trage es hier ein, nicht dein normales Passwort.</p><label class="f"><span>Adresse</span><input name="a" required placeholder="cloud.meine-schule.de" autocapitalize="off" inputmode="url"></label><label class="f"><span>Benutzername</span><input name="n" required autocapitalize="off" autocomplete="username"></label><label class="f"><span>App-Passwort</span><input name="k" type="password" required autocomplete="off"></label>',[{t:'Abbrechen',w:0},{t:'Verbinden',w:1,art:'voll'}]);if(!r||!r.wahl)return;hinweis('Verbindung wird geprüft …');await CLOUD.nextcloudAnmelden(r.a,r.n,r.k);hinweis('Verbunden.');zeichnen();return CLOUD.abgleich(null,true)}
  location.href=await CLOUD.anmeldeAdresse(d.d)},
 abgleich:()=>CLOUD.abgleich(null,true),trennen:async()=>{if(await sicher('Cloud-Speicher trennen?','Deine Hefte bleiben auf diesem Gerät und in deinem Cloud-Speicher. Es wird nur nichts mehr abgeglichen.','Trennen')){EINST.offen=Date.now();await DB.setze('werte',EINST,'einst');await CLOUD.trennen()}},
 /* ohne Cloud gleich sichern, mit Cloud den Stand zeigen */
 wolke:async()=>{const c=CLOUD.zustand();if(!c.dienst)return TUN.sichern({});const w=wolkeStand(),r=await frage('Sicherung',`<p>${h(w.text)}</p>`,[{t:'Schließen',w:0},...(c.laeuft?[]:[{t:w.anmelden?'Anmelden':'Jetzt abgleichen',w:1,art:'voll'}])]);if(r&&r.wahl)return w.anmelden?TUN.anmelden({d:w.anmelden}):CLOUD.abgleich(null,true)},
 neufassung:()=>{if(NEUFASSUNG)NEUFASSUNG.postMessage('neu')}};
$('app').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b||b.disabled)return;const k=ORT.id&&klasse(ORT.id);try{Promise.resolve(TUN[b.dataset.t](b.dataset,k)).catch(fehler)}catch(x){fehler(x)}});
$('app').addEventListener('change',e=>{const x=e.target,d=x.dataset,k=ORT.id&&klasse(ORT.id),w=x.type==='checkbox'?x.checked:x.value;(async()=>{
 if(d.e){EINST[d.e]=w;return DB.setze('werte',EINST,'einst')}if(!k)return;const p=k.plan;let neu=false;
 if(d.p){if(d.p==='kurs'&&!w.trim()){x.value=p.kurs;return}if(d.p==='sprache'&&Object.values(GRUSS).some(g=>g[0]===p.begruessung))p.begruessung=GRUSS[w][0];p[d.p]=w;neu=['sprache','reiter','pruefung'].includes(d.p)}
 else if(d.st!==undefined){const u=p.themen[d.th].unterthemen[d.st];if(w==='a')for(const t of p.themen)for(const y of t.unterthemen)y.aktuell=false;u.aktuell=w==='a';u.erledigt=w==='e';neu=true}
 else if(d.un!==undefined)p.themen[d.th].unterthemen[d.un].name=w;else if(d.th!==undefined)p.themen[d.th].name=w;
 else if(d.kl!==undefined){if(w)p.klausuren[d.kl][d.f]=w;else delete p.klausuren[d.kl][d.f]}
 else if(d.li!==undefined)p.links[d.li][d.f]=d.f==='url'&&w&&!/^[a-z]+:/i.test(w)?'https://'+w:w;else return;
 await klasseSichern(k);if(neu)zeichnen()})().catch(fehler)});
$('dateiwahl').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)dateiHolen(f)};
/* Themen-Namen in den Kopfzeilen beim Öffnen auffrischen */
function themenNamen(p){return{t:Object.fromEntries(p.themen.map((t,i)=>[t.id,{name:t.name,ord:i}])),u:Object.fromEntries(p.themen.flatMap(t=>t.unterthemen.map(u=>[u.id,u.name])))}}
{const _b=TH.bereit;TH.bereit=()=>{_b();const T=TAFEL;if(!T||!T.start)return;const p=klasse(T.id).plan;if(p.themen.length)$('tafel').contentWindow.__tafel.planAbgleich(themenNamen(p))}}

/* ---------- Stille Neuanmeldung beim Cloud-Dienst ----------
   Die ganze Seite geht kurz zur Anmeldeseite und zurück: nur wenn die Tafel zu ist, nichts offen ist und niemand inzwischen getippt hat. */
let TIPPS=0;for(const e of ['pointerdown','keydown'])addEventListener(e,()=>{TIPPS++},true);
const ruhig=()=>!TAFEL&&!$('frage').open&&!document.hidden&&(['start','heft'].includes(ORT.art)||ORT.art==='plan'&&!PLANBEARB)&&!(document.activeElement&&document.activeElement.matches('input,select,textarea'));
const deckeWeg=()=>{const d=$('decke');if(d)d.remove()};addEventListener('pageshow',e=>{if(e.persisted)deckeWeg()});
/* true = die Seite wird gerade verlassen */
async function stillErneuern(){try{const n=TIPPS,adr=await CLOUD.stillAdresse(()=>TIPPS===n&&ruhig());if(!adr)return false;
  const d=document.createElement('div');d.id='decke';d.textContent=CLOUD.zustand().name+' wird kurz erneuert …';document.body.append(d);
  await SCHREIB.catch(()=>{});try{sessionStorage.setItem('th.ort',JSON.stringify(ORT))}catch(_){}
  setTimeout(()=>{if($('decke')){window.stop();deckeWeg();CLOUD.abgleich()}},12000);location.href=adr;return true}catch(e){console.warn('Stille Anmeldung:',e.message);deckeWeg();return false}}

/* ---------- Start ---------- */
(async()=>{/* hilfe.js lädt nach dieser Datei: erst anfangen, wenn alles da ist */if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));
 try{
  /* Im privaten Modus nimmt Safari keine Bilder an: lieber gleich sagen */
  await DB.setze('bilder',new Blob(['x']),'_probe');await DB.weg('bilder','_probe');
  for(const k of await DB.alle('klassen'))KLASSEN.push(Object.assign(k,{plan:planBereit(k.plan)}));
  PLAN=planPruefen(await DB.lies('werte','stundenplan'));Object.assign(EINST,await DB.lies('werte','einst'));
  for(const e of await DB.alle('tafeln'))STUNDEN.set(e.id,stundenAus(e.text));
  await CLOUD.laden();
 }catch(e){console.error(e);$('app').innerHTML='<section class="karte" style="margin:40px"><h2>Der Speicher lässt sich nicht öffnen.</h2><p>Bitte schließe Tafelheft ganz und öffne es noch einmal. Im privaten Modus von Safari funktioniert Tafelheft nicht.</p></section>';return}
 let neu=false;try{neu=await CLOUD.rueckkehr();if(neu===true)ORT={art:'einst'};
  const z=sessionStorage.getItem('th.ziel');sessionStorage.removeItem('th.ziel');if(neu===true&&z&&lebt(z)){ORT={art:'heft',id:z,teil:'start'};setTimeout(()=>linkErneuern(klasse(z)).catch(fehler),1500)}
  const o=JSON.parse(sessionStorage.getItem('th.ort'));sessionStorage.removeItem('th.ort');if(o&&neu!==true&&(o.art==='plan'||o.art==='heft'&&lebt(o.id)))ORT=o}catch(e){ORT={art:'einst'};fehler(e)}
 zeichnen();stillErneuern().then(weg=>{if(weg)return;CLOUD.abgleich(null,!!neu);willkommen().catch(fehler)});
 try{GESCHUETZT=!navigator.storage||!navigator.storage.persist||await navigator.storage.persisted()||await navigator.storage.persist();if(ORT.art==='einst')neuZeichnen()}catch(_){}
 if('serviceWorker'in navigator)try{const r=await navigator.serviceWorker.register('sw.js'),da=w=>{if(!w)return;const f=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller){NEUFASSUNG=w;neuZeichnen()}};w.addEventListener('statechange',f);f()};da(r.waiting);da(r.installing);r.addEventListener('updatefound',()=>da(r.installing));
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(NEUFASSUNG&&!TAFEL)location.reload()})}catch(e){console.warn('Offline-Teil:',e.message)}
 setInterval(()=>{if(TAFEL){if(TAFEL.geaendert){TAFEL.geaendert=false;CLOUD.abgleich(TAFEL.id)}}else if(ORT.art==='start')neuZeichnen()},300000);
 let fort=0;document.addEventListener('visibilitychange',async()=>{if(document.hidden){fort=Date.now();tafelJetzt();if(TAFEL)CLOUD.abgleich(TAFEL.id)}else{neuZeichnen();
  /* nach kurzem Wegsehen (Dateiauswahl, Teilen) nie weiterleiten */
  if(Date.now()-fort>300000&&await stillErneuern())return;if(Date.now()-CLOUD.zustand().voll>300000)CLOUD.abgleich()}});
 addEventListener('pagehide',tafelJetzt);addEventListener('online',()=>CLOUD.abgleich())
})();
