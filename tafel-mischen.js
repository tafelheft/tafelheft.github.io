/* Tafelseiten zusammenführen (27.12.2026). Ein Code für alle: Tafel (tafel.html), App (TafelMischen.swift) und Mac-Programm.
   Jede Seite hat eine feste Kennung `pid` und die Zeit der letzten Änderung `gz` (Millisekunden; fehlt = nie geändert seit der Umstellung).
   Gelöschte Seiten stehen als Grabstein in `weg` = {pid: Zeit}. Seiten von Claude tragen in `q` ihre Herkunft („Datum|Titel|Dateiname“).
   Regeln: nur in einer Fassung → bleibt; in beiden → die zuletzt geänderte; Grabstein neuer als die Seite → bleibt gelöscht.
   Zwei Geräte (02.01.2027): `u` = {Gerät: Zeit} sagt, welche Änderungen am Inhalt in dieser Fassung stecken (`gs` = `gz` beim letzten Stempel;
   weicht es ab, hat eine ältere App geändert → Gerät „alt“). Kennt keine der beiden Fassungen die Änderung der anderen, gehen beide nicht
   verloren: Die neuere steht auf der Seite, die andere in `zwei`. Die Person entscheidet (FassungenFenster), dann ist `zwei` weg.
   `wegU` = Uhr der Seite beim Löschen: Hat ein anderes Gerät sie geändert, ohne dass es beim Löschen bekannt war, bleibt sie. */
const TM=(()=>{
const hash=t=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
 return (4294967296*(2097151&b)+(a>>>0)).toString(36)};
/* Inhalt einer Seite ohne ihre Änderungszeit */
const inhalt=p=>{const q={};for(const k in p)if(k!=='gz'&&k!=='u'&&k!=='gs')q[k]=p[k];return JSON.stringify(q)};
/* Nur was auf der Seite zu sehen ist, ohne Kopfzeile und Verwaltung */
const KEIN={gz:1,u:1,gs:1,zwei:1,pid:1,st:1,q:1};
const nurSeite=p=>{const q={};for(const k of Object.keys(p).sort())if(!KEIN[k]&&p[k]!=null&&p[k]!==0)q[k]=p[k];return q};
const kontent=p=>JSON.stringify(nurSeite(p));
/* Uhr: Gerät → Zeit seiner letzten Änderung, die in dieser Fassung steckt */
const uhr=p=>p.gz&&p.gz!==p.gs?Object.assign({},p.u,{alt:Math.max(p.gz,(p.u&&p.u.alt)||0)}):p.u||{};
const deckt=(a,b)=>{for(const k in b)if(!((a[k]||0)>=b[k]))return false;return true};
const beide=(a,b)=>{const r=Object.assign({},a);for(const k in b)r[k]=Math.max(r[k]||0,b[k]);return r};
const sortiert=o=>Object.keys(o||{}).sort().map(k=>[k,o[k]]);
const leereSeite=()=>({bg:'karo',img:null,strokes:[],pid:'leer'});
const istLeer=p=>!p.st&&!p.img&&!(p.strokes||[]).length;
/* Kennungen ergänzen. Alte Seiten bekommen überall dieselbe (aus Bild, Stunde oder Inhalt), damit zwei alte Fassungen zusammenpassen. */
const ergaenzt=new WeakSet();/* Fassungen, denen Kennungen gefehlt haben */
function bereit(d){
 if(!d||typeof d!=='object'||!Array.isArray(d.pages))throw new Error('keine Tafelseiten');
 if(d.bilder&&Object.keys(d.bilder).length&&!d.bilderAusDateien)throw new Error('altes Format');
 if(!d.weg||typeof d.weg!=='object')d.weg={};
 const n={},da=new Set(d.pages.map(p=>p.pid).filter(Boolean));
 for(const p of d.pages){if(p.pid)continue;const k=p.img||(p.st&&p.st.id)||inhalt(p);let id;
  do{n[k]=(n[k]||0)+1;id='a'+hash(k+'#'+n[k])}while(da.has(id));da.add(id);p.pid=id;ergaenzt.add(d)}
 return d}
/* Stunde jeder Seite: '' = lose Seite vorn */
function plaetze(pages){const m=new Map();let st=null;pages.forEach((p,i)=>{if(p.st)st=p.st;if(!m.has(p.pid))m.set(p.pid,{p,st,b:st?String(st.id):'',i})});return m}
const abdruck=e=>e.b+'|'+inhalt(e.p);
/* Je Seite: m = Platz, Kopfzeile, Herkunft; k = Inhalt; u = Uhr */
function fingerabdruecke(pages){const m=new Map();for(const[id,e]of plaetze(pages))m.set(id,{m:e.b+'|'+JSON.stringify([e.p.st||null,e.p.q||null]),k:kontent(e.p)+(e.p.zwei?JSON.stringify(e.p.zwei):''),u:uhr(e.p)});return m}
/* Vor dem Speichern: geänderte Seiten bekommen die Zeit, verschwundene einen Grabstein. Gibt die neuen Fingerabdrücke zurück. */
function stempeln(pages,basis,weg,jetzt,geraet,wegU){
 const da=new Set();for(const p of pages){if(!p.pid||da.has(p.pid))p.pid='s'+jetzt.toString(36)+Math.random().toString(36).slice(2,8);da.add(p.pid)}
 const neu=fingerabdruecke(pages);
 for(const p of pages){const v=basis.get(p.pid),n=neu.get(p.pid);if(v&&v.m===n.m&&v.k===n.k)continue;
  const u=uhr(p);p.gz=Math.max(jetzt,(p.gz||0)+1,(weg[p.pid]||0)+1);
  if(!v||v.k!==n.k)p.u=Object.assign({},u,{[geraet||'hier']:p.gz});else p.u=u;/* nur die Kopfzeile: kein neuer Inhalt */
  p.gs=p.gz;n.u=p.u}
 for(const[id,v]of basis)if(!da.has(id)){weg[id]=Math.max(jetzt,weg[id]||0);if(wegU)wegU[id]=v.u||{}}
 return neu}
const zuletzt=d=>{let z=0;for(const p of d.pages)z=Math.max(z,p.gz||0);for(const k in d.weg)z=Math.max(z,d.weg[k]);return z};
function mischen(a,b){
 bereit(a);bereit(b);
 const A=plaetze(a.pages),B=plaetze(b.pages),weg=Object.assign({},b.weg);
 for(const k in a.weg)weg[k]=Math.max(a.weg[k],weg[k]||0);
 const alt=Math.max(zuletzt(a),zuletzt(b))-400*864e5;for(const k in weg)if(weg[k]<alt)delete weg[k];
 const wegU={};for(const k in weg){const x=(a.wegU||{})[k],y=(b.wegU||{})[k];if(!x&&!y)continue;
  const u=(a.weg[k]||0),v=(b.weg[k]||0);if(u!==v){const z=u>v?x:y;if(z)wegU[k]=z}else wegU[k]=x&&y?beide(x,y):x||y}
 const neuer=(x,y)=>{const u=x.p.gz||0,v=y.p.gz||0;if(u!==v)return u>v?x:y;
  const s=abdruck(x),t=abdruck(y);if(s===t)return x;return s.length!==t.length?(s.length>t.length?x:y):(s>t?x:y)};
 const wahl=id=>{const x=A.get(id),y=B.get(id);if(!x||!y)return x||y;
  const n=neuer(x,y),ux=uhr(x.p),uy=uhr(y.p),xy=deckt(ux,uy),yx=deckt(uy,ux);
  let i=n,zwei=null,u=null;
  if(xy!==yx)i=xy?x:y;/* eine Fassung kennt die andere: ihr Inhalt gilt */
  else if(!xy){/* beide geändert, ohne voneinander zu wissen */
   const v=n===x?y:x,k=kontent(n.p),da=new Set([k]),un=n===x?ux:uy,uv=n===x?uy:ux;zwei=[];u=beide(ux,uy);
   const dazu=f=>{const c=kontent(f);if(!da.has(c)){da.add(c);zwei.push(f)}};
   /* Offene Fassungen: weg nur, wenn die andere Seite sie kannte und nicht mehr hat (= entschieden oder weitergeschrieben) */
   const hat=(s,f)=>(s.zwei||[]).some(g=>kontent(g)===kontent(f));
   for(const f of n.p.zwei||[])if(hat(v.p,f)||!deckt(uv,f.u||{}))dazu(f);
   dazu(Object.assign(nurSeite(v.p),v.p.st?{st:v.p.st}:{},{u:uv}));
   for(const f of v.p.zwei||[])if(hat(n.p,f)||!deckt(un,f.u||{}))dazu(f);
   zwei.sort((f,g)=>{const r=JSON.stringify(f),t=JSON.stringify(g);return r<t?-1:r>t?1:0})}
  if(i===n&&!u)return n;
  const p=Object.assign({},i.p,{gz:n.p.gz,gs:n.p.gz,u:u||uhr(i.p)});delete p.zwei;
  if(u?zwei.length:i.p.zwei)p.zwei=u?zwei:i.p.zwei;
  if(i!==n){delete p.st;if(n.p.st)p.st=n.p.st}
  const alt=x.p;if(inhalt(p)===inhalt(alt)&&p.gz===alt.gz&&p.gs===alt.gs&&JSON.stringify(sortiert(p.u))===JSON.stringify(sortiert(alt.u)))return{p:alt,st:n.st,b:n.b,i:n.i};
  return{p,st:n.st,b:n.b,i:n.i}};
 const tot=(id,e)=>weg[id]>=(e.p.gz||0)&&(!wegU[id]||deckt(wegU[id],uhr(e.p)));
 const lebt=new Map();for(const id of new Set([...A.keys(),...B.keys()])){const e=wahl(id);if(!tot(id,e))lebt.set(id,e)}
 /* Reihenfolge aus der neueren Fassung; Seiten, die nur die andere hat, hinter ihren Vorgänger in derselben Stunde. */
 const [vorn,hinten]=zuletzt(a)>=zuletzt(b)?[a,b]:[b,a],st=new Map();
 const stunden=new Map([['',[]]]);
 const reihe=e=>{let r=stunden.get(e.b);if(!r)stunden.set(e.b,r=[]);return r};
 const drin=new Set();for(const p of vorn.pages){const e=lebt.get(p.pid);if(e&&!drin.has(p.pid)){reihe(e).push(p.pid);drin.add(p.pid)}}
 hinten.pages.forEach((p,i)=>{const e=lebt.get(p.pid);if(!e||drin.has(p.pid))return;const r=reihe(e);let z=-1;
  for(let j=i-1;j>=0&&z<0;j--)z=r.indexOf(hinten.pages[j].pid);
  r.splice(z<0&&!p.st&&r.length&&lebt.get(r[0]).p.st?1:z+1,0,p.pid);drin.add(p.pid)});
 /* Kopfzeile je Stunde: genau eine, auf der ersten Seite; die zuletzt geänderte gilt. */
 for(const[,e]of lebt)if(e.st){const h=st.get(e.b),g=e.p.st?(e.p.gz||0)+1:0;if(!h||g>h.g)st.set(e.b,{s:e.p.st||e.st,g})}
 const bl=[];for(const[b_,r]of stunden){if(!r.length)continue;
  const ps=r.map((id,k)=>{const p=lebt.get(id).p,s=b_&&!k?st.get(b_).s:null;if((p.st||null)===s||(p.st&&s&&JSON.stringify(p.st)===JSON.stringify(s)))return p;
   const q=Object.assign({},p);delete q.st;if(s)q.st=s;return q});
  bl.push({b:b_,d:b_?(st.get(b_).s.datum||''):'',ps})}
 const lose=bl.filter(x=>!x.b),mit=bl.filter(x=>x.b).map((x,i)=>[x,i]).sort((x,y)=>x[0].d<y[0].d?-1:x[0].d>y[0].d?1:x[1]-y[1]).map(x=>x[0]);
 let pages=[...lose,...mit].flatMap(x=>x.ps);if(!pages.length)pages=[leereSeite()];
 const c=a.pages[Math.min(a.cur||0,a.pages.length-1)];let cur=c?pages.findIndex(p=>p.pid===c.pid):-1;
 if(cur<0)cur=Math.min(Math.max(a.cur||0,0),pages.length-1);
 const r=Object.assign({},b,a,{pages,cur,weg});if(Object.keys(wegU).length)r.wegU=wegU;else delete r.wegU;return r}
/* Reihenfolge der Felder zählt nicht, sonst schrieben zwei Geräte immer wieder dasselbe */
const kern=d=>JSON.stringify([d.pages.map(p=>[sortiert(nurSeite(p)),p.pid,p.gz||0,p.gs||0,sortiert(p.u),p.st||null,p.q||null,p.zwei||null]),sortiert(d.weg),sortiert(d.wegU).map(([k,u])=>[k,sortiert(u)])]);
/* Stunde aus eingang/ einsetzen. neue = [{pid, bild, q}]. Gleiches Datum und gleicher Titel = dieselbe Stunde (Seiten kommen ans Ende). */
function einfuegen(d,st,neue,kennungen,jetzt){
 bereit(d);const ids=new Set(d.pages.map(p=>p.pid)),r={neu:[],da:[],geloescht:[]};
 /* Vor dem 27.12.2026 übernommen: Die Stunde trägt die Prüfsumme ihres ersten Bildes, aber keine Herkunft. */
 if(d.pages.some(p=>p.st&&!p.q&&kennungen.includes(p.st.id))){r.da=neue.map(n=>n.pid);return r}
 const dazu=[];for(const n of neue){if(ids.has(n.pid))r.da.push(n.pid);else if(d.weg[n.pid])r.geloescht.push(n.pid);
  else{ids.add(n.pid);r.neu.push(n.pid);dazu.push({bg:'leer',img:'bild:'+n.bild,strokes:[],pid:n.pid,q:n.q,gz:jetzt})}}
 if(!dazu.length)return r;
 let i=d.pages.findIndex(p=>p.st&&p.st.datum===st.datum&&p.st.titel===st.titel);
 if(i>=0){i++;while(i<d.pages.length&&!d.pages[i].st)i++}
 else{dazu[0].st=st;
  if(d.pages.length===1&&istLeer(d.pages[0])){d.weg[d.pages[0].pid]=Math.max(jetzt,d.pages[0].gz||0);d.pages=[];i=0}
  else{let c=null,erste=-1,pos=-1;d.pages.forEach((p,k)=>{if(p.st){c=p.st;if(erste<0)erste=k}if(c&&(c.datum||'')<=st.datum)pos=k+1});i=pos>=0?pos:erste>=0?erste:d.pages.length}}
 if(i<=(d.cur||0)&&d.pages.length)d.cur=(d.cur||0)+dazu.length;
 d.pages.splice(i,0,...dazu);return r}
return{hash,bereit,fingerabdruecke,stempeln,mischen,einfuegen,uhr,nurSeite,
 /* Schnittstelle für Swift: Text hinein, JSON heraus */
 textMischen:(x,y)=>{const a=bereit(JSON.parse(x)),b=bereit(JSON.parse(y)),ka=kern(a),kb=kern(b),m=mischen(a,b),k=kern(m);
  return JSON.stringify({text:JSON.stringify(m),gleichA:k===ka&&!ergaenzt.has(a),gleichB:k===kb&&!ergaenzt.has(b)})},
 textVerwandt:(x,y)=>{const a=bereit(JSON.parse(x)),b=bereit(JSON.parse(y)),s=new Set(a.pages.map(p=>p.pid));
  return a.pages.every(istLeer)||b.pages.every(istLeer)||b.pages.some(p=>s.has(p.pid))},
 textEinfuegen:(x,o)=>{const d=x?JSON.parse(x):{pages:[],cur:0},p=JSON.parse(o),r=einfuegen(d,p.st,p.neue,p.kennungen,p.jetzt);r.text=JSON.stringify(d);return JSON.stringify(r)}}
})();
