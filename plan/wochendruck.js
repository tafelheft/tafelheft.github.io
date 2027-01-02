/* Alle Verlaufspläne einer Woche auf einmal drucken (Wunsch Nutzer 01.01.2027). Jeder Plan wird wie im Fenster „Drucken“ gesetzt,
   die Hülle hält die fertigen Seiten (sammeln) und fügt die angehakten zusammen (druckenAlle, pdfAlle). */
const WD={an:null,ab:null,B:new Map(),n:0,kette:Promise.resolve()};
/* Alle Stunden ab der gezeigten Woche, nach Tag und Uhrzeit. */
const wdAlle=()=>K.flatMap(k=>k.stunden.filter(s=>s.art!=='frei'&&s.datum>=WD.ab).map(s=>({k,s,z:zeiten(PLAN,k,s),e:verlaufZu(k,s),id:k.ordner+'|'+s.id,w:montag(s.datum)}))).sort((a,b)=>a.s.datum+((a.z||{}).beginn||'99')<b.s.datum+((b.z||{}).beginn||'99')?-1:1);
/* Letzter Verlaufsplan vor der gezeigten Zeit. */
const wdDavor=()=>K.flatMap(k=>k.stunden.filter(s=>s.art!=='frei'&&s.datum<WD.ab&&verlaufZu(k,s))).map(s=>s.datum).sort().pop();
const wdGewaehlt=()=>wdAlle().filter(p=>p.e&&WD.an.has(p.id));
const wdSchluessel=(p,o)=>[p.id,p.e.stand,p.k.st['tafel.json'],p.k.fs,JSON.stringify(o)].join('|');
function wochendruck(){const o=druckO();if(!WD.an){WO=WD.ab=naechsteWoche();WD.an=new Set(wdAlle().filter(p=>p.e&&p.w===WO).map(p=>p.id))}
 $('main').innerHTML=`<div class="kopf" id="druckSeite"><button class="k" data-a="woche" style="align-self:flex-start">‹ Zurück</button><div style="flex:1"><h1>Verlaufspläne drucken</h1><span class="neben">Hake an, was du brauchst. Jeder Plan beginnt auf einer neuen Seite.</span></div><button class="k voll" data-a="wdDrucken" id="wdKnopf">Drucken</button></div>
 <div class="zwei" style="grid-template-columns:minmax(0,1fr) 370px"><div class="vor" id="vor"></div><div><div class="karte"><h2>Welche Pläne?</h2><div id="wdListe"></div></div>
 <div class="karte"><h2>Was soll drauf?</h2>${druckWahl(o)}<p class="neben" style="margin-top:10px">Beidseitig beginnt jeder Plan auf einem eigenen Blatt. Ein PDF bekommst du über „Drucken“: Wähle dort „Als PDF sichern“.</p></div></div></div>`;wdListe();return wochenVorschau()}
/* Die eingestellte Woche ganz, danach jede weitere Woche, für die es schon Verlaufspläne gibt. */
function wdListe(){const l=wdAlle(),t=montag(heute()),wochen=[...new Set([WO,...l.filter(p=>p.e).map(p=>p.w)])].sort();
 const name=w=>w===t?'Diese Woche':w===plusTage(t,7)?'Nächste Woche':'KW '+kw(w),bis=w=>`${w===t||w===plusTage(t,7)?'KW '+kw(w)+' · ':''}${kurzTag(w).slice(4)}–${kurzTag(plusTage(w,4)).slice(4)}`;
 $('wdListe').innerHTML=(wdDavor()?'<button class="mini" data-a="wdFrueher">Frühere Woche zeigen</button>':'')+wochen.map(w=>{const d=l.filter(p=>p.w===w&&(p.e||w===WO)),g=d.filter(p=>p.e),alle=g.length&&g.every(p=>WD.an.has(p.id));let tag='';
  return`<div style="border-top:1px solid var(--linie);margin-top:10px;padding-top:10px"><div class="reihe" style="justify-content:space-between;flex-wrap:nowrap"><div><b style="font-size:18px">${name(w)}</b><br><span class="neben">${bis(w)}</span></div>${g.length?`<button class="k rand" data-a="wdAlleDer" data-w="${w}">${alle?'Keine':'Alle'}</button>`:''}</div>`+(d.map(p=>{const k=p.s.datum===tag?'':`<h2 style="margin:10px 0 0;font-size:16px">${kurzTag(tag=p.s.datum)}</h2>`;
   return k+`<label class="haken" ${p.e?'':'style="opacity:.55;cursor:default"'}><input type="checkbox" data-wd="${h(p.id)}" ${p.e?WD.an.has(p.id)?'checked':'':'disabled'}><span><b style="color:${farbe(p.k)}">${h(p.k.plan.kurs)}</b>${p.z?' · '+p.z.beginn:''}<br>${p.e?T(p.e.v.thema||p.s.thema):'noch kein Verlaufsplan'}</span></label>`}).join('')||'<p class="neben" style="margin-top:8px">Kein Unterricht geplant.</p>')+'</div>'}).join('');wdKnopf()}
function wdKnopf(){const n=wdGewaehlt().length,b=$('wdKnopf');b.disabled=!n;b.textContent=n?n+(n===1?' Plan':' Pläne')+' drucken':'Drucken'}
/* Fehlende Pläne nacheinander setzen; fertige bleiben gemerkt, so geht das An- und Abhaken sofort. */
function wdSetzen(l,o,gilt){return WD.kette=WD.kette.catch(()=>{}).then(async()=>{for(const p of l){if(!gilt())return;const s=wdSchluessel(p,o);if(WD.B.has(s))continue;
  const a={k:p.k,s:p.s,v:structuredClone(p.e.v)};a.bilder=await planBilder(a);await druckBereit(a);WD.B.set(s,await ruf('sammeln',o.quer,s,p.k.plan.kurs+' · '+kurzTag(p.s.datum),o.beid))}})}
async function wochenVorschau(){const n=++WD.n,o=druckO(),l=wdGewaehlt(),v=$('vor'),gilt=()=>n===WD.n&&$('vor')===v;wdKnopf();
 if(!l.length){v.innerHTML='<span class="neben">Kein Verlaufsplan angehakt.</span>';return}
 if(l.some(p=>!WD.B.has(wdSchluessel(p,o))))v.innerHTML='<span class="neben">Vorschau wird erstellt …</span>';
 try{await wdSetzen(l,o,gilt);if(!gilt())return;v.className='vor '+(o.quer?'quer':'');v.innerHTML=VORSCHAU(l.flatMap(p=>WD.B.get(wdSchluessel(p,o))))}catch(e){if(gilt())v.textContent=String(e.message||e)}}
async function wdRaus(was){const o=druckO(),l=wdGewaehlt();if(!l.length)return;await wdSetzen(l,o,()=>true);return ruf(was,o.quer,'Verlaufspläne KW '+[...new Set(l.map(p=>kw(p.w)))].join(' und '),l.map(p=>wdSchluessel(p,o)),o.beid)}
Object.assign(AK,{wdDrucken:()=>wdRaus('druckenAlle'),wdPdf:async()=>{if(await wdRaus('pdfAlle'))hinweis('Das PDF ist gesichert.')},wdFrueher:()=>{const d=wdDavor();if(d)WD.ab=montag(d);wdListe()},
 wdAlleDer:b=>{const l=wdAlle().filter(p=>p.e&&p.w===b.dataset.w),alle=l.every(p=>WD.an.has(p.id));l.forEach(p=>WD.an[alle?'delete':'add'](p.id));wdListe();return wochenVorschau()}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.wd){WD.an[t.checked?'add':'delete'](t.dataset.wd);wdListe();wochenVorschau()}});
