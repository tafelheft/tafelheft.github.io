/* Übersicht („Was fehlt noch“), Heft zum Durchblättern, Notizen vom iPad. Alles nur lesend. */
const zuStunde=(l,s)=>l.find(x=>x.stunde===s.id&&x.datum===s.datum)||l.find(x=>x.stunde&&x.stunde===s.id)||null;

/* ---------- Was fehlt noch ---------- */
function fehlt(k,s){if(s.art==='frei'||s.art==='klausur')return[];const e=verlaufZu(k,s),r=[];if(!e)r.push('Verlaufsplan');
 if(!heftSeiten(k,s.datum,e&&e.v.thema||s.thema).length&&!k.fertig.some(n=>k.wo.get(n)==='eingang/'&&n.startsWith(s.datum)))r.push('Tafelbilder');
 if(e){const d=(zuStunde(k.kopien||[],s)||{}).erledigt||{},n=(e.v.kopien||[]).filter(x=>x.datei&&!d[x.datei]).length;if(n)r.push(n===1?'1 Kopie':n+' Kopien')}return r}
let ALLES=false;
function ueberblick(){const t=heute(),alle=K.flatMap(k=>k.stunden.filter(s=>s.datum>=t).map(s=>({k,s}))).sort((a,b)=>a.s.datum<b.s.datum?-1:a.s.datum>b.s.datum?1:0),erste=alle.find(x=>x.s.art!=='frei');
 if(!erste)return'';const bis=plusTage(montag(erste.s.datum),11),l=alle.filter(x=>x.s.datum<=bis).map(x=>({...x,f:fehlt(x.k,x.s)})).filter(x=>x.f.length),z=ALLES?l:l.slice(0,6),ka=alle.filter(x=>x.s.art==='klausur').slice(0,6);
 const zeile=(x,r)=>`<button class="ub" style="--f:${farbe(x.k)}" data-a="stunde" data-k="${h(x.k.ordner)}" data-id="${h(x.s.id)}"><span>${kurzTag(x.s.datum)}</span><b>${h(x.k.plan.kurs)}</b><div>${r}</div></button>`;
 const tage=d=>{const n=Math.round((tagVon(d)-tagVon(t))/864e5);return n===0?'heute':n===1?'morgen':'in '+n+' Tagen'};
 return`<div class="ueber"><div class="karte"><h2>Was fehlt noch?</h2>${z.map(x=>zeile(x,x.f.map(y=>`<em>${y}</em>`).join(''))).join('')||`<p class="neben">Bis ${kurzTag(bis)} ist alles vorbereitet.</p>`}${l.length>z.length||ALLES&&l.length>6?`<button class="mini" data-a="alles">${ALLES?'Weniger zeigen':`Alle ${l.length} zeigen`}</button>`:''}</div>
 <div class="karte"><h2>Nächste Arbeiten</h2>${ka.map(x=>zeile(x,`${h(x.k.plan.pruefung||'Klausur')}, ${tage(x.s.datum)}`)).join('')||'<p class="neben">In der Planung steht keine.</p>'}</div></div>`}

/* ---------- Heft ---------- */
/* Stunden in der Reihenfolge des Hefts: {st, s:[Seitennummern]} */
function heftStunden(k){const r=[];(k.seiten||[]).forEach((p,i)=>{if(p.st||!r.length)r.push({st:p.st||{},s:[i]});else r[r.length-1].s.push(i)});return r}
const seitenBild=(k,i)=>{const p=k.seiten[i],id=/^bild:(.+)$/.exec(p.img||'');return{src:(k.bildC||{})[i]||(id?adr(k,'bilder/'+id[1]+'.jpg'):''),mal:!(k.bildC||{})[i]&&((p.strokes||[]).length>0||!id)}};
let SUCHE='';
function heftSeite(k){const l=heftStunden(k);if(!l.length)return'<div class="karte">In diesem Heft sind noch keine Tafelbilder.</div>';
 const th=[...new Set(l.map(x=>x.st.thema||'Ohne Thema'))],an=ORT.th&&(th.includes(ORT.th)||ORT.th==='*')?ORT.th:th[th.length-1],q=SUCHE.trim().toLowerCase();
 const z=l.filter(x=>q?[x.st.thema,x.st.unterthema,x.st.titel,x.st.datum&&langTag(x.st.datum)].join(' ').toLowerCase().includes(q):an==='*'||(x.st.thema||'Ohne Thema')===an).reverse();
 return`<div class="reihe filter">${th.map(t=>`<button class="k ${!q&&t===an?'voll':''}" data-a="thema" data-t="${h(t)}">${h(t)}</button>`).join('')}<button class="k ${!q&&an==='*'?'voll':''}" data-a="thema" data-t="*">Alle</button><input id="suche" type="search" placeholder="Im Heft suchen" aria-label="Im Heft suchen" value="${h(SUCHE)}"></div><div id="hl">${heftListe(k,z)}</div>`}
const heftListe=(k,z)=>z.map(x=>`<section class="hs"><h2>${h(x.st.titel||'Ohne Titel')}</h2><p class="neben">${[x.st.datum&&langTag(x.st.datum),x.st.unterthema].filter(Boolean).map(h).join(' · ')}</p><div class="hb">${x.s.map(i=>{const b=seitenBild(k,i);return`<button data-a="blatt" data-i="${i}" ${b.mal?'data-mal="1"':''} aria-label="Seite ${i+1} groß zeigen">${b.src?`<img loading="lazy" decoding="async" src="${h(b.src)}" alt="">`:'<div class="lade">wird gezeichnet …</div>'}</button>`}).join('')}</div></section>`).join('')||'<div class="karte">Nichts gefunden.</div>';
/* Beschriebene Seiten erst zeichnen, wenn sie sichtbar werden. */
let SICHT=null;
function heftBeobachten(k){if(SICHT)SICHT.disconnect();let reihe=[],uhr=0;SICHT=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){SICHT.unobserve(e.target);reihe.push(e.target)}clearTimeout(uhr);uhr=setTimeout(async()=>{const r=reihe.splice(0);if(!r.length)return;k.bildC=k.bildC||{};const b=r.map(x=>({seite:+x.dataset.i}));await zeichne(k,b).catch(()=>{});r.forEach((x,i)=>{if(b[i].src&&x.isConnected)x.innerHTML=`<img src="${b[i].src}" alt="">`})},120)},{root:$('main'),rootMargin:'300px'});
 document.querySelectorAll('[data-mal]').forEach(x=>SICHT.observe(x))}

/* ---------- Eine Seite groß, mit Blättern ---------- */
let BL=null;
async function blatt(k,i){const n=k.seiten.length;if(i<0||i>=n)return;const neu=BL={k,i,l:false},x=heftStunden(k).find(x=>x.s.includes(i)),st=x.st,b=seitenBild(k,i);malBlatt(x,b.src,'');
 if(b.mal){k.bildC=k.bildC||{};await zeichne(k,[{seite:i}]).catch(()=>{});if(BL!==neu)return}
 const t=tafelbilder(k,x.s,st.datum?await fertigeBilder(k,st.datum,st.titel||''):[],k.fertig).find(y=>y.seite===i),lo=t&&t.loesung?adr(k,k.wo.get(t.loesung)+t.loesung):'';if(BL===neu)malBlatt(x,seitenBild(k,i).src,lo)}
function malBlatt(x,src,lo){const{k,i}=BL,st=x.st,s=planStunde(k,st);BL.src=src;BL.lo=lo;$('blatt').hidden=false;
 $('blatt').innerHTML=`<div class="bk"><div><b>${h(st.titel||'Ohne Titel')}</b><span>${[k.plan.kurs,st.datum&&langTag(st.datum),`Seite ${x.s.indexOf(i)+1} von ${x.s.length}`].filter(Boolean).map(h).join(' · ')}</span></div>${lo?'<button class="k" data-a="blattLoesung">Lösung zeigen</button>':''}${s?`<button class="k" data-a="stunde" data-k="${h(k.ordner)}" data-id="${h(s.id)}">Zur Stunde</button>`:''}<button class="k" data-a="blattZu">Schließen</button></div>
 <div class="bm"><button class="pf" data-a="blaettern" data-n="-1" aria-label="Vorige Seite" ${i?'':'disabled'}>‹</button><div class="bs">${src?`<img src="${h(src)}" alt="">`:'<p>wird gezeichnet …</p>'}</div><button class="pf" data-a="blaettern" data-n="1" aria-label="Nächste Seite" ${i<k.seiten.length-1?'':'disabled'}>›</button></div>`}
function planStunde(k,st){const l=k.stunden.filter(s=>s.datum===st.datum&&s.art!=='frei');return l.length<2?l[0]:l.find(s=>{const e=verlaufZu(k,s);return e&&e.v.thema===st.titel||s.thema===st.titel})||l[0]}
function blattZu(){if($('blatt').hidden)return false;$('blatt').hidden=true;$('blatt').innerHTML='';BL=null;return true}

/* ---------- Notizen vom iPad ---------- */
const PST={geschafft:['✓','geschafft'],teilweise:['◐','teilweise'],nicht:['✕','nicht geschafft']};
function rueckblick(k,s){const p=zuStunde(k.protokolle||[],s);if(!p)return'';const l=(p.phasen||[]).filter(x=>x.status||x.notiz);if(!l.length&&!p.notiz)return'';
 return`<div class="karte"><h2>Nach der Stunde</h2>${l.map(x=>`<div class="rb ${h(x.status||'')}"><span title="${(PST[x.status]||['',''])[1]}">${(PST[x.status]||['·'])[0]}</span><div><b>${T(x.titel)}</b>${x.status&&x.status!=='geschafft'?' '+PST[x.status][1]:''}${x.notiz?`<br>${T(x.notiz)}`:''}</div></div>`).join('')}${p.notiz?`<p style="margin:8px 0 0">${T(p.notiz)}</p>`:''}</div>`}
function letztesMal(k,s){const p=(k.protokolle||[]).filter(x=>x.datum<s.datum).sort((a,b)=>a.datum<b.datum?1:-1)[0];if(!p)return'';const n=st=>(p.phasen||[]).filter(x=>x.status===st).map(x=>x.titel).join(', '),z=[];
 if(n('nicht'))z.push('Nicht geschafft: '+n('nicht'));if(n('teilweise'))z.push('Teilweise: '+n('teilweise'));if(p.notiz)z.push(p.notiz);return z.length?`<div class="warn"><b>Letztes Mal (${kurzTag(p.datum)})</b><br>${z.map(T).join('<br>')}</div>`:''}

Object.assign(AK,{alles:()=>{ALLES=!ALLES;zeigen(true)},reiter:b=>zu({s:'klasse',k:ORT.k,t:b.dataset.t}),thema:b=>{SUCHE='';ORT.th=b.dataset.t;zeigen()},
 blatt:b=>blatt(klasse(ORT.k),+b.dataset.i),blaettern:b=>BL&&blatt(BL.k,BL.i+ +b.dataset.n),blattZu,
 blattLoesung:b=>{BL.l=!BL.l;document.querySelector('#blatt img').src=BL.l?BL.lo:BL.src;b.textContent=BL.l?'Aufgabe zeigen':'Lösung zeigen'}});
document.addEventListener('keydown',e=>{if(!BL)return;if(e.key==='Escape')blattZu();else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();blatt(BL.k,BL.i+(e.key==='ArrowLeft'?-1:1))}});
document.addEventListener('click',e=>{if(e.target.classList.contains('bm')||e.target.classList.contains('bs'))blattZu()});
document.addEventListener('input',e=>{if(e.target.id!=='suche')return;SUCHE=e.target.value;const k=klasse(ORT.k),t=document.createElement('div');t.innerHTML=heftSeite(k);$('hl').innerHTML=t.querySelector('#hl').innerHTML;document.querySelector('.filter').querySelectorAll('.k').forEach((b,i)=>b.className=t.querySelectorAll('.filter .k')[i].className);heftBeobachten(k)});
