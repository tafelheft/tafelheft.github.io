/* Tafelheft – Oberfläche. Dateizugriff nur über die Hülle (ruf): start, liste, lies, schreib, vorschau, drucken, pdf. */
const $=i=>document.getElementById(i),h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ruf=(...a)=>Promise.resolve().then(()=>HUELLE(a));
const FARBE={graublau:'#0f6b73',altrosa:'#8e2b3f',salbei:'#2f6b4f',sand:'#8a5a14',flieder:'#5b3d7a',himmel:'#0b62c4',indigo:'#3f37a8',rosa:'#b0246f',koralle:'#b5391a',limette:'#5d6b0f',kakao:'#63382a',nebel:'#3c444d'};
/* NUR: in der Mac-App nur diese Klasse laden */
const NUR=new URLSearchParams(location.search).get('k');
let K=[],PLAN=null,ORT={s:'woche'},WO=null,AKT=null,HIN=0;
const klasse=o=>K.find(k=>k.ordner===o),heute=()=>iso(new Date());
const hinweis=(t,ms=3500)=>{$('hinweis').textContent=t;$('hinweis').hidden=false;clearTimeout(HIN);HIN=setTimeout(()=>$('hinweis').hidden=true,ms)};
const meldung=e=>hinweis(String(e&&e.message||e),7000);
window.addEventListener('unhandledrejection',e=>meldung(e.reason));

/* ---------- Text mit Formeln ---------- */
const TEXC=new Map();
function tex(t){if(TEXC.has(t))return TEXC.get(t);let r=null;try{const c=MathJax.tex2svg(t.replace(/(\d),(?=\d|\\overline)/g,'$1{,}'),{display:false});c.querySelectorAll('mjx-assistive-mml').forEach(x=>x.remove());if(!c.querySelector('[data-mjx-error],merror,[data-mml-node=merror]'))r=c.outerHTML}catch(_){}TEXC.set(t,r);return r}
function T(s){const t=FT.teile(String(s??'')),ok=t.reduce((n,x)=>n+(x.f?0:x.x.split('**').length-1),0)%2===0;let f=false,r='';
 for(const x of t){if(x.f){r+=tex(x.x)||h('$'+x.x+'$');continue}(ok?x.x.split('**'):[x.x]).forEach((y,i)=>{if(i){f=!f;r+=f?'<b>':'</b>'}r+=h(y).replace(/\n/g,'<br>')})}return r+(f?'</b>':'')}

/* ---------- Laden ---------- */
const json=async p=>{const r=await ruf('lies',p);if(!r)return null;try{return{j:JSON.parse(r.text),stand:r.stand}}catch(_){return{kaputt:true,stand:r.stand}}};
const BILD=/\.(png|jpe?g)$/i;
async function ladeKlasse(o,alt){const k=alt||{ordner:o,st:{},verlaeufe:{},seiten:[],stunden:[],bloecke:[],fertig:[],kaputt:[]};
 const l=new Map((await ruf('liste',o)).map(x=>[x.name,x])),neu=n=>{const s=l.get(n)&&l.get(n).stand;if(k.st[n]===s)return false;k.st[n]=s;return true};let anders=false;
 if(neu('jahresplan.json')){const j=await json(o+'/jahresplan.json');if(j&&j.j){k.plan=j.j;anders=true}}
 if(!k.plan)return null;
 if(neu('planung.json')){const j=await json(o+'/planung.json');if(!j||j.j){k.bloecke=j&&j.j.bloecke||[];k.stunden=k.bloecke.flatMap(b=>(b.stunden||[]).filter(s=>s.datum)).sort((a,b)=>a.datum<b.datum?-1:a.datum>b.datum?1:0);anders=true}}
 if(neu('tafel.json')){const j=await json(o+'/tafel.json');if(j&&j.j){k.seiten=j.j.pages||[];k.S=j.j.S;k.bildC={};anders=true}}
 const v=(await ruf('liste',o+'/verlauf')).filter(x=>x.name.endsWith('.json')),da=new Set(v.map(x=>x.name));
 for(const n of Object.keys(k.verlaeufe))if(!da.has(n)){delete k.verlaeufe[n];delete k.st['v/'+n];anders=true}
 for(const x of v){if(k.st['v/'+x.name]===x.stand)continue;const j=await json(o+'/verlauf/'+x.name);k.st['v/'+x.name]=x.stand;k.kaputt=k.kaputt.filter(n=>n!==x.name);
  if(j&&j.j&&j.j.datum&&Array.isArray(j.j.phasen)){const e=k.verlaeufe[x.name];if(!e||e.stand!==j.stand){k.verlaeufe[x.name]={v:j.j,stand:j.stand};anders=true}}else if(j){k.kaputt.push(x.name);anders=true}}
 for(const[od,fe]of[['protokoll','protokolle'],['kopien','kopien']]){const l=(await ruf('liste',o+'/'+od)).filter(x=>x.name.endsWith('.json')),m=l.map(x=>x.name+x.stand).join('|');if(k[fe]&&k.st[od]===m)continue;k[fe]=(await Promise.all(l.map(x=>json(o+'/'+od+'/'+x.name)))).filter(j=>j&&j.j&&j.j.datum).map(j=>j.j);k.st[od]=m;anders=true}
 const f=[...(await ruf('liste',o+'/eingang/erledigt')).map(x=>['eingang/erledigt/',x]),...(await ruf('liste',o+'/eingang')).map(x=>['eingang/',x])].filter(x=>BILD.test(x[1].name)),fs=f.map(x=>x[1].name+x[1].stand).join('|');
 if(fs!==k.fs){k.fs=fs;k.fertig=f.map(x=>x[1].name);k.wo=new Map(f.map(x=>[x[1].name,x[0]]));k.bildC={};anders=true}
 return Object.assign(k,{anders})}
async function ladePlan(){const l=(await ruf('liste','')).find(x=>x.name==='stundenplan.json');if(!l){PLAN=null;return false}if(PLAN&&PLAN.st===l.stand)return false;const j=await json('stundenplan.json');if(j&&j.j)PLAN=Object.assign(j.j,{st:l.stand});return true}
async function ladeAlles(){const r=(await ruf('liste','')).filter(x=>x.ordner&&(!NUR||x.name===NUR)).map(x=>x.name);let anders=await ladePlan();
 const neu=(await Promise.all(r.map(o=>ladeKlasse(o,klasse(o)).catch(()=>klasse(o)||null)))).filter(k=>k&&k.plan&&!k.plan.archiviert).sort((a,b)=>String(a.plan.kurs).localeCompare(b.plan.kurs,'de',{numeric:true}));
 if(neu.length!==K.length||neu.some(k=>k.anders))anders=true;K=neu;return anders}
/* Alle 15 Sekunden und beim Zurückkommen: Hat das iPad oder Claude etwas geändert? */
let SIEHT=false;
async function nachsehen(){if(SIEHT||!K.length)return;SIEHT=true;try{if(AKT&&(AKT.offen||AKT.sichert))return;const a=await ladeAlles();if(!a)return;
  if(document.activeElement&&document.activeElement.matches('textarea,input,select')||$('dlg').open||!$('blatt').hidden||$('druckSeite'))return;
  if(AKT){const e=AKT.datei&&klasse(AKT.k.ordner)&&klasse(AKT.k.ordner).verlaeufe[AKT.datei];if(e&&e.stand!==AKT.stand)hinweis('Auf einem anderen Gerät geändert, hier aktualisiert.');if(AKT.offen)return}
  zeigen(true)}catch(_){}finally{SIEHT=false}}
setInterval(nachsehen,15000);

/* ---------- Seiten ---------- */
const zu=async o=>{if(!await allesSichern())return;ORT=o;zeigen()};
function nav(){const st=!AKT?['Verbunden','mit dem iPad über iCloud']:AKT.fehler?['Nicht gesichert',AKT.fehler]:AKT.offen||AKT.sichert?['Wird gesichert …','']:AKT.datei?['Gesichert','geht über iCloud aufs iPad']:['Verbunden','mit dem iPad über iCloud'];
 $('nav').innerHTML=`<div class="marke">Tafelheft</div><button data-a="woche" class="${ORT.s==='woche'?'an':''}">Übersicht</button><small>Klassen</small>${K.map(k=>`<button data-a="klasse" data-k="${h(k.ordner)}" class="${ORT.k===k.ordner?'an':''}" style="--f:${farbe(k)}"><i></i>${h(k.plan.kurs)}</button>`).join('')}<div class="stand"><b>${st[0]}</b>${h(st[1])}</div>`}
const farbe=k=>FARBE[k.plan.farbschema]||'#0f6b73';
function status(k,s){const e=verlaufZu(k,s);if(!e)return s.datum>=heute()?'<em>Noch kein Verlaufsplan</em>':'<span>Kein Verlaufsplan</span>';const n=heftSeiten(k,s.datum,e.v.thema||s.thema).length;return`<span>Verlaufsplan${n?` · ${n} ${n===1?'Tafelseite':'Tafelseiten'}`:''}</span>`}
function zeigen(bleib){const m=$('main'),y=m.scrollTop;leisteWeg();lupeWeg();blattZu();$('druck').innerHTML='';if(ORT.s!=='stunde')AKT=null;({woche,klasse:klassenSeite,stunde,wochendruck})[ORT.s]();nav();if(bleib)m.scrollTop=y;else if(ORT.s!=='klasse'||ORT.t==='heft')m.scrollTop=0}
/* Die laufende Woche; ist sie vorbei (oder sind Ferien), die nächste mit Unterricht. */
const naechsteWoche=()=>{const t=heute(),n=K.flatMap(k=>k.stunden).filter(s=>s.datum>=t&&s.art!=='frei').map(s=>s.datum).sort()[0];return montag(n||t)};
function woche(){const t=heute();if(!WO)WO=naechsteWoche();
 const tag=d=>{const l=K.flatMap(k=>k.stunden.filter(s=>s.datum===d).map(s=>({k,s,z:zeiten(PLAN,k,s)}))).sort((a,b)=>((a.z||{}).beginn||'99')<((b.z||{}).beginn||'99')?-1:1);
  return`<div class="tag ${d===t?'heute':''}"><b>${kurzTag(d)}${d===t?' · heute':''}</b>${l.map(({k,s,z})=>s.art==='frei'?`<div class="leer"><b>${h(k.plan.kurs)}</b>${h(s.thema||'kein Unterricht')}</div>`:`<button class="std ${s.art==='klausur'?'klausur':''}" style="--f:${farbe(k)}" data-a="stunde" data-k="${h(k.ordner)}" data-id="${h(s.id)}"><time>${z?z.beginn+'–'+z.ende+(z.raum?' · '+h(z.raum):''):'&nbsp;'}</time><b>${h(k.plan.kurs)}</b><p>${T(s.thema||'Noch kein Thema')}</p>${s.art==='klausur'?'':status(k,s)}</button>`).join('')||'<div class="leer">Kein Unterricht geplant</div>'}</div>`};
 const w=m=>`<h2>KW ${kw(m)} · ${kurzTag(m).slice(4)}–${kurzTag(plusTage(m,4)).slice(4)}</h2><div class="woche">${[0,1,2,3,4].map(i=>tag(plusTage(m,i))).join('')}</div>`;
 $('main').innerHTML=`<div class="kopf"><div><h1>Übersicht</h1><span class="neben">Ein Klick auf eine Stunde öffnet den Verlaufsplan.</span></div></div>${ueberblick()}<div class="kopf" style="margin:20px 0 10px"><div><h1 style="font-size:22px">Meine Woche</h1></div><button class="k" data-a="wo" data-n="-7">‹ Zurück</button><button class="k" data-a="wo" data-n="0">Heute</button><button class="k" data-a="wo" data-n="7">Weiter ›</button></div>${w(WO)}${w(plusTage(WO,7))}`}
function klassenSeite(){const k=klasse(ORT.k);if(!k){ORT={s:'woche'};return woche()}const re=`<div class="reiter">${[['stunden','Stunden'],['heft','Heft']].map(([w,t])=>`<button data-a="reiter" data-t="${w}" class="${(ORT.t||'stunden')===w?'an':''}">${t}</button>`).join('')}</div>`;
 if(ORT.t==='heft'){$('main').innerHTML=`<div class="kopf fest"><div><h1>${h(k.plan.kurs)}</h1><span class="neben">Alle Tafelbilder, die neuesten zuerst.</span></div>${re}</div>${heftSeite(k)}`;return heftBeobachten(k)}
 const t=heute(),n=k.stunden.find(s=>s.datum>=t&&s.art!=='frei');
 const b=k.bloecke.map(b=>b.stunden?b.stunden.map(s=>!s.datum?'':s.art==='frei'?`<div class="zeile frei"><b>${kurzTag(s.datum)}</b><div>${h(s.thema)}</div></div>`:`<button class="zeile ${s===n?'naechste':''}" data-a="stunde" data-k="${h(k.ordner)}" data-id="${h(s.id)}"><b>${kurzTag(s.datum)}</b><div>${T(s.thema||'Noch kein Thema')}</div>${s.art==='klausur'?'<span>'+h(k.plan.pruefung||'Klausur')+'</span>':status(k,s)}</button>`).join(''):`<div class="block ${b.typ==='einheit'?'':'neben'}">${h([b.text,b.zusatz].filter(Boolean).join(' '))}</div>`).join('');
 $('main').innerHTML=`<div class="kopf fest" style="--f:${farbe(k)}"><div><h1>${h(k.plan.kurs)}</h1><span class="neben">Alle geplanten Stunden. Die nächste ist links markiert.</span></div>${re}</div>${k.kaputt.length?`<div class="warn">Diese Verlaufspläne lassen sich nicht lesen: ${h(k.kaputt.join(', '))}</div>`:''}<div style="--f:${farbe(k)}">${b||'<div class="karte">Für diese Klasse gibt es noch keine Planung. Lege sie in der iPad-App unter „Planung“ an.</div>'}</div>`;
 const e=document.querySelector('.naechste');$('main').scrollTop=0;if(e)e.scrollIntoView({block:'center'})}

/* ---------- Eine Stunde ---------- */
/* „material“ gibt es zweimal: bei der Phase eine Liste, bei der Stunde ein Text */
const istListe=pf=>/(punkte|loesungen|hinweise|ichKann)$|^phasen\.\d+\.material$/.test(pf);
function stunde(){const k=klasse(ORT.k),s=k&&k.stunden.find(x=>x.id===ORT.id);if(!s){AKT=null;ORT=k?{s:'klasse',k:k.ordner}:{s:'woche'};return ORT.s==='klasse'?klassenSeite():woche()}
 const e=verlaufZu(k,s),gleich=AKT&&AKT.k.ordner===k.ordner&&AKT.s.id===s.id;
 if(!gleich||!AKT.offen)AKT={k,s,v:e?structuredClone(e.v):null,datei:e?e.datei:dateiname(s),stand:e?e.stand:'',da:!!e,zur:gleich&&e&&e.stand===AKT.stand?AKT.zur:[],bilder:gleich?AKT.bilder:[]};else{AKT.k=k;AKT.s=s}
 malStunde();bilderLaden()}
const wert=pf=>pf.split('.').reduce((o,x)=>o==null?o:o[x],AKT.v);
function setze(pf,w){const t=pf.split('.'),l=t.pop();t.reduce((o,x)=>o[x],AKT.v)[l]=w}
function zelleInnen(pf){const w=wert(pf),l=istListe(pf);if(l?!(w&&w.length):!w)return`<span class="ph">${h(PH[pf.split('.').pop()]||'')}</span>`;return l?(w.length>1||/punkte|ichKann/.test(pf)?'<ul>'+w.map(x=>`<li>${T(x)}</li>`).join('')+'</ul>':T(w[0])):T(w)}
const PH={titel:'Phase',punkte:'Was passiert?',sozialform:'Sozialform',material:'Material',loesungen:'Lösung eintragen',hinweise:'Hinweis für dich',thema:'Thema der Stunde',ziel:'Was sollen sie am Ende können?',vorher:'Was war in der letzten Stunde?',ichKann:'Ich kann …',hausaufgabe:'Hausaufgabe'};
const zelle=(pf,c='')=>`<div class="z ${c}" data-z="${pf}" tabindex="0" role="textbox" aria-label="${h(PH[pf.split('.').pop()]||pf)}">${zelleInnen(pf)}</div>`;
const feld=(t,pf)=>`<div class="f"><b>${t}</b>${zelle(pf)}</div>`;
const restText=v=>{const r=frei(v);return r==null?'':`<span class="rest ${r<0?'zu':''}">${r===0?'Zeit genau verplant':r>0?`noch ${r} Min. frei`:`${-r} Min. zu lang`}</span>`};
function bildPaar(n,i){const b=AKT.bilder.find(x=>x.n===n);if(!b)return`<div class="neben" style="font-size:14px">Tafelbild ${n}: noch nicht im Heft</div>`;
 const t=(src,na,l)=>`<button data-a="lupe" data-t="${na}" class="${l?'l':''}" aria-label="${na} größer zeigen">${src?`<img src="${h(src)}" alt="">`:'<div class="neben">lädt …</div>'}<span>${na}</span></button>`;
 return`<div class="bp">${t(b.src,(b.ist?'Lösungsseite ':'Tafelbild ')+n,b.ist)}${b.loesung?t(b.lsrc,'Lösung '+n,true):''}</div>`}
function phaseZeile(p,i){const n=AKT.v.phasen.length;return`<tr data-i="${i}"><td><b class="uz">${h(p.beginn||'–')}</b><div style="white-space:nowrap"><input class="dau" type="number" min="0" max="300" step="1" value="${dauer(p)}" data-d="${i}" aria-label="Dauer in Minuten"><small>Min.</small></div><div class="pk"><button data-a="hoch" title="Nach oben" aria-label="Phase nach oben" ${i?'':'disabled'}>↑</button><button data-a="runter" title="Nach unten" aria-label="Phase nach unten" ${i<n-1?'':'disabled'}>↓</button><button data-a="weg" title="Phase löschen" aria-label="Phase löschen">✕</button></div></td>
 <td>${zelle(`phasen.${i}.titel`)}</td><td>${zelle(`phasen.${i}.punkte`)}<div class="hinz">${(p.hinweise||[]).length?'<small>Hinweis</small>':''}${zelle(`phasen.${i}.hinweise`)}</div></td><td>${zelle(`phasen.${i}.sozialform`)}</td><td>${zelle(`phasen.${i}.material`)}</td>
 <td>${(p.tafelbilder||[]).map(x=>bildPaar(x,i)).join('')}<button class="mini" data-a="bildwahl">${(p.tafelbilder||[]).length?'Tafelbilder ändern':'+ Tafelbild'}</button><div class="loes">${(p.loesungen||[]).length?'<small>Lösung</small>':''}${zelle(`phasen.${i}.loesungen`)}</div></td></tr>`}
function malStunde(){const{k,s,v}=AKT,y=$('main').scrollTop;document.documentElement.dataset.sprache=k.plan.sprache||'de';
 const kopf=`<div class="neben">${h(k.plan.kurs)} · ${langTag(s.datum)}${s.art==='klausur'?' · '+h(k.plan.pruefung||'Klausur'):''}</div>`;
 if(!v){const a=Object.entries(k.verlaeufe).sort((a,b)=>a[1].v.datum<b[1].v.datum?1:-1);
  $('main').innerHTML=`<div class="kopf"><div><h1>${T(s.thema||'Noch kein Thema')}</h1>${kopf}</div></div>${letztesMal(k,s)}<div class="karte"><h2>Für diese Stunde gibt es noch keinen Verlaufsplan</h2><div class="reihe"><button class="k voll" data-a="neu" data-w="drei">Einstieg – Erarbeitung – Sicherung</button><button class="k rand" data-a="neu" data-w="leer">Leer anfangen</button>${a.length?`<select class="k rand" data-c="uebernehmen" aria-label="Von anderer Stunde übernehmen"><option value="">Von anderer Stunde übernehmen …</option>${a.map(([n,e])=>`<option value="${h(n)}">${kurzTag(e.v.datum)} ${h(e.v.thema)}</option>`).join('')}</select>`:''}</div></div>`;return}
 $('main').innerHTML=`<div class="kopf"><div>${zelle('thema','titel')}<div style="height:4px"></div>${kopf}<div class="zeitwahl"><label>Von <input type="time" data-c="beginn" value="${h(v.beginn)}"></label><label>bis <input type="time" data-c="ende" value="${h(v.ende)}"></label><span id="rest">${restText(v)}</span></div></div><button class="k" data-a="zurueck" id="zurB" ${AKT.zur.length?'':'disabled'}>Rückgängig</button><button class="k voll" data-a="druckSeite">Drucken</button></div>
 ${letztesMal(k,s)}<div class="felder" style="margin-bottom:16px">${feld('Ziel der Stunde','ziel')}${feld('Anschluss an die letzte Stunde','vorher')}</div>
 <table class="plan"><colgroup><col style="width:108px"><col style="width:14%"><col><col style="width:12%"><col style="width:12%"><col style="width:25%"></colgroup><thead><tr><th>Zeit</th><th>Phase</th><th>Inhalt</th><th>Sozialform</th><th>Material</th><th>Tafelbild und Lösung</th></tr></thead><tbody>${v.phasen.map(phaseZeile).join('')}</tbody></table>
 <div class="reihe" style="margin:12px 0 20px"><button class="k" data-a="phase">+ Phase</button></div>
 ${rueckblick(k,s)}<div class="karte"><h2>Kopien</h2>${(v.kopien||[]).map((x,i)=>`<div class="kop"><input data-kop="${i}" data-f="datei" value="${h(x.datei)}" placeholder="Arbeitsblatt oder Datei" aria-label="Datei" title="${h(x.ordner||'')}"><input data-kop="${i}" data-f="anzahl" value="${h(x.anzahl||'')}" placeholder="Anzahl, z. B. Klassensatz" aria-label="Anzahl"><button data-a="kopweg" data-i="${i}" aria-label="Kopie entfernen">✕</button>${((zuStunde(k.kopien||[],s)||{}).erledigt||{})[x.datei]?'<span class="kok">✓ kopiert</span>':''}</div>`).join('')}<button class="mini" data-a="kopneu">+ Kopie</button></div>
 <div class="karte felder">${feld('Ich kann … (jede Zeile ein Satz)','ichKann')}${feld('Material allgemein','material')}${feld('Hausaufgabe','hausaufgabe')}${feld('Hinweise zur weiteren Planung','hinweise')}</div>
 <p class="neben">Jede Zeile wird ein eigener Punkt. Bitte keine Schülernamen eintragen.</p><button class="k rot" data-a="loeschen">Verlaufsplan löschen</button>`;
 $('main').scrollTop=y}
/* ---------- Ändern und Sichern ---------- */
function merke(){AKT.zur.push(JSON.stringify(AKT.v));if(AKT.zur.length>60)AKT.zur.shift();const b=$('zurB');if(b)b.disabled=false}
function geaendert(){AKT.offen=true;AKT.nr=(AKT.nr||0)+1;AKT.fehler='';nav();clearTimeout(AKT.uhr);const a=AKT;AKT.uhr=setTimeout(()=>sichern(a),700)}
/* Felder, die die iPad-App erwartet, immer richtig; alles Unbekannte bleibt stehen. */
function fertig(a){const v=structuredClone(a.v),l=x=>(Array.isArray(x)?x:[]).map(y=>String(y).trim()).filter(Boolean);v.stunde=v.stunde||a.s.id;v.datum=v.datum||a.s.datum;
 v.phasen.forEach((p,i)=>{p.titel=(p.titel||'').trim()||'Phase '+(i+1);for(const f of['punkte','loesungen','hinweise'])p[f]=l(p[f]);if(p.material){p.material=l(p.material);if(!p.material.length)delete p.material}p.tafelbilder=(p.tafelbilder||[]).filter(n=>Number.isInteger(n)&&n>0)});
 if(v.kopien)v.kopien=v.kopien.filter(x=>(x.datei||'').trim()).map(x=>{const y={...x};if(!y.anzahl)delete y.anzahl;if(!y.ordner)delete y.ordner;return y});return v}
const sortiert=x=>Array.isArray(x)?x.map(sortiert):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sortiert(x[k])])):x;
async function sichern(a,trotzdem){if(!a||!a.offen)return true;if(a.sichert){await a.sichert;return sichern(a,trotzdem)}clearTimeout(a.uhr);if(a.konflikt&&!trotzdem)return false;
 const nr=a.nr,v=fertig(a);let ok=false;
 a.sichert=(async()=>{try{const r=await ruf('schreib',a.k.ordner+'/verlauf/'+a.datei,JSON.stringify(sortiert(v),null,2),a.stand,!!trotzdem);
   if(r.konflikt){a.konflikt=true;return}a.konflikt=false;a.stand=r.stand;a.da=true;const k=klasse(a.k.ordner);if(k){k.verlaeufe[a.datei]={v,stand:r.stand};delete k.st['v/'+a.datei]}if(a.nr===nr)a.offen=false;ok=true}
  catch(e){a.fehler=String(e.message||e)}})();
 await a.sichert;a.sichert=null;nav();if(a.konflikt&&!trotzdem)return konflikt(a);if(!ok&&a===AKT)a.uhr=setTimeout(()=>sichern(a),15000);return ok&&a.offen?sichern(a):ok}
async function konflikt(a){const w=await frage('Inzwischen geändert','<p>Diese Stunde wurde auf einem anderen Gerät geändert. Welche Fassung soll gelten?</p><p class="neben">Nimmst du deine, geht die andere verloren.</p>',[['meine','Meine Fassung behalten','voll'],['andere','Andere Fassung laden','rand']]);
 if(w==='meine')return sichern(a,true);a.konflikt=false;if(w==='andere'){a.offen=false;AKT=null;await ladeAlles();zeigen();return true}a.konflikt=false;return false}
async function allesSichern(){zelleZu();return AKT?sichern(AKT):true}
function zurueck(){if(document.querySelector('.z textarea')||document.activeElement.matches('input,textarea'))return document.execCommand('undo');if(!AKT||!AKT.zur.length)return;AKT.v=JSON.parse(AKT.zur.pop());malStunde();geaendert()}
function aendern(f){zelleZu();merke();f(AKT.v);malStunde();geaendert()}
const dauern=v=>v.phasen.map(dauer);
function mitZeiten(f){aendern(v=>{const ohne=v.phasen.map(dauer);v.phasen.forEach((p,i)=>p._d=ohne[i]);f(v);const d=v.phasen.map(p=>{const x=p._d;delete p._d;return x});zeitenRechnen(v,d)})}
function neuerPlan(w,quelle){const{k,s}=AKT,z=zeiten(PLAN,k,s),b=z?z.beginn:'08:00',e=z?z.ende:uhr(480+(s.doppel?90:45));const ganz=Math.max(15,minuten(e)-minuten(b)),r=Math.max(5,Math.floor(ganz/25)*5);
 const ph=(titel,sozialform)=>({titel,sozialform,beginn:'',ende:'',punkte:[],loesungen:[],hinweise:[],tafelbilder:[]});
 let v={stunde:s.id,datum:s.datum,thema:s.thema||'',beginn:b,ende:e,ziel:'',ichKann:[],material:'',vorher:'',kopien:[],hausaufgabe:'',hinweise:[],phasen:[]},d=[];
 if(quelle){const q=structuredClone(quelle);d=q.phasen.map(dauer);v=Object.assign(q,{stunde:s.id,datum:s.datum,thema:s.thema||q.thema,beginn:b,ende:e})}
 else if(w==='drei'){v.phasen=[ph('Einstieg','Plenum'),ph('Erarbeitung','Einzelarbeit'),ph('Sicherung','Plenum')];d=[r,ganz-2*r,r]}else{v.phasen=[ph('','')];d=[Math.min(10,ganz)]}
 zeitenRechnen(v,d);AKT.v=v;malStunde();geaendert();bilderLaden()}

/* ---------- Zelle bearbeiten ---------- */
let OFFEN=null;
function zelleAuf(z){if(OFFEN&&OFFEN.z===z)return;zelleZu();const pf=z.dataset.z,w=wert(pf),l=istListe(pf),t=document.createElement('textarea');
 t.value=l?(w||[]).join('\n'):w||'';t.rows=1;t.spellcheck=true;t.lang=AKT.k.plan.sprache||'de';z.innerHTML='';z.append(t);OFFEN={z,t,pf,l,alt:t.value};const gr=()=>{t.style.height='auto';t.style.height=t.scrollHeight+4+'px'};gr();t.addEventListener('input',()=>{gr();AKT.tippt=true});t.focus({preventScroll:true});t.setSelectionRange(t.value.length,t.value.length);leiste(z)}
function zelleZu(verwerfen){if(!OFFEN)return;const{z,t,pf,l,alt}=OFFEN;OFFEN=null;leisteWeg();if(!verwerfen&&t.value!==alt){merke();setze(pf,l?t.value.split('\n').map(x=>x.trim()).filter(Boolean):t.value.trim());geaendert()}
 if(z.isConnected){z.innerHTML=zelleInnen(pf);const p=/^phasen\.(\d+)\.(loesungen|hinweise)$/.exec(pf);if(p){const d=z.parentNode,hat=(wert(pf)||[]).length,s=d.querySelector('small');if(hat&&!s)d.insertAdjacentHTML('afterbegin',`<small>${p[2]==='loesungen'?'Lösung':'Hinweis'}</small>`);if(!hat&&s)s.remove()}}}
function leiste(z){const l=$('leiste'),r=z.getBoundingClientRect();l.innerHTML='<button data-a="formel">Formel</button><button data-a="fett">Fett</button><button data-a="zeichen">æ é ∑</button>';l.hidden=false;l.style.left=Math.min(r.left,innerWidth-l.offsetWidth-12)+'px';l.style.top=(r.top>54?r.top-42:r.bottom+6)+'px'}
function leisteWeg(){$('leiste').hidden=true}
function einfuegen(s,o=OFFEN){if(!o)return;const t=o.t;t.focus({preventScroll:true});t.setRangeText(s,t.selectionStart,t.selectionEnd,'end');t.dispatchEvent(new Event('input'))}

/* ---------- Fenster ---------- */
function frage(titel,html,kn,bereit){return new Promise(ja=>{const d=$('dlg');d.innerHTML=`<h2>${titel}</h2>${html}<div class="unten">${kn.map(([w,t,c])=>`<button class="k ${c||'rand'}" data-w="${w}">${t}</button>`).join('')}</div>`;
 const aus=w=>{d.onclick=d.oncancel=null;const r=d._wert?d._wert(w):w;d._wert=null;d.close();ja(r)};d.oncancel=e=>{e.preventDefault();aus('')};d.onclick=e=>{const b=e.target.closest('[data-w]');if(b)aus(b.dataset.w)};d.showModal();if(bereit)bereit(d)})}
const F_MATHE=[['Bruch','\\frac{□}{□}'],['√','\\sqrt{□}'],['ⁿ√','\\sqrt[□]{□}'],['x²','^{□}'],['xₙ','_{□}'],['Periode','\\overline{□}'],['·','\\cdot '],[':',':'],['±','\\pm '],['≠','\\neq '],['≈','\\approx '],['≤','\\le '],['≥','\\ge '],['π','\\pi '],['( )','\\left( □ \\right)'],['∫','\\int_{□}^{□} □ \\, dx'],['Σ','\\sum_{□}^{□} □'],['lim','\\lim_{x \\to □} □'],['⇒','\\Rightarrow '],['⇔','\\Leftrightarrow '],['ℝ','\\mathbb{R}'],['∈','\\in '],['∞','\\infty '],['Vektor','\\begin{pmatrix} □ \\\\ □ \\\\ □ \\end{pmatrix}'],['v⃗','\\vec{□}']];
const F_PHYSIK=[['Bruch','\\frac{□}{□}'],['x²','^{□}'],['xₙ','_{□}'],['v⃗','\\vec{□}'],['Δ','\\Delta '],['·','\\cdot '],['·10ⁿ','\\cdot 10^{□}'],['°','^\\circ '],['Einheit','\\,\\text{□}'],['m/s','\\,\\frac{\\text{m}}{\\text{s}}'],['m/s²','\\,\\frac{\\text{m}}{\\text{s}^2}'],['α','\\alpha '],['β','\\beta '],['λ','\\lambda '],['ρ','\\rho '],['ω','\\omega '],['Ω','\\,\\Omega '],['μ','\\mu '],['η','\\eta '],['√','\\sqrt{□}'],['≈','\\approx '],['⇒','\\Rightarrow ']];
const ZEICHEN=['æ','ø','å','Æ','Ø','Å','é','è','ê','ë','à','â','ç','î','ï','ô','û','ù','œ','É','À','Ç','ñ','á','í','ó','ú','¿','¡','ß','→','⇒','✓','★','–','…','„','“','«','»','½','°','€','×'];
async function formelFenster(){const o=OFFEN;if(!o)return;const t=o.t,a=t.selectionStart,b=t.selectionEnd;let alt=t.value.slice(a,b),von=a,bis=b;
 if(a===b)for(const m of t.value.matchAll(/\$([^$\n]+)\$/g))if(a>=m.index&&a<=m.index+m[0].length){von=m.index;bis=von+m[0].length;alt=m[0]}alt=alt.replace(/^\$|\$$/g,'');
 let art=/Chemie/i.test(AKT.k.plan.fach||'')&&!alt?'chemie':/Physik/i.test(AKT.k.plan.fach||'')?'physik':'mathe';HALT=true;
 const r=await frage('Formel einfügen',`<div class="reihe" id="fart"><button class="k rand" data-f="mathe">Mathe</button><button class="k rand" data-f="physik">Physik</button><button class="k rand" data-f="chemie">Chemie</button></div><div class="formel" id="fv"></div><input class="fein" id="fe" autocomplete="off" spellcheck="false" aria-label="Formel"><p class="neben" id="fh" style="margin:8px 0 10px"></p><div class="reihe" id="ft"></div>`,[['ein','Einfügen','voll'],['','Abbrechen']],d=>{
  const e=$('fe'),tx=()=>art==='chemie'?chemie(e.value):FT.teile(e.value).map(x=>x.x).join('');
  const zeig=()=>{const x=tx().replace(/□/g,'\\square ');$('fv').innerHTML=x.trim()?tex(x)||'<span class="neben" style="font-size:16px">Hier fehlt noch etwas, zum Beispiel eine Klammer.</span>':'<span class="neben" style="font-size:16px">Vorschau</span>'};
  const um=()=>{d.querySelectorAll('[data-f]').forEach(x=>x.className='k '+(x.dataset.f===art?'voll':'rand'));$('fh').textContent=art==='chemie'?'Einfach tippen: H2SO4 + 2 NaOH -> Na2SO4 + 2 H2O. Ladungen mit ^: Fe^3+. Gleichgewicht: <=>':'Einfach tippen: 3/8, x^2, √2. Oder die Tasten benutzen. Mit der Tabulator-Taste springst du zum nächsten Kästchen.';$('ft').innerHTML=art==='chemie'?['->','<=>','^','(aq)','(s)','(l)','(g)'].map(x=>`<button class="taste" data-t="${h(x)}">${h(x)}</button>`).join(''):(art==='physik'?F_PHYSIK:F_MATHE).map(x=>`<button class="taste" data-t="${h(x[1])}">${h(x[0])}</button>`).join('');zeig()};
  const sprung=()=>{const i=e.value.indexOf('□',e.selectionEnd),j=i<0?e.value.indexOf('□'):i;if(j<0)return false;e.setSelectionRange(j,j+1);return true};
  e.value=alt;um();e.focus();e.oninput=zeig;e.onkeydown=x=>{if(x.key==='Tab'&&sprung())x.preventDefault();if(x.key==='Enter'){x.preventDefault();d.querySelector('[data-w=ein]').click()}};
  $('fart').onclick=x=>{const q=x.target.closest('[data-f]');if(q){art=q.dataset.f;um();e.focus()}};
  $('ft').onclick=x=>{const q=x.target.closest('[data-t]');if(!q)return;const s=e.selectionStart;e.setRangeText(q.dataset.t,s,e.selectionEnd,'end');e.focus();const i=e.value.indexOf('□',s);if(i>=0&&i<s+q.dataset.t.length)e.setSelectionRange(i,i+1);zeig()};
  d._wert=w=>w==='ein'?tx().replace(/□/g,'').trim():''});
 HALT=false;if(OFFEN!==o)return;t.focus();if(r){t.setRangeText('$'+r+'$',von,bis,'end');t.dispatchEvent(new Event('input'))}}
let HALT=false;
async function zeichenFenster(){const o=OFFEN,a=o.t.selectionStart,b=o.t.selectionEnd;HALT=true;const r=await frage('Sonderzeichen',`<div class="reihe">${ZEICHEN.map(x=>`<button class="taste" data-w="${x}">${x}</button>`).join('')}</div>`,[['','Abbrechen']]);HALT=false;if(OFFEN!==o)return;o.t.focus();o.t.setSelectionRange(a,b);if(r)einfuegen(r,o)}

/* ---------- Tafelbilder ---------- */
const adr=bildAdr;
async function fertigeBilder(k,datum,thema){const t=k.titel||(k.titel={}),ti=async n=>{if(t[n]==null){const j=await json(k.ordner+'/'+k.wo.get(n)+n.replace(/\.[^.]+$/,'')+'.json').catch(()=>null);t[n]=j&&j.j&&j.j.titel||''}return t[n]};
 const tag=k.fertig.filter(n=>n.startsWith(datum)),g=[];for(const n of tag)if(await ti(n)===thema)g.push(n);return g.length?g:tag}
/* Bilder einer Stunde mit Adressen; `mal` = beschriebene Seite, die erst gezeichnet werden muss. */
async function bilderHolen(a){const{k}=a;await bilderDa(k);const thema=a.v.thema||a.s.thema,se=heftSeiten(k,a.s.datum,thema),l=tafelbilder(k,se,await fertigeBilder(k,a.s.datum,thema),k.fertig);
 k.bildC=k.bildC||{};for(const b of l){if(b.loesung)b.lsrc=adr(k,k.wo.get(b.loesung)+b.loesung);const p=b.seite!=null&&k.seiten[b.seite];if(!p){b.src=adr(k,k.wo.get(b.datei)+b.datei);continue}
  const id=/^bild:(.+)$/.exec(p.img||'');if(k.bildC[b.seite])b.src=k.bildC[b.seite];else{if(id)b.src=adr(k,'bilder/'+id[1]+'.jpg');b.hand=(p.strokes||[]).length>0;b.mal=b.hand||!id}}
 return l}
async function planBilder(a){const l=await bilderHolen(a),m=l.filter(b=>b.mal);if(m.length)await zeichne(a.k,m).catch(()=>{});return l}
async function bilderLaden(){const a=AKT;if(!a||!a.v)return;const{k}=a,l=await bilderHolen(a);
 if(AKT!==a)return;a.bilder=l;bilderZeigen();const m=l.filter(b=>b.mal);if(m.length)await zeichne(k,m).catch(()=>{});if(AKT===a){a.bilder=l;bilderZeigen()}}
function bilderZeigen(){document.querySelectorAll('.plan tbody tr').forEach(r=>{const i=+r.dataset.i,p=AKT.v.phasen[i],td=r.lastElementChild;if(!p)return;td.querySelectorAll(':scope>.bp,:scope>.neben').forEach(x=>x.remove());td.insertAdjacentHTML('afterbegin',(p.tafelbilder||[]).map(x=>bildPaar(x,i)).join(''))})}
/* Beschriebene Seiten zeichnet die Tafel selbst, in einem unsichtbaren Rahmen, der nie speichert (wie pdf.js der Web-App). */
let MAL=null,MALT=Promise.resolve();window.malen=()=>MAL;
function zeichne(k,l){return MALT=MALT.catch(()=>{}).then(async()=>{const urls=[],pages=l.map(b=>k.seiten[b.seite]),d={pages:structuredClone(pages),cur:0,S:k.S||{},bilder:{},bilderAusDateien:true},ids=new Set(JSON.stringify(pages).match(/"(?:bild:)?[a-z0-9]{8,40}"/g)||[]);
  for(const x of ids){const id=x.slice(1,-1).replace('bild:','');if(!new RegExp(`"bild:${id}"|"id":"${id}"`).test(JSON.stringify(pages)))continue;try{const r=await fetch(adr(k,'bilder/'+id+'.jpg'));const u=URL.createObjectURL(await r.blob());urls.push(u);d.bilder[id]=u}catch(_){}}
  const start=JSON.stringify(d),r=document.createElement('iframe');r.id='malen';r.tabIndex=-1;r.setAttribute('aria-hidden','true');
  try{await new Promise((ja,nein)=>{const u=setTimeout(()=>nein(new Error('Tafel')),15000);MAL={start:()=>start,nurStift:()=>true,speichere(){},bild(){},zurueck(){},neueStunde(){},bereit(){clearTimeout(u);ja()}};r.src='../tafel.html';document.body.append(r)});
   for(const[i,b]of l.entries()){const s=(await r.contentWindow.__tafel.seitenBilder([i],1400,.85,true,true))[0];if(s){b.src=k.bildC[b.seite]=s;b.mal=false}}}
  finally{MAL=null;r.remove();urls.forEach(u=>URL.revokeObjectURL(u))}})}
function lupe(b){const i=b.querySelector('img');if(!i)return;const l=$('lupe'),r=b.getBoundingClientRect(),w=Math.min(880,innerWidth*.64,(innerHeight-90)*1.62);l.style.width=w+'px';l.innerHTML=`<b>${h(b.dataset.t)}</b><img alt="" src="${h(i.src)}">`;l.hidden=false;const hoch=w*.6155+50;l.style.left=Math.max(12,Math.min(r.right-w,innerWidth-w-12))+'px';l.style.top=Math.max(12,Math.min(r.top-hoch/3,innerHeight-hoch-12))+'px'}
function lupeWeg(){if($('lupe').hidden)return false;$('lupe').hidden=true;$('lupe').innerHTML='';return true}
async function bildWahl(i){const p=AKT.v.phasen[i],l=AKT.bilder;if(!l.length)return frage('Noch keine Tafelbilder','<p>Zu dieser Stunde gibt es noch keine Tafelseiten. Lege sie an der Tafel an, dann erscheinen sie hier.</p>',[['','OK','voll']]);
 const r=await frage('Welche Tafelbilder gehören zu dieser Phase?',`<div class="wahl">${l.map(b=>`<label><input type="checkbox" value="${b.n}" ${(p.tafelbilder||[]).includes(b.n)?'checked':''}> ${b.ist?'Lösungsseite':'Tafelbild'} ${b.n}<img src="${h(b.src||'')}" alt=""></label>`).join('')}</div>`,[['ok','Übernehmen','voll'],['','Abbrechen']],d=>d._wert=w=>w==='ok'?[...d.querySelectorAll(':checked')].map(x=>+x.value):null);
 if(r)aendern(v=>v.phasen[i].tafelbilder=r)}

/* ---------- Drucken ---------- */
const druckWahl=o=>`${DRUCK_WAHL.map(([w,t])=>`<label class="haken"><input type="checkbox" data-o="${w}" ${o[w]?'checked':''}>${t}</label>`).join('')}<h2 style="margin-top:14px">Aufbau</h2><div class="reihe">${[['liste','Untereinander'],['tabelle','Tabelle']].map(([w,t])=>`<button class="k ${o.art===w?'voll':'rand'}" data-a="art" data-art="${w}">${t}</button>`).join('')}</div><h2 style="margin-top:14px">Schrift</h2><div class="reihe">${[['k','Klein'],['n','Normal'],['g','Groß']].map(([w,t])=>`<button class="k ${o.groesse===w?'voll':'rand'}" data-a="groesse" data-g="${w}">${t}</button>`).join('')}</div>`;
async function druckSeite(){if(!AKT||!AKT.v)return hinweis('Öffne zuerst eine Stunde mit Verlaufsplan.');if(!await allesSichern())return;const o=druckO(),a=AKT;
 $('main').innerHTML=`<div class="kopf" id="druckSeite"><div><h1>Verlaufsplan drucken</h1><span class="neben">${T(a.v.thema)} · ${h(a.k.plan.kurs)}</span></div><button class="k" data-a="druckZu">‹ Zur Stunde</button><button class="k voll" data-a="drucken">Drucken</button></div>
 <div class="zwei"><div class="vor" id="vor"><span class="neben">Vorschau wird erstellt …</span></div><div class="karte"><h2>Was soll drauf?</h2>${druckWahl(o)}<p class="neben" style="margin-top:10px">Ein PDF bekommst du über „Drucken“: Wähle dort „Als PDF sichern“.</p></div></div>`;$('main').scrollTop=0;await vorschau()}
async function druckBereit(a=AKT){const o=druckO();$('druck').style.setProperty('--g',{k:'11.2px',n:'12.6px',g:'14.6px'}[o.groesse]);$('druck').style.setProperty('--f',farbe(a.k));$('druck').className=o.quer?'quer':'';$('druck').lang=a.k.plan.sprache||'de';$('druck').innerHTML=druckHtml(a.k,fertig(a),a.bilder,o);await Promise.all([...$('druck').querySelectorAll('img')].map(i=>i.decode().then(()=>druckZuschnitt(i)).catch(()=>{})));if(o.art==='liste')await druckSpalten(o.quer);return o}
let VN=0;
async function vorschau(){if(ORT.s==='wochendruck')return wochenVorschau();const n=++VN,o=await druckBereit();try{const l=await ruf('vorschau',o.quer,'',o.beid);if(n!==VN||!$('vor'))return;$('vor').className='vor '+(o.quer?'quer':'');$('vor').innerHTML=VORSCHAU(l)}catch(e){if($('vor'))$('vor').textContent=String(e.message||e)}}
const druckName=()=>('Verlaufsplan '+AKT.v.datum+' '+AKT.k.plan.kurs+' '+AKT.v.thema).replace(/[/:\\?*"<>|]/g,' ').replace(/\s+/g,' ').trim().slice(0,110);

/* ---------- Bedienung ---------- */
const AK={woche:()=>zu({s:'woche'}),klasse:b=>zu({s:'klasse',k:b.dataset.k}),stunde:b=>zu({s:'stunde',k:b.dataset.k,id:b.dataset.id}),
 wo:b=>{const n=+b.dataset.n;WO=n?plusTage(WO,n):null;zeigen()},neu:b=>neuerPlan(b.dataset.w),zurueck,druckSeite,druckZu:()=>zeigen(),bildwahl:b=>{zelleZu();return bildWahl(+b.closest('tr').dataset.i)},lupe,
 formel:formelFenster,zeichen:zeichenFenster,fett:()=>{const t=OFFEN&&OFFEN.t;if(!t)return;const a=t.selectionStart,s=t.value.slice(a,t.selectionEnd);t.setRangeText('**'+s+'**',a,t.selectionEnd,'end');t.focus();if(!s)t.setSelectionRange(a+2,a+2);t.dispatchEvent(new Event('input'))},
 phase:()=>mitZeiten(v=>{const r=frei(v);v.phasen.push({titel:'',sozialform:'',beginn:'',ende:'',punkte:[],loesungen:[],hinweise:[],tafelbilder:[],_d:r>0?Math.min(10,r):10})}),
 hoch:b=>tausch(+b.closest('tr').dataset.i,-1),runter:b=>tausch(+b.closest('tr').dataset.i,1),weg:b=>{const i=+b.closest('tr').dataset.i;mitZeiten(v=>v.phasen.splice(i,1));hinweis('Phase gelöscht. Mit „Rückgängig“ holst du sie zurück.')},
 kopneu:()=>{aendern(v=>(v.kopien=v.kopien||[]).push({datei:''}));const l=document.querySelectorAll('[data-f=datei]');l[l.length-1].focus()},kopweg:b=>aendern(v=>v.kopien.splice(+b.dataset.i,1)),
 loeschen:async()=>{zelleZu();const w=await frage('Verlaufsplan löschen?','<p>Die geplante Stunde und die Tafelbilder bleiben. Das lässt sich nicht rückgängig machen.</p>',[['','Abbrechen'],['ja','Löschen','rot rand']]);if(w!=='ja')return;const a=AKT;if(a.offen&&!await sichern(a))return;if(a.da){const r=await ruf('schreib',a.k.ordner+'/verlauf/'+a.datei,null,a.stand,false);if(r.konflikt&&!r.weg){hinweis('Der Plan wurde inzwischen geändert. Bitte noch einmal ansehen.');AKT=null;await ladeAlles();return zeigen()}}delete klasse(a.k.ordner).verlaeufe[a.datei];AKT=null;zeigen()},
 art:b=>{druckMerken({art:b.dataset.art});document.querySelectorAll('[data-art]').forEach(x=>x.className='k '+(x===b?'voll':'rand'));vorschau()},
 groesse:b=>{druckMerken({groesse:b.dataset.g});document.querySelectorAll('[data-g]').forEach(x=>x.className='k '+(x===b?'voll':'rand'));vorschau()},
 drucken:async()=>{const o=await druckBereit();await ruf('drucken',o.quer,druckName(),o.beid)},pdf:async()=>{const o=await druckBereit();if(await ruf('pdf',o.quer,druckName(),o.beid))hinweis('Das PDF ist gesichert.')}};
const druckMerken=o=>localStorage.setItem('druck',JSON.stringify(Object.assign(druckO(),o)));
function tausch(i,n){mitZeiten(v=>{const[p]=v.phasen.splice(i,1);v.phasen.splice(i+n,0,p)})}
document.addEventListener('click',e=>{const offen=lupeWeg(),b=e.target.closest('[data-a]');if(offen&&!(b&&b.dataset.a==='lupe'))return;if(b&&AK[b.dataset.a]&&!$('dlg').contains(b))Promise.resolve(AK[b.dataset.a](b)).catch(meldung)});
document.addEventListener('mousedown',e=>{if(e.target.closest('#leiste'))e.preventDefault()});
document.addEventListener('focusin',e=>{const z=e.target.closest&&e.target.closest('.z');if(z&&e.target===z)zelleAuf(z)});
document.addEventListener('focusout',e=>{if(!HALT&&OFFEN&&e.target===OFFEN.t&&document.hasFocus())zelleZu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dlg').open){if(lupeWeg())return;if(OFFEN){const z=OFFEN.z;zelleZu(true);z.blur()}}
 if(e.key==='Tab'&&OFFEN&&e.target===OFFEN.t){const l=[...document.querySelectorAll('#main .z,#main .dau')],i=l.indexOf(OFFEN.z)+(e.shiftKey?-1:1);e.preventDefault();zelleZu();if(l[i])l[i].focus()}
 if(e.key==='Enter'&&OFFEN&&e.target===OFFEN.t&&!OFFEN.l&&!e.shiftKey&&/titel|sozialform|thema/.test(OFFEN.pf)){e.preventDefault();const z=OFFEN.z;zelleZu();z.blur()}});
$('main').addEventListener('scroll',()=>{if(OFFEN)leiste(OFFEN.z);lupeWeg()});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.o){druckMerken({[d.o]:t.checked});return vorschau()}if(!AKT)return;
 if(d.d!=null){merke();const v=AKT.v,l=dauern(v);l[+d.d]=Math.max(0,Math.min(300,Math.round(+t.value||0)));zeitenRechnen(v,l);zeitenZeigen();geaendert()}
 else if(d.c==='beginn'||d.c==='ende'){if(!t.value)return;merke();const l=dauern(AKT.v);AKT.v[d.c]=t.value;if(d.c==='beginn')zeitenRechnen(AKT.v,l);zeitenZeigen();geaendert()}
 else if(d.c==='uebernehmen'&&t.value)neuerPlan('',AKT.k.verlaeufe[t.value].v)
 else if(d.kop!=null){merke();AKT.v.kopien[+d.kop][d.f]=t.value.trim();geaendert()}});
function zeitenZeigen(){document.querySelectorAll('.plan tbody tr').forEach((r,i)=>r.querySelector('.uz').textContent=AKT.v.phasen[i].beginn||'–');$('rest').innerHTML=restText(AKT.v)}

(async()=>{$('main').innerHTML='<p class="neben">Deine Stunden werden geladen …</p>';try{await MathJax.startup.promise;if(!(await ruf('start')).da)throw 0;await ladeAlles()}catch(e){if(e)console.error(e);
  $('main').innerHTML='<div class="karte"><h2>Der Verlaufsplan lässt sich nicht öffnen</h2><p>Bitte geh zurück und versuche es noch einmal.</p><button class="k voll" data-a="woche">‹ Zurück</button></div>';return}
 if(!K.length){nav();$('main').innerHTML='<div class="karte"><h2>Noch keine Klassen</h2><p>Lege zuerst eine Klasse an.</p><button class="k voll" data-a="woche">‹ Zurück</button></div>';return}zeigen()})();
