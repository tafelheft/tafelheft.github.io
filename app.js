/* Tafelheft im Browser – Oberfläche */
const $=id=>document.getElementById(id),h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let KLASSEN=[],PLAN=null,EINST={nurStift:true},STUNDEN=new Map(),ORT={art:'start'},WOCHE=montag(new Date()),PLANBEARB=false,NEUFASSUNG=null,GESCHUETZT=true;
const klasse=id=>KLASSEN.find(k=>k.id===id),nachName=l=>l.sort((a,b)=>a.plan.kurs.localeCompare(b.plan.kurs,'de',{numeric:true})),alleDa=()=>nachName(KLASSEN.filter(k=>!k.geloescht)),aktive=()=>alleDa().filter(k=>!k.plan.archiviert),archiv=()=>alleDa().filter(k=>k.plan.archiviert);
/* plan.ohneTafel = Klasse steht nur im Stundenplan, ohne Heft und Tafelbilder */
const hefte=()=>aktive().filter(k=>!k.plan.ohneTafel),ohneTafel=id=>{const k=klasse(id);return!!k&&!!k.plan.ohneTafel};
const lebt=id=>{const k=klasse(id);return!!k&&!k.geloescht&&!k.plan.archiviert};
let hT=0;function hinweis(t){$('hinweis').textContent=t;$('hinweis').classList.add('an');clearTimeout(hT);hT=setTimeout(()=>$('hinweis').classList.remove('an'),3500)}
const fehler=e=>{console.error(e);hinweis(e&&e.name==='QuotaExceededError'?'Der Speicher auf diesem Gerät ist voll.':(e&&e.message)||'Das hat nicht geklappt.')};

/* ---------- Symbole, Farben, Texte (aus der iPad-App) ---------- */
const symbol=(n,nr)=>{const z=/^nr(\d+)$/.exec(n||'');if(z)nr=+z[1];return`<svg class="s" viewBox="0 0 40 40" aria-hidden="true">${nr&&(z||!SYMBOLE[n])?`<text class="zahl" x="20" y="29">${nr}</text>`:SYMBOLE[n]||SYMBOLE.link}</svg>`};
const themaSymbol=(p,i)=>p.reiter==='nummern'&&!/^nr/.test(p.themen[i].symbol)?symbol('',i+1):symbol(p.themen[i].symbol,i+1);
const FARBEN={graublau:['Graublau','#0f5c63','#4a6378'],altrosa:['Altrosa','#8e2b3f','#6b5254'],salbei:['Salbei','#255a41','#4a6656'],sand:['Sand','#7a4e10','#6e5a3c'],flieder:['Flieder','#4e3369','#5c5175'],
 himmel:['Himmelblau','#0a56ac','#3d5c7e','Himmel / Königsblau'],indigo:['Veilchenblau','#373094','#4f4c74','Veilchen / Indigo'],rosa:['Rosa','#9b2062','#774660','Rosa / Beere'],koralle:['Koralle','#9f3217','#794d42','Koralle / Ziegelrot'],limette:['Limette','#525e0d','#5a5f3e','Limette / Oliv'],kakao:['Kakao','#573125','#5c4d48','Kakao / Braun'],nebel:['Nebelgrau','#353c44','#4e5154','Nebel / Anthrazit']};
const SCHRIFT={madi:['Wie im Design','var(--ti)',1],schreib:['Schulschrift','Schulschrift',.62],locker:['Locker','Locker',.98],hand:['Handschrift','Hand',.85],schmal:['Schmal','Pompiere',1.05],klar:['Klar','Klar',.72]};
const DESIGNS={schwungvoll:['Schwungvoll','Madi','Pompiere'],sachlich:['Sachlich','SachT','SachX'],handschrift:['Handschrift','HandT','HandX']};
function designJetzt(){return DESIGNS[EINST.design]?EINST.design:'schwungvoll'}
function designSetzen(){const d=designJetzt();if(d==='schwungvoll')delete document.documentElement.dataset.design;else document.documentElement.dataset.design=d}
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
 planungText:id=>PN.text(id),planungMischen:async(id,f)=>{await PN.mischen(id,f);neuZeichnen()},
 klasseUebernehmen:async j=>{const k={id:j.id,plan:planBereit(j.plan),geaendert:j.geaendert||0};if(j.geloescht)k.geloescht=j.geloescht;const i=KLASSEN.findIndex(x=>x.id===k.id);
  if(k.geloescht&&TAFEL&&TAFEL.id===k.id)throw new CloudFehler('spaeter');
  if(k.geloescht){await DB.klasseLeeren(k);await PN.vergessen(k.id);STUNDEN.delete(k.id)}else await DB.setze('klassen',k);if(i<0)KLASSEN.push(k);else KLASSEN[i]=k;neuZeichnen()},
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
const neuZeichnen=()=>{if(!$('frage').open&&!TAFEL&&!PLANF&&!(document.activeElement&&document.activeElement.matches('input,select')))zeichnen()};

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
 zurueck:()=>tafelZu(),woerter:()=>wortAn(),nurTafel:an=>vollbild(an),voll:istVoll,uebersicht:z=>{const T=TAFEL;if(!T)return;const l=klasse(T.id).plan.themen,t=l.find(x=>x.id===z.tid)||l.find(x=>z.thema&&x.name===z.thema);return tafelZu({art:'heft',id:T.id,teil:t?t.id:'start'})},stand:(i,n)=>ablaufStand(i,n),verlauf:()=>ablaufKnopf().catch(fehler),klasse:()=>TAFEL?{name:klasse(TAFEL.id).plan.kurs,farbe:klasse(TAFEL.id).plan.farbschema,alle:hefte().map(k=>({id:k.id,name:k.plan.kurs,farbe:k.plan.farbschema,da:k.id===TAFEL.id}))}:null,zurKlasse:async id=>{await tafelZu({art:'heft',id,teil:'start'});if(!TAFEL&&letzte(id))tafelAuf(id,{})},hilfe:()=>hilfeAuf('tafel'),
 neueStunde:async()=>{const T=TAFEL,st=await stundeFragen(T.id,{datum:iso(new Date())});if(st&&TAFEL===T)$('tafel').contentWindow.__tafel.stundeNeu(st)}};
window.TH=TH;
/* Vollbild fürs Anbeamen: nur das Tafelbild oder die Übersicht der Klasse, ohne Menü und Verlauf. Beim Wechsel zwischen beiden bleibt es an, überall sonst geht es aus (zeichnen). Auf dem iPad ohne das Vollbild von Safari: Dort beendet es ein Strich nach unten. Vom Home-Bildschirm aus ist Tafelheft ohnehin randlos. */
const IPAD=/iPad/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;let ECHT=false;
function istVoll(){return document.body.classList.contains('nur-tafel')}
function vollbild(an){const da=document.body.classList.contains('nur-tafel');document.body.classList.toggle('nur-tafel',an);const d=document.documentElement;if(an&&!IPAD&&d.requestFullscreen)d.requestFullscreen().then(()=>{ECHT=true}).catch(()=>{});else if(!an&&da&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
/* mit Esc beendet */document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement||!ECHT)return;ECHT=false;if(!istVoll())return;if(TAFEL)try{$('tafel').contentWindow.nurTafelAus()}catch(_){vollbild(false)}else{vollbild(false);zeichnen()}});
/* Zuletzt gezeigtes Tafelbild: „Zum Tafelbild“ in der Übersicht führt dorthin zurück. Gemerkt wird die Stunde, denn die Seitennummer kann sich beim Abgleich ändern. */
let ZULETZT=null;
const zuletztSeite=id=>{const z=ZULETZT;if(!z||z.id!==id)return null;if(!z.sid)return z.seite;const s=stunden(id).find(x=>x.id===z.sid);return s?s.seite+Math.min(z.n,s.seiten-1):null};
async function tafelAuf(id,ziel){if(TAFEL)return;const urls=[],T=TAFEL={id,bereit:false,url:b=>{const u=URL.createObjectURL(b);urls.push(u);return u},urls,...ziel};
 try{
  /* Dieselbe Klasse nicht in zwei Fenstern zugleich */
  if(navigator.locks){const frei=await new Promise(ja=>{navigator.locks.request('tafel-'+id,{ifAvailable:true},l=>{if(!l){ja(false);return}ja(true);return new Promise(los=>T.los=los)}).catch(()=>ja(true))});
   if(!frei){TAFEL=null;hinweis('Diese Klasse ist schon in einem anderen Fenster offen.');return}}
  await SCHREIB.catch(()=>{});
  const e=await DB.lies('tafeln',id);T.start=null;
  if(e){const d=JSON.parse(e.text);d.bilder={};d.bilderAusDateien=true;for(const[n,b]of await DB.bilder(id))d.bilder[n]=T.url(b);T.start=JSON.stringify(d)}
  $('tafel').hidden=false;bilderZu();document.body.classList.add('an-tafel');MENUE=false;menueZeichnen();$('tafel').src='tafel.html';
  T.uhr=setTimeout(()=>{if(TAFEL===T&&!T.bereit){tafelWeg(T);hinweis('Die Tafel konnte nicht geladen werden. Bitte noch einmal versuchen.')}},20000)
 }catch(x){tafelWeg(T);fehler(x)}}
function tafelWeg(T){clearTimeout(T.uhr);TAFEL=null;$('tafel').hidden=true;$('tafel').src='about:blank';document.body.classList.remove('an-tafel');if(T.bereit&&AB.id===T.id){const n=AB.seite,s=stunden(T.id).find(x=>n>=x.seite&&n<x.seite+x.seiten);ZULETZT={id:T.id,seite:n,sid:s&&s.id,n:s?n-s.seite:0}}ablaufWeg();T.urls.forEach(u=>URL.revokeObjectURL(u));if(T.los)T.los();zeichnen()}
async function tafelZu(ziel){const T=TAFEL;if(!T||!T.bereit||T.zu)return;T.zu=true;
 try{await tafelSpeichern(T.id,$('tafel').contentWindow.__tafel.jetztSpeichern())}catch(e){T.zu=false;fehler(e);return}
 ORT=ziel||(['heft','planung','bilder'].includes(ORT.art)&&ORT.id===T.id?{...ORT}:{art:'heft',id:T.id,teil:'start'});tafelWeg(T);CLOUD.abgleich(T.id)}
function tafelJetzt(){const T=TAFEL;if(T&&T.bereit&&!T.zu)try{const w=$('tafel').contentWindow;/* offene Textfelder nicht schließen: der Stand ist höchstens 0,4 s alt */if(w.document.activeElement&&w.document.activeElement.matches('textarea,input,[contenteditable]'))return;tafelSpeichern(T.id,w.__tafel.jetztSpeichern()).catch(fehler)}catch(_){}}

/* ---------- Fenster ---------- */
function frage(titel,innen,knoepfe,sofort){const d=$('frage');return new Promise(ja=>{
 d.innerHTML=`<form method="dialog"><h2>${h(titel)}</h2>${innen}<div class="ende">${knoepfe.map((k,i)=>`<button type="${k.art==='voll'?'submit':'button'}" class="knopf ${k.art||''}" data-w="${i}">${h(k.t)}</button>`).join('')}</div></form>`;
 const f=d.firstChild,fertig=i=>{const w={};for(const x of f.elements)if(x.name)w[x.name]=x.type==='checkbox'?x.checked:x.value.trim();d.onclose=null;if(d.open)d.close();ja(i<0?null:Object.assign(w,{wahl:knoepfe[i].w}))};
 f.onsubmit=e=>{e.preventDefault();fertig(knoepfe.findIndex(k=>k.art==='voll'))};
 f.onclick=e=>{const fw=e.target.closest('[data-fw]');if(fw){f.elements.farbe.value=fw.dataset.fw;for(const x of f.querySelectorAll('[data-fw]'))x.classList.toggle('an',x===fw);return}const q=sofort&&e.target.closest('[data-k]');if(q){d.onclose=null;d.close();return ja(sofort(q))}const b=e.target.closest('[data-w]');if(b&&b.type==='button')fertig(+b.dataset.w)};/* das Schließen des vorigen Fensters meldet sich verspätet: nur zählen, wenn dieses wirklich zu ist */d.onclose=()=>{if(!d.open)ja(null)};d.showModal()})}
const sicher=async(t,text,knopf)=>{const r=await frage(t,`<p>${h(text)}</p>`,[{t:'Abbrechen',w:0},{t:knopf,w:1,art:'rot'}]);return!!(r&&r.wahl)};
const wahl=(name,l,an)=>`<select name="${name}">${l.map(([w,t])=>`<option value="${h(w)}"${w===an?' selected':''}>${h(t)}</option>`).join('')}</select>`;
const farbWahl=an=>`<div class="f"><span>Farbe</span><input type="hidden" name="farbe" value="${h(an)}"><div class="farben">${Object.entries(FARBEN).map(([k,f])=>`<button type="button" data-farbe="${k}" data-fw="${k}" class="${k===an?'an':''}"><i><u></u><s></s></i>${f[0]}</button>`).join('')}</div></div>`;
async function klasseAnlegen(){const r=await frage('Neue Klasse',`<label class="f"><span>Name</span><input name="kurs" required placeholder="z. B. Mathe 7b" autocomplete="off"></label><label class="f"><span>Schuljahr</span><input name="jahr" value="${schuljahr()}" autocomplete="off"></label>${farbWahl('graublau')}<label class="f"><span>Sprache im Heft</span>${wahl('sprache',Object.entries(SPRACHEN),'de')}</label><label class="f"><input type="checkbox" name="ohne"><b>Nur für den Stundenplan (ohne Tafelbilder)</b></label>`,[{t:'Abbrechen',w:0},{t:'Anlegen',w:1,art:'voll'}]);
 if(!r||!r.wahl||!r.kurs)return;if(r.ohne){await ohneAnlegen(r.kurs,r.farbe,r.jahr);ORT={art:'plan'};PLANBEARB=true;zeichnen();return hinweis('Tippe jetzt auf ein Feld und wähle die Klasse aus.')}const k={id:kennung(r.kurs),plan:planBereit({kurs:r.kurs,schuljahr:r.jahr,farbschema:r.farbe,sprache:r.sprache,begruessung:GRUSS[r.sprache][0]})};KLASSEN.push(k);await klasseSichern(k);ORT={art:'heft',id:k.id,teil:'start'};zeichnen()}
async function ohneAnlegen(kurs,farbe,jahr){const k={id:kennung(kurs),plan:planBereit({kurs,schuljahr:jahr||schuljahr(),farbschema:farbe,ohneTafel:true})};KLASSEN.push(k);await klasseSichern(k);return k}
/* Klasse ohne Tafelbilder angetippt: Name, Farbe, doch ein Heft anlegen oder löschen */
async function ohneFenster(k){const p=k.plan,r=await frage(p.kurs,`<p class="neben">Diese Klasse steht nur im Stundenplan. Sie hat kein Heft und keine Tafelbilder.</p><label class="f"><span>Name</span><input name="kurs" required value="${h(p.kurs)}" autocomplete="off"></label>${farbWahl(p.farbschema)}<label class="f"><input type="checkbox" name="heft"><b>Doch ein Heft mit Tafelbildern anlegen</b></label>`,[{t:'Löschen',w:2,art:'rot'},{t:'Abbrechen',w:0},{t:'Sichern',w:1,art:'voll'}]);
 if(!r||!r.wahl)return;
 if(r.wahl===2){if(!await sicher(p.kurs+' löschen?','Die Klasse verschwindet aus deinem Stundenplan.','Löschen'))return;await klasseLoeschen(k);return zeichnen()}
 if(r.kurs)p.kurs=r.kurs;p.farbschema=r.farbe;if(r.heft){delete p.ohneTafel;ORT={art:'heft',id:k.id,teil:'start'}}await geaendert(k)}
async function klasseLoeschen(k){k.geloescht=Date.now();k.geaendert=Math.max(Date.now(),k.geaendert+1);await DB.klasseLeeren(k);await PN.vergessen(k.id);STUNDEN.delete(k.id);baldAbgleichen()}
const schuljahr=()=>{const d=new Date(),j=d.getFullYear()-(d.getMonth()<6?1:0);return`${j}/${zwei((j+1)%100)}`};
/* Fenster „Neue Stunde“ → Kopf der Stunde für die Tafel */
async function stundeFragen(id,v){const p=klasse(id).plan,a=aktuellesThema(p),au=a&&(a.unterthemen.find(u=>u.aktuell)||a.unterthemen.find(u=>!u.erledigt)),vor=v.ut||(a?a.id+'|'+(au?au.id:''):'');
 const o=[['','ohne Thema']];for(const t of p.themen){o.push([t.id+'|',t.name]);for(const u of t.unterthemen)o.push([t.id+'|'+u.id,'– '+u.name])}
 const r=await frage('Neue Stunde · '+p.kurs,`<label class="f"><span>Stundenthema</span><input name="titel" value="${h(v.ut?'':geplantesThema(id,v.datum,heutige(id,v.datum).length))}" placeholder="Worum geht es?" autocomplete="off"></label><label class="f"><span>Datum</span><input type="date" name="datum" required value="${h(v.datum)}"></label>${p.themen.length?`<label class="f"><span>Thema</span>${wahl('ut',o,vor)}</label>`:''}`,[{t:'Abbrechen',w:0},...(v.letzte?[{t:'Letztes Tafelbild öffnen',w:2}]:[]),{t:'Tafelbild anlegen',w:1,art:'voll'}]);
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
async function dateiSichern(ids,alles){let r,ohneBild=0;try{hinweis('Die Datei wird vorbereitet …');const l=[],namen=new Set();
  for(const id of ids){const k=klasse(id);let o=k.plan.kurs.replace(/[\\/:*?"<>|]/g,'-').trim()||'Klasse',n=2,b=o;while(namen.has(o))o=b+' '+n++;namen.add(o);
   l.push({name:o+'/jahresplan.json',blob:new Blob([JSON.stringify(k.plan,null,1)])});const pn=PN.hol(id);if(pn.planung)l.push({name:o+'/planung.json',blob:new Blob([JSON.stringify(pn.planung,null,1)])});for(const a of ['verlauf','protokoll','kopien'])for(const[n,x]of PN.dateien(id,a))l.push({name:`${o}/${a}/${n}`,blob:new Blob([JSON.stringify(x.v,null,1)])});const e=await DB.lies('tafeln',id);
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
  const neu={};let n=0,fehlend=0,imArchiv=0,unlesbar=0;
  for(const[i,x]of f.entries()){if(!r['k'+i])continue;const teil=q=>e.find(y=>y.name===x.pfad+q);let text=null;const bilder=[];
   if(teil('tafel.json')){const d=TM.bereit(JSON.parse(new TextDecoder().decode(await ZIP.daten(teil('tafel.json'),datei))));delete d.bilder;text=JSON.stringify(d);
    const ids=[...bildIds(text)];for(const[j,b]of ids.entries()){hinweis(`${x.plan.kurs}: Bild ${j+1} von ${ids.length}`);const y=teil('bilder/'+bildDatei(b));if(y)bilder.push([b,new Blob([await ZIP.daten(y,datei)],{type:'image/jpeg'})]);else fehlend++}}
   if(alleDa().some(k=>k.plan.kurs===x.plan.kurs))x.plan.kurs+=' (aus Datei)';if(x.plan.archiviert)imArchiv++;
   const k={id:kennung(x.plan.kurs),plan:x.plan,geaendert:Date.now()};await DB.klasseNeu(k,text,bilder);const pn={verlauf:{},protokoll:{},kopien:{}},js=async y=>{try{return JSON.parse(new TextDecoder().decode(await ZIP.daten(y,datei)))}catch(_){unlesbar++;return null}};if(teil('planung.json'))pn.planung=PN.pruefen(await js(teil('planung.json')));
   for(const y of e){const m=y.name.startsWith(x.pfad)&&/^(verlauf|protokoll|kopien)\/([^/\\]+\.json)$/.exec(y.name.slice(x.pfad.length));if(!m)continue;const v=await js(y);if(v&&v.datum&&(m[1]!=='verlauf'||PN.verlaufOk(v)))pn[m[1]][m[2]]={v,z:Date.now()}}
   if(pn.planung||Object.keys(pn.verlauf).length||Object.keys(pn.protokoll).length)await PN.setzen(k.id,pn);
   KLASSEN.push(k);geandert();if(text)STUNDEN.set(k.id,stundenAus(text));neu[x.pfad.split('/').filter(Boolean).pop()||'']=k.id;n++}
  const sp=e.find(x=>x.name==='stundenplan-web.json');if(sp&&!PLAN.eintraege.length){const j=JSON.parse(new TextDecoder().decode(await ZIP.daten(sp,datei))),p=planPruefen(j.plan);p.eintraege=p.eintraege.map(x=>Object.assign({},x,{klasse:neu[(j.klassen||{})[x.klasse]]})).filter(x=>x.klasse);PLAN=p;await planSichern()}
  hinweis((n===1?'Eine Klasse geholt.':n+' Klassen geholt.')+(imArchiv?` Davon im Archiv: ${imArchiv}.`:'')+(fehlend?` Achtung: ${fehlend} Bilder fehlen in der Datei.`:'')+(unlesbar?` ${unlesbar} Dateien der Planung waren nicht lesbar.`:''));baldAbgleichen();zeichnen()}catch(e){fehler(e)}}

/* ---------- Seiten zeichnen ---------- */
/* Aussehen wie die iPad-App (Auftrag 02.01.2027): links das Menü, rechts daneben alles andere. Maße aus BreitesMenue.swift, AppStartseite.swift, Startseite.swift, Stundenplan.swift. */
function zeichnen(){if(ORT.id&&!lebt(ORT.id))ORT={art:'start'};if(istVoll()&&!TAFEL&&ORT.art!=='heft')vollbild(false);const k=ORT.id&&klasse(ORT.id),a=$('app'),rolle=[...a.querySelectorAll('.rolle')].map(x=>x.scrollTop),gleich=a.dataset.ort===JSON.stringify(ORT);
 if(k&&ORT.art==='heft')document.body.dataset.farbe=k.plan.farbschema;else delete document.body.dataset.farbe;
 a.innerHTML=(NEUFASSUNG?'<div class="balken"><span>Eine neue Fassung von Tafelheft ist da.</span><button class="knopf" data-t="neufassung">Jetzt laden</button></div>':'')+(ORT.art==='start'?startSeite():ORT.art==='plan'?planSeite():ORT.art==='einst'?einstSeite():ORT.art==='bearb'?bearbSeite(k):ORT.art==='planung'?planungSeite(k):ORT.art==='bilder'?bilderSeite(k):ORT.art==='verlauf'||ORT.art==='druckwoche'?'':heftSeite(k));
 a.dataset.ort=JSON.stringify(ORT);if(gleich)a.querySelectorAll('.rolle').forEach((x,i)=>x.scrollTop=rolle[i]||0);menueZeichnen();heftPassen();planRahmen();bilderMalen()}
const farbe=id=>`data-farbe="${h(klasse(id).plan.farbschema)}"`;

/* ---------- Menü links ---------- */
const Z24=d=>`<svg class="z" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ZEICHEN={neu:'<rect x="4" y="4.500" width="16" height="15" rx="2.500"/><path d="M12 8.500v7M8.500 12h7"/>',menue:'<path d="M4 7h16M4 12h16M4 17h16"/>',haus:'<path d="M3 11.500L12 4l9 7.500M5.500 9.800V20h13V9.800M9.800 20v-6h4.400v6"/>',kalender:'<rect x="3.500" y="5" width="17" height="15" rx="2.500"/><path d="M3.500 9.500h17M7.500 13h1.500M11.300 13h1.500M15 13h1.500M7.500 16.500h1.500M11.300 16.500h1.500"/>',
 weg:'<circle cx="5.500" cy="6.500" r="2"/><circle cx="5.500" cy="17.500" r="2"/><path d="M5.500 8.500v7M11 6.500h9.500M11 17.500h9.500"/>',tafel:'<rect x="3" y="4.500" width="18" height="12" rx="1.500"/><path d="M8 20l4-3.500 4 3.500M7.500 8.700h7M7.500 11.800h4.500"/>',heft:'<rect x="4" y="4" width="7" height="7" rx="1.800"/><rect x="13" y="4" width="7" height="7" rx="1.800"/><rect x="4" y="13" width="7" height="7" rx="1.800"/><rect x="13" y="13" width="7" height="7" rx="1.800"/>',
 regler:'<path d="M3.500 6.500h10M18.500 6.500h2M3.500 12h3M11.500 12h9M3.500 17.500h9M17.500 17.500h3"/><circle cx="16" cy="6.500" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="17.500" r="2"/>',plus:'<circle cx="12" cy="12" r="8.500"/><path d="M12 8v8M8 12h8"/>',
 pdf:'<path d="M13.500 3H6.500A1.500 1.500 0 005 4.500v15A1.500 1.500 0 006.500 21h11a1.500 1.500 0 001.500-1.500V8.500zM13.500 3v5.500H19"/><text x="12" y="17.600">PDF</text>',hilfe:'<circle cx="12" cy="12" r="8.500"/><path d="M9.600 9.600a2.400 2.400 0 114 1.900c-1 .7-1.600 1.200-1.600 2.200M12 16.500v.1"/>',
 rad:'<circle cx="12" cy="12" r="3"/><path d="M10.32 5.00L10.60 2.60A9.5 9.5 0 0 1 13.40 2.60L13.68 5.00A7.2 7.2 0 0 1 15.76 5.86L17.65 4.36A9.5 9.5 0 0 1 19.64 6.35L18.14 8.24A7.2 7.2 0 0 1 19.00 10.32L21.40 10.60A9.5 9.5 0 0 1 21.40 13.40L19.00 13.68A7.2 7.2 0 0 1 18.14 15.76L19.64 17.65A9.5 9.5 0 0 1 17.65 19.64L15.76 18.14A7.2 7.2 0 0 1 13.68 19.00L13.40 21.40A9.5 9.5 0 0 1 10.60 21.40L10.32 19.00A7.2 7.2 0 0 1 8.24 18.14L6.35 19.64A9.5 9.5 0 0 1 4.36 17.65L5.86 15.76A7.2 7.2 0 0 1 5.00 13.68L2.60 13.40A9.5 9.5 0 0 1 2.60 10.60L5.00 10.32A7.2 7.2 0 0 1 5.86 8.24L4.36 6.35A9.5 9.5 0 0 1 6.35 4.36L8.24 5.86A7.2 7.2 0 0 1 10.32 5.00z"/>',
 archiv:'<rect x="3.500" y="4.500" width="17" height="4.500" rx="1"/><path d="M5 9v10.500h14V9M9.500 12.500h5"/>',stift:'<path d="M4.500 19.500l1-4L16 5l3 3L8.500 18.500z"/>',uhr:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',haken:'<path d="M5 12.500l4.500 4.500L19 7"/>',liste:'<path d="M9.500 6.500h11M9.500 12h11M9.500 17.500h11"/><circle cx="5" cy="6.500" r="1.200"/><circle cx="5" cy="12" r="1.200"/><circle cx="5" cy="17.500" r="1.200"/>',drucker:'<path d="M7 9V4h10v5M7 17.500H4.500V9h15v8.500H17M7 14h10v6H7z"/>',wolke:'<path d="M7 18.500a4.300 4.300 0 01-.5-8.600 5.600 5.600 0 0110.800-.5A4.600 4.600 0 0117 18.500z"/>'};
/* schmal = nur Symbole, breit = mit Wörtern. Auf und zu geht es nur über „Menü“ und „Menü schließen“, auf jeder Seite gleich (Wunsch 02.01.2027). Beim Öffnen der App ist es auf (MENUEAUF).
   MENUE: nur in schmalen Fenstern, dort liegt das Menü kurz über dem Inhalt. */
let MENUE=false,MENUEAUF=true;
const wortAn=()=>EINST.woerter!==false;
const fensterB=()=>document.documentElement.clientWidth;
const menueFest=()=>fensterB()>=900;
function menueBreit(){return menueFest()&&MENUEAUF}
function menueSchalten(an){if(menueFest())MENUEAUF=an;else MENUE=an;menueZeichnen();dispatchEvent(new Event('resize'))}
function wolkeKurz(){const c=CLOUD.zustand(),w=wolkeStand(),offline=c.dienst&&navigator.onLine===false,uhr=z=>{const m=Math.round((Date.now()-z)/60000);return m<2?'gerade eben':m<60?`vor ${m} Minuten`:new Date(z).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})};
 if(c.dienst)return offline?['Kein Internet','Wird später abgeglichen','bald']:c.laeuft?['Abgleichen …',c.name,'laeuft']:c.fehler==='anmelden'?['Bitte anmelden',c.name,'bald']:c.fehler?['Nicht abgeglichen',c.zuletzt?'Zuletzt '+uhr(c.zuletzt):c.name,w.art]:[c.zuletzt?'Alles aktuell':'Verbunden',c.zuletzt?'Abgeglichen '+uhr(c.zuletzt):c.name,w.art];
 return[w.art==='gut'?'Gesichert':'Jetzt sichern',EINST.gesichert?'Datei '+uhr(EINST.gesichert.zeit):'Noch nie gesichert',w.art]}
/* Kürzel einer Klasse: „Mathe 6a“ → 6a, darunter das Fach. Gibt es 6a zweimal: M6a und D6a. */
const KURZ=n=>{const m=/\d.*/.exec(n);return[(m?m[0]:n.slice(0,3)).replace(/\s+/g,'').slice(0,5),m&&n.slice(0,m.index).trim()||n]};
function kuerzel(k){const[a,f]=KURZ(k.plan.kurs);return[(hefte().some(x=>x!==k&&KURZ(x.plan.kurs)[0]===a)&&f!==k.plan.kurs?f[0].toUpperCase():'')+a,f]}
/* Ein Menü, zwei Breiten: gleiche Punkte, gleiche Zeichen, gleiche Reihenfolge (Wunsch 02.01.2027). Nichts kommt je nach Ansicht dazu. */
function menueZeichnen(){const m=$('menue'),breit=menueBreit(),auf=MENUE&&!breit,voll=breit||auf,o=ORT,id=TAFEL?TAFEL.id:o.id,hilfe=$('hilfe').open,an=x=>!TAFEL&&!hilfe&&x,alt=m.querySelector('.klassen'),sc=alt?alt.scrollTop:0,wort=wortAn();
 document.body.style.setProperty('--sl',breit?'264px':'64px');m.className=(voll?'breit':'schmal')+(auf?' auf':'')+(wort?' wort':'');$('schleier').hidden=!auf;
 const e=(t,z,text,kurz,aktiv,attr='',kl='')=>`<button class="${voll?'e':'s'} ${kl} ${aktiv?'an':''}" data-t="${t}" ${attr} ${voll?'':`aria-label="${h(text)}" title="${h(text)}"`}>${z[0]==='<'?z:Z24(ZEICHEN[z])}${voll?`<span>${h(text)}</span>`:wort?`<span>${kurz||h(text)}</span>`:''}</button>`,
  w=aktive().length||CLOUD.zustand().dienst?wolkeKurz():null,wz=w&&`<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 31a7.500 7.500 0 0 1-.8-14.950A9.500 9.500 0 0 1 29.600 15.200 8 8 0 0 1 29 31z"/>${WOLKE[w[2]]}</svg>`,
  unter=x=>{const a=`data-id="${x.id}"`;return`<div class="gruppe" ${farbe(x.id)}>`+e('heft','heft','Übersicht','',an(o.art==='heft'),a,'u')+e('planung','weg','Planung','',an(o.art==='planung'||o.art==='verlauf'),a,'u')+e('bilder','tafel','Tafelbilder','',!hilfe&&(!!TAFEL||o.art==='bilder'),a,'u')+e('neueStunde','neu','Neue Stunde','Neue<br>Stunde',false,a,'u')+e('schueler','pdf','PDF für Schüler','PDF für<br>Schüler',false,a,'u')+e('bearb','regler','Klasse bearbeiten','Klasse<br>bearbeiten',an(o.art==='bearb'),a,'u')+'</div>'};
 m.innerHTML=(voll?e('menueZu','menue','Menü schließen'):e('menueAuf','menue','Menü'))+e('gehe','haus','Startseite','',an(o.art==='start'),'data-a="start"')+e('gehe','kalender','Stundenplan','Stunden-<br>plan',an(o.art==='plan'),'data-a="plan"')+(voll?'<div class="kopf">Klassen</div>':'<hr>')+'<div class="klassen">'
  +hefte().map(x=>{const da=x.id===id,[kz,fach]=kuerzel(x);return e('heft',`<i class="kz ${kz.length>3?'lang':''}">${h(kz)}</i>`,x.plan.kurs,h(fach),false,`data-id="${x.id}" ${farbe(x.id)}`,'kl'+(da?' da':''))+(da?unter(x):'')}).join('')
  +e('klasseNeu','plus','Neue Klasse','Neue<br>Klasse')+'</div>'+(w?voll?`<button class="wolke ${w[2]}" data-t="wolke">${wz}<span><b>${h(w[0])}</b>${h(w[1])}</span></button>`:`<button class="s wolke ${w[2]}" data-t="wolke" aria-label="Sicherung: ${h(w[0])}. ${h(w[1])}" title="${h(w[0])}">${wz}${wort?`<span>${h(CLOUD.zustand().dienst?CLOUD.zustand().name:'Sichern')}</span>`:''}</button>`:'')+e('hilfe','hilfe','Hilfe','',hilfe)+e('gehe','rad','Einstellungen','Einstel-<br>lungen',an(o.art==='einst'),'data-a="einst"');
 /* schmal und zu niedrig: erst fällt das Fach unter den Kürzeln weg, dann alle Wörter, danach lässt sich die Mitte schieben */
 const l=m.querySelector('.klassen');if(!voll&&wort)for(const x of['knapp','eng'])if(l.scrollHeight>l.clientHeight+1)m.classList.add(x);l.scrollTop=sc;
 const g=l.querySelector('.gruppe'),ort=(TAFEL?'t':o.art)+id+voll;if(g&&menueZeichnen.ort!==ort){const r=g.getBoundingClientRect(),q=l.getBoundingClientRect();if(r.bottom>q.bottom)l.scrollTop+=Math.min(r.bottom-q.bottom,r.top-q.top-48);else if(r.top-48<q.top)l.scrollTop-=q.top-r.top+48}menueZeichnen.ort=ort}
addEventListener('resize',()=>{if(!menueBreit()&&!MENUE)menueZeichnen()});
const wolkeNeu=()=>menueZeichnen();

/* ---------- Startseite ---------- */
const tagBloecke=d=>JAHR.ferienAm(d)?[]:SP.bloecke(PLAN,d,lebt);
/* Zeile „Heute“: Stunden des Tages, sonst der nächste Schultag. Antippen öffnet das Tafelbild dieser Stunde. */
function heuteZeile(){if(!hefte().length)return'';
 if(!PLAN.eintraege.length)return`<button class="heuteZ leer" data-t="planBearb"><span class="qhk">${schwung('madi','Heute','qht')}</div></span><span class="qhleer">Trage deinen Stundenplan ein. Dann stehen hier die Stunden von heute.</span></button>`;
 const jetzt=new Date();let d=jetzt,bl=tagBloecke(d),n=0;while(!bl.length&&++n<80){d=plusTage(jetzt,n);bl=tagBloecke(d)}if(!bl.length)return'';
 const dt=iso(d),uhr=n?'':jetzt.toTimeString().slice(0,5),wort=n===0?'Heute':n===1?'Morgen':TAGLANG[d.getDay()],unter=(n?d.toLocaleDateString('de-DE',{day:'numeric',month:'long'}):bl[0].beginn+' – '+bl[bl.length-1].ende);
 return`<section class="heuteR"><div class="heuteZ"><div class="qhk">${schwung('madi',wort,'qht')}</div><small>${unter}</small></div><div class="qhl ${bl.length>4?'viele':''}" style="--r:${Math.ceil(bl.length/2)}">${bl.map(x=>{const s=heutige(x.klasse,dt)[x.nr],ohne=ohneTafel(x.klasse),thema=s?s.titel:ohne?'':geplantesThema(x.klasse,dt,x.nr),z=uhr&&uhr>=x.ende?'vorbei':uhr&&uhr>=x.beginn?'jetzt':'';
  return`<button class="qhs ${z}" ${farbe(x.klasse)} data-t="block" data-id="${x.klasse}" data-d="${dt}" data-n="${x.nr}" title="${ohne?'':s?'Tafelbild öffnen':'Tafelbild anlegen'}"><time>${h(x.beginn)} – ${h(x.ende)}</time><b>${h(klasse(x.klasse).plan.kurs)}</b><span class="qhth ${thema?'':'ohne'}">${h(thema||(ohne?'':'Noch kein Thema'))}</span><small>${h(x.raum||'')}</small><span class="qhz">${z==='jetzt'?'<em>Jetzt</em>':ohne?'':z?Z24(ZEICHEN.haken):Z24(ZEICHEN[s?'tafel':'plus'])}</span></button>`}).join('')}</div></div></section>`}
function kachelZeilen(k){const heute=iso(new Date()),l=stunden(k.id).filter(s=>s.datum).sort((a,b)=>a.datum<b.datum?-1:a.datum>b.datum?1:a.seite-b.seite),vor=l.filter(s=>s.datum<heute).pop(),ab=l.filter(s=>s.datum>=heute),t=s=>s?s.titel||'Stunde':'noch nicht vorbereitet',b=tagBloecke(new Date()).find(x=>x.klasse===k.id),z=[['Zuletzt',vor?t(vor):'–']];
 if(b&&(!ab[0]||ab[0].datum!==heute))return[...z,['Heute '+b.beginn,'noch nicht vorbereitet'],['Danach',t(ab[0])]];
 if(ab[0]){const d=ab[0].datum;z.push([d===heute?'Heute'+(b?' '+b.beginn:''):d===iso(plusTage(new Date(),1))?'Morgen':kurzDatum(d),t(ab[0])])}else z.push(['Nächste','noch nicht vorbereitet']);return[...z,['Danach',t(ab[1])]]}
function klausurZeile(p){const heute=iso(new Date());let n=0;const l=p.klausuren.map(x=>{if(!x.titel)n++;return{name:x.titel||p.pruefung,datum:x.datum||''}}).filter(x=>!x.datum||x.datum>=heute).sort((a,b)=>(a.datum||'9')<(b.datum||'9')?-1:1)[0];
 if(!l)return(p.pruefung==='Test'?'Kein ':'Keine ')+p.pruefung+' geplant';if(!l.datum)return l.name+': Termin folgt';const t=Math.round((vonIso(l.datum)-vonIso(heute))/864e5);return`${l.name} ${kurzDatum(l.datum)} · ${t===0?'heute':t===1?'morgen':'in '+t+' Tagen'}`}
function startSeite(){const c=CLOUD.zustand(),heute=new Date(),bl=tagBloecke(heute),wann=id=>(bl.find(b=>b.klasse===id)||{beginn:'99'}).beginn,l=hefte().map((k,i)=>[wann(k.id),i,k]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]).map(x=>x[2]),ar=archiv().length;
 return`${c.fehler==='anmelden'?`<div class="balken"><span>${h(c.name)}: Bitte neu anmelden, damit weiter gesichert wird.</span><button class="knopf" data-t="anmelden" data-d="${c.dienst}">Anmelden</button></div>`:''}<div class="blattS rolle"><div class="oben">${schwung('madi',gruss('Guten Morgen!'),'gruss')}</div><span class="luecke"></span><span class="tagD">${langDatum(iso(heute))}</span>${sicherungFaellig()?'<button class="pille" data-t="sichern">Jetzt sichern</button>':''}${l.some(k=>planungDa(k.id))?`<button class="pille" data-t="druckWoche">${Z24(ZEICHEN.drucker)}Verlaufspläne drucken</button>`:''}</div>${(n=>n?`<button class="pille wieLief" data-t="offen">${Z24(ZEICHEN.stift)}Wie lief es? ${n===1?'Eine Stunde':n+' Stunden'} ohne Rückblick</button>`:'')(rueckblickOffen().length)}${heuteZeile()}
 <div class="kacheln">${l.map(k=>{const p=k.plan,t=aktuellesThema(p)||p.themen[p.themen.length-1],i=p.themen.indexOf(t),z=kachelZeilen(k);return`<button class="kachel" ${farbe(k.id)} data-t="heft" data-id="${k.id}"><span class="ko"><b>${h(p.kurs)}</b>${t?p.reiter==='nummern'||!SYMBOLE[t.symbol]?`<i class="nr">${i+1}</i>`:`<i>${themaSymbol(p,i)}</i>`:''}</span>${z.map((x,j)=>`<span class="zl ${j===1?'n':''}"><small>${h(x[0])}</small><em>${h(x[1])}</em></span>`).join('')}<span class="pr">${h(klausurZeile(p))}</span></button>`}).join('')}<button class="kachel neu" data-t="klasseNeu"><i>+</i>Neue Klasse</button></div>
 <button class="textK" data-t="gehe" data-a="einst" data-teil="archiv">${Z24(ZEICHEN.archiv)}Archiv und Sicherung${ar?` (${ar})`:''}</button>${JAHR.html()}</div>`}

/* ---------- Stundenplan ---------- */
const kw=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));t.setUTCDate(t.getUTCDate()+4-(t.getUTCDay()||7));return Math.ceil(((t-Date.UTC(t.getUTCFullYear(),0,1))/864e5+1)/7)};
function planSeite(){const f=SP.fenster(PLAN),w=SP.woche(PLAN,WOCHE),hier=iso(new Date()),min=t=>{const[a,b]=t.split(':');return a*60+ +b},von=f.length?min(f[0].beginn):480,bis=Math.max(von+1,...f.map(z=>min(z.ende))),y=t=>(min(t)-von)/(bis-von)*100,ort=(t,a,e)=>`left:calc(${t}*20% + 4px);width:calc(20% - 8px);top:calc(${y(a).toFixed(3)}% + 2px);height:calc(${(y(e)-y(a)).toFixed(3)}% - 4px)`,hierW=iso(WOCHE)===iso(montag(new Date()));
 let g=f.map(z=>`<div class="linie" style="top:${y(z.beginn).toFixed(3)}%"><time>${h(z.beginn)}</time></div>`).join(''),t='';
 const block=(k,zeilen,attr,mehr)=>`<button class="block ${mehr||''}" ${farbe(k)} ${attr} title="${h(klasse(k).plan.kurs)}"><b data-k="${h(kuerzel(klasse(k))[0])}">${h(klasse(k).plan.kurs)}</b>${zeilen}</button>`;
 for(let i=0;i<5;i++){const d=plusTage(WOCHE,i),dt=iso(d);t+=`<b class="${dt===hier?'heute':''}">${TAGE[d.getDay()]} ${d.getDate()}.${d.getMonth()+1}.</b>`;
  if(PLANBEARB)for(const z of f){const e=SP.eintrag(PLAN,i+1,z.id,w),attr=`style="${ort(i,z.beginn,z.ende)}" data-t="feld" data-tag="${i+1}" data-f="${z.id}" aria-label="${TAGLANG[i+1]} ${h(z.beginn)}"`;
   g+=e&&lebt(e.klasse)?block(e.klasse,`<small>${h([e.raum,e.woche&&'nur '+e.woche+'-Woche'].filter(Boolean).join(' · '))}</small>`,attr,'bearb'):`<button class="frei" ${attr}>+</button>`}
  else for(const x of SP.bloecke(PLAN,d,lebt)){const s=heutige(x.klasse,dt)[x.nr];g+=block(x.klasse,`${x.raum?`<small>${h(x.raum)}</small>`:''}${s?`<span>${h(s.titel)}</span>`:`<small class="zeit">${h(x.beginn)} – ${h(x.ende)}</small>`}`,`style="${ort(i,x.beginn,x.ende)}" data-t="block" data-id="${x.klasse}" data-d="${dt}" data-n="${x.nr}"`)}}
 return`<div class="blattS fest"><div class="oben">${schwung('madi','Stundenplan','gruss plan')}</div><span class="luecke"></span>${PLANBEARB?`<button class="pille" data-t="zeiten">${Z24(ZEICHEN.uhr)}Zeiten bearbeiten</button><button class="pille" data-t="abWoche">Das ist Woche ${w}</button><button class="pille voll" data-t="planFertig">${Z24(ZEICHEN.haken)}Fertig</button>`:`<button class="pille" data-t="planBearb">${Z24(ZEICHEN.stift)}Bearbeiten</button>`}</div>
 <div class="wochen"><button data-t="woche" data-n="-7" aria-label="Woche zurück">‹</button><b>KW ${kw(WOCHE)} · ${w}-Woche</b><button data-t="woche" data-n="7" aria-label="Woche vor">›</button>${hierW?'':'<button class="heim" data-t="woche" data-n="0">Diese Woche</button>'}<span class="luecke"></span><span class="tipp">${PLANBEARB?'Feld antippen und Klasse wählen.':'Stunde antippen öffnet das Tafelbild.'}</span></div>
 <div class="raster rolle"><div class="tage">${t}</div><div class="flaeche" style="min-height:${f.length*48}px">${g}</div></div></div>`}

/* ---------- Heft: feste Seite (1440 × 886) wie in der iPad-App, als Ganzes eingepasst ---------- */
function heftPassen(){const s=$('app').querySelector('.seiteH');if(!s)return;const r=s.parentNode.getBoundingClientRect(),f=Math.max(.1,Math.min((r.width-20)/1440,(r.height-12)/886));s.style.transform=`translate(-50%,-50%) scale(${f.toFixed(4)})`}
function heftSeite(k){const p=k.plan,teil=ORT.teil,t=p.themen.find(x=>x.id===teil);if(!t&&teil!=='stunden')ORT.teil='start';
 const r=[['start','Startseite',symbol('haus')],['stunden','Alle Stunden',symbol('kalender')],...p.themen.map((x,i)=>[x.id,x.name,themaSymbol(p,i)])];
 const voll=istVoll(),zt=zuletztSeite(k.id),vt=voll?'Vollbild beenden':'Vollbild: ohne Menü';
 return`<div class="kopfH"><button class="pille kw" data-t="klassenWahl"><i></i>${h(p.kurs)}<svg class="z" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button>${zt===null?'':`<button class="pille" data-t="seite" data-id="${k.id}" data-n="${zt}" aria-label="Zum Tafelbild">${Z24('<path d="M15 5l-7 7 7 7"/>')}<span><em>Zum </em>Tafelbild</span></button>`}<span class="luecke"></span><button class="pille" data-t="vollbild" title="${vt}" aria-label="${vt}" aria-pressed="${voll}">${Z24(voll?'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>':'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}<span class="vt">${voll?'Beenden':'Vollbild'}</span></button></div>
 <div class="platz"><div class="seiteH"><div class="blatt">${t?themaTeil(k,t):teil==='stunden'?stundenTeil(k):heftStart(k)}</div><div class="reiter">${r.map(x=>`<button class="${x[0]===ORT.teil?'an':''}" data-t="teil" data-a="${x[0]}" aria-label="${h(x[1])}" title="${h(x[1])}">${x[2]}</button>`).join('')}</div></div></div>`}
function fahrplan(k){const p=k.plan,akt=aktuellesThema(p),a=akt?p.themen.indexOf(akt):p.themen.length,mk=(MONATE[p.sprache]||MONATE.de)[1].split(' '),hoch=i=>i<a?84:i===a?136:62,f=Math.min(1,660/Math.max(1,p.themen.reduce((s,_,i)=>s+hoch(i),0)));
 if(!p.themen.length)return`<div class="leerF"><p>Tippe links auf „Planung“, dann auf „${h(planWort(p))}“, und trage deine Themen ein.</p></div>`;
 return`<div class="fahrplan" style="zoom:${f.toFixed(3)}">${p.themen.map((t,i)=>{const ids=new Set(t.unterthemen.map(u=>u.id)),d=stunden(k.id).filter(s=>s.datum&&(s.tid===t.id||ids.has(s.uid))).map(s=>s.datum).sort().map(vonIso).filter(Boolean),n=t.unterthemen.length,e=t.unterthemen.filter(u=>u.erledigt).length,m=x=>mk[x.getMonth()];
  const mehr=i<a?d.length?`<small>${m(d[0])===m(d[d.length-1])?m(d[0]):m(d[0])+' – '+m(d[d.length-1])}</small>`:'':i===a?`<small>${[d[0]&&`seit ${zwei(d[0].getDate())}.${zwei(d[0].getMonth()+1)}.`,n&&`${e} von ${n} Unterthemen`].filter(Boolean).join(' · ')}</small>${n?`<span class="striche">${t.unterthemen.map(u=>`<i class="${u.erledigt?'e':''}"></i>`).join('')}</span>`:''}`:'';
  return`<button class="${i<a?'e':i===a?'a':'k'} ${i?'':'erste'} ${i===p.themen.length-1?'letzte':''}" style="height:${hoch(i)}px" data-t="teil" data-a="${t.id}"><span class="gleis ${i===a?'ab':''}"><i>${i<a?'<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7"/></svg>':''}</i></span><span class="tx"><b>${h(t.name)}</b>${mehr}</span></button>`}).join('')}</div>`}
function heftStart(k){const p=k.plan,w=WORT[p.sprache]||WORT.de,hier=iso(new Date()),s=heutige(k.id,hier)[0]||letzte(k.id);let n=0;
 const kl=p.klausuren.map(x=>{if(!x.titel)n++;return Object.assign({name:x.titel||`${n}. ${p.pruefung}`},x)}).filter(x=>!x.datum||x.datum>=hier).sort((a,b)=>(a.datum||'9')<(b.datum||'9')?-1:1),mon=['JAN','FEB','MÄR','APR','MAI','JUN','JUL','AUG','SEP','OKT','NOV','DEZ'];
 return`<div class="begr ${p.schriftTitel&&p.schriftTitel!=='madi'&&SCHRIFT[p.schriftTitel]?'begrN':''}">${schwung(p.schriftTitel,gruss(p.begruessung),'titel')}</div><small>${h(p.kurs)}</small></div><div class="heftstart"><section class="karteH inhalt">${schwung(p.schriftUeberschrift,planWort(p),'zw mitte')}</div>${fahrplan(k)}</section><div class="rechtsH"><section class="karteH wichtig rolle">${schwung(p.schriftUeberschrift,w[0],'zw')}</div>
 ${s?`<button class="eintrag" data-t="seite" data-id="${k.id}" data-n="${s.seite}"><span class="k eck">${symbol('tafel')}</span><span>Aktuelles Tafelbild<small>${h([kurzDatum(s.datum),s.titel].filter(Boolean).join(' · '))}</small></span></button>`:`<button class="eintrag" data-t="neueStunde" data-id="${k.id}"><span class="k eck">${symbol('tafel')}</span><span>Erstes Tafelbild anlegen<small>Hier geht es los.</small></span></button>`}
 ${kl.map(x=>{const d=vonIso(x.datum);return`<div class="eintrag">${d?`<span class="kal">${d.getDate()}<i>${mon[d.getMonth()]}</i></span>`:'<span class="kal leer">?</span>'}<span>${h(x.name)}${d?': '+langDatum(x.datum):''}<small>${h(d?[x.stunde,x.raum||'Raum folgt'].filter(Boolean).join(' · '):'Termin folgt')}</small></span></div>`}).join('')}</section>
 ${p.links.length?`<section class="karteH links">${p.links.map(l=>`<a class="eintrag" ${/^https?:\/\//i.test(l.url)?`href="${h(l.url)}" target="_blank" rel="noopener noreferrer"`:''}><span class="k">${symbol(l.symbol||'link')}</span><span>${h(l.titel)}</span></a>`).join('')}</section>`:''}</div></div>`}
/* Name antippen: erste Stunde des Unterthemas öffnen, sonst anlegen (wie iPad). Kreis antippen: abhaken. */
function themaTeil(k,t){const p=k.plan,n=Math.max(1,t.unterthemen.length),zeile=(660-(n-1)*10)/n,sch=Math.min(56,Math.max(26,(zeile-8)/1.15)),kr=Math.min(64,sch*1.15);
 return schwung(p.schriftUeberschrift,t.name,'titel thema')+`</div><section class="karteH themaT rolle" style="--sch:${sch.toFixed(1)}px;--kr:${kr.toFixed(1)}px">${t.unterthemen.map(u=>{const s=stunden(k.id).filter(x=>x.uid===u.id).sort((a,b)=>a.datum<b.datum?-1:1)[0];return`<div class="ut ${u.aktuell?'an':u.erledigt?'fertig':''}"><button class="kr" data-t="haken" data-u="${u.id}" aria-label="${h(u.name)} abhaken">${u.erledigt&&!u.aktuell?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.800"/><path d="M7 12.300l3.500 3.500L17.300 8.600"/></svg>':''}</button><button class="name" ${s?`data-t="seite" data-n="${s.seite}"`:`data-t="neueStunde" data-ut="${t.id}|${u.id}"`} data-id="${k.id}">${h(u.name)}</button></div>`}).join('')||'<p class="keine">Die Unterthemen folgen.</p>'}</section>`}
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
/* Kopfzeile der Seiten rechts neben dem Menü */
const kopfR=(titel,unten,knoepfe)=>`<header class="kopfR"><div><h1>${h(titel)}</h1>${unten?`<p>${h(unten)}</p>`:''}</div><span class="luecke"></span>${knoepfe}</header>`;
/* Themen, Termine, Links: in der Planung unter „Fahrplan“ bzw. „Kursplan“ */
function fahrplanTeil(k){const p=k.plan;
 return`<div class="seite rolle"><h2>Themen und Unterthemen</h2><section class="karte">${p.themen.map((t,i)=>`<div class="themaK"><div class="reihe">${klein('symbol',`data-i="${i}"`,themaSymbol(p,i),'Symbol wählen')}<input class="breit" data-th="${i}" value="${h(t.name)}" placeholder="Thema" aria-label="Thema">${klein('themaHoch',`data-i="${i}"`,'↑','Nach oben')}${klein('themaRunter',`data-i="${i}"`,'↓','Nach unten')}${klein('themaWeg',`data-i="${i}"`,'✕','Thema löschen','rot')}</div>
  <div class="unter">${t.unterthemen.map((u,j)=>`<div class="reihe"><input class="breit" data-th="${i}" data-un="${j}" value="${h(u.name)}" placeholder="Unterthema" aria-label="Unterthema"><select data-th="${i}" data-st="${j}" aria-label="Stand">${[['','kommt noch'],['a','aktuell'],['e','erledigt']].map(o=>`<option value="${o[0]}" ${(u.aktuell?'a':u.erledigt?'e':'')===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select>${klein('unterHoch',`data-i="${i}" data-j="${j}"`,'↑','Nach oben')}${klein('unterWeg',`data-i="${i}" data-j="${j}"`,'✕','Unterthema löschen','rot')}</div>`).join('')}<button class="textK" data-t="unterNeu" data-i="${i}">+ Unterthema</button></div></div>`).join('')}<button class="textK" data-t="themaNeu">+ Thema</button></section>
 <h2>${h(p.pruefung)}${p.pruefung==='Test'?'s':p.pruefung.endsWith('e')?'n':'en'} und Termine</h2><section class="karte">${p.klausuren.map((x,i)=>`<div class="reihe"><input type="date" data-kl="${i}" data-f="datum" value="${h(x.datum)}" aria-label="Datum"><input data-kl="${i}" data-f="titel" value="${h(x.titel)}" placeholder="${i+1}. ${h(p.pruefung)}" class="breit" aria-label="Name"><input data-kl="${i}" data-f="stunde" value="${h(x.stunde)}" placeholder="Stunde" size="12" aria-label="Stunde"><input data-kl="${i}" data-f="raum" value="${h(x.raum)}" placeholder="Raum" size="7" aria-label="Raum">${klein('klausurWeg',`data-i="${i}"`,'✕','Löschen','rot')}</div>`).join('')}<button class="textK" data-t="klausurNeu">+ Termin</button></section>
 <h2>Links auf der Startseite</h2><section class="karte">${p.links.map((x,i)=>`<div class="reihe"><input data-li="${i}" data-f="titel" value="${h(x.titel)}" placeholder="Name" aria-label="Name"><input data-li="${i}" data-f="url" value="${h(x.url)}" placeholder="https://…" class="breit" inputmode="url" autocapitalize="off" aria-label="Adresse">${klein('linkWeg',`data-i="${i}"`,'✕','Löschen','rot')}</div>`).join('')}<button class="textK" data-t="linkNeu">+ Link</button></section></div>`;}
/* Name, Farbe, Schrift */
function bearbSeite(k){const p=k.plan,zl=(t,f)=>`<label class="zeile"><span>${t}</span>${f}</label>`,feld=(n,t)=>zl(t,`<input data-p="${n}" value="${h(p[n])}" autocomplete="off">`),aus=(n,t,l)=>zl(t,wahl('',l,p[n]).replace('<select','<select data-p="'+n+'"')),schr=Object.entries(SCHRIFT).map(([a,b])=>[a,b[0]]),pr=['Klausur','Klassenarbeit','Lernkontrolle','Test'];
 const kopf_=kopfR('Klasse bearbeiten',p.kurs+(p.schuljahr?' · '+p.schuljahr:''),`<button class="knopf voll" data-t="heft" data-id="${k.id}">Fertig</button>`);
 return kopf_+`<div class="seite rolle"><h2>Klasse</h2><section class="karte">${feld('kurs','Name')}${feld('schuljahr','Schuljahr')}</section>
 <h2>Farben</h2><section class="karte farben"><div class="farbR">${Object.entries(FARBEN).map(([n,f])=>`<button data-farbe="${n}" class="${p.farbschema===n?'an':''}" data-t="farbe" data-a="${n}"><i><u></u><s></s></i>${f[3]||{graublau:'Graublau / Petrol',altrosa:'Altrosa / Bordeaux',salbei:'Salbei / Waldgrün',sand:'Sand / Ocker',flieder:'Flieder / Pflaume'}[n]}</button>`).join('')}</div></section>
 <h2>Heft</h2><section class="karte">${feld('begruessung','Begrüßung')}${aus('sprache','Überschriften im Heft',Object.entries(SPRACHEN))}${aus('reiter','Reiter rechts',[['symbole','Symbole'],['nummern','Nummern']])}${aus('planArt','Themenliste auf der Startseite',[['','Automatisch'],['fahrplan','Fahrplan (Unter- und Mittelstufe)'],['kursplan','Kursplan (Oberstufe)']])}${aus('pruefung','Prüfungen heißen',[...pr,...(pr.includes(p.pruefung)?[]:[p.pruefung])].map(x=>[x,x]))}</section><p class="fuss">Themen, Termine und Links änderst du links unter „Planung“ und dann „${h(planWort(p))}“.</p>
 <h2>Schrift</h2><section class="karte">${aus('schriftTitel','Schrift der Begrüßung',schr)}${aus('schriftUeberschrift','Schrift der Überschriften',schr)}</section>
 <h2>Klasse</h2><section class="karte"><button class="zeile tu" data-t="sichern" data-id="${k.id}">Als Datei sichern</button>${stunden(k.id).length?'':`<button class="zeile tu" data-t="nurPlan">Nur im Stundenplan zeigen</button>`}<button class="zeile tu" data-t="archivieren" data-id="${k.id}">Archivieren …</button><button class="zeile tu rot" data-t="klasseWeg" data-id="${k.id}">Klasse löschen …</button></section></div>`}

/* ---------- Einstellungen: Übersicht und Unterseiten wie in der iPad-App ---------- */
const einstKopf=(titel,zurueck)=>`<header class="kopfE">${zurueck?'<button class="pille" data-t="gehe" data-a="einst">‹ Einstellungen</button>':'<span></span>'}<b>${titel}</b><button class="pille voll" data-t="gehe" data-a="start">Fertig</button></header>`;
function einstSeite(){const c=CLOUD.zustand(),T=ORT.teil,pfeil='<svg class="z pf" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',gehe=(teil,z,text,wert)=>`<button class="zeile" data-t="gehe" data-a="einst" data-teil="${teil}">${Z24(ZEICHEN[z])}<span>${text}</span><em>${h(wert||'')}</em>${pfeil}</button>`,schalter=(e,text,an)=>`<label class="zeile"><span>${text}</span><input type="checkbox" class="schalter" role="switch" data-e="${e}" ${an?'checked':''}></label>`,zeit=c.zuletzt?new Date(c.zuletzt).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
 if(T==='cloud'){const D=[['dropbox','Dropbox'],['onedrive','OneDrive'],['google','Google Drive'],['nextcloud','Nextcloud']];
  return einstKopf('Cloud-Speicher',1)+`<div class="seite rolle"><section class="karte">${c.dienst?`<div class="zeile"><span>${h(c.name)}</span><em>${h(c.laeuft?c.text:c.fehler==='anmelden'?'Bitte neu anmelden':c.fehler||'Verbunden')}</em></div>${zeit?`<div class="zeile"><span>Zuletzt abgeglichen</span><em>${zeit}</em></div>`:''}${c.fehler==='anmelden'?`<button class="zeile tu" data-t="anmelden" data-d="${c.dienst}">Neu anmelden</button>`:`<button class="zeile tu" data-t="abgleich" ${c.laeuft?'disabled':''}>Jetzt abgleichen</button>`}<button class="zeile tu rot" data-t="trennen">Trennen …</button>`
  :/* nur Dienste mit Kennung in konfig.js; OneDrive und Google Drive ruhen */D.filter(([d])=>CLOUD.frei(d)).map(([d,n])=>`<button class="zeile" data-t="anmelden" data-d="${d}"><span>${n}${d==='nextcloud'?'<small>Nur wenn deine Schule Web-Apps erlaubt.</small>':''}</span><em class="tu">Verbinden</em></button>`).join('')}</section><p class="fuss">Deine Hefte liegen auf diesem Gerät. Mit deinem eigenen Cloud-Speicher sind sie zusätzlich gesichert und auf deinen anderen Geräten da. Hochgeladen wird nur, was sich geändert hat.</p></div>`}
 if(T==='archiv'){const ar=archiv(),da=aktive();
  return einstKopf('Archiv und Sicherung',1)+`<div class="seite rolle"><h2>Archivierte Klassen</h2><section class="karte">${ar.map(k=>`<div class="zeile kz" ${farbe(k.id)}><i></i><span>${h(k.plan.kurs)}<small>${h([k.plan.schuljahr&&'Schuljahr '+k.plan.schuljahr,k.plan.archiviert&&'archiviert am '+langDatum(k.plan.archiviert)].filter(Boolean).join(' · '))}</small></span><button class="tu" data-t="zurueckholen" data-id="${k.id}">Zurückholen</button><button class="tu rot" data-t="klasseWeg" data-id="${k.id}">Löschen …</button></div>`).join('')||'<div class="zeile leise"><span>Noch keine.</span></div>'}</section>
  ${da.length?`<h2>Schuljahr zu Ende?</h2><section class="karte">${da.map(k=>`<div class="zeile kz" ${farbe(k.id)}><i></i><span>${h(k.plan.kurs)}</span><button class="tu" data-t="archivieren" data-id="${k.id}">Archivieren …</button></div>`).join('')}</section><p class="fuss">Archivierte Klassen verschwinden von der Startseite. Gelöscht wird nichts.</p>`:''}
  <h2>Sicherung als Datei</h2><section class="karte"><button class="zeile tu" data-t="sichern" ${alleDa().length?'':'disabled'}>Alle Klassen als Datei sichern</button><button class="zeile tu" data-t="holen">Klassen aus einer Datei zurückholen</button></section><p class="fuss">${alleDa().length?h(gesichertText())+'. ':''}Zum Beispiel auf einen USB-Stick oder in deine Online-Dateiablage. Die Datei heißt immer gleich, damit du die alte ersetzen kannst. Die iPad-App Tafelheft kann sie auch öffnen und umgekehrt.</p></div>`}
 if(T==='pdf')return einstKopf('PDF für Schüler',1)+`<div class="seite rolle"><section class="karte">${hefte().filter(k=>stunden(k.id).length).map(k=>{const x=k.plan.schuelerPdf;return`<button class="zeile kz" ${farbe(k.id)} data-t="schueler" data-id="${k.id}"><i></i><span>${h(k.plan.kurs)}</span><em>${x&&x.an?'Fester Link an':''}</em>${pfeil}</button>`}).join('')||'<div class="zeile leise"><span>Es gibt noch keine Tafelbilder.</span></div>'}</section><p class="fuss">Aus deinen Tafelbildern wird ein PDF: die letzte Stunde, ein Thema oder alles. Mit Dropbox bekommst du dafür einen festen Link, zum Beispiel für itslearning. Das PDF dahinter erneuert sich von selbst.</p></div>`;
 return einstKopf('Einstellungen')+`<div class="seite rolle"><h2>Bedienung</h2><section class="karte"><button class="zeile" data-t="hilfe">${Z24(ZEICHEN.hilfe)}<span>Hilfe</span>${pfeil}</button>${schalter('woerter','Wörter unter den Symbolen',wortAn())}</section>
 <h2>Design</h2><section class="karte designs">${Object.entries(DESIGNS).map(([n,d])=>`<button data-t="design" data-a="${n}" class="${designJetzt()===n?'an':''}" aria-pressed="${designJetzt()===n}"><i class="pr" style="--ti:${d[1]};--tx:${d[2]};font-style:normal"><b>Hallo!</b><span>Brüche · 20.01.</span></i>${d[0]}</button>`).join('')}</section><p class="fuss">Das Design gilt für die ganze App und das PDF für Schüler. Hat eine Klasse unter „Klasse bearbeiten“ eine eigene Schrift, bleibt sie dort.</p>
 <h2>Tafel</h2><section class="karte">${schalter('nurStift','Nur der Stift zeichnet',EINST.nurStift)}</section><p class="fuss">Dann kannst du die Hand auflegen und mit dem Finger blättern. Ausschalten, wenn du ohne Stift arbeitest. Mit der Maus kannst du immer schreiben.</p>
 <h2>Extras</h2><section class="karte">${gehe('cloud','wolke','Cloud-Speicher',c.dienst?c.name:'Aus')}${gehe('archiv','archiv','Archiv und Sicherung als Datei','')}${gehe('pdf','pdf','PDF für Schüler','')}</section>
 <h2>Über Tafelheft</h2><section class="karte"><div class="zeile"><span>Fassung</span><em>${h(window.TH_FASSUNG||'')}</em></div><div class="zeile"><span>Speicher auf diesem Gerät</span><em>${GESCHUETZT?'Geschützt':'Noch nicht geschützt'}</em></div></section><p class="fuss">${GESCHUETZT?'':'<b>Der Speicher ist noch nicht geschützt.</b> Lege Tafelheft über „Teilen“ und „Zum Home-Bildschirm“ auf deinen Home-Bildschirm. Sonst kann Safari die Hefte nach einiger Zeit löschen. '}Bitte trage keine Schülernamen ein. Tafelheft hat keinen eigenen Server: Deine Daten liegen nur auf deinem Gerät und in dem Cloud-Speicher, den du verbindest.</p></div>`}

/* ---------- Bedienung ---------- */
const tausch=(l,i,j)=>{if(l[i]&&l[j])[l[i],l[j]]=[l[j],l[i]]};
async function geaendert(k){await klasseSichern(k);zeichnen()}
const TUN={
 vollbild:()=>{vollbild(!istVoll());zeichnen()},
 gehe:d=>{ORT={art:d.a};if(d.teil)ORT.teil=d.teil;PLANBEARB=false;zeichnen()},menueAuf:()=>menueSchalten(true),menueZu:()=>menueSchalten(false),
 klassenWahl:async(d,k)=>{const r=await frage('Klasse wechseln',`<div class="wahlL">${hefte().map(x=>`<button type="button" class="e" data-farbe="${h(x.plan.farbschema)}" data-k="${x.id}"><i></i>${h(x.plan.kurs)}${x===k?' ✓':''}</button>`).join('')}</div>`,[{t:'Abbrechen',w:0}],b=>b.dataset.k);if(typeof r==='string'){ORT={art:'heft',id:r,teil:'start'};zeichnen()}},
 archivieren:async d=>{const k=klasse(d.id),x=k.plan.schuelerPdf;if(!await sicher(k.plan.kurs+' archivieren?','Die Klasse verschwindet von der Startseite und aus dem Stundenplan. Gelöscht wird nichts, du kannst sie jederzeit zurückholen.'+(x&&x.an?' Der feste Link für die Klasse bleibt offen, wird aber nicht mehr erneuert. Schalte ihn vorher aus, wenn ihn niemand mehr braucht.':''),'Archivieren'))return;k.plan.archiviert=iso(new Date());ORT={art:'einst',teil:'archiv'};await geaendert(k);hinweis('„'+k.plan.kurs+'“ ist im Archiv.')},
 zurueckholen:async d=>{const k=klasse(d.id);delete k.plan.archiviert;await geaendert(k);hinweis('„'+k.plan.kurs+'“ ist wieder da.')},heft:d=>{ORT={art:'heft',id:d.id,teil:'start'};zeichnen()},bilder:d=>{ORT={art:'bilder',id:d.id};BILDV='';zeichnen()},teil:d=>{ORT.teil=d.a;delete ORT.monat;zeichnen()},monat:d=>{ORT.monat=+d.n;zeichnen()},bearb:d=>{if(d.a==='plan')return TUN.planung({id:d.id,a:'fahrplan'});ORT={art:'bearb',id:d.id};zeichnen()},
 hilfe:()=>hilfeAuf(),klasseNeu:klasseAnlegen,holen:()=>$('dateiwahl').click(),schueler:(d,k)=>schuelerFenster(d.id?klasse(d.id):k),sichern:d=>d.id?dateiSichern([d.id]):dateiSichern(alleDa().map(k=>k.id),true),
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
 design:async d=>{EINST.design=d.a;designSetzen();await DB.setze('werte',EINST,'einst');zeichnen();pdfBald()},
 farbe:async(d,k)=>{k.plan.farbschema=d.a;await geaendert(k)},
 nurPlan:async(d,k)=>{if(!await sicher('Nur im Stundenplan zeigen?','Die Klasse verschwindet von der Startseite und steht nur noch im Stundenplan. Tippst du sie dort an, kannst du das wieder ändern.','Nur im Stundenplan'))return;k.plan.ohneTafel=true;ORT={art:'plan'};await geaendert(k)},
 klasseWeg:async d=>{const k=klasse(d.id),c=CLOUD.zustand().dienst;if(!await sicher(k.plan.kurs+' löschen?',`Alle ${stunden(k.id).length} Stunden dieser Klasse, ihre Planung und ihre Verlaufspläne werden von diesem Gerät gelöscht. Das lässt sich hier nicht rückgängig machen.${c?' Auch auf deinen anderen verbundenen Geräten verschwindet die Klasse. Die Dateien in deinem Cloud-Speicher bleiben liegen.':' Sichere die Klasse vorher als Datei, wenn du sie vielleicht noch brauchst.'}`,'Endgültig löschen'))return;
  if(k.plan.schuelerPdf&&k.plan.schuelerPdf.an&&c==='dropbox')await linkAus(k);
  const war=k.plan.archiviert;await klasseLoeschen(k);ORT=war?{art:'einst',teil:'archiv'}:{art:'start'};zeichnen()},
 anmelden:async d=>{if(d.d==='nextcloud'){const r=await frage('Nextcloud verbinden','<p>Erstelle in Nextcloud unter „Einstellungen → Sicherheit“ ein <b>App-Passwort</b> und trage es hier ein, nicht dein normales Passwort.</p><label class="f"><span>Adresse</span><input name="a" required placeholder="cloud.meine-schule.de" autocapitalize="off" inputmode="url"></label><label class="f"><span>Benutzername</span><input name="n" required autocapitalize="off" autocomplete="username"></label><label class="f"><span>App-Passwort</span><input name="k" type="password" required autocomplete="off"></label>',[{t:'Abbrechen',w:0},{t:'Verbinden',w:1,art:'voll'}]);if(!r||!r.wahl)return;hinweis('Verbindung wird geprüft …');await CLOUD.nextcloudAnmelden(r.a,r.n,r.k);hinweis('Verbunden.');zeichnen();return CLOUD.abgleich(null,true)}
  location.href=await CLOUD.anmeldeAdresse(d.d)},
 abgleich:()=>CLOUD.abgleich(null,true),trennen:async()=>{if(await sicher('Cloud-Speicher trennen?','Deine Hefte bleiben auf diesem Gerät und in deinem Cloud-Speicher. Es wird nur nichts mehr abgeglichen.','Trennen')){EINST.offen=Date.now();await DB.setze('werte',EINST,'einst');await CLOUD.trennen()}},
 /* ohne Cloud gleich sichern, mit Cloud den Stand zeigen */
 wolke:async()=>{const c=CLOUD.zustand();if(!c.dienst)return TUN.sichern({});const w=wolkeStand(),r=await frage('Sicherung',`<p>${h(w.text)}</p>`,[{t:'Schließen',w:0},...(c.laeuft?[]:[{t:w.anmelden?'Anmelden':'Jetzt abgleichen',w:1,art:'voll'}])]);if(r&&r.wahl)return w.anmelden?TUN.anmelden({d:w.anmelden}):CLOUD.abgleich(null,true)},
 neufassung:()=>{if(NEUFASSUNG)NEUFASSUNG.postMessage('neu')}};
const klick=e=>{const b=e.target.closest('[data-t]');if(!b||b.disabled)return;const k=ORT.id&&klasse(ORT.id);try{Promise.resolve(TUN[b.dataset.t](b.dataset,k)).catch(fehler)}catch(x){fehler(x)}};
$('app').addEventListener('click',klick);
/* Menü: schließt zuerst Hilfe und Tafel (die speichert dabei), dann geht es weiter. „Hilfe“, „Menü“ und die Wolke lassen die Tafel offen. */
$('menue').addEventListener('click',async e=>{const b=e.target.closest('[data-t]');if(!b||b.disabled)return;const t=b.dataset.t;MENUE=false;if(TAFEL&&TAFEL.bereit)try{$('tafel').contentWindow.zu()}catch(_){}if(t!=='hilfe'&&$('hilfe').open)$('hilfe').close();
 if(PLANF&&!['hilfe','menueAuf','menueZu','wolke'].includes(t)&&!await planVerlassen())return menueZeichnen();
 if(TAFEL&&!['hilfe','menueAuf','menueZu','wolke'].includes(t)){if(t==='neueStunde'){menueZeichnen();return TH.neueStunde().catch(fehler)}if(!TAFEL.bereit)return menueZeichnen();await tafelZu();if(TAFEL)return}
 if(!['menueAuf'].includes(t))menueZeichnen();klick({target:b})});
$('schleier').onclick=()=>{MENUE=false;menueZeichnen()};
addEventListener('resize',()=>{menueZeichnen();heftPassen()});addEventListener('online',menueZeichnen);addEventListener('offline',menueZeichnen);setInterval(()=>{if(!document.hidden&&!MENUE)menueZeichnen()},60000);
$('app').addEventListener('change',e=>{const x=e.target,d=x.dataset,k=ORT.id&&klasse(ORT.id),w=x.type==='checkbox'?x.checked:x.value;(async()=>{
 if(d.e){EINST[d.e]=w;menueZeichnen();return DB.setze('werte',EINST,'einst')}if(!k)return;const p=k.plan;let neu=false;
 if(d.p){if(d.p==='kurs'&&!w.trim()){x.value=p.kurs;return}if(d.p==='sprache'&&Object.values(GRUSS).some(g=>g[0]===p.begruessung))p.begruessung=GRUSS[w][0];p[d.p]=w;neu=['kurs','schuljahr','sprache','reiter','pruefung','planArt'].includes(d.p)}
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
const ruhig=()=>!TAFEL&&!$('frage').open&&!document.hidden&&(['start','heft','bilder'].includes(ORT.art)||ORT.art==='planung'&&!PBEARB||ORT.art==='plan'&&!PLANBEARB)&&!(document.activeElement&&document.activeElement.matches('input,select,textarea'));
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
  PLAN=planPruefen(await DB.lies('werte','stundenplan'));Object.assign(EINST,await DB.lies('werte','einst'));designSetzen();
  for(const e of await DB.alle('tafeln'))STUNDEN.set(e.id,stundenAus(e.text));
  await PN.laden();await CLOUD.laden();
 }catch(e){console.error(e);$('app').innerHTML='<section class="karte" style="margin:40px"><h2>Der Speicher lässt sich nicht öffnen.</h2><p>Bitte schließe Tafelheft ganz und öffne es noch einmal. Im privaten Modus von Safari funktioniert Tafelheft nicht.</p></section>';return}
 let neu=false;try{neu=await CLOUD.rueckkehr();if(neu===true)ORT={art:'einst'};
  const z=sessionStorage.getItem('th.ziel');sessionStorage.removeItem('th.ziel');if(neu===true&&z&&lebt(z)){ORT={art:'heft',id:z,teil:'start'};setTimeout(()=>linkErneuern(klasse(z)).catch(fehler),1500)}
  const o=JSON.parse(sessionStorage.getItem('th.ort'));sessionStorage.removeItem('th.ort');if(o&&neu!==true&&(o.art==='plan'||['heft','planung'].includes(o.art)&&lebt(o.id)))ORT=o}catch(e){ORT={art:'einst'};fehler(e)}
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
