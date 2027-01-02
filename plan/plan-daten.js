/* Tafelheft – Daten und Regeln, ohne Oberfläche. Dieselben Regeln wie in der iPad-App (Verlauf.swift, VerlaufEditor.swift, VerlaufBilder.swift, FormelText.swift). */
const P2=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+P2(d.getMonth()+1)+'-'+P2(d.getDate());
const tagVon=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c,12)};
const plusTage=(s,n)=>{const d=tagVon(s);d.setDate(d.getDate()+n);return iso(d)};
const montag=s=>plusTage(s,-((tagVon(s).getDay()+6)%7));
const WT=['So','Mo','Di','Mi','Do','Fr','Sa'];
const kurzTag=s=>{const d=tagVon(s);return WT[d.getDay()]+', '+P2(d.getDate())+'.'+P2(d.getMonth()+1)+'.'};
const langTag=s=>kurzTag(s)+s.slice(0,4);
const kw=s=>{const d=tagVon(s);d.setDate(d.getDate()+4-(d.getDay()||7));const a=new Date(d.getFullYear(),0,1,12);return Math.ceil((Math.round((d-a)/864e5)+1)/7)};
const minuten=t=>{const m=/^(\d{1,2}):(\d\d)$/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
const uhr=m=>P2(Math.floor(m/60)%24)+':'+P2(m%60);
const dauer=p=>{const a=minuten(p.beginn),b=minuten(p.ende);return a==null||b==null?0:Math.max(0,b-a)};

/* ---------- Stundenplan ---------- */
function termine(plan,ordner,datum){if(!plan||!plan.zeitfenster)return[];const f=[...plan.zeitfenster].sort((a,b)=>a.beginn<b.beginn?-1:1),tag=tagVon(datum).getDay();
 const ab=plan.aWocheMontag||'2001-01-01',wo=Math.floor(Math.round((tagVon(datum)-tagVon(ab))/864e5)/7),w=((wo%2)+2)%2?'B':'A',r=[];let vor=-2;
 f.forEach((z,i)=>{const e=(plan.eintraege||[]).find(e=>e.tag===tag&&e.fenster===z.id&&(!e.woche||e.woche===w));if(!e||e.klasse!==ordner)return;
  if(vor===i-1&&r.length)r[r.length-1].ende=z.ende;else r.push({beginn:z.beginn,ende:z.ende,raum:e.raum||''});vor=i});return r}
/* Mehrere geplante Stunden am selben Tag: jede bekommt ihren Block, sonst zählt der ganze Tag als eine Stunde. */
function zeiten(plan,k,s){const t=termine(plan,k.ordner,s.datum);if(!t.length)return null;const am=k.stunden.filter(x=>x.datum===s.datum&&x.art!=='frei');
 if(am.length>1&&am.length===t.length){const i=am.findIndex(x=>x.id===s.id);if(i>=0)return t[i]}return{beginn:t[0].beginn,ende:t[t.length-1].ende,raum:t[0].raum}}

/* ---------- Verlauf ---------- */
const dateiname=s=>s.datum+'_'+(String(s.id).replace(/[^A-Za-z0-9-]/g,'-')||'stunde')+'.json';
function verlaufZu(k,s){const tag=Object.entries(k.verlaeufe).filter(([,e])=>e.v.datum===s.datum);const t=tag.find(([,e])=>e.v.stunde===s.id)||(tag.length===1&&!tag[0][1].v.stunde?tag[0]:null);return t?{datei:t[0],...t[1]}:null}
/* Uhrzeiten aus den Dauern neu rechnen; Phasen ohne Zeit bleiben ohne Zeit. */
function zeitenRechnen(v,d){let t=minuten(v.beginn);if(t==null)return;v.phasen.forEach((p,i)=>{if(d[i]>0){p.beginn=uhr(t);t+=d[i];p.ende=uhr(t)}else{p.beginn='';p.ende=''}})}
const frei=v=>{const a=minuten(v.beginn),b=minuten(v.ende);return a==null||b==null?null:b-a-v.phasen.reduce((n,p)=>n+dauer(p),0)};

/* ---------- Tafelbilder einer Stunde ---------- */
function heftSeiten(k,datum,thema){const st=[];let drin=false;(k.seiten||[]).forEach((p,i)=>{if(p.st){drin=(p.st.datum||'')===datum;if(drin)st.push({titel:p.st.titel||'',s:[i]})}else if(drin)st[st.length-1].s.push(i)});
 const g=st.filter(x=>x.titel===thema);return(g.length?g:st).flatMap(x=>x.s)}
function zerlegen(n){let b=n.replace(/\.[^.]+$/,'').normalize('NFC'),f=0;const m=/ \((\d+)\)$/.exec(b);if(m){f=+m[1];b=b.slice(0,m.index)}
 const e=/[\s_-]*(aufgabe|opgave|lösung|loesung|losung|løsning|loesning|losning)$/i.exec(b);if(!e)return{s:b.toLowerCase(),l:false,f};return{s:b.slice(0,e.index).toLowerCase(),l:!/aufgabe|opgave/i.test(e[1]),f}}
function bilderListe(namen){const neu=new Map();for(const n of namen){const z=zerlegen(n),s=z.s+(z.l?'|l':'|a');if(!neu.has(s)||neu.get(s).f<z.f)neu.set(s,{n,f:z.f})}
 return[...neu].sort((a,b)=>a[0].localeCompare(b[0],'de',{numeric:true})).map(([s,w])=>s.endsWith('|l')?{datei:w.n,istLoesung:true}:{datei:w.n,loesung:(neu.get(s.slice(0,-1)+'l')||{}).n})}
/* seiten: Seitennummern im Heft; fertig: Bilddateien dieser Stunde in eingang/erledigt; alle: alle Bilddateien dort.
   Eine Seite mit Herkunft (q = „Datum|Titel|Datei“) findet ihre Lösung über den Dateinamen, sonst gilt die Zählregel der iPad-App. */
function tafelbilder(k,seiten,fertig,alle){const l=bilderListe(fertig);
 if(!seiten.length)return l.filter(b=>!b.istLoesung).map((b,i)=>({n:i+1,datei:b.datei,loesung:b.loesung}));
 const nur=l.filter(b=>!b.istLoesung),z=seiten.length===nur.length?nur:seiten.length===l.length?l:[];
 return seiten.map((s,i)=>{const p=k.seiten[s],q=p.q?p.q.split('|').pop():'';let lo,ist=false;
  if(q){const c=zerlegen(q);ist=c.l;if(!c.l){const t=alle.map(n=>({n,c:zerlegen(n)})).filter(x=>x.c.l&&x.c.s===c.s).sort((a,b)=>b.c.f-a.c.f)[0];lo=t&&t.n}}
  else if(z[i]){lo=z[i].loesung;ist=!!z[i].istLoesung}
  return{n:i+1,seite:s,loesung:lo,ist}})}

/* ---------- Formeln im Text erkennen ---------- */
const FT=(()=>{const k='\\([^()]{1,40}\\)';
 const M=new RegExp(['\\$(?!\\s)([^$\\n]{1,400}?)(?<!\\s)\\$',`√(${k}|\\d+(?:,\\d+)?|[a-z](?!\\p{L}))`,
  `(?<![\\p{L}\\d/.,_^])(\\d{1,3}|[xyznt]|${k})/(\\d{1,3}|[xyznt]|${k})(?![\\d/_^]|[.,]\\d|(?![xyznt](?!\\p{L}))\\p{L}|\\s?20\\d\\d)`,
  `(\\d+(?:,\\d+)?|\\p{L}|${k})\\^(${k}|\\{[^{}]{1,30}\\}|[\\-−+]?\\d+|[a-zA-Z](?!\\p{L}))`,
  `(?<![\\p{L}\\d_])(log|[A-Za-z])_(${k}|\\{[^{}]{1,30}\\}|\\d{1,2}(?!\\d)|[A-Za-z](?!\\p{L}))`,
  '((?:\\d+,)?\\d*)((?:[\\dA-Za-z]\\u0305)+)','(?<!\\p{L})([A-Za-z]{1,2})\\u20D7'].join('|'),'gu');
 const KEIN=/(?:^|[^\p{L}])(?:S|Nrn?|Aufg|Aufgaben?|Seiten?|Klassen?|Kl|Jg|Jahrgang|Std|Stunden?|KW|d|den|am|bis|Teil|opg|opgave|side|AB|LLK|Blatt|Schuljahr|Kap|Kapitel|Abschnitt|Gruppen?|Phasen?|Raum|Kurs)\.?\s*$/iu,WORT=/\p{L}{2,}|\p{L}\d/u;
 const ohne=s=>/^(\(.*\)|\{.*\})$/s.test(s)?s.slice(1,-1):s,innen=s=>teile(s).map(t=>t.x).join('');
 function teile(s){if(!/[$/^_√\u0305\u20D7]/.test(s))return[{x:s}];const r=[];let ab=0,txt='';
  for(const m of s.matchAll(M)){let t=null;if(m[1]!=null)t=m[1];else if(m[2]!=null)t=`\\sqrt{${innen(ohne(m[2]))}}`;
   else if(m[3]!=null){const a=m[3],b=m[4],z=/^\d+$/.test(a)&&/^\d+$/.test(b),bu=a.length===1&&b.length===1&&!/\d/.test(a+b),selt=[a,b].some(x=>x.length>1&&x[0]==='0'||x[0]==='('&&WORT.test(x))||z&&(b==='0'||b==='1');
    if(!selt&&!bu&&!KEIN.test(s.slice(Math.max(0,m.index-24),m.index)))t=`\\frac{${innen(ohne(a))}}{${innen(ohne(b))}}`}
   else if(m[5]!=null)t=`${m[5][0]==='('?'('+innen(ohne(m[5]))+')':m[5]}^{${innen(ohne(m[6]))}}`;
   else if(m[7]!=null)t=`${m[7]==='log'?'\\log':m[7]}_{${ohne(m[8])}}`;
   else if(m[10]!=null)t=`${m[9]}\\overline{${m[10].replace(/\u0305/g,'')}}`;
   else if(m[11]!=null)t=m[11].length>1?`\\overrightarrow{${m[11]}}`:`\\vec{${m[11]}}`;
   if(t==null)continue;txt+=s.slice(ab,m.index);if(txt){r.push({x:txt});txt=''}r.push({x:t,f:1});ab=m.index+m[0].length}
  txt+=s.slice(ab);if(txt)r.push({x:txt});return r}
 return{teile}})();
/* H2SO4 + 2 NaOH -> Na2SO4, Fe^3+, SO4^2-: als Formel, die auch die iPad-App zeichnen kann */
function chemie(s){return s.trim().replace(/<=>|<->/g,'⇌').replace(/->|→/g,'⟶').split(/(\s+|⟶|⇌)/).filter(x=>x!=null&&x.trim()).map(w=>{if(w==='⟶')return'\\rightarrow ';if(w==='⇌')return'\\text{⇌}';if(w==='+')return'+';
  if(/^\d+(,\d+)?$/.test(w))return w+'\\,';let r='';for(const m of w.matchAll(/\^(\d*[+\-])|\((aq|s|l|g)\)|([A-Z][a-z]?|\)|\])(\d+)?|(\d+)|(.)/g)){
   if(m[1])r+=`^{${m[1]}}`;else if(m[2])r+=`\\text{(${m[2]})}`;else if(m[3])r+=(/[)\]]/.test(m[3])?m[3]:`\\text{${m[3]}}`)+(m[4]?`_{${m[4]}}`:'');else if(m[5])r+=m[5];else r+=r&&/[+\-]/.test(m[6])?`^{${m[6]}}`:m[6]}return r}).join(' ').trim()}
