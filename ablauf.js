/* Verlauf der Stunde neben oder unter der Tafel, wie in der iPad-App (TafelMitVerlauf.swift, Verlauf.swift, Protokoll.swift).
   Anders als dort lässt er sich ganz ausblenden (Wunsch 02.01.2027): EINST.ablauf.form = auf | streifen | aus. Die Tafel wird nur kleiner, nie verdeckt und nie neu geladen. */
window.MathJax=window.MathJax||{svg:{fontCache:'none'},startup:{typeset:false},options:{enableMenu:false,enableAssistiveMml:false}};
/* Text mit Formeln; MathJax kommt erst, wenn wirklich eine Formel da ist */
let MJ=null;
function TX(s){s=String(s==null?'':s);if(!FT.teile(s).some(x=>x.f))return T(s);if(!MJ){MJ=new Promise((ja,nein)=>{const e=document.createElement('script');e.src='mathjax-tex-svg-full.js';e.onload=()=>window.MathJax.startup.promise.then(ja,nein);e.onerror=()=>{MJ=null;nein(new Error('Formeln'))};document.head.append(e)});MJ.then(()=>{TEXC.clear();ablaufMalen()}).catch(()=>{})}return T(s)}

const AB={seite:0,anzahl:1,v:null,s:null,datei:'',blatt:-1,lauf:0,bilder:new Map(),mass:null};
const LAUF=new Map(),laufName=()=>AB.v.datum+'_'+(AB.s.id||'')+'_'+TAFEL.id;
const abE=()=>Object.assign({form:'auf',lage:'unten',breite:360,anteil:.36},EINST.ablauf);
function abMerken(o){EINST.ablauf=Object.assign(abE(),o);DB.setze('werte',EINST,'einst').catch(fehler)}
const jetztMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const stundeAn=(id,seite)=>stunden(id).filter(s=>s.seite<=seite).pop()||null;
/* Welcher Verlauf passt: der gerade laufende, sonst der zur gezeigten Seite, sonst der heutige */
function ablaufFuer(id,seite){const heute=iso(new Date()),H=verlaeufe(id).filter(e=>e.v.datum===heute).sort((a,b)=>(a.v.beginn||'')<(b.v.beginn||'')?-1:1),j=jetztMin(),z=t=>minutenVon(t);
 const im=H.find(e=>z(e.v.beginn)!=null&&z(e.v.ende)!=null&&j>=z(e.v.beginn)-10&&j<=z(e.v.ende)+10);if(im)return im;
 const st=stundeAn(id,seite);if(st&&st.datum){const l=verlaeufe(id).filter(e=>e.v.datum===st.datum);if(l.length)return l.find(e=>e.v.thema===st.titel)||l[0]}
 return H.find(e=>(z(e.v.ende)??1440)>=j)||H[H.length-1]||null}
/* n-tes Tafelbild des Verlaufs = n-te Seite der passenden Stunden */
function ablaufSeiten(id,v){const l=stunden(id).filter(s=>s.datum===v.datum),g=l.filter(s=>s.titel===v.thema);return(g.length?g:l).flatMap(s=>Array.from({length:s.seiten},(_,i)=>s.seite+i))}
function phaseAnTafel(){const nr=ablaufSeiten(TAFEL.id,AB.v).indexOf(AB.seite)+1;if(!nr)return-1;const P=AB.v.phasen,hier=i=>(P[i].tafelbilder||[]).includes(nr),erste=P.findIndex(p=>(p.tafelbilder||[]).length);/* Phasen vor dem ersten Tafelbild gehören zu diesem Bild */return P.map((p,i)=>i).filter(i=>hier(i)||i<erste&&Math.min(...P[erste].tafelbilder)===nr).sort((a,b)=>Math.abs(a-AB.lauf)-Math.abs(b-AB.lauf))[0]??-1}
/* Ruft die Tafel nach jeder Änderung: welche Seite steht da? */
function ablaufStand(seite,anzahl){if(!TAFEL)return;const um=seite!==AB.seite||AB.id!==TAFEL.id;if(!um&&anzahl===AB.anzahl&&AB.da)return;AB.seite=seite;AB.anzahl=anzahl;AB.id=TAFEL.id;AB.da=true;/* eine neue Stunde steht erst nach dem Sichern in der Liste */clearTimeout(AB.uhr);AB.uhr=setTimeout(()=>{if(TAFEL){ablaufNeu(um)}},um?60:700);if(anzahl!==AB.alt){AB.alt=anzahl;setTimeout(()=>{if(TAFEL)ablaufNeu(false)},900)}}
function ablaufNeu(folgen){const e=ablaufFuer(TAFEL.id,AB.seite),neu=!e||e.datei!==AB.datei||!AB.v;AB.v=e&&e.v;AB.datei=e?e.datei:'';if(!e){AB.s=null;return ablaufMalen()}AB.s=stundeZu(TAFEL.id,e.v);
 if(neu){AB.lauf=Math.min(LAUF.get(laufName())||0,Math.max(0,AB.v.phasen.length-1));AB.blatt=LAUF.has(laufName())?AB.lauf:-1;folgen=true}if(AB.blatt>AB.v.phasen.length)AB.blatt=AB.v.phasen.length;
 /* Stunde gerade geöffnet und ihr erstes Tafelbild steht da: auch der Verlauf beginnt mit der ersten Phase */
 if(!TAFEL.begonnen&&(TAFEL.seite==null||TAFEL.seite===AB.seite)){TAFEL.begonnen=true;if(!TAFEL.weiter&&AB.v.phasen.length&&ablaufSeiten(TAFEL.id,AB.v)[0]===AB.seite){laufen(0);AB.blatt=0;return ablaufMalen()}}
 if(folgen){const p=phaseAnTafel();if(p>=0){laufen(p);AB.blatt=p}}ablaufMalen()}
function laufen(p){AB.lauf=p;LAUF.set(laufName(),p)}
function ablaufWeg(){clearTimeout(AB.uhr);AB.v=null;AB.da=false;AB.datei='';AB.bilder.clear();ablaufMalen()}
/* Knopf „Verlauf“ oben rechts an der Tafel, immer an derselben Stelle: einblenden und ausblenden */
async function ablaufKnopf(){const id=TAFEL.id;if(!AB.v){const st=stundeAn(id,AB.seite),datum=st&&st.datum||iso(new Date()),s=planAm(id,datum)[0];
  const r=await frage('Noch kein Verlaufsplan',`<p>Für die Stunde am ${kurzDatum(datum)} gibt es noch keinen Verlaufsplan. Möchtest du einen anlegen? Die Tafel wird dafür kurz geschlossen und gesichert.</p>`,[{t:'Abbrechen',w:0},{t:'Anlegen',w:1,art:'voll'}]);if(!r||!r.wahl||!TAFEL)return;
  const x=s||await planStundeFuer(id,datum,st&&st.titel),seite=AB.seite;return tafelZu({art:'verlauf',id,sid:x.id,zur:{tafel:id,seite}})}
 abMerken({form:abE().form==='aus'?'auf':'aus'});ablaufMalen()}

/* ---------- Platz ----------
   Von selbst füllt der Verlauf unten allen Platz, den das Tafelbild übrig lässt. Wer am Griff zieht (frei), bestimmt die Höhe
   selbst, auch kleiner; das Tafelbild rutscht dann in die Mitte (02.01.2027). App: VerlaufAnsicht.aufteilung. */
function ablaufPlatz(){const e=abE(),w=document.documentElement.style,an=TAFEL&&AB.v&&e.form!=='aus',B=fensterB()-(menueBreit()?264:64),H=document.documentElement.clientHeight,hoch=H>fensterB(),unten=e.lage==='unten'||hoch||B-e.breite<600;let u=0,s=0;
 if(an&&e.form==='streifen')u=52;else if(an&&unten)u=Math.round(e.frei?Math.min(H-240,Math.max(130,H*Math.min(.7,e.anteil))):Math.min(H-240,Math.max(H*Math.min(.7,Math.max(.2,e.anteil)),H-((hoch?112:62)+B/1.6253))));else if(an)s=Math.round(Math.min(560,Math.max(300,e.breite)));
 w.setProperty('--au',u+'px');w.setProperty('--as',s+'px');w.setProperty('--al',(s&&e.lage==='links'?s:0)+'px');return{an,unten:unten||e.form==='streifen',lage:unten||e.form==='streifen'?'unten':e.lage,B,H,u,s}}
addEventListener('resize',()=>{if(TAFEL&&AB.v)ablaufMalen()});setInterval(()=>{if(TAFEL&&AB.v&&!AB.zieht)ablaufMalen()},30000);

/* ---------- Zeichnen ---------- */
const abProt=()=>(protokollVon(TAFEL.id,AB.s)||{}).p;
function zeitText(){const v=AB.v;if(v.datum!==iso(new Date()))return'';const j=jetztMin(),p=v.phasen[AB.lauf],b=minutenVon(v.beginn),e=minutenVon(v.ende);if(b==null||e==null||j<b-10||j>e+10)return'';if(j<b)return`beginnt in ${b-j} Min.`;if(j>=e)return'Zeit ist um';const pe=p&&minutenVon(p.ende),pb=p&&minutenVon(p.beginn);
 if(pe!=null&&AB.lauf<v.phasen.length-1){if(pb!=null&&j<pb-1)return`${pb-j} Min. voraus`;return j>pe?`${j-pe} Min. über der Zeit`:`noch ${pe-j} Min.`}return`noch ${e-j} Min. bis Stundenende`}
const abZ=(t,a,z,name,kl='')=>`<button class="abk ${kl}" data-b="${t}" ${a} aria-label="${name}" title="${name}">${z}</button>`;
function ablaufMalen(){const a=$('ablauf'),P=ablaufPlatz();try{$('tafel').contentWindow.verlaufDa(!!P.an)}catch(_){}a.hidden=!P.an;if(!P.an){a.innerHTML='';return}const v=AB.v,e=abE(),n=v.phasen.length,zeit=zeitText();
 a.className=(e.form==='streifen'?'streifen':'auf')+' '+P.lage;
 if(e.form==='streifen'){const p=v.phasen[AB.lauf];a.innerHTML=`<button class="abT" data-b="auf">${Z24(ZEICHEN.liste)}<span>${p?`<b>${TX(p.titel)}</b> ${h([p.beginn&&p.ende?p.beginn+' – '+p.ende:p.beginn,p.sozialform].filter(Boolean).join(' · '))}${(p.hinweise||[])[0]?` · <i>${TX(p.hinweise[0])}</i>`:''}`:`<b>${TX(v.thema)}</b>`}</span></button><em>${h(zeit)}</em><small>${n?AB.lauf+1+'/'+n:''}</small>${abZ('weiter',AB.lauf<n-1?'':'disabled','Weiter ›','Nächste Phase','text')}${abZ('aus','','✕','Verlauf ganz ausblenden')}`;return}
 const sc=a.querySelector('.abI'),alt=sc&&sc.dataset.n===AB.datei+AB.blatt?sc.scrollTop:0,sp=a.querySelector('.abS'),links=sp?sp.scrollLeft:0,jung=(i,t)=>`<button data-b="blatt" data-i="${i}" class="${i===AB.blatt?'an':''} ${i===AB.lauf&&i>=0&&i<n?'lauf':''}" ${i===AB.blatt?'aria-current="true"':''}>${t}</button>`;
 a.innerHTML=`<div class="griff" aria-hidden="true"></div><header><div class="abH"><b>${TX(v.thema||'Verlauf')}</b><span>${h([kurzDatum(v.datum),v.beginn&&v.ende?v.beginn+' – '+v.ende:''].filter(Boolean).join(' · '))}${zeit?` · <em>${h(zeit)}</em>`:''}</span></div>${AB.blatt!==AB.lauf&&n?abZ('lauf','','Zur laufenden Phase','Zur laufenden Phase','text'):''}${abZ('stift','',Z24(ZEICHEN.stift),'Verlaufsplan bearbeiten')}${abZ('lage','',Z24({unten:'<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M3.500 13.500h17"/>',rechts:'<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M14 5v14"/>',links:'<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M10 5v14"/>'}[e.lage]),'Platz wechseln: unten, rechts oder links')}${abZ('klein','',Z24('<path d="M5 18h14"/>'),'Nur eine Zeile zeigen')}${abZ('aus','','✕','Verlauf ganz ausblenden')}</header>
 <nav class="abS">${jung(-1,'Ziel, Material')}${v.phasen.map((p,i)=>jung(i,`${h(p.beginn||i+1)} ${TX(p.titel)}`)).join('')}${jung(n,'Ende')}</nav><div class="abM">${abZ('vor',AB.blatt<0?'disabled':'','‹','Zurückblättern','pfl')}<div class="abI" data-n="${h(AB.datei+AB.blatt)}">${AB.blatt<0?blattZiel():AB.blatt>=n?blattEnde():blattPhase(AB.blatt)}</div>${abZ('nach',AB.blatt>=n?'disabled':'','›','Weiterblättern','pfl')}</div>`;
 a.querySelector('.abI').scrollTop=alt;const s=a.querySelector('.abS'),an=s.querySelector('.an');s.scrollLeft=links;if(an&&AB.gez!==AB.datei+AB.blatt)s.scrollLeft=an.offsetLeft-s.clientWidth/2+an.offsetWidth/2;AB.gez=AB.datei+AB.blatt;bilderNach()}
const abL=l=>(l||[]).length?`<ul>${l.map(x=>`<li>${TX(x)}</li>`).join('')}</ul>`:'',abF=(t,x,kl='')=>x?`<div class="abF ${kl}"><small>${t}</small>${x}</div>`:'';
function blattZiel(){const v=AB.v,l=vomLetztenMal(TAFEL.id,v.datum),k=PN.dateien(TAFEL.id,'kopien').map(x=>x[1].v).find(x=>x.stunde===AB.s.id&&x.datum===v.datum),er=k&&k.erledigt||{},ko=(v.kopien||[]).filter(x=>x.datei);
 return(l?`<div class="abF gelb"><small>Letztes Mal (${kurzDatum(l.datum)})</small>${abL(l.zeilen)}</div>`:'')+(AB.s.letztesJahr?abF('Letztes Jahr',TX(AB.s.letztesJahr),'gelb'):'')+`<div class="abG"><div>${abF('Ziel',v.ziel&&TX(v.ziel))}${abF('Ich kann …',abL(v.ichKann))}${abF('Anschluss an die letzte Stunde',v.vorher&&TX(v.vorher))}</div><div>${abF('Material',v.material&&TX(v.material))}${ko.length?abF('Kopien',ko.map((x,i)=>`<button class="abKo ${er[x.datei]?'an':''}" data-b="kopie" data-i="${i}" aria-pressed="${!!er[x.datei]}"><i>${er[x.datei]?'✓':''}</i><span>${h(x.datei.replace(/\.[a-z]{3,4}$/i,'').replace(/_/g,' '))}${x.anzahl?` (${h(x.anzahl)})`:''}</span></button>`).join('')):''}</div></div>`+(v.ziel||v.vorher||v.material||ko.length||(v.ichKann||[]).length?'':'<p class="neben">Ziel und Material stehen noch nicht im Verlaufsplan.</p>')}
function blattPhase(i){const p=AB.v.phasen[i],e=eintragVon(abProt(),i,AB.v)||{},st=PSTAND[e.status],s=ablaufSeiten(TAFEL.id,AB.v);
 return`<div class="abP"><div class="abU"><b>${h(p.beginn||'')}</b>${p.ende?`<span>– ${h(p.ende)}</span>`:''}<button class="abO" data-b="stand" data-i="${i}" ${st?`style="--o:${st[2]}"`:''} aria-label="${st?st[1]:'offen'}. Antippen zum Ändern" title="${st?st[1]:'Geschafft? Hier antippen'}">${st?st[0]:''}</button><button class="abN ${e.notiz?'an':''}" data-b="notiz" data-i="${i}">${e.notiz?'Notiz ✓':'Notiz'}</button></div>
 <div class="abX"><h3>${TX(p.titel)}${p.sozialform?` <span>${TX(p.sozialform)}</span>`:''}</h3>${abL(p.punkte)}${(p.material||[]).length?`<p><b>Material:</b> ${p.material.map(TX).join(' · ')}</p>`:''}${(p.loesungen||[]).length?abF('Lösung',p.loesungen.map(x=>`<div>${TX(x)}</div>`).join(''),'rotF'):''}${(p.hinweise||[]).length?abF('Hinweis',p.hinweise.map(x=>`<div>${TX(x)}</div>`).join(''),'gelb'):''}${e.notiz?abF('Notiz',h(e.notiz)):''}</div>
 ${(p.tafelbilder||[]).length?`<div class="abB">${p.tafelbilder.map(nr=>{const x=s[nr-1];return x==null?`<p class="neben">Tafelbild ${nr} (nicht im Heft)</p>`:x===AB.seite?`<p class="neben">Tafelbild ${nr} ist an der Tafel</p>`:`<button data-b="tafel" data-i="${x}"><img data-seite="${x}" alt="Tafelbild ${nr}" ${AB.bilder.has(x)?`src="${AB.bilder.get(x)}"`:''}><span>Tafelbild ${nr} an die Tafel</span></button>`}).join('')}</div>`:''}</div>`}
function blattEnde(){const v=AB.v,p=abProt(),off=v.phasen.filter((_,i)=>!(eintragVon(p,i,v)||{}).status).length,zus=(p&&p.phasen||[]).map((x,i)=>[x,i]).filter(([x])=>x.nr==null);
 return`<div class="abG"><div>${abF('Hausaufgabe',v.hausaufgabe?TX(v.hausaufgabe):'<span class="neben">keine</span>')}${abF('Zur Planung',abL(v.hinweise))}</div><div class="abR"><small>Rückblick · ${p&&p.fertig?'fertig':off===1?'eine Phase offen':off+' Phasen offen'}</small>${zus.map(([x,i])=>`<button class="abk text" data-b="zusatz" data-i="${i}">Zusätzlich: ${h(x.titel)}</button>`).join('')}${p&&p.notiz?`<p>${h(p.notiz)}</p>`:''}
 <div class="reihe">${p&&p.fertig?'':`<button class="abk text voll" data-b="rest" data-w="geschafft">${off===v.phasen.length?'Alles':'Rest'} wie geplant</button>${off&&off<v.phasen.length?'<button class="abk text" data-b="rest" data-w="nicht">Rest nicht geschafft</button>':''}`}<button class="abk text" data-b="zusatz">+ Phase</button><button class="abk text" data-b="notizStunde">Notiz zur Stunde</button></div></div></div>`}
/* kleine Seitenbilder malt die offene Tafel selbst; nur wenn sie zu sehen sind */
async function bilderNach(){const l=[...$('ablauf').querySelectorAll('img[data-seite]:not([src])')];if(!l.length||AB.malt||!TAFEL||!TAFEL.bereit)return;AB.malt=true;try{for(const i of l){const n=+i.dataset.seite,T=TAFEL,b=(await $('tafel').contentWindow.__tafel.seitenBilder([n],900,.8,true,true))[0];if(TAFEL!==T)return;if(b){AB.bilder.set(n,b);if(i.isConnected)i.src=b;else{const j=$('ablauf').querySelector(`img[data-seite="${n}"]`);if(j)j.src=b}}}}catch(e){console.warn(e)}finally{AB.malt=false}}

/* ---------- Bedienung ---------- */
function blaettern(n){const w=AB.blatt+n;if(w<-1||w>AB.v.phasen.length)return;AB.blatt=w;ablaufMalen()}
const ATUN={auf:()=>{abMerken({form:'auf'});AB.blatt=AB.lauf},klein:()=>abMerken({form:'streifen'}),aus:()=>{abMerken({form:'aus'});hinweis('Verlauf ausgeblendet. Oben rechts holst du ihn mit „Verlauf“ zurück.')},
 lage:()=>{const l=['unten','rechts','links'],e=abE();abMerken({lage:l[(l.indexOf(e.lage)+1)%3]});if(ablaufPlatz().lage!==abE().lage)hinweis('Dafür ist das Fenster zu schmal. Der Verlauf bleibt unten.')},
 blatt:d=>AB.blatt=+d.i,lauf:()=>AB.blatt=AB.lauf,vor:()=>blaettern(-1),nach:()=>blaettern(1),
 weiter:()=>{laufen(Math.min(AB.v.phasen.length-1,AB.lauf+1));AB.blatt=AB.lauf},
 stift:()=>tafelZu({art:'verlauf',id:TAFEL.id,sid:AB.s.id,zur:{tafel:TAFEL.id,seite:AB.seite}}),
 tafel:d=>{laufen(AB.blatt);$('tafel').contentWindow.__tafel.seite(+d.i)},
 stand:d=>{const f=['','geschafft','teilweise','nicht'],i=+d.i,v=AB.v;return protokollAendern(TAFEL.id,AB.s,p=>eintragSetzen(p,i,v,e=>{e.status=f[(f.indexOf(e.status||'')+1)%4]}))},
 notiz:async d=>{const i=+d.i,v=AB.v,id=TAFEL.id,s=AB.s,r=await notizFragen('Notiz zu „'+v.phasen[i].titel+'“',(eintragVon(abProt(),i,v)||{}).notiz||'');if(r)await protokollAendern(id,s,p=>eintragSetzen(p,i,v,e=>{e.notiz=r.text}))},
 notizStunde:async()=>{const id=TAFEL.id,s=AB.s,r=await notizFragen('Notiz zur Stunde',(abProt()||{}).notiz||'');if(r)await protokollAendern(id,s,p=>{p.notiz=r.text})},
 rest:d=>{const v=AB.v;return protokollAendern(TAFEL.id,AB.s,p=>restSetzen(p,d.w,v))},
 zusatz:async d=>{const id=TAFEL.id,s=AB.s,x=d.i!=null&&abProt().phasen[+d.i],r=await notizFragen(x?'Zusätzliche Phase':'Noch eine Phase gemacht?',x?x.notiz||'':'',{name:x?x.titel:'',weg:!!x});if(r)await protokollAendern(id,s,p=>{if(r.wahl===2)p.phasen=p.phasen.filter(y=>y.id!==x.id);else if(x)Object.assign(p.phasen.find(y=>y.id===x.id),{titel:r.name,notiz:r.text});else p.phasen.push({id:neueId(),titel:r.name,status:'geschafft',notiz:r.text})})},
 kopie:async d=>{const v=AB.v,x=v.kopien.filter(y=>y.datei)[+d.i],id=TAFEL.id,a=PN.dateien(id,'kopien').find(([,e])=>e.v.stunde===AB.s.id&&e.v.datum===v.datum),k=a?structuredClone(a[1].v):{stunde:AB.s.id,datum:v.datum,erledigt:{}};k.erledigt=k.erledigt||{};if(k.erledigt[x.datei])delete k.erledigt[x.datei];else k.erledigt[x.datei]={zeit:new Date().toISOString().slice(0,19)+'Z'};await PN.datei(id,'kopien',a?a[0]:stundenDatei(AB.s),k)}};
{const a=$('ablauf');a.addEventListener('click',async e=>{const b=e.target.closest('[data-b]');if(!b||b.disabled||!TAFEL)return;try{await ATUN[b.dataset.b](b.dataset)}catch(x){fehler(x)}if(TAFEL&&AB.v){ablaufMalen()}});
 /* Griff: Höhe oder Breite ziehen */
 a.addEventListener('pointerdown',e=>{const g=e.target.closest('.griff');if(!g)return;e.preventDefault();g.setPointerCapture(e.pointerId);AB.zieht=true;const E=abE(),P=ablaufPlatz(),unten=P.unten,x=e.clientX,y=e.clientY;let neu=null;
  g.onpointermove=m=>{neu=unten?{frei:true,anteil:Math.min(.7,Math.max(130/P.H,(P.u+y-m.clientY)/P.H))}:{breite:Math.min(560,Math.max(300,P.s+(E.lage==='links'?m.clientX-x:x-m.clientX)))};EINST.ablauf=Object.assign(E,neu);ablaufPlatz()};
  g.onpointerup=g.onpointercancel=()=>{g.onpointermove=g.onpointerup=g.onpointercancel=null;AB.zieht=false;if(neu)abMerken(neu);ablaufMalen()}});
 /* Wischen blättert, die Tafel bleibt stehen */
 let w=null;a.addEventListener('touchstart',e=>{w=e.touches.length===1&&e.target.closest('.abM')?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});a.addEventListener('touchend',e=>{if(!w||!AB.v)return;const t=e.changedTouches[0],x=t.clientX-w[0],y=t.clientY-w[1];w=null;if(Math.abs(x)>60&&Math.abs(x)>2*Math.abs(y))blaettern(x<0?1:-1)},{passive:true})}
