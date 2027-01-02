/* Druckseite. Was drauf kommt, wählt man im Fenster „Drucken“ (gemerkt je Rechner). */
const DRUCK_WAHL=[['kopf','Ziel und Anschluss'],['bilder','Tafelbilder'],['lbilder','Tafelbilder mit Lösung'],['loes','Lösungen als Text'],['hin','Hinweise für mich'],['kop','Kopierliste'],['notiz','Platz für Notizen'],['quer','Querformat, zwei Spalten'],['beid','Beidseitig, mit Rand zum Lochen']];
const druckO=()=>Object.assign({kopf:true,bilder:true,lbilder:true,loes:true,hin:true,kop:true,notiz:true,quer:false,beid:localStorage.getItem('druckBeid')==='1',groesse:'n',art:'liste'},JSON.parse(localStorage.getItem('druck')||'{}'));
/* Ein Tafelbild = ein großes Bild, damit man alles lesen kann. Mit Lösung ist es das Lösungsbild (die Aufgabe steht darin);
   nur wenn an der Tafel schon geschrieben wurde, kommen beide. */
function druckBilder(p,bilder,o,schon){return(p.tafelbilder||[]).map(n=>{if(o.bilder&&schon.has(n))return`<div class="klein">Tafelbild ${n}: siehe oben</div>`;schon.add(n);const x=bilder.find(b=>b.n===n);if(!o.bilder||!x||!x.src)return`<div class="klein">Tafelbild ${n}</div>`;const l=o.lbilder&&x.lsrc,b=(u,t)=>`<div class="bi"><img src="${u}"><span>${t}</span></div>`;
  return(!l||x.hand?b(x.src,`Tafelbild ${n}${x.ist?' mit Lösung':''}`):'')+(l?b(x.lsrc,`Tafelbild ${n} mit Lösung`):'')})}
/* Leeren Rand unten am Bild weglassen: spart Papier, ohne etwas zu verkleinern. */
function druckZuschnitt(i){try{const w=250,h=Math.round(w*i.naturalHeight/i.naturalWidth),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,w,h);const d=x.getImageData(0,0,w,h).data;let y=h-1;
  for(;y>h*.25;y--){let leer=true;for(let k=y*w*4,e=k+w*4;k<e;k+=4)if(d[k+3]>20&&Math.min(d[k],d[k+1],d[k+2])<242){leer=false;break}if(!leer)break}
  const z=Math.min(h,y+5);if(z<h-4){i.style.aspectRatio=w+'/'+z;i.style.objectFit='cover';i.style.objectPosition='top'}}catch(_){}}
function druckHtml(k,v,bilder,o){const schon=new Set();const li=l=>l&&l.length?'<ul>'+l.map(x=>`<li>${T(x)}</li>`).join('')+'</ul>':'',ab=(t,x)=>x?`<p><b>${t}:</b> ${T(x)}</p>`:'';
 const mat=v.phasen.some(p=>(p.material||[]).length),tb=o.loes&&v.phasen.some(p=>(p.loesungen||[]).length);
 const sp=[['Zeit',8.5],['Phase',14.5],['Inhalt',0],['Sozialform',12.5]];if(mat)sp.push(['Material',12]);if(tb)sp.push(['Lösung',24]);const rest=100-sp.reduce((n,s)=>n+s[1],0);
 const z=p=>{const b=druckBilder(p,bilder,o,schon);
  return`<div class="r${b.length>1?' lang':''}"><div><b>${h(p.beginn||'')}</b>${dauer(p)?`<br>${dauer(p)} min`:''}</div><div><b>${T(p.titel||'')}</b></div><div>${li(p.punkte)}${o.hin?(p.hinweise||[]).map(x=>`<div class="hin">${T(x)}</div>`).join(''):''}</div><div>${T(p.sozialform||'')}</div>${mat?`<div>${(p.material||[]).map(T).join('<br>')}</div>`:''}${tb?`<div>${(p.loesungen||[]).map(x=>`<div class="lo">${T(x)}</div>`).join('')}</div>`:''}${b.length?`<div class="bz">${b.join('')}</div>`:''}</div>`};
 /* Hochformat (Wunsch Nutzer 01.01.2027): heller Balken oben, darunter links der Text und rechts das Tafelbild; mehrere Tafelbilder paarweise unter dem Text.
    Querformat: Balken links, Tafelbild unter dem Text. */
 const phase=(p,i)=>{const b=druckBilder(p,bilder,o,schon),lang=b.length>1||JSON.stringify(p).length>1500;
  const txt=`<div class="txt"><div class="zus">${li(p.punkte)}${(p.material||[]).length?`<p class="ab"><b>Material:</b> ${p.material.map(T).join(' · ')}</p>`:''}</div>${o.loes&&(p.loesungen||[]).length?`<div class="loe"><b>Lösung</b>${p.loesungen.map(x=>`<div>${T(x)}</div>`).join('')}</div>`:''}${o.hin&&(p.hinweise||[]).length?`<div class="kas${p.hinweise.join('').length>400?' weit':''}"><b>Hinweis</b>${p.hinweise.map(x=>`<div>${T(x)}</div>`).join('')}</div>`:''}</div>`;
  if(!o.quer){const g=b.filter(x=>x.startsWith('<div class="bi"')),k=b.filter(x=>!g.includes(x)).join(''),paare=[];for(let n=0;n<g.length;n+=2)paare.push(`<div class="paar">${g.slice(n,n+2).join('')}</div>`);
   return`<section class="phase"><div class="bar"><b>${h(p.beginn||i+1)}${p.ende?` – ${h(p.ende)}`:''}</b>${dauer(p)?`<span>${dauer(p)} min</span>`:''}<h2>${T(p.titel||'')}</h2>${p.sozialform?`<span>${T(p.sozialform)}</span>`:''}</div><div class="inn">${g.length===1?g[0]:''}${txt}${k}${g.length>1?paare.join(''):''}</div></section>`}
  return`<section class="phase${lang?' lang':''}"><div class="uhr"><b>${h(p.beginn||i+1)}</b>${p.ende?`<br>– ${h(p.ende)}`:''}${dauer(p)?`<br>${dauer(p)} min`:''}</div><div class="zus"><h2>${T(p.titel||'')}${p.sozialform?` <span>${T(p.sozialform)}</span>`:''}</h2></div><div class="inn">${txt}${b.join('')}</div></section>`};
 const kop=(v.kopien||[]).filter(x=>x.datei);
 return`<div class="oben"><div><h1>${T(v.thema||'Ohne Thema')}</h1>${h(k.plan.kurs)}</div><div><b>${langTag(v.datum)}</b><br>${h([v.beginn,v.ende].filter(Boolean).join('–'))} Uhr</div></div>
 ${o.kopf?ab('Ziel',v.ziel)+((v.ichKann||[]).length?`<div style="margin-bottom:5px"><b>Ich kann …</b>${li(v.ichKann)}</div>`:'')+ab('Anschluss',v.vorher)+ab('Material',v.material):''}
 ${o.kop&&kop.length?`<p><b>Kopien:</b> ${kop.map(x=>h(x.datei.replace(/\.[a-z]{3,4}$/i,'').replace(/_/g,' ')+(x.anzahl?' ('+x.anzahl+')':''))).join(' · ')}</p>`:''}
 ${o.art==='liste'?v.phasen.map(phase).join(''):`<div class="tab" style="--sp:${sp.map(s=>(s[1]||rest)+'%').join(' ')}"><div class="r ko">${sp.map(s=>`<div>${s[0]}</div>`).join('')}</div>${v.phasen.map(z).join('')}</div>`}
 <div class="ende">${ab('Hausaufgabe',v.hausaufgabe)}${o.hin&&(v.hinweise||[]).length?`<div><b>Hinweise</b>${li(v.hinweise)}</div>`:''}</div>${o.notiz?'<div class="ende"><b>Notizen nach der Stunde</b>'+'<div class="linie"></div>'.repeat(4)+'</div>':''}`}

/* „Untereinander“ selbst auf Seiten verteilen. Hochformat: eine Spalte. Querformat: zwei Spalten je Seite (Wunsch Nutzer 01.01.2027). Die Phasen laufen links herunter, rechts weiter und
   auf der nächsten Seite wieder links. Passt eine Phase nicht mehr ganz, kommt nur ihr Tafelbild in die nächste Spalte
   („weiter“ am Balken). Etwas kleinere Bilder nimmt es nur, wenn das eine ganze Seite spart. Maße = bedruckbarer Bereich in MacVerlauf.blatt. */
async function druckSpalten(quer){const d=$('druck'),stufen=quer?[92,86,80]:[54,50];for(const i of d.querySelectorAll('img')){if(!i.style.aspectRatio&&i.naturalWidth)i.style.aspectRatio=i.naturalWidth+'/'+i.naturalHeight}
 const alles=[...d.children];d.classList.add(quer?'sp2':'ho','mess');let sp=[],c=null;
 const seite=()=>{const s=document.createElement('div');s.className='seite';s.innerHTML='<div class="spalten">'+'<div class="spa"></div>'.repeat(quer?2:1)+'</div>';d.append(s);sp=[...s.querySelectorAll('.spa')];return s};
 const neu=()=>{if(!sp.length)seite();c=sp.shift()},passt=()=>c.scrollHeight<=c.clientHeight+1;
 const fest=e=>e.matches('.bi,.paar,.klein,.uhr,.bar,li,p,h1,h2,img,svg,mjx-container,.linie')||!e.firstElementChild;
 /* Sehr langer Absatz (z. B. Hörtext): zwischen zwei Wörtern trennen. */
 const lang=e=>e.matches('p,li,div:not(.bi,.paar,.klein,.linie,.uhr,.bar)')&&e.textContent.length>600&&!e.querySelector('p,li,div');
 const absatz=e=>{const r=e.cloneNode(false);while(!passt()&&e.lastChild){const t=e.lastChild;if(t.nodeType===3&&t.data.length>40){const w=t.data.split(/(?<=\s)/);let a=0,b=w.length;while(a<b){const m=(a+b+1)>>1;t.data=w.slice(0,m).join('');if(passt())a=m;else b=m-1}
   if(a){t.data=w.slice(0,a).join('');r.prepend(w.slice(a).join(''));break}t.data=w.join('')}r.prepend(t)}
  if(e.textContent.trim().length<40){e.append(...r.childNodes);return null}return r};
 /* Schiebt so viel vom Ende von n in eine Kopie, bis n passt. Ergebnis: die Kopie oder null, wenn nichts von n bleiben kann. */
 const teilen=n=>{if(lang(n))return absatz(n);const r=n.cloneNode(false),fix=n.querySelector(':scope>.uhr,:scope>.bar');while(!passt()){const l=n.lastElementChild;if(!l||l===fix)break;r.prepend(l)}
  const e=r.firstElementChild;if(e&&(!fest(e)||lang(e))){n.append(e);const x=passt()?null:teilen(e);if(x)r.prepend(x);else if(!passt())r.prepend(e)}
  const l=n.lastElementChild;if(l&&(l.tagName==='B'||l.matches('.zus')&&l.querySelector('h2')&&n.matches('.inn,.phase')))r.prepend(l);
  if(!n.lastElementChild||n.lastElementChild===fix)return n.append(...[...r.children]),null;
  if(fix){const u=fix.cloneNode(true);u.innerHTML=`<b>${fix.querySelector('b').textContent}</b>${quer?'<br>':'<span>'}weiter${quer?'':'</span>'}`;r.prepend(u)}return r};
 const kleiner=n=>{const b=[...n.querySelectorAll('.bi:not(.paar .bi)')];for(const w of stufen.filter(w=>w<parseInt(d.style.getPropertyValue('--bi')))){b.forEach(x=>x.style.width=w+'%');if(passt())return true}b.forEach(x=>x.style.width='');return false};
 const setzen=weit=>{const teile=alles.map(x=>x.cloneNode(true));d.style.setProperty('--bi',weit+'%');d.innerHTML='';sp=[];
 if(teile[0].classList.contains('oben'))seite().prepend(teile.shift());neu();
 for(let n of teile){if(!n.textContent.trim()&&!n.querySelector('img,.linie'))continue;
  for(let k=0;n&&k<12;k++){c.append(n);if(passt()||kleiner(n))break;
   const leer=n===c.firstElementChild,ganz=n.cloneNode(true),r=teilen(n);
   /* Text einer Phase nur trennen, wenn sie allein nicht in eine Spalte passt. */
   if(r&&(leer||!r.querySelector('.txt'))){n=r;neu();continue}
   /* Ein einzelner Absatz, höher als die Spalte: kleinere Schrift statt abgeschnitten. */
   if(leer){for(const f of [.9,.8,.7,.6,.5]){n.style.fontSize=f+'em';if(passt())break}break}n.remove();neu();n=ganz}}return d.children.length};
 let gut=stufen[0],wenig=setzen(gut);for(const w of stufen.slice(1)){const n=setzen(w);if(n<wenig){wenig=n;gut=w}}setzen(gut);
 d.classList.remove('mess');await Promise.all([...d.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})))}
