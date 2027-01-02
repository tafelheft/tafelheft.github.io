/* Tafelbilder als PDF für die Schülerinnen und Schüler: von Hand oder automatisch als Datei in der eigenen Dropbox (fester Link).
   Einstellung je Klasse in plan.schuelerPdf = {zukunft, an, datei, link}. Eingefügte Schülerarbeiten bleiben ein graues Feld, bis sie freigegeben sind. */
const PDFBAU=(()=>{
 const masse=async b=>{const d=new DataView(await b.slice(0,65536).arrayBuffer());let p=2;while(p<d.byteLength-9){if(d.getUint8(p)!==0xff)break;const m=d.getUint8(p+1);if(m>=0xc0&&m<=0xcf&&![0xc4,0xc8,0xcc].includes(m))return{h:d.getUint16(p+5),w:d.getUint16(p+7)};p+=2+d.getUint16(p+2)}throw new Error('Ein Tafelbild konnte nicht gelesen werden.')};
 const text=t=>'<FEFF'+Array.from({length:t.length},(_,i)=>t.charCodeAt(i).toString(16).padStart(4,'0')).join('')+'>';
 /* bilder: JPEG-Blobs. seiten: [{h: Höhe, lagen: [[Bild, x, y, b, h], …], links: [{r:[x,y,b,h], seite} oder {r, url}]}], alles in Punkt von oben links,
    jede Seite 842 breit. marken (Lesezeichen): [{titel, seite}] */
 async function bauen(bilder,seiten,marken,titel){const teile=[],ort=[];let pos=0;const dazu=x=>{teile.push(x);pos+=typeof x==='string'?x.length:x.size},obj=(n,...t)=>{ort[n]=pos;dazu(n+' 0 obj\n');t.forEach(dazu);dazu('\nendobj\n')},z=v=>(+v).toFixed(2);
  const n=seiten.length,S=i=>5+2*i,B=i=>5+2*n+i,M=i=>5+2*n+bilder.length+i;dazu('%PDF-1.4\n');
  obj(1,`<</Type/Catalog/Pages 2 0 R${marken.length?'/Outlines 3 0 R/PageMode/UseOutlines':''}>>`);
  obj(2,`<</Type/Pages/Count ${n}/Kids[${seiten.map((_,i)=>S(i)+' 0 R').join(' ')}]>>`);
  obj(3,marken.length?`<</Type/Outlines/Count ${marken.length}/First ${M(0)} 0 R/Last ${M(marken.length-1)} 0 R>>`:'<<>>');obj(4,`<</Title ${text(titel)}/Producer(Tafelheft)>>`);
  seiten.forEach((s,i)=>{const c=s.lagen.map(([,x,y,b,h],j)=>`q ${z(b)} 0 0 ${z(h)} ${z(x)} ${z(s.h-y-h)} cm /B${j} Do Q`).join('\n'),
    an=(s.links||[]).map(l=>`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${z(l.r[0])} ${z(s.h-l.r[1]-l.r[3])} ${z(l.r[0]+l.r[2])} ${z(s.h-l.r[1])}]${l.url?`/A<</S/URI/URI(${l.url.replace(/[()\\]/g,'\\$&')})>>`:`/Dest[${S(l.seite)} 0 R/Fit]`}>>`).join('');
   obj(S(i),`<</Type/Page/Parent 2 0 R/MediaBox[0 0 842 ${z(s.h)}]/Resources<</XObject<<${s.lagen.map((l,j)=>`/B${j} ${B(l[0])} 0 R`).join('')}>>>>${an?`/Annots[${an}]`:''}/Contents ${S(i)+1} 0 R>>`);
   obj(S(i)+1,`<</Length ${c.length}>>stream\n${c}\nendstream`)});
  for(const[i,b]of bilder.entries()){const{w,h}=await masse(b);obj(B(i),`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.size}>>stream\n`,b,'\nendstream')}
  marken.forEach((m,i)=>obj(M(i),`<</Title ${text(m.titel)}/Parent 3 0 R/Dest[${S(m.seite)} 0 R/Fit]${i?`/Prev ${M(i-1)} 0 R`:''}${i<marken.length-1?`/Next ${M(i+1)} 0 R`:''}>>`));
  const x=pos,l=ort.length;dazu(`xref\n0 ${l}\n0000000000 65535 f \n`+ort.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${l}/Root 1 0 R/Info 4 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(teile,{type:'application/pdf'})}
 return{bauen,masse}})();

/* ---------- Heftseiten im PDF (02.01.2027): aufgebaut wie die Schüler-Webseite der iPad-App ----------
   „Alle Stunden“: Startseite, die Monate mit Stunden, je Thema eine Seite, dann die Tafelbilder; rechts überall die Reiter.
   Ein Thema: vorn die Unterthemen mit allen Stunden, dann die Tafelbilder. Eine einzelne Stunde: nur die Tafelbilder (ohne diesen Teil).
   Die Seiten kommen aus heftSeite() und werden aus dem fertigen Aufbau auf eine Zeichenfläche gemalt: das geht in jedem Browser gleich. */
const PDFHEFT=(()=>{
 const B=1440,H=886,F=842/B,TB=[1270,782];
 /* l: Auswahl [{s,seiten}], tid: nur dieses Thema. → {vorn:[{el,name}], tafel:[{el,vor,nach,s}]}; jedes el trägt an seinen Links data-z (Ziel) */
 function seiten(k,l,tid){const p=k.plan,altS=STUNDEN.get(k.id),altO=ORT,vorn=[],tafel=[];
  const seite=(teil,monat)=>{ORT={art:'heft',id:k.id,teil,monat};const d=document.createElement('div');d.innerHTML=heftSeite(k);const e=d.querySelector('.seiteH');if(tid)e.querySelectorAll('.reiter button').forEach(b=>b.dataset.a!==tid&&b.remove());return e};
  /* nur was im PDF ist: künftige Stunden dürfen auch in Listen und Daten nicht auftauchen */
  STUNDEN.set(k.id,l.map(x=>x.s));
  try{
   if(tid)themaListe(k,l,p.themen.find(t=>t.id===tid),seite).forEach((el,i)=>vorn.push({el,name:i?'':'th:'+tid}));
   else{const e=seite('start'),g=Object.values(GRUSS).find(x=>x[0]===String(p.begruessung).trim()),gr=e.querySelector('.begr .titel span');if(g&&gr)gr.textContent='\u00a0'+g[1]+'\u00a0';const leer=e.querySelector('.leerF');if(leer)leer.textContent='Die Themen folgen.';vorn.push({el:e,name:'start'});
    const a=letzte(k.id),da=new Set(l.map(x=>monatsPlatz(p,x.s.datum)));for(let i=0;i<13;i++)if(da.has(i)){const m=seite('stunden',i);m.querySelector('.vorn').remove();vorn.push({el:m,name:'m'+i,akt:i===monatsPlatz(p,a&&a.datum)})}
    for(const t of p.themen)vorn.push({el:seite(t.id),name:'th:'+t.id})}
   for(const x of l)x.seiten.forEach((_,i)=>{const t=p.themen.find(t=>t.id===x.s.tid),e=seite(t?t.id:'start'),n=x.seiten.length;if(!t)e.querySelectorAll('.reiter .an').forEach(b=>b.classList.remove('an'));
    e.querySelector('.blatt').outerHTML=`<div class="blatt" style="padding:14px 4px 14px 14px;align-items:center;justify-content:center;gap:10px"><div class="tb" style="position:relative;width:${TB[0]}px;height:${TB[1]}px;flex:none;background:#fff;box-shadow:0 4px 14px rgba(16,32,43,.3)"></div>${n>1?`<div style="display:flex;align-items:center;background:#fff;border-radius:22px;padding:0 6px;font:700 20px/44px Klar">${[[i?'vor':'','‹'],['',`${i+1} / ${n}`],[i<n-1?'nach':'','›']].map(([z,s],j)=>`<span ${z?`data-z="${z}"`:''} style="min-width:${j===1?70:52}px;text-align:center;${j===1?'':'font-size:30px;font-weight:400;'+(z?'':'color:#c4ced6')}">${s}</span>`).join('')}</div>`:''}</div>`;
    tafel.push({el:e,s:x.s,erste:!i,thema:t?'th:'+t.id:'start'})});
  }finally{if(altS)STUNDEN.set(k.id,altS);else STUNDEN.delete(k.id);ORT=altO}
  for(const{el}of[...vorn,...tafel])el.querySelectorAll('button').forEach(b=>{const d=b.dataset,z=d.t==='teil'?d.a==='start'?'start':d.a==='stunden'?'mon':'th:'+d.a:d.t==='monat'?'m'+d.n:d.t==='seite'?'s:'+d.n:'';if(z)b.dataset.z=z});
  return{vorn,tafel}}
 /* Ein Thema: Unterthemen mit ihren Stunden darunter; bei vielen Stunden zwei Spalten, dann weitere Seiten */
 function themaListe(k,l,t,seite){const gr=t.unterthemen.map(u=>({n:u.name,c:u.aktuell?'an':u.erledigt?'fertig':'',l:l.filter(x=>x.s.uid===u.id)})),rest=l.filter(x=>!t.unterthemen.some(u=>u.id===x.s.uid));if(rest.length)gr.push({n:gr.length?'Weitere Stunden':'Stunden',c:'rest',l:rest});
  const HOCH=640,KOPF=56,ZEILE=46,LUFT=10,kopf=g=>`<div class="ut ${g.c}" style="flex:none;height:${KOPF}px;min-height:0;gap:20px;--sch:40px;--kr:38px;${g.c==='rest'?'padding-left:78px':''}">${g.c==='rest'?'':`<span class="kr">${g.c==='fertig'?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.800"/><path d="M7 12.300l3.500 3.500L17.300 8.600"/></svg>':''}</span>`}<span class="name" style="align-self:center">${h(g.n)}</span></div>`,
   zeile=s=>`<button data-t="seite" data-n="${s.seite}" style="display:flex;align-items:center;gap:16px;height:${ZEILE}px;width:100%;flex:none;padding:0 20px 0 78px"><time style="flex:none;min-width:104px;font:700 22px/1 Klar;color:var(--komm)">${h(s.datum?kurzDatum(s.datum):'')}</time><span style="flex:1;min-width:0;font:34px/${ZEILE}px var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${h(s.titel||'Stunde')}</span></button>`;
  const sp=[['',0]];let s=sp[0];const neu=()=>sp.push(s=['',0]);
  for(const g of gr){const luft=s[1]?LUFT:0;if(s[1]+luft+KOPF+(g.l.length?ZEILE:0)>HOCH)neu();else if(luft){s[0]+=`<div style="flex:none;height:${LUFT}px"></div>`;s[1]+=LUFT}s[0]+=kopf(g);s[1]+=KOPF;for(const x of g.l){if(s[1]+ZEILE>HOCH){neu();s[0]+=kopf(g);s[1]+=KOPF}s[0]+=zeile(x.s);s[1]+=ZEILE}}
  const zwei=sp.length>1?2:1,aus=[];for(let i=0;i<sp.length;i+=zwei){const e=seite(t.id);e.querySelector('.themaT').outerHTML=`<section class="karteH" style="flex:1;min-height:0;padding:18px 24px;display:flex;gap:28px">${sp.slice(i,i+zwei).concat(zwei>1&&i+1>=sp.length?[['']]:[]).map(x=>`<div style="flex:1 1 0;min-width:0;display:flex;flex-direction:column">${x[0]}</div>`).join('')}</section>`;aus.push(e)}return aus}

 /* ---- Aufbau → Zeichenfläche ---- */
 const passend=(e,platz)=>{const f=platz/e.scrollHeight;if(f>=1||!(f>0))return;e.style.transformOrigin='0 0';e.style.transform=`scale(${f.toFixed(4)})`;e.style.width=(100/f).toFixed(2)+'%';e.style.flex='none'};
 function einpassen(w){const innen=e=>{const c=getComputedStyle(e);return e.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom)};
  const f=w.querySelector('.fahrplan');if(f){f.style.zoom=1;f.style.flex='none';const q=f.parentNode.getBoundingClientRect();passend(f,q.bottom-20-f.getBoundingClientRect().top)}
  const r=w.querySelector('.register');if(r)passend(r,innen(r.parentNode));
  for(const e of w.querySelectorAll('.wichtig,.links,.themaT'))if(e.scrollHeight>e.clientHeight+1){const c=getComputedStyle(e),d=document.createElement('div');d.style.cssText=`display:${c.display};flex-direction:column;gap:${c.gap};grid-template-columns:1fr 1fr;flex:none;width:100%`;if(c.display==='grid')e.style.display='block';d.append(...e.childNodes);e.append(d);passend(d,innen(e))}}
 function malen(w,Z){const k=document.createElement('canvas'),c=k.getContext('2d'),o=w.getBoundingClientRect(),px=v=>parseFloat(v)||0,sicht=f=>f&&f!=='transparent'&&!/, 0\)$/.test(f);k.width=B*Z;k.height=H*Z;c.setTransform(Z,0,0,Z,-o.left*Z,-o.top*Z);
  const rund=(x,y,b,h,r)=>{r=r.map(q=>Math.max(0,Math.min(q,b/2,h/2)));c.beginPath();c.moveTo(x+r[0],y);c.arcTo(x+b,y,x+b,y+h,r[1]);c.arcTo(x+b,y+h,x,y+h,r[2]);c.arcTo(x,y+h,x,y,r[3]);c.arcTo(x,y,x+b,y,r[0]);c.closePath()};
  const kasten=(s,r,f)=>{const ecke=v=>v.includes('%')?r.width*px(v)/100:px(v)*f,e=[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius].map(ecke);
   if(sicht(s.backgroundColor)){const m=/^(rgba?\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px/.exec(s.boxShadow);c.save();if(m){c.shadowColor=m[1];c.shadowOffsetX=px(m[2])*Z;c.shadowOffsetY=px(m[3])*Z;c.shadowBlur=px(m[4])*Z}c.fillStyle=s.backgroundColor;rund(r.left,r.top,r.width,r.height,e);c.fill();c.restore()}
   const t=px(s.borderTopWidth)*f;if(t&&s.borderTopStyle!=='none'&&sicht(s.borderTopColor)){c.strokeStyle=s.borderTopColor;c.lineWidth=t;rund(r.left+t/2,r.top+t/2,r.width-t,r.height-t,e.map(q=>Math.max(0,q-t/2)));c.stroke()}};
  const zeichen=(e,s,r,f)=>{const v=(e.getAttribute('viewBox')||'0 0 24 24').split(/[\s,]+/).map(Number),l=px(s.paddingLeft)*f,t=px(s.paddingTop)*f,b=r.width-l-px(s.paddingRight)*f,h=r.height-t-px(s.paddingBottom)*f,m=Math.min(b/v[2],h/v[3]);if(!(m>0))return;
   c.save();c.translate(r.left+l+(b-v[2]*m)/2-v[0]*m,r.top+t+(h-v[3]*m)/2-v[1]*m);c.scale(m,m);
   for(const q of e.querySelectorAll('path,circle,rect,ellipse,text')){const a=n=>px(q.getAttribute(n)),y=getComputedStyle(q);
    if(q.tagName==='text'){c.fillStyle=y.fill;c.font='26px '+DESIGNS[designJetzt()][2];c.textAlign='center';c.fillText(q.textContent,a('x'),a('y'));c.textAlign='left';continue}
    let p;if(q.tagName==='path')p=new Path2D(q.getAttribute('d'));else{p=new Path2D();if(q.tagName==='rect'){const x=a('x'),z=a('y'),w=a('width'),u=a('height'),n=Math.min(a('rx'),w/2,u/2);p.moveTo(x+n,z);p.arcTo(x+w,z,x+w,z+u,n);p.arcTo(x+w,z+u,x,z+u,n);p.arcTo(x,z+u,x,z,n);p.arcTo(x,z,x+w,z,n);p.closePath()}else{const rx=q.tagName==='circle'?a('r'):a('rx'),ry=q.tagName==='circle'?a('r'):a('ry');p.ellipse(a('cx'),a('cy'),rx,ry,0,0,7)}}
    if(y.fill!=='none'){c.fillStyle=y.fill;c.fill(p)}if(y.stroke!=='none'){c.strokeStyle=y.stroke;c.lineWidth=px(y.strokeWidth);c.lineCap=y.strokeLinecap;c.lineJoin=y.strokeLinejoin;c.stroke(p)}}c.restore()};
  const schrift=(n,s,f,rechts)=>{const t=n.data;if(!t.trim())return;c.font=`${s.fontStyle} ${s.fontWeight} ${px(s.fontSize)*f}px ${s.fontFamily}`;c.fillStyle=s.color;const fett=px(s.webkitTextStrokeWidth)*f,g=document.createRange(),muster=px(s.letterSpacing)?/\S/g:/nowrap|pre$/.test(s.whiteSpace)?/\S.*\S|\S/gs:/\S+/g;
   for(const m of t.matchAll(muster)){g.setStart(n,m.index);g.setEnd(n,m.index+m[0].length);const q=g.getClientRects()[0];if(!q)continue;let w=m[0].replace(/\s+/g,' ');if(q.left+c.measureText(w).width>rechts+1){while(w&&q.left+c.measureText(w+'…').width>rechts)w=w.slice(0,-1);w=w.trimEnd()+'…'}
    const y=q.top+(q.height-(a=>a.fontBoundingBoxAscent+a.fontBoundingBoxDescent)(c.measureText(w)))/2+c.measureText(w).fontBoundingBoxAscent;c.fillText(w,q.left,y);if(fett){c.strokeStyle=s.color;c.lineWidth=fett;c.lineJoin='round';c.strokeText(w,q.left,y)}}};
  const gehe=(e,f,rechts)=>{const s=getComputedStyle(e);if(s.display==='none')return;if(s.transform!=='none')f*=px(s.transform.slice(7));const r=e.getBoundingClientRect();kasten(s,r,f);if(e.tagName.toLowerCase()==='svg')return zeichen(e,s,r,f);
   if(s.overflowX!=='visible')rechts=Math.min(rechts,r.right);
   for(const v of['::before','::after']){const q=getComputedStyle(e,v),b=px(q.borderLeftWidth)*f;if(q.content==='none'||q.content==='normal'||q.display==='none'||!b||q.position!=='absolute')continue;const x=r.left+px(q.left)*f+b/2,y=r.top+px(q.top)*f;c.save();c.strokeStyle=q.borderLeftColor;c.lineWidth=b;if(q.borderLeftStyle==='dashed')c.setLineDash([b*2.2,b*1.8]);c.beginPath();c.moveTo(x,y);c.lineTo(x,y+px(q.height)*f);c.stroke();c.restore()}
   for(const n of e.childNodes)if(n.nodeType===3)schrift(n,s,f,rechts);else if(n.nodeType===1)gehe(n,f,rechts)};
  gehe(w,1,1e6);return k}

 /* → {bilder, seiten} für PDFBAU; tafelBilder: JPEG je Tafelbild */
 async function malenAlle(k,S,tafelBilder,weg){const d=document.createElement('div'),bilder=[],aus=[],V=S.vorn.length,ziel=new Map(),fest=new Map(),schnitt=e=>{const o=d.getBoundingClientRect(),q=e.getBoundingClientRect();return[(q.left-o.left)*F,(q.top-o.top)*F,q.width*F,q.height*F]};
  S.vorn.forEach((v,i)=>{if(v.name)ziel.set(v.name,i);if(v.akt)ziel.set('mon',i)});S.tafel.forEach((v,i)=>{if(v.erste)ziel.set('s:'+v.s.seite,V+i)});if(!ziel.has('start'))ziel.set('start',0);
  d.dataset.farbe=k.plan.farbschema;d.style.cssText=`position:fixed;left:0;top:0;width:${B}px;height:${H}px;visibility:hidden;pointer-events:none;z-index:-1`;d.setAttribute('aria-hidden','true');document.body.append(d);
  try{const familien=new Set([...DESIGNS[designJetzt()].slice(1),'Klar',...[k.plan.schriftTitel,k.plan.schriftUeberschrift].map(x=>(SCHRIFT[x]||SCHRIFT.madi)[1]).filter(x=>!x.includes('('))]);await Promise.all([...[...familien].map(f=>document.fonts.load('40px '+f)),document.fonts.load('700 20px Klar')]);
   const bild=async(el)=>{el.style.cssText='left:0;top:0;transform:none;outline:0';d.replaceChildren(el);einpassen(el);const c=malen(el,1.6),tb=el.querySelector('.tb'),b=await new Promise((ja,nein)=>c.toBlob(x=>x?ja(x):nein(new Error('Eine Seite konnte nicht gemalt werden.')),'image/jpeg',.9));c.width=c.height=0;
    return{nr:bilder.push(b)-1,tb:tb&&schnitt(tb),links:[...[...el.querySelectorAll('[data-z]')].map(e=>({r:schnitt(e),z:e.dataset.z})),...[...el.querySelectorAll('a[href]')].map(e=>({r:schnitt(e),url:new URL(e.href).href}))]}};
   const alle=[...S.vorn,...S.tafel];for(const[i,v]of alle.entries()){if(weg&&weg())return null;/* gleicher Rahmen (Thema, Seite 1 / 3): nur einmal malen */const s=v.el.outerHTML;let m=fest.get(s);if(!m)fest.set(s,m=await bild(v.el));
    const lagen=[[m.nr,0,0,842,H*F]];if(i>=V)lagen.push([-1-(i-V),...m.tb]);
    aus.push({h:H*F,lagen,links:[...m.links,...(v.zonen||[]).map(q=>({z:q.art==='klasse'?'start':v.thema,r:[m.tb[0]+(q.x0-12)/2000*m.tb[2],m.tb[1],(q.x1-q.x0+24)/2000*m.tb[2],80/1231*m.tb[3]]}))].map(l=>l.url?l:{r:l.r,seite:l.z==='vor'?i-1:l.z==='nach'?i+1:ziel.get(l.z)}).filter(l=>l.url||l.seite!=null&&l.seite!==i)})}
   const n=bilder.length;for(const s of aus)for(const l of s.lagen)if(l[0]<0)l[0]=n-1-l[0];return{bilder:[...bilder,...tafelBilder],seiten:aus}}finally{d.remove()}}
 return{seiten,malenAlle}})();

/* ---------- Seiten zeichnen: die Tafel in einem unsichtbaren zweiten Rahmen (tafel-kopf.html), sie speichert dort nie ---------- */
let TH_MALEN=null;window.malen=()=>TH_MALEN;
async function malerAuf(id,klein){if(TH_MALEN&&BILDM&&!klein)bilderZu();if(TH_MALEN)throw new Error('Es wird gerade schon ein PDF erstellt. Bitte warte kurz.');
 const urls=[],r=document.createElement('iframe');r.id='malen';r.tabIndex=-1;r.setAttribute('aria-hidden','true');const zu=()=>{TH_MALEN=null;r.remove();urls.forEach(u=>URL.revokeObjectURL(u))};
 TH_MALEN={kurs:()=>klein?'':klasse(id).plan.kurs,start:()=>null,nurStift:()=>true,speichere(){},bild(){},zurueck(){},neueStunde(){}};
 try{await SCHREIB.catch(()=>{});const e=await DB.lies('tafeln',id);if(!e)throw new Error('In dieser Klasse gibt es noch keine Tafelbilder.');
  const d=JSON.parse(e.text),da=new Set();d.bilder={};d.bilderAusDateien=true;for(const[n,b]of await DB.bilder(id)){const u=URL.createObjectURL(b);urls.push(u);d.bilder[n]=u;da.add(n)}
  const start=JSON.stringify(d);TH_MALEN.start=()=>start;
  await new Promise((ja,nein)=>{const uhr=setTimeout(()=>nein(new Error('Die Tafel konnte nicht geladen werden.')),20000);TH_MALEN.bereit=()=>{clearTimeout(uhr);ja()};r.src='tafel.html';document.body.append(r)});
  const T=r.contentWindow.__tafel,p=klasse(id).plan;if(p.themen.length)T.planAbgleich(themenNamen(p));
  return{zu,da,T,text:T.jetztSpeichern(),schluessel:l=>T.seitenSchluessel(l),bild:async i=>dataZuBlob((await T.seitenBilder([i],1600,.82,false,true))[0])}}catch(x){zu();throw x}}

/* ---------- Seite „Tafelbilder“: Miniaturen aller Seiten einer Klasse, nach Monaten (Wunsch 02.01.2027) ----------
   Gezeichnet wird nur, was zu sehen ist, und jede Seite nur einmal (Schlüssel = Inhalt). Ein PDF hat Vorrang und schließt das Zeichenfenster. */
const MINIB=new Map();let BILDM=null,BILDV='';
function bilderZu(){if(BILDM){const b=BILDM;BILDM=null;b.aus=true;if(b.io)b.io.disconnect();if(b.M)b.M.zu()}}
function bilderSeite(k){const l=stunden(k.id),heute=iso(new Date()),akt=letzte(k.id),T=[];let monat=null;
 const kachel=(i,s,n)=>{const d=s&&vonIso(s.datum),m=d?d.toLocaleDateString('de-DE',{month:'long',year:'numeric'}):s?'Ohne Datum':'Lose Seiten',da=!!akt&&s===akt&&s.datum<=heute&&!n;
  if(m!==monat){T.push(`${monat===null?'':'</div>'}<h3>${h(m)}</h3><div class="bg">`);monat=m}
  T.push(`<button class="bk ${da?'akt':''}" data-t="seite" data-id="${k.id}" data-n="${i}" data-b="${i}"><i></i><span class="bd"><b>${h(d?kurzDatum(s.datum):'Seite '+(i+1))}</b>${da?`<em>${s.datum===heute?'Heute':'Zuletzt'}</em>`:''}</span><small>${h(s?n?`Seite ${n+1} von ${s.seiten}`:s.titel||'Stunde':'')}</small></button>`)};
 for(let i=0;i<(l[0]?l[0].seite:0);i++)kachel(i,null,0);for(const s of l)for(let n=0;n<s.seiten;n++)kachel(s.seite+n,s,n);
 const neu=`<button class="bk neu" data-t="neueStunde" data-id="${k.id}"><i>${Z24(ZEICHEN.plus)}</i><span class="bd"><b>Neues Tafelbild</b></span><small>Datum und Thema wählen</small></button></div>`;
 return`<div class="blattS rolle bilder" ${farbe(k.id)}><div class="oben">${schwung('madi','Tafelbilder','gruss plan')}</div><span class="luecke"></span><span class="tagD">${h(k.plan.kurs)}</span></div>${l.length?'':'<p class="neben">Hier sammeln sich alle Tafelbilder dieser Klasse. Leg das erste an.</p><div class="bg">'}${T.join('')}${neu}</div>`}
/* nach jedem Zeichnen der Seite: Bilder einsetzen und fehlende malen */
function bilderMalen(){const an=!TAFEL&&ORT.art==='bilder',b=$('app').querySelector('.bilder');if(!an||!b){bilderZu();BILDV='';return}
 const id=ORT.id,l=STUNDEN.get(id);if(BILDV!==id){BILDV=id;for(const[x,u]of MINIB)if(!x.startsWith(id+'|')){URL.revokeObjectURL(u);MINIB.delete(x)}const a=b.querySelector('.akt')||b.querySelector('.neu');if(a){const r=a.getBoundingClientRect(),q=b.getBoundingClientRect();b.scrollTop+=r.top-q.top-(q.height-r.height)/2}}
 if(!l||!l.length)return bilderZu();if(BILDM&&BILDM.l===l){BILDM.neu(b);return}bilderZu();
 const B=BILDM={l,reihe:[],keys:null,setze(x){const u=B.keys&&MINIB.get(id+'|'+B.keys[+x.dataset.b]);if(u&&!x.da){x.da=1;x.firstChild.style.backgroundImage=`url(${u})`;x.classList.add('fertig')}return!!u},
  neu(w){if(B.io)B.io.disconnect();B.reihe=[];B.io=new IntersectionObserver(z=>{for(const q of z){q.target.nah=q.isIntersecting;if(q.isIntersecting&&!q.target.da&&!B.setze(q.target))B.reihe.push(q.target)}B.los()},{root:w,rootMargin:'300px 0px'});w.querySelectorAll('[data-b]').forEach(x=>{B.setze(x);B.io.observe(x)})},
  async los(){if(B.malt||!B.keys)return;B.malt=true;while(B.reihe.length&&!B.aus){const x=B.reihe.shift();if(x.da||!x.nah||!x.isConnected||B.setze(x))continue;const i=+x.dataset.b,s=id+'|'+B.keys[i];
   try{const u=URL.createObjectURL(await dataZuBlob((await B.M.T.seitenBilder([i],560,.78,true,true))[0]));if(MINIB.has(s))URL.revokeObjectURL(u);else MINIB.set(s,u);B.setze(x)}catch(_){x.classList.add('fertig')}await new Promise(r=>setTimeout(r,8))}B.malt=false}};
 (async()=>{for(let n=0;n<40&&!B.aus;n++){try{const M=await malerAuf(id,true);if(B.aus){M.zu();return}B.M=M;B.keys=M.schluessel(JSON.parse(M.text).pages.map((_,i)=>i)).map(x=>TM.hash(x));const w=$('app').querySelector('.bilder');if(w)B.neu(w);return}catch(_){await new Promise(r=>setTimeout(r,1500))}}})()}

const fehltText=n=>n?`<p><b>Achtung:</b> ${n===1?'Ein Bild fehlt':n+' Bilder fehlen'} auf diesem Gerät. Die Stellen sind im PDF leer.</p>`:'';
const kommtNoch=s=>!s.datum||s.datum>iso(new Date());
/* was: 'alle' | 's:<Stunde>' | 't:<Thema>'. Alle Stunden: die neueste zuerst; ein Thema: der Reihe nach. */
function pdfAuswahl(text,was,zukunft){const d=JSON.parse(text),l=stundenAus(text).filter(s=>was==='alle'||(was[0]==='s'?s.id===was.slice(2):s.tid===was.slice(2))).filter(s=>was[0]==='s'||zukunft||!kommtNoch(s)).sort((a,b)=>(a.datum||'9')<(b.datum||'9')?-1:a.datum===b.datum?a.seite-b.seite:1);
 if(was==='alle')l.reverse();
 return l.map(s=>({s,seiten:Array.from({length:s.seiten},(_,i)=>s.seite+i).filter(i=>d.pages[i].img||(d.pages[i].strokes||[]).length)})).filter(x=>x.seiten.length)}
/* o: {was, zukunft, merken (gezeichnete Seiten aufheben), alt (Abdruck der letzten Fassung), weg() (abbrechen?), stand(n, von), ganz (nur zeichnen, wenn kein Bild fehlt)} → {blob, abdruck, fehlt} oder null */
async function pdfErzeugen(id,o){const M=await malerAuf(id);try{const l=pdfAuswahl(M.text,o.was,o.zukunft);/* wie auf der Webseite: der Reihe nach, älteste zuerst */l.sort((a,b)=>a.s.datum===b.s.datum?a.s.seite-b.s.seite:(a.s.datum||'9')<(b.s.datum||'9')?-1:1);const nr=l.flatMap(x=>x.seiten);if(!nr.length)throw new Error('Dafür gibt es noch keine Tafelbilder.');
  const seiten=JSON.parse(M.text).pages,fehlt=i=>[...bildIds(JSON.stringify({pages:[seiten[i]]}))].filter(b=>!M.da.has(b)),keys=M.schluessel(nr).map((k,i)=>TM.hash(k+'|1600|'+klasse(id).plan.kurs+'|'+fehlt(nr[i]).join())),titel='Tafelbilder '+klasse(id).plan.kurs;
  const luecken=new Set(nr.flatMap(fehlt)).size;if(o.ganz&&luecken)return{fehlt:luecken};
  const marken=[];let n=0;for(const x of l){marken.push({titel:[kurzDatum(x.s.datum),x.s.titel].filter(Boolean).join(' ')||'Stunde',seite:n});n+=x.seiten.length}
  /* mit Heftseiten (wie die Schüler-Webseite) außer bei einer einzelnen Stunde */
  const k=klasse(id),heft=o.was[0]==='s'?null:PDFHEFT.seiten(k,l,o.was[0]==='t'?o.was.slice(2):''),vorn=heft?heft.vorn.length:0;
  if(heft)heft.tafel.forEach((x,i)=>x.seite=nr[i]);
  if(vorn)marken.forEach(m=>m.seite+=vorn),marken.unshift({titel:o.was==='alle'?'Startseite':'Übersicht',seite:0});
  const abdruck=TM.hash(JSON.stringify([keys,marken,titel].concat(heft?['heft2',designJetzt(),k.plan.farbschema,...heft.vorn.map(x=>x.el.innerHTML),...heft.tafel.map(x=>x.s.tid)]:[])));if(o.alt===abdruck)return{abdruck,fehlt:luecken};
  const blobs=[],V='pdfseite/'+id;for(const[i,s]of nr.entries()){if(o.weg&&o.weg())return null;if(o.stand)o.stand(i+1,nr.length);
   let b=o.merken&&await DB.lies('werte',V+'/'+keys[i]);if(!b){b=await M.bild(s);if(o.merken)await DB.setze('werte',b,V+'/'+keys[i])}blobs.push(b)}
  if(o.merken){const gut=new Set(keys.map(k=>V+'/'+k));for(const k of await DB.tasten('werte',V))if(!gut.has(k))await DB.weg('werte',k)}
  let s;if(heft){/* erst jetzt: nach dem Malen sind die Schriften sicher da */heft.tafel.forEach(x=>x.zonen=M.T.kopfZonen(x.seite));s=await PDFHEFT.malenAlle(k,heft,blobs,o.weg);if(!s)return null}
  else{s={bilder:blobs,seiten:[]};for(const[i,b]of blobs.entries()){const m=await PDFBAU.masse(b),hoch=842*m.h/m.w;s.seiten.push({h:hoch,lagen:[[i,0,0,842,hoch]]})}}
  return{abdruck,fehlt:luecken,blob:await PDFBAU.bauen(s.bilder,s.seiten,marken,titel)}}finally{M.zu()}}

/* ---------- Fenster „Für Schüler“ ---------- */
const pdfDatei=t=>t.replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/Ä/g,'Ae').replace(/Ö/g,'Oe').replace(/Ü/g,'Ue').replace(/ß/g,'ss').normalize('NFD').replace(/[^A-Za-z0-9 ._-]/g,'').replace(/\s+/g,' ').trim()||'Klasse';
/* Der Abgleich kann das Klassen-Objekt ersetzen: immer das aktuelle nehmen */
const pdfPlan=async(k,neu)=>{k=klasse(k.id)||k;k.plan.schuelerPdf=Object.assign({},k.plan.schuelerPdf,neu);await klasseSichern(k)};
const zukunftFeld=(k,an)=>{const n=stunden(k.id).filter(kommtNoch).length;return`<label class="f"><input type="checkbox" name="zukunft" ${an?'checked':''}><span class="lang">Auch Stunden zeigen, die erst noch kommen${n?` (zurzeit ${n})`:''}</span></label>`};
async function schuelerFenster(k){if(!stunden(k.id).length)return hinweis('In dieser Klasse gibt es noch keine Tafelbilder.');const p=k.plan,c=p.schuelerPdf||{},l=stunden(k.id),s=letzte(k.id),db=CLOUD.zustand().dienst==='dropbox';
 const o=[['s:'+s.id,(s.datum===iso(new Date())?'Heute: ':'Letzte Stunde: ')+[kurzDatum(s.datum),s.titel].filter(Boolean).join(' ')],...p.themen.filter(t=>l.some(x=>x.tid===t.id)).map(t=>['t:'+t.id,'Thema: '+t.name]),['alle','Alle Stunden']];
 const r=await frage('PDF für Schüler · '+p.kurs,`<label class="f"><span>Was?</span>${wahl('was',o,o[0][0])}</label>${zukunftFeld(k,c.zukunft)}<p class="neben">„Alle Stunden“ ist aufgebaut wie ein Heft zum Durchklicken: mit Startseite, Monaten und Themen. Bei einem Thema stehen vorn die Unterthemen. Das PDF kannst du zum Beispiel bei itslearning hochladen.${c.an?' Das Häkchen gilt auch für den festen Dropbox-Link.':''}</p>`,[{t:'Abbrechen',w:0},...(db?[{t:c.an?'Dropbox-Link':'Fester Dropbox-Link …',w:2}]:[]),{t:'PDF erstellen',w:1,art:'voll'}]);
 if(!r||!r.wahl)return;if(!!r.zukunft!==!!c.zukunft)await pdfPlan(k,{zukunft:r.zukunft});
 if(r.wahl===2)return linkFenster(k);
 const e=await pdfErzeugen(k.id,{was:r.was,zukunft:r.zukunft,stand:(n,v)=>hinweis(`Seite ${n} von ${v} …`)}),t=p.themen.find(x=>'t:'+x.id===r.was),d=new File([e.blob],pdfDatei('Tafelbilder '+p.kurs+(t?' '+t.name:r.was==='alle'?'':' '+s.datum))+'.pdf',{type:'application/pdf'});
 const a=await frage('Das PDF ist fertig',`<p>${h(d.name)}, ${(d.size/1e6).toFixed(1).replace('.',',')} MB</p>${fehltText(e.fehlt)}<ol>${MOBIL?'<li>Tippe unten auf „Teilen“.</li><li>Wähle „In Dateien sichern“ und einen Ordner.</li>':'<li>Klicke unten auf „Speichern“.</li><li>Wähle einen Ordner. Fragt der Browser nicht danach, liegt die Datei unter „Downloads“.</li>'}<li>Lade die Datei dann dort hoch, wo deine Klasse sie findet.</li></ol>`,[{t:'Abbrechen',w:0},{t:MOBIL?'Teilen':'Speichern',w:1,art:'voll'}]);if(a&&a.wahl)await dateiTeilen(d)}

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
  const e=await DB.lies('tafeln',k.id),quelle=TM.hash(JSON.stringify([tafelAbdruck(e&&e.text),(await DB.bildNamen(k.id)).length,Object.assign({},k.plan,{schuelerPdf:0}),k.plan.klausuren.filter(x=>x.datum&&x.datum<iso(new Date())).length,!!c.zukunft,c.zukunft?0:stunden(k.id).filter(kommtNoch).length]));
  if(s.quelle===quelle||Date.now()-(s.zeit||0)<18e5)continue;if(!frei()||PDF_LAEUFT||TH_MALEN)return;
  try{if(!await pdfHochladen(k,{quelle,ganz:true,weg:()=>!frei()}))return}catch(x){console.warn('PDF:',x.message);if(['netz','anmelden','warten','voll'].includes(x.art))return}}}
