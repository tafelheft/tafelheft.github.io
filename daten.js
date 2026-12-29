/* Tafelheft im Browser: Speicher auf dem Gerät (IndexedDB) und Datenmodell.
   klassen: {id, plan, geaendert, geloescht?}   plan = jahresplan.json wie in der iPad-App
   tafeln:  {id, text}                          text = tafel.json wie in der iPad-App
   bilder:  "<Klasse>/<Bild>" → Blob
   werte:   Stundenplan, Einstellungen, Cloud-Zustand */
const DB=(()=>{let p=null;
 const auf=()=>p||(p=new Promise((ja,nein)=>{const r=indexedDB.open('tafelheft',1);
  r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('klassen',{keyPath:'id'});d.createObjectStore('tafeln',{keyPath:'id'});d.createObjectStore('bilder');d.createObjectStore('werte')};
  r.onsuccess=()=>{r.result.onclose=()=>{p=null};r.result.onversionchange=()=>{r.result.close();p=null};ja(r.result)};
  r.onerror=()=>{p=null;nein(r.error)}}));
 async function tun(lager,art,f){const d=await auf();return new Promise((ja,nein)=>{const t=d.transaction(lager,art);let erg;
  t.oncomplete=()=>ja(erg&&typeof IDBRequest!=='undefined'&&erg instanceof IDBRequest?erg.result:erg);t.onerror=t.onabort=()=>nein(t.error||new Error('Speichern nicht möglich'));erg=f(t)})}
 return{
  lies:(l,k)=>tun(l,'readonly',t=>t.objectStore(l).get(k)),
  alle:l=>tun(l,'readonly',t=>t.objectStore(l).getAll()),
  setze:(l,w,k)=>tun(l,'readwrite',t=>{k===undefined?t.objectStore(l).put(w):t.objectStore(l).put(w,k)}),
  weg:(l,k)=>tun(l,'readwrite',t=>{t.objectStore(l).delete(k)}),
  bereich:k=>IDBKeyRange.bound(k+'/',k+'/\uffff'),
  tasten:(l,k)=>tun(l,'readonly',t=>t.objectStore(l).getAllKeys(DB.bereich(k))),
  bildNamen:async k=>(await tun('bilder','readonly',t=>t.objectStore('bilder').getAllKeys(DB.bereich(k)))).map(x=>x.slice(k.length+1)),
  bilder:async k=>{const d=await auf();return new Promise((ja,nein)=>{const t=d.transaction('bilder','readonly'),s=t.objectStore('bilder'),a=s.getAllKeys(DB.bereich(k)),b=s.getAll(DB.bereich(k));
   t.oncomplete=()=>ja(a.result.map((n,i)=>[n.slice(k.length+1),b.result[i]]));t.onerror=()=>nein(t.error)})},
  /* Tafel nur ersetzen, wenn sie noch so ist wie beim Lesen (sonst false) */
  tauscheTafel:(id,alt,neu)=>{let ok=false;return tun('tafeln','readwrite',t=>{const s=t.objectStore('tafeln'),r=s.get(id);r.onsuccess=()=>{if((r.result?r.result.text:null)===alt){s.put({id,text:neu});ok=true}}}).then(()=>ok)},
  /* Ganze Klasse auf einmal anlegen */
  klasseNeu:(k,text,bilder)=>tun(['klassen','tafeln','bilder'],'readwrite',t=>{t.objectStore('klassen').put(k);if(text)t.objectStore('tafeln').put({id:k.id,text});for(const[n,b]of bilder||[])t.objectStore('bilder').put(b,k.id+'/'+n)}),
  klasseLeeren:k=>tun(['klassen','tafeln','bilder'],'readwrite',t=>{t.objectStore('klassen').put(k);t.objectStore('tafeln').delete(k.id);t.objectStore('bilder').delete(DB.bereich(k.id))})
 }})();

const neueId=()=>Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>b.toString(16).padStart(2,'0')).join('');
const kennung=kurs=>(String(kurs).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,24)||'klasse')+'-'+neueId().slice(0,5);

/* ---------- Datum ---------- */
const TAGE=['So','Mo','Di','Mi','Do','Fr','Sa'],TAGLANG=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const zwei=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${zwei(d.getMonth()+1)}-${zwei(d.getDate())}`;
const vonIso=t=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(t||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const plusTage=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const montag=d=>plusTage(d,-((d.getDay()+6)%7));
const kurzDatum=t=>{const d=vonIso(t);return d?`${TAGE[d.getDay()]} ${zwei(d.getDate())}.${zwei(d.getMonth()+1)}.`:''};
const langDatum=t=>{const d=vonIso(t);return d?`${TAGE[d.getDay()]}, ${zwei(d.getDate())}.${zwei(d.getMonth()+1)}.${d.getFullYear()}`:''};
const uhrJetzt=()=>{const d=new Date();return zwei(d.getHours())+':'+zwei(d.getMinutes())};

/* ---------- Jahresplan (Felder wie HeftDaten.swift) ---------- */
function planBereit(p){p=p&&typeof p==='object'?p:{};
 const s=(v,x)=>typeof v==='string'?v:x,l=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];
 const r=Object.assign({},p,{kurs:s(p.kurs,'Klasse'),fach:s(p.fach,''),schuljahr:s(p.schuljahr,''),sprache:s(p.sprache,'de'),farbschema:s(p.farbschema,'graublau'),reiter:s(p.reiter,'symbole'),
  begruessung:s(p.begruessung,'Guten Morgen!'),pruefung:s(p.pruefung,'Klausur'),abhakFrage:p.abhakFrage!==false,planArt:s(p.planArt,''),schriftTitel:s(p.schriftTitel,'madi'),schriftUeberschrift:s(p.schriftUeberschrift,'madi')});
 r.themen=l(p.themen).map(t=>Object.assign({},t,{id:s(t.id,neueId()),name:s(t.name,''),symbol:s(t.symbol,''),unterthemen:l(t.unterthemen).map(u=>Object.assign({},u,{id:s(u.id,neueId()),name:s(u.name,''),erledigt:!!u.erledigt,aktuell:!!u.aktuell}))}));
 r.klausuren=l(p.klausuren).map(k=>Object.assign({},k,{id:s(k.id,neueId())}));
 r.links=l(p.links).map(k=>Object.assign({},k,{id:s(k.id,neueId()),titel:s(k.titel,''),url:s(k.url,''),symbol:s(k.symbol,'')}));
 return r}

/* ---------- Tafel ---------- */
function stundenAus(text){let d;try{d=JSON.parse(text||'null')}catch(_){return[]}
 const r=[];if(d&&Array.isArray(d.pages))d.pages.forEach((p,i)=>{if(p.st)r.push({seite:i,id:String(p.st.id),datum:p.st.datum||'',titel:p.st.titel||'',uid:p.st.uid||'',tid:p.st.tid||'',seiten:1});else if(r.length)r[r.length-1].seiten++});
 return r}
function bildIds(text){const d=JSON.parse(text),s=new Set();for(const p of d.pages){if(typeof p.img==='string'&&p.img.startsWith('bild:'))s.add(p.img.slice(5));for(const q of p.strokes||[])if(q.t==='bild')s.add(q.id)}return s}
const bildDatei=id=>String(id).replace(/[^\p{L}\p{N}]/gu,'')+'.jpg';
/* Abdruck des Inhalts (ohne aufgeschlagene Seite und Werkzeuge) */
function tafelAbdruck(text){if(!text)return'';const d=TM.bereit(JSON.parse(text));return TM.hash(JSON.stringify([d.pages,Object.keys(d.weg||{}).sort().map(k=>[k,d.weg[k]])]))}
async function dataZuBlob(d){return(await fetch(d)).blob()}

/* ---------- Stundenplan (Felder wie Stundenplan.swift) ---------- */
const PLAN_VORGABE=()=>({zeitfenster:[['07:50','08:35'],['08:35','09:20'],['09:40','10:25'],['10:25','11:10'],['11:30','12:15'],['12:15','13:00'],['13:30','14:15'],['14:15','15:00']].map(z=>({id:neueId(),beginn:z[0],ende:z[1]})),eintraege:[],aWocheMontag:null,geaendert:0});
const SP={
 fenster:p=>[...p.zeitfenster].sort((a,b)=>a.beginn<b.beginn?-1:a.beginn>b.beginn?1:0),
 woche:(p,d)=>{const r=vonIso(p.aWocheMontag)||new Date(2001,0,1),t=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(r.getFullYear(),r.getMonth(),r.getDate()))/864e5);return((Math.floor(t/7)%2)+2)%2?'B':'A'},
 eintrag:(p,tag,f,w)=>p.eintraege.find(e=>e.tag===tag&&e.fenster===f&&(!e.woche||!w||e.woche===w)),
 /* Doppelstunden als ein Block; nr = der wievielte Block dieser Klasse am Tag */
 bloecke:(p,d,gibtEs)=>{const tag=d.getDay(),w=SP.woche(p,d),r=[],n={};let vor=null;
  SP.fenster(p).forEach((z,i)=>{const e=SP.eintrag(p,tag,z.id,w),k=e&&gibtEs(e.klasse)?e:null;
   if(k&&vor&&vor.klasse===k.klasse&&vor.bisI===i-1){vor.bisI=i;vor.ende=z.ende}
   else if(k){n[k.klasse]=n[k.klasse]||0;r.push(vor={klasse:k.klasse,raum:k.raum||'',vonI:i,bisI:i,beginn:z.beginn,ende:z.ende,nr:n[k.klasse]++,datum:iso(d)})}
   else vor=null});return r},
 /* Eintrag setzen: ersetzt, was in derselben Woche an dieser Stelle steht */
 setze:(p,tag,f,neu)=>{p.eintraege=p.eintraege.filter(e=>!(e.tag===tag&&e.fenster===f&&(!e.woche||!neu.woche||e.woche===neu.woche)));if(neu.klasse){const e={tag,fenster:f,klasse:neu.klasse};if(neu.raum)e.raum=neu.raum;if(neu.woche)e.woche=neu.woche;p.eintraege.push(e)}}
};
