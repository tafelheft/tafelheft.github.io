/* Einbau in die Web-App: genau eine Stunde oder der Wochendruck, „Zurück“ führt dorthin, wo man herkam. Gegenstück zu mac.js. */
{const q=new URLSearchParams(location.search);ORT=q.get('woche')?{s:'wochendruck'}:{s:'stunde',k:q.get('k'),id:q.get('id')};
const darfWeg=window.darfWeg=async()=>await allesSichern()||await frage('Noch nicht gesichert','<p>Deine letzte Änderung ist noch nicht gesichert. Wenn du jetzt schließt, geht sie verloren.</p>',[['','Hierbleiben','voll'],['ja','Trotzdem schließen','rot rand']])==='ja',raus=async()=>{if(await darfWeg())ruf('zu')};
AK.klasse=AK.woche=raus;klassenSeite=woche=()=>{$('main').innerHTML='<div class="kopf"><div><h1>Diese Stunde gibt es nicht mehr</h1><span class="neben">Sie wurde aus der Planung gelöscht.</span></div><button class="k voll" data-a="woche">‹ Zurück</button></div>'};
const mal=malStunde,standText=()=>!AKT||!AKT.v?'':AKT.fehler?'Nicht gesichert: '+AKT.fehler:AKT.offen||AKT.sichert?'Wird gesichert …':AKT.datei&&AKT.da?'Gesichert':'';
nav=()=>{const e=$('mstand');if(e){e.textContent=standText();e.style.color=AKT&&AKT.fehler?'#b3261e':''}};
malStunde=()=>{mal();const k=document.querySelector('#main .kopf');k.insertAdjacentHTML('afterbegin','<button class="k" data-a="woche" style="align-self:flex-start">‹ Zurück</button>');(k.querySelector('#zurB')||k.lastElementChild).insertAdjacentHTML(k.querySelector('#zurB')?'beforebegin':'afterend','<span class="neben" id="mstand" role="status" style="margin-left:auto;align-self:center"></span>');nav()};
document.addEventListener('keydown',e=>{const c=e.metaKey||e.ctrlKey;if(c&&e.key==='p'){e.preventDefault();(ORT.s==='wochendruck'?wdRaus('druckenAlle'):$('druckSeite')?AK.drucken():druckSeite()).catch(meldung)}if(c&&e.key==='z'&&!e.shiftKey&&!document.querySelector('.z textarea')&&!document.activeElement.matches('input,textarea')){e.preventDefault();zurueck()}});

/* ---------- Drucken ----------
   Die Seiten sind fertige A4-Blätter (Ränder und Seitenzahl wie MacVerlauf.blatt). Vorschau und Ausdruck zeigen dieselben.
   Die Regeln aus druck.css gelten dort für .dr statt #druck. */
let STIL='';const stilDa=(async()=>{const l=await Promise.all(['stil.css','druck.css'].map(f=>fetch(f).then(r=>r.text())));STIL=l[0].replace(/@font-face\{[^}]*\}/g,'').replace(':root{',':root,:host{')+l[1].replace(/#druck\b/g,'.dr')
 +'.pb{position:relative;width:210mm;height:295.5mm;overflow:hidden;background:#fff;color:#000;font:16px/1.4 Klar,sans-serif;break-after:page;page-break-after:always;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pb.quer{width:297mm;height:208.5mm}.pb:last-child{break-after:auto;page-break-after:auto}.pb>.dr{display:block!important;position:absolute;left:62pt;top:30pt;transform:scale(1.066667);transform-origin:0 0}.pb.quer>.dr{left:34pt;top:58pt}.pb.hinten>.dr{left:30pt}.pb.quer.hinten>.dr{left:34pt;top:30pt}.pb>.fu{position:absolute;left:62pt;right:30pt;bottom:20pt;text-align:center;font-size:9.5pt;line-height:13pt;color:#555}.pb.quer>.fu{left:34pt}.pb.hinten:not(.quer)>.fu{left:30pt;right:62pt}.pb .seite{break-after:auto!important;page-break-after:auto!important}';
 const s=document.createElement('style');s.textContent=STIL.slice(STIL.indexOf('.pb{position'))+l[1].replace(/@media print\{[^@]*?\}\}/,'').replace(/#druck\b/g,'.dr')+'.vor{container-type:inline-size}.pw{width:min(100%,520px);aspect-ratio:210/297;position:relative;overflow:hidden;box-shadow:0 3px 12px #1b252d40;background:#fff;flex:none}.vor.quer .pw{width:min(100%,800px);aspect-ratio:297/210}.pw .pb{transform-origin:0 0;position:absolute;left:0;top:0}';document.head.append(s)})();
/* Tabelle: Zeilen auf Seiten verteilen (in der Mac-App bricht das die Hülle um) */
async function tabelleSeiten(quer){const d=$('druck'),B=quer?972:628,H=quer?614:957;for(const i of d.querySelectorAll('img'))if(!i.style.aspectRatio&&i.naturalWidth)i.style.aspectRatio=i.naturalWidth+'/'+i.naturalHeight;
 const alles=[...d.children];d.innerHTML='';d.classList.add('mess');let s,t;const neu=()=>{s=document.createElement('div');s.className='seite';s.style.cssText=`width:${B}px;height:${H}px;display:block`;d.append(s);t=null},passt=()=>s.scrollHeight<=s.clientHeight+1;neu();
 const klein=e=>{for(const f of[.9,.8,.7,.6,.5]){e.style.fontSize=f+'em';e.querySelectorAll('.bi').forEach(b=>b.style.width=f*60+'%');if(passt())return}};
 for(const e of alles){if(!e.classList.contains('tab')){if(!e.textContent.trim()&&!e.querySelector('img,.linie'))continue;s.append(e);if(!passt()&&s.children.length>1){e.remove();neu();s.append(e)}if(!passt())klein(e);continue}
  const zeilen=[...e.children],kopf=zeilen.shift(),tab=()=>{t=e.cloneNode(false);t.append(kopf.cloneNode(true));s.append(t)};tab();
  for(let z of zeilen)for(let n=0;z&&n<20;n++){t.append(z);if(passt()){z=null;break}
   /* mehrere Tafelbilder: das letzte auf die nächste Seite */const bz=z.querySelector('.bz'),rest=document.createElement('div');rest.className='r';const rz=document.createElement('div');rz.className='bz';rest.append(rz);while(bz&&bz.children.length&&!passt())rz.prepend(bz.lastElementChild);
   if(bz&&!bz.children.length)bz.remove();const text=[...z.children].some(c=>!c.matches('.bz'));
   if(passt()&&(text||bz&&bz.children.length)){z=rz.children.length?rest:null;if(z){neu();tab()}continue}
   if(rz.children.length){if(bz&&!z.contains(bz))z.append(bz);(bz||z).append(...rz.children)}
   if(t.children.length>2||s.children.length>1){z.remove();if(t.children.length===1)t.remove();neu();tab()}else{klein(z);z=null}}}
 d.classList.remove('mess')}
const bereit=druckBereit;druckBereit=async a=>{await stilDa;if(document.fonts)await document.fonts.ready;const o=await bereit(a);if(o.art!=='liste')await tabelleSeiten(o.quer);return o};
const blaetter=(quer,fuss,beid)=>{const d=$('druck'),l=[...d.querySelectorAll('.seite')];return l.map((s,i)=>`<div class="pb${quer?' quer':''}${beid&&i%2?' hinten':''}"><div class="dr ${d.className}" style="${h(d.getAttribute('style')||'')}" lang="${d.lang}">${s.outerHTML}</div>${l.length>1||fuss?`<div class="fu">${fuss?h(fuss)+' · ':''}Seite ${i+1} von ${l.length}</div>`:''}</div>`)};
const SAMMEL=new Map();
Object.assign(WEBDRUCK,{vorschau:(q,f,beid)=>blaetter(q,f,beid),sammeln:(q,s,fuss,beid)=>{const l=blaetter(q,fuss,beid);SAMMEL.set(s,l);return l},drucken:(q,name,beid)=>parent.DRUCKEN(blaetter(q,'',beid),STIL,q,name),
 druckenAlle:(q,name,l,beid)=>parent.DRUCKEN(l.flatMap((s,i)=>{const b=SAMMEL.get(s);return beid&&b.length%2&&i<l.length-1?[...b,`<div class="pb${q?' quer':''}"></div>`]:b}),STIL,q,name)});
/* Blätter in die Vorschau einpassen */
window.VORSCHAU=l=>l.map(s=>`<div class="pw">${s}</div>`).join('');
const passen=()=>document.querySelectorAll('.pw').forEach(w=>{const b=w.firstElementChild;b.style.transform=`scale(${w.clientWidth/b.offsetWidth})`});new MutationObserver(passen).observe($('main'),{childList:true,subtree:true});addEventListener('resize',passen)}
