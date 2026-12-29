/* Tafelseiten zusammenführen (27.12.2026). Ein Code für alle: Tafel (tafel.html), App (TafelMischen.swift) und Mac-Programm.
   Jede Seite hat eine feste Kennung `pid` und die Zeit der letzten Änderung `gz` (Millisekunden; fehlt = nie geändert seit der Umstellung).
   Gelöschte Seiten stehen als Grabstein in `weg` = {pid: Zeit}. Seiten von Claude tragen in `q` ihre Herkunft („Datum|Titel|Dateiname“).
   Regeln: nur in einer Fassung → bleibt; in beiden → die zuletzt geänderte; Grabstein neuer als die Seite → bleibt gelöscht. */
const TM=(()=>{
const hash=t=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
 return (4294967296*(2097151&b)+(a>>>0)).toString(36)};
/* Inhalt einer Seite ohne ihre Änderungszeit */
const inhalt=p=>{const q={};for(const k in p)if(k!=='gz')q[k]=p[k];return JSON.stringify(q)};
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
function fingerabdruecke(pages){const m=new Map();for(const[id,e]of plaetze(pages))m.set(id,abdruck(e));return m}
/* Vor dem Speichern: geänderte Seiten bekommen die Zeit, verschwundene einen Grabstein. Gibt die neuen Fingerabdrücke zurück. */
function stempeln(pages,basis,weg,jetzt){
 const da=new Set();for(const p of pages){if(!p.pid||da.has(p.pid))p.pid='s'+jetzt.toString(36)+Math.random().toString(36).slice(2,8);da.add(p.pid)}
 const neu=fingerabdruecke(pages);
 for(const p of pages)if(basis.get(p.pid)!==neu.get(p.pid))p.gz=Math.max(jetzt,(p.gz||0)+1,(weg[p.pid]||0)+1);
 for(const id of basis.keys())if(!da.has(id))weg[id]=Math.max(jetzt,weg[id]||0);
 return neu}
const zuletzt=d=>{let z=0;for(const p of d.pages)z=Math.max(z,p.gz||0);for(const k in d.weg)z=Math.max(z,d.weg[k]);return z};
function mischen(a,b){
 bereit(a);bereit(b);
 const A=plaetze(a.pages),B=plaetze(b.pages),weg=Object.assign({},b.weg);
 for(const k in a.weg)weg[k]=Math.max(a.weg[k],weg[k]||0);
 const alt=Math.max(zuletzt(a),zuletzt(b))-400*864e5;for(const k in weg)if(weg[k]<alt)delete weg[k];
 const wahl=id=>{const x=A.get(id),y=B.get(id);if(!x||!y)return x||y;const u=x.p.gz||0,v=y.p.gz||0;if(u!==v)return u>v?x:y;
  const s=abdruck(x),t=abdruck(y);if(s===t)return x;return s.length!==t.length?(s.length>t.length?x:y):(s>t?x:y)};
 const lebt=new Map();for(const id of new Set([...A.keys(),...B.keys()])){const e=wahl(id);if(!(weg[id]>=(e.p.gz||0)))lebt.set(id,e)}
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
 return Object.assign({},b,a,{pages,cur,weg})}
const kern=d=>JSON.stringify([d.pages,Object.keys(d.weg||{}).sort().map(k=>[k,d.weg[k]])]);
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
return{hash,bereit,fingerabdruecke,stempeln,mischen,einfuegen,
 /* Schnittstelle für Swift: Text hinein, JSON heraus */
 textMischen:(x,y)=>{const a=bereit(JSON.parse(x)),b=bereit(JSON.parse(y)),ka=kern(a),kb=kern(b),m=mischen(a,b),k=kern(m);
  return JSON.stringify({text:JSON.stringify(m),gleichA:k===ka&&!ergaenzt.has(a),gleichB:k===kb&&!ergaenzt.has(b)})},
 textVerwandt:(x,y)=>{const a=bereit(JSON.parse(x)),b=bereit(JSON.parse(y)),s=new Set(a.pages.map(p=>p.pid));
  return a.pages.every(istLeer)||b.pages.every(istLeer)||b.pages.some(p=>s.has(p.pid))},
 textEinfuegen:(x,o)=>{const d=x?JSON.parse(x):{pages:[],cur:0},p=JSON.parse(o),r=einfuegen(d,p.st,p.neue,p.kennungen,p.jetzt);r.text=JSON.stringify(d);return JSON.stringify(r)}}
})();
