/* Tafelheft im Browser: Planung, Stundenverläufe und Rückblick. Regeln wie in der iPad-App (Planung.swift, PlanungUebersicht.swift, Verlauf.swift, Protokoll.swift, Ausfall.swift).
   Je Klasse ein Datensatz unter werte/planung/<Klasse>:
   {id, planung (= planung.json), zp (Zeit der letzten Änderung), verlauf|protokoll|kopien: {Dateiname: {v (= Inhalt der Datei), z (Zeit)} oder {weg:1, z}}} */
const PN=(()=>{const M=new Map(),ARTEN=['verlauf','protokoll','kopien'];
 const leer=id=>({id,planung:null,zp:0,verlauf:{},protokoll:{},kopien:{}}),hol=id=>{if(!M.has(id))M.set(id,leer(id));return M.get(id)},spaeter=z=>Math.max(Date.now(),(z||0)+1);
 const ordnen=r=>{const n={id:r.id,planung:r.planung||null,zp:r.zp||0};for(const a of ARTEN)n[a]=Object.fromEntries(Object.entries(r[a]||{}).sort((x,y)=>x[0]<y[0]?-1:1));return n};
 const ablegen=async r=>{M.set(r.id,r);await DB.setze('werte',r,'planung/'+r.id)};
 const sichern=async r=>{geandert();await ablegen(r);baldAbgleichen()};
 const neuer=(a,b)=>!a?b:!b?a:a.z!==b.z?(a.z>b.z?a:b):JSON.stringify(a)>=JSON.stringify(b)?a:b;
 /* Fremde Dateien (Sicherung, Cloud) so herrichten, dass nichts fehlt; Unbekanntes bleibt stehen */
 const text=(o,f)=>{for(const x of f)if(typeof o[x]!=='string')o[x]=o[x]==null?'':String(o[x])},liste=x=>Array.isArray(x)?x.filter(y=>y&&typeof y==='object'):[];
 const pruefen=p=>{if(!p||typeof p!=='object'||!Array.isArray(p.bloecke))return null;p.bloecke=liste(p.bloecke);for(const b of p.bloecke)if(b.stunden){b.stunden=liste(b.stunden);for(const s of b.stunden){text(s,['id','datum','thema']);if(!s.id)s.id='m-'+neueId();if(!s.art)s.art='normal'}}
  p.kompetenzen=liste(p.kompetenzen);for(const k of p.kompetenzen){text(k,['id','titel']);if(!k.id)k.id='m-'+neueId();k.punkte=liste(k.punkte);for(const x of k.punkte){text(x,['id','text']);if(!x.id)x.id='m-'+neueId()}}return p};
 const verlaufOk=v=>v&&typeof v==='object'&&typeof v.datum==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.datum)&&Array.isArray(v.phasen)?(v.phasen=liste(v.phasen),v):null;
 return{hol,pruefen,verlaufOk,
  laden:async()=>{for(const k of await DB.tasten('werte','planung')){const r=await DB.lies('werte',k);if(r&&r.id)M.set(r.id,Object.assign(leer(r.id),r))}},
  vergessen:async id=>{M.delete(id);await DB.weg('werte','planung/'+id)},
  setzen:(id,x)=>{const r=Object.assign(leer(id),x);if(r.planung)r.zp=Date.now();return ablegen(r)},
  aendern:async(id,f)=>{const r=hol(id),p=structuredClone(r.planung);if(!p)return;f(p);await sichern(Object.assign({},r,{planung:p,zp:spaeter(r.zp)}))},
  planung:async(id,p)=>{const r=hol(id);await sichern(Object.assign({},r,{planung:p,zp:spaeter(r.zp)}))},
  /* v = null löscht */
  datei:async(id,art,name,v)=>{const r=hol(id),z=spaeter((r[art][name]||{}).z);await sichern(Object.assign({},r,{[art]:Object.assign({},r[art],{[name]:v?{v,z}:{weg:1,z}})}));return z},
  dateien:(id,art)=>Object.entries(hol(id)[art]).filter(([,e])=>e&&e.v),
  /* Cloud: Planung als Ganzes (neuere gilt), Verläufe und Rückblicke einzeln */
  text:id=>{const r=ordnen(hol(id));return r.planung||ARTEN.some(a=>Object.keys(r[a]).length)?JSON.stringify(r):''},
  mischen:async(id,f)=>{const a=hol(id),p=neuer(a.planung?{v:a.planung,z:a.zp}:null,f&&f.planung?{v:pruefen(f.planung),z:f.zp||0}:null),r={id,planung:p?p.v:null,zp:p?p.z:0};
   for(const t of ARTEN){r[t]={};for(const n of new Set([...Object.keys(a[t]),...Object.keys(f&&f[t]||{})])){const e=neuer(a[t][n],f&&f[t]&&f[t][n]);if(e&&(e.weg||e.v&&(t!=='verlauf'||verlaufOk(e.v))))r[t][n]=e}}
   if(JSON.stringify(ordnen(a))!==JSON.stringify(ordnen(r)))await ablegen(r)}}})();

/* ---------- Nachschlagen ---------- */
const planungDa=id=>PN.hol(id).planung;
const planStunden=id=>((planungDa(id)||{}).bloecke||[]).flatMap(b=>b.stunden||[]);
const planStunde=(id,sid)=>planStunden(id).find(s=>s.id===sid);
const planAm=(id,datum)=>planStunden(id).filter(s=>s.datum===datum&&s.art!=='frei');
const stundenDatei=s=>s.datum+'_'+(String(s.id||s.stunde||'').replace(/[^A-Za-z0-9-]/g,'-')||'stunde')+'.json';
const verlaeufe=id=>PN.dateien(id,'verlauf').map(([datei,e])=>({datei,v:e.v}));
function verlaufVon(id,s){const t=verlaeufe(id).filter(e=>e.v.datum===s.datum);return t.find(e=>e.v.stunde===s.id)||(t.length===1&&!t[0].v.stunde?t[0]:null)}
const protokollVon=(id,s)=>{const l=PN.dateien(id,'protokoll').map(([datei,e])=>({datei,p:e.v}));return l.find(x=>x.p.stunde===s.id&&x.p.datum===s.datum)||l.find(x=>s.id&&x.p.stunde===s.id)||null};
/* Geplante Stunde zu einem Verlauf; gibt es keine, eine nur aus dem Verlauf */
function stundeZu(id,v){const s=v.stunde&&planStunde(id,v.stunde);if(s&&s.datum===v.datum)return s;const t=planAm(id,v.datum);if(!v.stunde&&t.length===1)return t[0];return{id:v.stunde||'',datum:v.datum,thema:v.thema||'',art:'normal'}}
const minutenVon=t=>{const m=/^(\d{1,2}):(\d\d)$/.exec(t||'');return m?+m[1]*60+ +m[2]:null},uhrVon=m=>zwei(Math.floor(m/60)%24)+':'+zwei(m%60);
function planZeiten(id,s){const d=vonIso(s.datum);if(!d)return null;const t=SP.bloecke(PLAN,d,lebt).filter(b=>b.klasse===id);if(!t.length)return null;const am=planAm(id,s.datum);
 if(am.length>1&&am.length===t.length){const i=am.findIndex(x=>x.id===s.id);if(i>=0)return t[i]}return{beginn:t[0].beginn,ende:t[t.length-1].ende}}
const heftTage=id=>new Set(stunden(id).map(s=>s.datum));
/* Thema, das die Planung für diesen Tag vorsieht */
const geplantesThema=(id,datum,nr)=>{const l=planAm(id,datum);return((l.length>1?l[nr||0]:l[0])||{}).thema||''};
/* Arbeit an diesem Tag für den Stundenplan: Name aus dem Fahrplan, sonst aus den Wochen („KLASSENARBEIT 3 · LLK 4“ → „3. Klassenarbeit“).
   nr = wievielte Stunde der Klasse an dem Tag; ohne nr gilt der ganze Tag. Gleich halten mit Arbeit in Heft/Stundenplan.swift */
const ARBEIT_WORT=/^(klassenarbeit|klausur|test)(?![a-zäöüß-])(?:\s*(\d{1,2})(?=\s*(?:$|[·:(–-])))?\s*[·:–-]?\s*/i;
function arbeitAm(id,datum,nr){const k=klasse(id),l=planAm(id,datum),in_=l.find(x=>x.art==='klausur'),s=nr===undefined?in_:l.length>1?l[nr]||l[0]:l[0];
 if(!k||in_&&s.art!=='klausur')return null;const a=arbeiten(k.plan).find(x=>x.datum===datum);if(a)return a.name;if(!in_)return null;
 const m=ARBEIT_WORT.exec(s.thema||'');return m?(m[2]?m[2]+'. ':'')+m[1][0].toUpperCase()+m[1].slice(1).toLowerCase():k.plan.pruefung}
const arbeitKurz=n=>n.replace(/Klassenarbeit/,'KA').replace(/Klausur/,'KL').replace(/^(\d+)\. (KA|KL|Test)$/,'$2 $1');

/* ---------- Passendes Thema zu einer geplanten Stunde ---------- */
/* Oberthema: steht sein Name im Stundenthema, sonst nach der Überschrift über der Woche („3 · Lektion 2: I skolen“), sonst nach Wörtern. Unterthema: Stundenthema, dann Zwischenüberschrift. Gleich halten mit ThemaFinden in Heft/NeueStunde.swift */
const FINDE=(()=>{const LEER=new Set('eine einer einem einen eines nach uber durch ohne oder aber zwischen einstieg einfuhrung wiederholung start input ubung ubungen uben lektion kompetenzburo klassenarbeit zahl zahlen'.split(' ')),
 glatt=t=>(t||'').toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^\p{L}\p{N}]+/u).filter(Boolean),
 worte=l=>l.filter(w=>w.length>3&&!/^\d+$/.test(w)&&!LEER.has(w)),
 /* a aus dem Namen, b aus dem Text */
 gleich=(a,b)=>{if(a===b)return true;const[k,l]=a.length<b.length?[a,b]:[b,a];if(k.length<5)return false;if(l.startsWith(k)||k===a&&k.length>6&&l.endsWith(k))return true;let i=0;while(i<k.length&&k[i]===l[i])i++;return i>=5&&i>=k.length*.75},
 /* 0 = passt nicht */
 ganz=(n,t)=>n.join(' ').length>3&&(' '+t.join(' ')+' ').includes(' '+n.join(' ')+' '),
 wert=(name,text,mitCode)=>{const kurz=name.replace(/^[A-Z]\.\s*/,''),code=/^([A-Z])\.\s/.exec(name),n=glatt(kurz),t=glatt(text);if(!n.length||!t.length)return 0;
  if(code&&mitCode)for(const m of text.matchAll(/(?<![A-Za-z0-9])L?\d+\s?([A-Z])(?![A-Za-z0-9])/g))if(m[1]===code[1])return 5;
  const w=worte(n);if(ganz(n,t))return Math.sqrt(Math.max(1,w.length))+.5;if(!w.length)return 0;
  const tw=worte(t),f=Math.max(w.filter(x=>tw.some(y=>gleich(x,y))).length/w.length,w.some(x=>x.length>7&&tw.includes(x))?.5:0),z=n.filter(x=>/^\d+$/.test(x));return f<.5?0:f*Math.sqrt(w.length)*(z.length&&!z.every(x=>t.includes(x))?.6:1)},
 best=(l,f)=>{let b=null,m=0;for(const x of l){const v=f(x);if(v>m+1e-9){m=v;b=x}}return b},
 thema=(themen,text)=>text?best(themen,t=>Math.max(wert(t.name,text),.8*Math.max(0,...t.unterthemen.map(u=>wert(u.name,text))))):null;
 return(themen,bloecke,datum,titel,kommt)=>{let i=bloecke.findIndex(b=>(b.stunden||[]).some(s=>s.datum===datum&&s.thema===titel));if(i<0)i=bloecke.findIndex(b=>(b.stunden||[]).some(s=>s.datum===datum));
  if(i<0)bloecke.forEach((b,n)=>{if((b.stunden||[]).some(s=>s.datum<=datum))i=n});
  const drin=t=>ganz(glatt(t.name),glatt(titel)),w=t=>Math.max(wert(t.name,titel),...t.unterthemen.map(u=>wert(u.name,titel,false)));let teil='',kopf=false,k=null;for(let n=i;n>=0&&!k;n--){const b=bloecke[n];if(b.typ==='teil'&&!teil&&!kopf)teil=b.text||'';if(b.typ==='einheit'){kopf=true;k=thema(themen,b.text)}}
  let t=k;if(!k||!drin(k))t=best(themen,t=>drin(t)?t.name.length:0)||k||thema(themen,titel);
  /* Woche mit Themenwechsel: Die Überschrift steht vor der ganzen Woche */
  if(t&&t===k&&!w(t)){const n=themen.indexOf(t);t=[themen[n-1],themen[n+1]].find(x=>x&&w(x)>=1)||t};if(!t)return null;
  const u=best(t.unterthemen,u=>(wert(u.name,titel,true)+.3*Math.min(2,wert(u.name,teil)))*(u.erledigt&&kommt?.5:1))||t.unterthemen.find(u=>u.aktuell);
  return{tid:t.id,uid:u?u.id:''}}})();

/* ---------- Planung anlegen ---------- */
const WOCHE_LEER=(mo,stunden)=>{const w=kw(mo),j=plusTage(mo,3).getFullYear(),f=d=>zwei(d.getDate())+'.'+zwei(d.getMonth()+1)+'.';return{typ:'woche',id:`${j}-KW${w}`,kw:'KW '+w,zeitraum:f(mo)+'–'+f(plusTage(mo,4)),stunden}};
/* Ferien in Schleswig-Holstein. Quelle: Landesverordnung über Ferientermine, schleswig-holstein.de (Stand 27.10.2026), festgelegt bis 2030/31.
   Schlüssel = Jahr, in dem das Schuljahr beginnt; sommer = Ferien davor; himmel = freier Freitag nach Himmelfahrt; bew = bewegliche Ferientage.
   Auf den Inseln und Halligen gelten andere Tage. Gleiche Liste: Tafel/Heft/FreieTage.swift */
const FERIEN_SH={
 2026:{sommer:['2026-07-04','2026-08-15'],herbst:['2026-10-12','2026-10-24'],weihnachten:['2026-12-21','2027-01-06'],ostern:['2027-03-30','2027-04-10'],himmel:'2027-05-07',bew:2},
 2027:{sommer:['2027-07-03','2027-08-14'],herbst:['2027-10-11','2027-10-23'],weihnachten:['2027-12-23','2028-01-08'],ostern:['2028-04-03','2028-04-15'],himmel:'2028-05-26',bew:1},
 2028:{sommer:['2028-06-24','2028-08-04'],herbst:['2028-10-16','2028-10-30'],weihnachten:['2028-12-21','2029-01-05'],ostern:['2029-03-23','2029-04-06'],himmel:'2029-05-11',bew:3},
 2029:{sommer:['2029-06-23','2029-08-03'],herbst:['2029-10-08','2029-10-19'],weihnachten:['2029-12-21','2030-01-08'],ostern:['2030-04-08','2030-04-20'],himmel:'2030-05-31',bew:3},
 2030:{sommer:['2030-07-08','2030-08-17'],herbst:['2030-10-14','2030-10-25'],weihnachten:['2030-12-20','2031-01-06'],ostern:['2031-03-28','2031-04-10'],himmel:'2031-05-23',bew:3}};
function osterSonntag(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),q=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-q-k)%7,m=Math.floor((a+11*q+22*l)/451),z=q+l-7*m+114;return new Date(y,Math.floor(z/31)-1,z%31+1)}
/* Ferien und Feiertage (nur Montag bis Freitag, nicht in den Ferien) eines Schuljahrs */
function landFerien(j){const s=FERIEN_SH[j];if(!s)return[];const l=[['HERBSTFERIEN',...s.herbst],['WEIHNACHTSFERIEN',...s.weihnachten],['OSTERFERIEN',...s.ostern]],o=osterSonntag(j+1),um=n=>iso(plusTage(o,n));
 for(const[n,d,z]of[['Tag der Deutschen Einheit',j+'-10-03'],['Reformationstag',j+'-10-31'],['Karfreitag',um(-2)],['Ostermontag',um(1)],['Maifeiertag',(j+1)+'-05-01'],['Himmelfahrt',um(39),s.himmel],['Pfingstmontag',um(50)]]){const t=vonIso(d).getDay();if(t>0&&t<6&&!l.some(f=>f[1]<=d&&d<=f[2]))l.push([n,d,z||d])}
 return l.map(([name,von,bis])=>({name,von,bis})).sort((a,b)=>a.von<b.von?-1:1)}
/* Freie Zeiten stehen in der Planung als Zeile „NAME · 12.10. – 24.10.2026“ (so lesen es auch iPad und Mac) */
const freiText=f=>{const t=d=>d.slice(8)+'.'+d.slice(5,7)+'.';return`${f.name} · ${t(f.von)} – ${t(f.bis)}${f.bis.slice(0,4)}`};
function freiLesen(b){if(b.typ!=='ferien')return null;const m=[...String(b.text||'').matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{4})?/g)];if(m.length<2)return null;const a=m[0],z=m[m.length-1];if(!z[3])return null;const ja=a[3]?+a[3]:+a[2]>+z[2]?z[3]-1:+z[3],d=(y,x)=>iso(new Date(y,x[2]-1,+x[1]));return{name:String(b.text).slice(0,a.index).replace(/[\s·:,(–-]+$/,'')||'Ferien',von:d(ja,a),bis:d(+z[3],z)}}
const freieTage=p=>p.bloecke.map(freiLesen).filter(Boolean).sort((a,b)=>a.von<b.von?-1:a.von>b.von?1:0);
/* Frei an einem Tag? Erst was in den Planungen steht, sonst Ferien und Feiertage des Landes. Eine geplante Stunde an dem Tag geht vor. */
function freiAm(d){const i=iso(d),pl=hefte().map(k=>planungDa(k.id)).filter(Boolean),da=pl.flatMap(freieTage),f=da.find(f=>f.von<=i&&i<=f.bis);if(f)return{name:h_name(f.name),bis:f.bis};
 for(const j in FERIEN_SH){const l=landFerien(+j).concat({name:'SOMMERFERIEN',von:FERIEN_SH[j].sommer[0],bis:FERIEN_SH[j].sommer[1]}).find(f=>f.von<=i&&i<=f.bis);
  if(l)return da.some(f=>f.von<=l.bis&&l.von<=f.bis)||pl.some(p=>p.bloecke.some(b=>(b.stunden||[]).some(s=>s.datum===i&&s.art!=='frei')))?null:{name:h_name(l.name),bis:l.bis}}return null}
const freiAnzeige=f=>f.von===f.bis?kurzDatum(f.von)+f.von.slice(0,4):`${kurzDatum(f.von)} – ${kurzDatum(f.bis)}${f.bis.slice(0,4)}`;
const wochenMontag=b=>{const s=(b.stunden||[]).map(x=>x.datum).filter(Boolean).sort()[0],m=/^(\d{4})-KW(\d+)$/.exec(b.id||'');return m?iso(plusTage(montag(new Date(+m[1],0,4)),(m[2]-1)*7)):s?iso(montag(vonIso(s))):''};
/* Erster und letzter Unterrichtstag der Klasse nach ihrem Schuljahr */
function schulzeit(id){const h=new Date(),p=klasse(id).plan;let j=parseInt(p.schuljahr,10);const von=j=>{let d=FERIEN_SH[j]?plusTage(vonIso(FERIEN_SH[j].sommer[1]),1):new Date(j,7,1);while(d.getDay()%6===0)d=plusTage(d,1);return iso(d)},bis=j=>FERIEN_SH[j+1]?iso(plusTage(vonIso(FERIEN_SH[j+1].sommer[0]),-1)):(j+1)+'-07-20';if(!(j>2000)||bis(j)<iso(h))j=h.getFullYear()-(h.getMonth()>=7?0:1);if(bis(j)<iso(h))j++;return{j,von:von(j),bis:bis(j)}}
/* Woche eines Montags holen; fehlt sie, an der richtigen Stelle einfügen */
function wocheHolen(p,mo){const i=iso(mo);let b=p.bloecke.find(x=>x.typ==='woche'&&wochenMontag(x)===i);if(!b){b=WOCHE_LEER(mo,[]);const n=p.bloecke.findIndex(x=>x.typ==='woche'&&wochenMontag(x)>i||(freiLesen(x)||{von:''}).von>i);p.bloecke.splice(n<0?p.bloecke.length:n,0,b)}b.stunden=b.stunden||[];return b}
/* Stunden aus dem Stundenplan eintragen, wo noch keine stehen und nicht frei ist. nurZaehlen: nichts ändern */
function nachtragen(id,p,von,bis,nurZaehlen){const frei=freieTage(p),ids=new Set(p.bloecke.flatMap(b=>b.stunden||[]).map(s=>s.id)),da={};for(const b of p.bloecke)for(const s of b.stunden||[])da[s.datum]=(da[s.datum]||0)+1;let n=0;
 for(let mo=montag(vonIso(von));iso(mo)<=bis;mo=plusTage(mo,7))for(let t=0;t<5;t++){const d=plusTage(mo,t),i=iso(d);if(i<von||i>bis||frei.some(f=>f.von<=i&&i<=f.bis))continue;const l=SP.bloecke(PLAN,d,lebt).filter(b=>b.klasse===id),w=nurZaehlen?null:wocheHolen(p,mo);
  l.slice(da[i]||0).forEach((b,x)=>{n++;if(!w)return;let k=`${w.id}-${t+1}-${x+(da[i]||0)}`;if(ids.has(k))k+='-'+neueId();ids.add(k);w.stunden.push({id:k,datum:i,thema:'',art:'normal',doppel:b.bisI>b.vonI,gelaufen:false,ampel:0})});
  if(w)w.stunden.sort((x,y)=>x.datum<y.datum?-1:x.datum>y.datum?1:0)}return n}
const unberuehrt=(id,s)=>s.art==='normal'&&!s.thema&&!s.gelaufen&&!s.letztesJahr&&!verlaufVon(id,s)&&!protokollVon(id,s)&&!heftTage(id).has(s.datum);
/* Freie Zeit eintragen: leere Stunden fallen weg, Stunden mit Inhalt bleiben stehen. Rückgabe: Zahl dieser Stunden */
function freiRein(id,p,f){let bleibt=0;const drin=d=>f.von<=d&&d<=f.bis;if(!freieTage(p).some(x=>x.von===f.von&&x.bis===f.bis)){let a=vonIso(f.von);while(a.getDay()%6===0)a=plusTage(a,1);const mo=iso(montag(a));let n=p.bloecke.findIndex(b=>b.typ==='woche'&&wochenMontag(b)>=mo||(freiLesen(b)||{von:''}).von>f.von);if(n<0)n=p.bloecke.length;else if(a.getDay()>1&&wochenMontag(p.bloecke[n])===mo)n++;p.bloecke.splice(n,0,{typ:'ferien',text:freiText(f)})}
 for(const b of p.bloecke)if(b.stunden)b.stunden=b.stunden.filter(s=>{if(!drin(s.datum)||s.art==='frei')return true;if(unberuehrt(id,s))return false;bleibt++;return true});
 const frei=freieTage(p);p.bloecke=p.bloecke.filter(b=>{if(b.typ!=='woche'||(b.stunden||[]).length||b.notiz)return true;const m=wochenMontag(b);return!m||![0,1,2,3,4].every(t=>{const d=iso(plusTage(vonIso(m),t));return frei.some(x=>x.von<=d&&d<=x.bis)})});return bleibt}
function freiRaus(id,p,f){p.bloecke=p.bloecke.filter(b=>{const x=freiLesen(b);return!x||x.von!==f.von||x.bis!==f.bis});const z=schulzeit(id),h=iso(new Date()),von=[f.von,z.von,h].sort().pop(),bis=f.bis<z.bis?f.bis:z.bis;if(von<=bis)nachtragen(id,p,von,bis)}
/* Was für dieses Schuljahr bekannt ist: freie Zeiten der anderen Klassen, dazu die des Landes, soweit sie sich nicht überschneiden */
function freieVorschlag(id){const z=schulzeit(id),r=[],drin=f=>f.bis>=z.von&&f.von<=z.bis,neu=f=>drin(f)&&!r.some(x=>f.von<=x.bis&&x.von<=f.bis)&&r.push(f);for(const k of hefte())if(k.id!==id&&planungDa(k.id))freieTage(planungDa(k.id)).forEach(neu);landFerien(z.j).forEach(neu);return r.sort((a,b)=>a.von<b.von?-1:1)}
function planungNeu(id,leer){const alt=planungDa(id)||{},z=schulzeit(id),h=iso(new Date()),von=z.von>h?z.von:iso(montag(new Date())),p={kurs:klasse(id).plan.kurs,quelle:'In der Web-App angelegt am '+h,bloecke:[],kompetenzen:alt.kompetenzen||[]};
 for(let mo=montag(vonIso(von));iso(mo)<=z.bis;mo=plusTage(mo,7))p.bloecke.push(WOCHE_LEER(mo,[]));if(!leer)nachtragen(id,p,von,z.bis);for(const f of freieVorschlag(id))if(f.bis>=von)freiRein(id,p,f);return p}
/* Freie Zeiten gelten für alle Klassen dieses Schuljahrs, die eine Planung haben */
const gleichesJahr=(id,f)=>{const z=schulzeit(id);return hefte().filter(k=>planungDa(k.id)&&(k.id===id||schulzeit(k.id).j===z.j))};
function freieTageTeil(k){const p=planungDa(k.id),h=iso(new Date()),s=FERIEN_SH[schulzeit(k.id).j],kopf='<h2>Ferien und freie Tage</h2>';if(!p)return kopf+'<section class="karte"><p class="neben">Lege zuerst unter „Wochen“ die Planung an. Die Ferien und Feiertage von Schleswig-Holstein stehen dann gleich mit drin.</p></section>';
 const l=freieTage(p),fehlt=landFerien(schulzeit(k.id).j).some(f=>f.bis>=h&&!l.some(x=>f.von<=x.bis&&x.von<=f.bis));
 return kopf+`<section class="karte">${l.map((f,i)=>`<button class="zeile ${f.bis<h?'leise':''}" data-t="frei" data-n="${i}"><span>${h_name(f.name)}</span><em>${freiAnzeige(f)}</em></button>`).join('')}<div class="reihe freiK"><button class="textK" data-t="frei" data-a="Beweglicher Ferientag">+ Beweglicher Ferientag</button><button class="textK" data-t="frei" data-a="SE-Tag">+ SE-Tag</button><button class="textK" data-t="frei" data-a="">+ Anderer freier Tag</button>${fehlt?'<button class="textK" data-t="freiLand">Ferien von Schleswig-Holstein eintragen</button>':''}</div></section><p class="fuss">Gilt für alle deine Klassen in diesem Schuljahr.${s?` Das Land sieht ${s.bew===1?'einen beweglichen Ferientag':s.bew+' bewegliche Ferientage'} vor. Die Tage legt deine Schule fest.`:' Für dieses Schuljahr hat das Land die Ferien noch nicht festgelegt.'}</p>`}
/* „HERBSTFERIEN“ aus älteren Planungen lesbar schreiben */
const freiName=n=>n&&n===n.toUpperCase()&&/[A-ZÄÖÜ]{4}/.test(n)?n.toLowerCase().replace(/(^|[\s-])\S/g,x=>x.toUpperCase()):n,h_name=n=>h(freiName(n));
async function freiFenster(k,f,name){const r=await frage(f?'Freie Zeit ändern':'Freie Zeit eintragen',`<label class="f"><span>Name</span><input name="name" required value="${f?h_name(f.name):h(name)}" placeholder="z. B. Studientag" autocomplete="off"></label><label class="f"><span>Erster Tag</span><input type="date" name="von" required value="${f?f.von:''}"></label><label class="f"><span>Letzter Tag</span><input type="date" name="bis" value="${f&&f.bis!==f.von?f.bis:''}"></label><p class="neben">Ist es nur ein Tag, lass „Letzter Tag“ leer. Es gilt für alle deine Klassen in diesem Schuljahr.</p>`,[...(f?[{t:'Löschen',w:2,art:'rot'}]:[]),{t:'Abbrechen',w:0},{t:'Fertig',w:1,art:'voll'}]);
 if(!r||!r.wahl)return;const neu=r.wahl===1?{name:r.name.replace(/[·]/g,'-')||'Frei',von:r.von,bis:r.bis&&r.bis>r.von?r.bis:r.von}:null;let n=0;if(neu&&!neu.von)return;
 const z=schulzeit(k.id);if(neu&&(neu.von>z.bis||neu.bis<(z.j+'-07-01')))return hinweis('Dieses Datum liegt nicht im Schuljahr dieser Klasse.');
 if(neu&&!(f&&f.von===neu.von&&f.bis===neu.bis)&&freieTage(planungDa(k.id)).some(x=>x.von===neu.von&&x.bis===neu.bis))return hinweis('Diese Tage sind schon als frei eingetragen.');
 for(const x of gleichesJahr(k.id))await PN.aendern(x.id,p=>{if(f)freiRaus(x.id,p,f);if(neu)n+=freiRein(x.id,p,neu)});
 hinweis(!neu?'Gelöscht.':n?`Eingetragen. ${n===1?'Eine Stunde':n+' Stunden'} an diesen Tagen ${n===1?'hat':'haben'} schon Inhalt und ${n===1?'bleibt':'bleiben'} stehen. Soll sie ausfallen? Tippe unter „Wochen“ auf „Bearbeiten“, dann auf die Stunde und auf „Fällt aus …“.`:'Eingetragen.')}
/* Stunde eines Tages in der Planung; fehlt sie (oder die ganze Planung), wird sie eingetragen */
async function planStundeFuer(id,datum,thema){const da=planAm(id,datum),s=da.find(x=>x.thema===thema)||da[0];if(s)return s;if(!planungDa(id))await PN.planung(id,planungNeu(id,true));
 const n={id:'m-'+neueId(),datum,thema:thema||'',art:'normal',doppel:false,gelaufen:false,ampel:0},w=WOCHE_LEER(montag(vonIso(datum)),[]);
 await PN.aendern(id,p=>{let b=p.bloecke.find(x=>x.typ==='woche'&&x.id===w.id);if(!b){b=w;const mo=iso(montag(vonIso(datum))),i=p.bloecke.findIndex(x=>x.typ==='woche'&&(x.stunden||[]).some(y=>y.datum>mo)||x.typ==='woche'&&/^\d{4}-KW\d+$/.test(x.id||'')&&wochenZahl(x.id)>wochenZahl(w.id));p.bloecke.splice(i<0?p.bloecke.length:i,0,b)}
  b.stunden=[...(b.stunden||[]),n].sort((x,y)=>x.datum<y.datum?-1:x.datum>y.datum?1:0)});return n}
const wochenZahl=t=>{const m=/^(\d{4})-KW(\d+)$/.exec(t);return m?m[1]*100+ +m[2]:0};
const stundeAendern=(id,sid,f)=>PN.aendern(id,p=>{for(const b of p.bloecke)for(const s of b.stunden||[])if(s.id===sid)f(s)});

/* ---------- Rückblick (Protokoll) ---------- */
const PSTAND={geschafft:['✓','geschafft','#2e9e4f'],teilweise:['◐','teilweise','#b97700'],nicht:['✕','nicht geschafft','#b3202a']};
/* Eintrag zur i-ten Phase: gleicher Titel und Platz, sonst gleicher Titel, sonst gleicher Platz */
function eintragPlatz(p,i,v){const t=v.phasen[i].titel,l=(p.phasen||[]).map((x,n)=>[x,n]).filter(([x])=>x.nr!=null);let f=l.find(([x])=>x.titel===t&&x.nr===i+1);if(!f&&v.phasen.filter(x=>x.titel===t).length===1)f=l.find(([x])=>x.titel===t);if(!f)f=l.find(([x])=>x.nr===i+1&&!v.phasen.some(y=>y.titel===x.titel));return f?f[1]:-1}
const eintragVon=(p,i,v)=>{const n=p?eintragPlatz(p,i,v):-1;return n<0?null:p.phasen[n]};
function eintragSetzen(p,i,v,f){const n=eintragPlatz(p,i,v),e=Object.assign({id:neueId(),notiz:''},n<0?{}:p.phasen[n],{nr:i+1,titel:v.phasen[i].titel});f(e);if(!e.status)delete e.status;if(!e.status&&!e.notiz){if(n>=0)p.phasen.splice(n,1)}else if(n>=0)p.phasen[n]=e;else p.phasen.push(e);
 p.phasen.sort((a,b)=>(a.nr||1000)-(b.nr||1000));p.fertig=v.phasen.every((_,j)=>(eintragVon(p,j,v)||{}).status)}
const restSetzen=(p,st,v)=>{if(v)v.phasen.forEach((_,i)=>{if(!(eintragVon(p,i,v)||{}).status)eintragSetzen(p,i,v,e=>e.status=st)});p.fertig=true};
async function protokollAendern(id,s,f){const a=protokollVon(id,s),p=a?structuredClone(a.p):{stunde:s.id,datum:s.datum,thema:s.thema||'',status:'gehalten',phasen:[],notiz:'',fertig:false};p.phasen=p.phasen||[];f(p);p.geaendert=new Date().toISOString().slice(0,19)+'Z';
 await PN.datei(id,'protokoll',a?a.datei:stundenDatei(s),p);const ps=planStunde(id,s.id);if(p.fertig&&p.status!=='ausgefallen'&&p.datum<=iso(new Date())&&ps&&ps.art!=='frei'&&!ps.gelaufen)await stundeAendern(id,s.id,x=>x.gelaufen=true)}
const protokollLeer=p=>!p.fertig&&p.status!=='ausgefallen'&&!(p.phasen||[]).length&&!p.notiz;
function protokollKurz(p){const t=st=>(p.phasen||[]).filter(x=>x.status===st).map(x=>x.titel).join(', '),n=(p.phasen||[]).filter(x=>x.nr==null).map(x=>x.titel).join(', ');return[t('nicht')&&'Nicht geschafft: '+t('nicht'),t('teilweise')&&'Teilweise: '+t('teilweise'),n&&'Zusätzlich: '+n,p.notiz].filter(Boolean).join(' · ')}
function vomLetztenMal(id,vor){const p=PN.dateien(id,'protokoll').map(x=>x[1].v).filter(p=>p.datum<vor&&p.status!=='ausgefallen'&&!protokollLeer(p)).sort((a,b)=>a.datum<b.datum?1:-1)[0];if(!p)return null;
 const z=(p.phasen||[]).filter(x=>x.status==='nicht'||x.status==='teilweise').map(x=>(x.status==='nicht'?'Nicht geschafft: ':'Teilweise: ')+x.titel+(x.notiz?` (${x.notiz})`:''));if(p.notiz)z.push(p.notiz);return z.length?{datum:p.datum,zeilen:z}:null}
/* Stunden der letzten 14 Tage mit Verlauf, aber ohne fertigen Rückblick */
function rueckblickOffen(){const heute=iso(new Date()),ab=iso(plusTage(new Date(),-14)),jetzt=minutenVon(uhrJetzt()),r=[];for(const k of hefte())for(const{v}of verlaeufe(k.id)){if(v.datum<ab||v.datum>heute||v.datum===heute&&(minutenVon(v.ende)??1440)>jetzt)continue;const s=stundeZu(k.id,v),p=(protokollVon(k.id,s)||{}).p;if(s.art==='frei'||p&&(p.fertig||p.status==='ausgefallen'))continue;r.push({k,s})}return r.sort((a,b)=>a.s.datum<b.s.datum?-1:1)}
const NOTIZ_HINWEIS='<p class="neben">Bitte keine Namen oder Angaben zu einzelnen Schülern.</p>';
async function notizFragen(titel,text,mehr){const r=await frage(titel,(mehr?`<label class="f"><span>Was habt ihr gemacht?</span><input name="name" required value="${h(mehr.name)}" placeholder="z. B. Spiel zum Einmaleins" autocomplete="off"></label>`:'')+`<label class="f hochF"><span>${mehr?'Notiz (freiwillig)':'Notiz'}</span><textarea name="text" rows="5">${h(text)}</textarea></label>${NOTIZ_HINWEIS}`,[...(mehr&&mehr.weg?[{t:'Phase entfernen',w:2,art:'rot'}]:[]),{t:'Abbrechen',w:0},{t:'Fertig',w:1,art:'voll'}]);return r&&r.wahl?r:null}
async function rueckblickFenster(id,s){s=planStunde(id,s.id)||s;const k=klasse(id),v=(verlaufVon(id,s)||{}).v,p=(protokollVon(id,s)||{}).p,kopf=`<p class="neben">${h(k.plan.kurs)} · ${langDatum(s.datum)}</p>`,titel='Rückblick: '+(v&&v.thema||s.thema||'Stunde');
 if(p&&p.status==='ausgefallen'){const a=p.ausfall||{},r=await frage(titel,`${kopf}<p><b class="rot">Diese Stunde ist ausgefallen.</b></p><p>Geplant war: ${h(p.thema||'–')}</p><p>${a.nach?'Der Inhalt liegt jetzt bei der Stunde am '+kurzDatum(a.nach):'Der Inhalt ist beiseitegelegt.'}</p>`,[{t:'Rückgängig machen',w:2},{t:'Fertig',w:1,art:'voll'}]);
  if(r&&r.wahl===2&&await sicher('Ausfall rückgängig machen?','Themen und Verläufe der betroffenen Stunden werden wieder so, wie sie vor dem Ausfall waren. Was du dort seitdem geändert hast, geht verloren.','Rückgängig machen'))await ausfallZurueck(id,s);return}
 const stand=[['','offen'],['geschafft','geschafft'],['teilweise','teilweise'],['nicht','nicht geschafft']],zus=(p&&p.phasen||[]).filter(x=>x.nr==null);
 const r=await frage(titel,`${kopf}${v?v.phasen.map((x,i)=>{const e=eintragVon(p,i,v)||{};return`<div class="rbZ"><b>${h([x.beginn,x.titel].filter(Boolean).join(' · '))}</b>${wahl('s'+i,stand,e.status||'')}<input name="n${i}" value="${h(e.notiz)}" placeholder="Notiz" aria-label="Notiz zu ${h(x.titel)}" autocomplete="off"></div>`}).join(''):''}
  ${zus.map(x=>`<p>Zusätzlich: <b>${h(x.titel)}</b>${x.notiz?' – '+h(x.notiz):''}</p>`).join('')}<label class="f hochF"><span>Notiz zur Stunde</span><textarea name="text" rows="3">${h(p&&p.notiz)}</textarea></label>${NOTIZ_HINWEIS}`,[...(s.art!=='frei'&&planStunde(id,s.id)?[{t:'Ausgefallen …',w:4,art:'rot'}]:[]),{t:'Abbrechen',w:0},...(p&&p.fertig?[]:[{t:v?'Rest wie geplant':'Lief wie geplant',w:3}]),{t:'Fertig',w:1,art:'voll'}]);
 if(!r||!r.wahl)return;if(r.wahl===4)return ausfallFenster(id,s);
 await protokollAendern(id,s,q=>{if(v)v.phasen.forEach((_,i)=>{const e=eintragVon(q,i,v)||{};if((e.status||'')!==r['s'+i]||(e.notiz||'')!==r['n'+i])eintragSetzen(q,i,v,x=>{x.status=r['s'+i];x.notiz=r['n'+i]})});q.notiz=r.text;if(r.wahl===3)restSetzen(q,'geschafft',v);else if(!v&&r.text)q.fertig=true})}

/* ---------- Stunde fällt aus: zusammenlegen, weiterrücken, beiseitelegen ---------- */
const planSortiert=p=>p.bloecke.flatMap(b=>b.stunden||[]).map((s,i)=>[s,i]).sort((a,b)=>a[0].datum<b[0].datum?-1:a[0].datum>b[0].datum?1:a[1]-b[1]).map(x=>x[0]);
/* Tage mit eingetragener Arbeit (Fahrplan → Termine) zählen wie eine Stunde der Art „klausur“ */
const arbeitTage=id=>new Set(klasse(id).plan.klausuren.map(x=>x.datum).filter(Boolean)),istArbeit=(s,t)=>s.art==='klausur'||s.art==='normal'&&t.has(s.datum);
function ausfallZuege(p,sid,art,id){const at=arbeitTage(id),alle=planSortiert(p),i=alle.findIndex(s=>s.id===sid);if(i<0)return[];const folge=bis=>{const r=[];for(const s of alle.slice(i+1)){if(istArbeit(s,at)){if(bis)break;continue}if(s.art==='normal'&&!s.gelaufen)r.push(s)}return r};
 if(art==='zusammen')return folge(false).slice(0,1).map(n=>({von:alle[i],nach:n}));if(art!=='weiter')return[];const r=[];let jetzt=alle[i];for(const z of folge(true)){r.push({von:jetzt,nach:z});if(!z.thema)break;jetzt=z}return r}
const verbinden=(a,b)=>{const l=(a||'').split(' · ');return[...l,...(b||'').split(' · ').filter(x=>!l.includes(x))].filter(Boolean).join(' · ')};
function ausfallAnwenden(p,sid,art,id){const z=ausfallZuege(p,sid,art,id).map(x=>({von:{...x.von},nach:{...x.nach}})),rueckt=new Set(z.map(x=>x.von.id));for(const b of p.bloecke)for(const s of b.stunden||[]){const g=z.find(x=>x.nach.id===s.id);
  if(g){const bleibt=!rueckt.has(s.id)&&!!g.nach.thema,lj=[g.von.letztesJahr,bleibt?g.nach.letztesJahr:''].filter(Boolean).join(' · ');s.thema=bleibt?verbinden(g.von.thema,g.nach.thema):g.von.thema;if(lj)s.letztesJahr=lj;else delete s.letztesJahr;s.ampel=bleibt?Math.min(g.von.ampel||0,g.nach.ampel||0):g.von.ampel||0}
  else if(s.id===sid){s.art='frei';s.gelaufen=false;if(z.length)delete s.letztesJahr;s.thema=z[0]?'Ausgefallen, jetzt am '+kurzDatum(z[0].nach.datum):'Ausgefallen: '+s.thema}}}
function verlaufVerlegt(v,s,z){const n=structuredClone(v);n.datum=s.datum;n.stunde=s.id;const a=minutenVon(v.beginn),b=z&&minutenVon(z.beginn);if(a==null||b==null)return n;const um=t=>{const m=minutenVon(t);return m==null?t:uhrVon(m+b-a)};n.beginn=um(v.beginn);n.ende=z.ende||um(v.ende);for(const p of n.phasen){p.beginn=um(p.beginn);p.ende=um(p.ende)}return n}
function verlaufZusammen(a,b,tafeln){const n=structuredClone(a),l=x=>x||[];for(const f of['thema','ziel','material','hausaufgabe'])n[f]=verbinden(a[f],b[f]);n.ichKann=[...new Set([...l(a.ichKann),...l(b.ichKann)])];n.kopien=[...l(a.kopien),...l(b.kopien).filter(x=>!l(a.kopien).some(y=>y.datei===x.datei))];n.hinweise=[...l(a.hinweise),...l(b.hinweise)];n.beginn=b.beginn||a.beginn;n.ende=b.ende||a.ende;
 let t=a.phasen.length?minutenVon(a.phasen[a.phasen.length-1].ende):null;n.phasen.push(...structuredClone(b.phasen).map(p=>{p.tafelbilder=l(p.tafelbilder).map(x=>x+tafeln);const x=minutenVon(p.beginn),y=minutenVon(p.ende);if(t!=null&&x!=null&&y!=null){p.beginn=uhrVon(t);t+=Math.max(0,y-x);p.ende=uhrVon(t)}return p}));return n}
/* Heft-Stunden eines Tages, die zu dieser geplanten Stunde gehören */
function heftStundenVon(id,s,titel){const tag=stunden(id).filter(x=>x.datum===s.datum),g=titel?tag.filter(x=>x.titel===titel):[];if(g.length)return g.map(x=>x.id);const am=planAm(id,s.datum),i=am.findIndex(x=>x.id===s.id);return am.length<=1?tag.map(x=>x.id):tag.length===am.length&&i>=0?[tag[i].id]:[]}
/* d: {Kennung der Heft-Stunde: neues Datum}. Das macht die Tafel selbst (unsichtbar), damit Reihenfolge und Abgleich stimmen. */
async function tafelUmlegen(id,d){if(!Object.keys(d).length)return;const M=await malerAuf(id);try{M.T.stundenDatum(d);await tafelSpeichern(id,M.T.jetztSpeichern())}finally{M.zu()}}
async function verlaeufeTauschen(id,alt,neu){const bleibt=new Set(neu.map(v=>stundenDatei({datum:v.datum,id:v.stunde})));for(const e of alt)if(!bleibt.has(e.datei))await PN.datei(id,'verlauf',e.datei,null);for(const v of neu)await PN.datei(id,'verlauf',stundenDatei({datum:v.datum,id:v.stunde}),v)}
async function ausfallFenster(id,s){const p=planungDa(id),zu=ausfallZuege(p,s.id,'zusammen',id),we=ausfallZuege(p,s.id,'weiter',id),o=[];if(zu.length)o.push(['zusammen','Mit der nächsten Stunde zusammenlegen',`Am ${kurzDatum(zu[0].nach.datum)} steht dann: ${verbinden(s.thema,zu[0].nach.thema)||'–'}`]);
 if(we.length){const e=we[we.length-1];o.push(['weiter','Alles rückt eine Stunde weiter',`${we.length} ${we.length===1?'Stunde ändert':'Stunden ändern'} sich.${e.nach.thema?` Bis zur nächsten Arbeit ist keine Stunde frei: Am ${kurzDatum(e.nach.datum)} stehen dann zwei Themen.`:''}`])}o.push(['beiseite','Nur beiseitelegen','Die anderen Stunden bleiben, wie sie sind. Das Thema bleibt hier notiert.']);
 const art=await frage('Ausgefallen am '+kurzDatum(s.datum),`<p><b>${h(s.thema||'Ohne Thema')}</b></p><p>Was soll mit dem Inhalt passieren?</p><div class="wahlL gross">${o.map(x=>`<button type="button" class="e" data-k="${x[0]}"><span><b>${x[1]}</b><small>${h(x[2])}</small></span></button>`).join('')}</div><p class="neben">Verlauf und Tafelbilder wandern mit. Du kannst es im Rückblick dieser Stunde rückgängig machen.</p>`,[{t:'Abbrechen',w:0}],b=>b.dataset.k);
 if(typeof art!=='string')return;const z=ausfallZuege(p,s.id,art,id),betroffen=structuredClone([s,...z.map(x=>x.nach)]),alt=betroffen.map(x=>verlaufVon(id,x)).filter(Boolean),rueckt=new Set(z.map(x=>x.von.id)),neu=[],um=[],datum={};
 for(const x of z){const e=verlaufVon(id,x.von),v=e&&e.v,dort=rueckt.has(x.nach.id)?null:(verlaufVon(id,x.nach)||{}).v,ids=heftStundenVon(id,x.von,v&&v.thema);if(x.von.datum!==x.nach.datum){um.push({von:x.von.datum,nach:x.nach.datum,titel:v?v.thema||'':'',platz:0,anzahl:1,seiten:ids});for(const i of ids)datum[i]=x.nach.datum}
  if(v){const n=verlaufVerlegt(v,x.nach,planZeiten(id,x.nach)),b=Math.max(stunden(id).filter(y=>ids.includes(y.id)).reduce((a,y)=>a+y.seiten,0),0,...v.phasen.flatMap(y=>y.tafelbilder||[]));neu.push(dort?verlaufZusammen(n,dort,b):n)}else if(dort)neu.push(dort)}
 const vorher=structuredClone(alt.map(e=>e.v));await tafelUmlegen(id,datum);await PN.aendern(id,q=>ausfallAnwenden(q,s.id,art,id));if(z.length)await verlaeufeTauschen(id,alt,neu);
 await protokollAendern(id,betroffen[0],q=>{q.thema=s.thema||'';q.status='ausgefallen';q.fertig=true;q.ausfall={art,umzuege:um,tafelErledigt:true,vorher:betroffen,verlaeufe:z.length?vorher:[]};if(z[0])q.ausfall.nach=betroffen[1].datum});hinweis('Die Stunde ist als ausgefallen eingetragen.')}
async function ausfallZurueck(id,s){const a=(protokollVon(id,s)||{p:{}}).p.ausfall;if(!a)return;const vor=a.vorher||[],jetzt=vor.map(x=>verlaufVon(id,x)).filter(Boolean),d={};for(const u of a.umzuege||[])for(const i of u.seiten||[])d[i]=u.von;await tafelUmlegen(id,d);
 await PN.aendern(id,p=>{for(const b of p.bloecke)for(const x of b.stunden||[]){const v=vor.find(y=>y.id===x.id);if(!v)continue;for(const f of['thema','ampel','art','letztesJahr'])if(v[f]==null)delete x[f];else x[f]=v[f]}});if(a.art!=='beiseite'&&(a.verlaeufe||[]).length)await verlaeufeTauschen(id,jetzt,a.verlaeufe);
 await protokollAendern(id,s,p=>{p.status='gehalten';p.fertig=false;delete p.ausfall});hinweis('Alles ist wieder wie vorher.')}

/* ---------- Seite „Planung“ ---------- */
let PBEARB=false,PFRUEHER=false;
const AMPEL=['noch planen','geplant, Tafelbilder fehlen','fertig'];
function planungSeite(k){const T=ORT.teil,p=planungDa(k.id),R=[['fahrplan',planWort(k.plan)],['wochen','Wochen'],['curr','Schulinternes Fachcurriculum']];
 return`<div class="blattS fest plS"><div class="oben">${schwung('madi',k.plan.kurs,'gruss plan')}</div><span class="luecke"></span>${p&&T!=='fahrplan'?`<button class="pille ${PBEARB?'voll':''}" data-t="pBearb">${Z24(ZEICHEN[PBEARB?'haken':'stift'])}${PBEARB?'Fertig':'Bearbeiten'}</button>`:''}</div>
 <div class="segment" role="tablist">${R.map(([w,t])=>`<button role="tab" aria-selected="${w===T}" class="${w===T?'an':''}" data-t="planung" data-id="${k.id}" data-a="${w}">${h(t)}</button>`).join('')}</div>${T==='fahrplan'?fahrplanTeil(k):`<div class="rolle plR">${p?T==='curr'?currTeil(p):wochenTeil(k,p):keinePlanung(k)}</div>`}</div>`}
const keinePlanung=k=>`<section class="karte plLeer"><h2>Für ${h(k.plan.kurs)} gibt es noch keine Planung.</h2><p>Tafelheft legt die Wochen bis zum Schuljahresende an. Ferien und Feiertage von Schleswig-Holstein sind schon eingetragen, mit Stundenplan auch deine Stunden. Die Themen trägst du danach mit „Bearbeiten“ ein.</p><div class="reihe"><button class="knopf voll" data-t="pAnlegen">Planung aus dem Stundenplan anlegen</button><button class="knopf rand" data-t="pAnlegen" data-a="leer">Leere Wochen anlegen</button></div></section>`;
function wochenTeil(k,p){const id=k.id,tage=heftTage(id),ab=iso(montag(new Date()));let i=p.bloecke.findIndex(b=>b.typ==='woche'&&((b.stunden||[]).some(s=>s.datum>=ab)||!(b.stunden||[]).length&&wochenZahl(b.id||'')>=wochenZahl(WOCHE_LEER(montag(new Date())).id)));if(i<0)i=0;let j=i;while(j>0&&p.bloecke[j-1].typ!=='woche')j--;
 const z=schulzeit(id),hier=iso(new Date()),von=z.von>hier?z.von:hier,kommt=p.bloecke.some(b=>(b.stunden||[]).some(s=>s.datum>=hier)),fehlt=PBEARB||!kommt?nachtragen(id,p,von,z.bis,true):0;
 return(j>0?`<button class="textK" data-t="pFrueher">${PFRUEHER?'Frühere Wochen ausblenden':'Frühere Wochen zeigen'}</button>`:'')+(fehlt?`<button class="textK" data-t="pNach">${fehlt===1?'Eine Stunde':fehlt+' Stunden'} aus dem Stundenplan eintragen</button>`:!kommt&&!PLAN.eintraege.some(e=>e.klasse===id)?'<p class="neben">Trage diese Klasse in deinen Stundenplan ein. Dann kannst du die Stunden hier übernehmen.</p>':'')+p.bloecke.map((b,n)=>!PFRUEHER&&n<j?'':blockTeil(k,b,n,tage)).join('')}
/* Zeilen einer Woche: Stunden, einzelne freie Tage und Arbeiten ohne Stunde an diesem Tag */
const inWoche=(f,mo)=>mo&&f.von>=mo&&f.bis<=iso(plusTage(vonIso(mo),6))&&!(f.von===mo&&f.bis>=iso(plusTage(vonIso(mo),4)));
function wochenZeilen(k,p,b,tage){const mo=wochenMontag(b),l=(b.stunden||[]).map((s,i)=>[s.datum,1+i/100,stundeZeile(k,s,tage)]),z=(d,t,kl,i)=>l.push([d,i,`<div class="ps zusatz ${kl}"><i class="pg"></i><time>${kurzDatum(d)}</time><div class="px">${t}</div></div>`]);if(!mo)return l.map(x=>x[2]).join('');const so=iso(plusTage(vonIso(mo),6));
 for(const f of freieTage(p))if(inWoche(f,mo))for(let d=f.von;d<=f.bis;d=iso(plusTage(vonIso(d),1)))z(d,`<b>${h_name(f.name)}</b>`,'freiT',0);
 for(const x of arbeiten(k.plan))if(x.datum>=mo&&x.datum<=so&&!(b.stunden||[]).some(s=>s.datum===x.datum&&s.art!=='frei'))z(x.datum,`<b class="br">${h(x.name)}</b>${arbeitOrt(x)}`,'',2);
 return l.sort((a,c)=>a[0]<c[0]?-1:a[0]>c[0]?1:a[1]-c[1]).map(x=>x[2]).join('')}
const arbeitOrt=x=>{const t=[x.stunde,x.raum].filter(Boolean).join(' · ');return t?`<small>${h(t)}</small>`:''};
function blockTeil(k,b,n,tage){const p=planungDa(k.id);if(b.typ==='woche')return`<section class="pw"><header><b>${h(b.kw)}</b> ${h(b.zeitraum)}<span class="luecke"></span>${PBEARB?`<button data-t="pNotiz" data-n="${n}">Notiz</button><button data-t="pStundeNeu" data-n="${n}">+ Stunde</button><button data-t="pUeber" data-n="${n}" data-a="neu">+ Überschrift</button>`:''}</header>${wochenZeilen(k,p,b,tage)}${b.notiz?`<p class="pn">${h(b.notiz)}</p>`:''}</section>`;
 if(b.typ==='ferien'){const f=freiLesen(b);if(f&&p.bloecke.some(w=>w.typ==='woche'&&inWoche(f,wochenMontag(w))))return'';return`<div class="pf">${f?h_name(f.name)+' · '+freiAnzeige(f):h(b.text)}</div>`}
 if(b.typ==='einheit'||b.typ==='halbjahr')return PBEARB?`<button class="pu" data-t="pUeber" data-n="${n}">${h(b.text)} ${Z24(ZEICHEN.stift)}</button>`:`<div class="pu">${h(b.text)}${b.zusatz?`<small>${h(b.zusatz)}</small>`:''}</div>`;
 return`<div class="pt ${b.typ==='teil'?'teil':''}">${h(b.text)}</div>`}
function stundeZeile(k,s,tage){const id=k.id,heute=iso(new Date()),frei=s.art==='frei',lief=!!s.gelaufen,p=(protokollVon(id,s)||{}).p,v=verlaufVon(id,s),aus=p&&p.status==='ausgefallen',bild=tage.has(s.datum),amp=bild?2:Math.min(2,Math.max(0,s.ampel||0)),a=`data-id="${id}" data-s="${h(s.id)}"`,kn=(t,z,text,kl='')=>`<button class="pk ${kl}" data-t="${t}" ${a}>${Z24(ZEICHEN[z])}${text}</button>`;
 const ar=frei||planAm(id,s.datum)[0]!==s&&planAm(id,s.datum).length>1?[]:arbeiten(k.plan).filter(x=>x.datum===s.datum),arb=ar.length||s.art==='klausur';
 const text=`${ar.length?ar.map(x=>`<b class="br">${h(x.name)}</b>${arbeitOrt(x)}`).join(''):s.art==='klausur'?`<b class="br">${h(k.plan.pruefung)}</b>`:''}<span class="${frei?'kursiv':''}">${h(s.thema||(frei?'frei':arb?'':'–'))}</span>${s.letztesJahr&&!frei?`<small class="br"><b>Letztes Jahr:</b> ${h(s.letztesJahr)}</small>`:''}${p&&!aus&&protokollKurz(p)?`<small class="br">${h(protokollKurz(p))}</small>`:''}`;
 return`<div class="ps ${lief?'lief':''} ${s.datum===heute?'heute':''}"><button class="pg ${lief?'an':''}" data-t="pGelaufen" ${a} ${frei?'disabled':''} aria-label="Stunde ist gelaufen" aria-pressed="${lief}">${lief?'<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7"/></svg>':''}</button><time>${kurzDatum(s.datum)||h(s.datum)}</time>${PBEARB?`<button class="px" data-t="pStunde" ${a}>${text}</button>`:frei||ohneTafel(id)?`<div class="px">${text}</div>`:`<button class="px tb" data-t="pTafel" ${a} title="${bild?'Tafelbild öffnen':'Tafelbild anlegen'}">${text}</button>`}
 ${PBEARB?'':`<div class="pks">${aus?kn('rueckblick','uhr','Ausfall ansehen','leise'):''}${!frei&&(s.datum<=heute||p&&!protokollLeer(p))?kn('rueckblick',p&&p.fertig?'haken':'stift','Rückblick',p&&p.fertig?'leise':''):''}${!frei&&bild?kn('pBild','tafel','Tafelbild'):s.art==='normal'&&!lief&&!ohneTafel(id)?kn('pTafel','plus','Tafelbild','leise'):''}${!frei&&(v||s.art==='normal'&&!lief)?kn('verlauf',v?'liste':'plus','Verlauf',v?'':'leise'):''}</div>`}${frei?'<i class="pa"></i>':`<button class="pa" data-t="pAmpel" ${a} style="--a:${['#c1272d','#e8a92a','#2e9e4f'][amp]}" aria-label="${AMPEL[amp]}" title="${AMPEL[amp]}"><i></i></button>`}</div>`}
function currTeil(p){const alle=p.kompetenzen.flatMap(k=>k.punkte);return`<div class="reihe"><span class="neben">${alle.filter(x=>x.erledigt).length} von ${alle.length} erledigt${PBEARB?' · Punkt antippen zum Ändern oder Löschen':''}</span><span class="luecke"></span>${PBEARB?'<button class="textK" data-t="pBereich">+ Bereich</button>':''}</div>`+(p.kompetenzen.map(k=>`<section class="pw"><header class="hellK"><span class="pu">${h(k.titel)}${k.halbjahr===2?' · 2. Halbjahr':''}</span><span class="luecke"></span>${PBEARB?`<button data-t="pBereich" data-b="${h(k.id)}">Ändern</button><button data-t="pPunkt" data-b="${h(k.id)}">+ Punkt</button>`:''}</header>${k.punkte.map(x=>`<button class="pp" data-t="pPunkt" data-p="${h(x.id)}" aria-pressed="${!!x.erledigt}"><i class="pg ${x.erledigt?'an':''}">${x.erledigt?'<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7"/></svg>':''}</i><span>Ich kann ${h(x.text)}</span></button>`).join('')}</section>`).join('')||`<section class="karte plLeer"><p>Hier stehen die „Ich kann …“-Sätze aus eurem Fachcurriculum, zum Abhaken. Tippe auf „Bearbeiten“ und dann auf „+ Bereich“.</p></section>`)}
async function kurzFragen(titel,text,platz,weg){const r=await frage(titel,`<label class="f"><input name="text" value="${h(text)}" placeholder="${h(platz)}" aria-label="${h(titel)}" autocomplete="off"></label>`,[...(weg?[{t:'Löschen',w:2,art:'rot'}]:[]),{t:'Abbrechen',w:0},{t:'Fertig',w:1,art:'voll'}]);return r&&r.wahl?r.wahl===2?{weg:1}:{text:r.text}:null}
async function planStundeFenster(id,s,neu){const hatV=!!verlaufVon(id,s),r=await frage(neu?'Neue Stunde in der Planung':'Stunde',`<label class="f hochF"><span>Thema</span><textarea name="thema" rows="2" placeholder="z. B. Punktprobe bei Ebenen">${h(s.thema)}</textarea></label><label class="f"><span>Datum</span><input type="date" name="datum" required value="${h(s.datum)}"></label><label class="f"><span>Art</span>${wahl('art',[['normal','Unterricht'],['klausur','Klassenarbeit / Klausur'],['frei','Kein Unterricht']],s.art)}</label><label class="f"><span>Ampel</span>${wahl('ampel',[['0','Rot – noch planen'],['1','Gelb – Tafelbilder fehlen'],['2','Grün – fertig']],String(s.ampel||0))}</label><label class="f"><input type="checkbox" name="doppel" ${s.doppel?'checked':''}><b>Doppelstunde</b></label><label class="f"><input type="checkbox" name="gelaufen" ${s.gelaufen?'checked':''}><b>Gelaufen</b></label>`,[...(neu?[]:[{t:'Löschen',w:2,art:'rot'}]),...(!neu&&s.art==='normal'&&!s.gelaufen?[{t:'Fällt aus …',w:3}]:[]),{t:'Abbrechen',w:0},{t:'Fertig',w:1,art:'voll'}]);
 if(!r||!r.wahl)return;if(r.wahl===3)return ausfallFenster(id,s);
 if(r.wahl===2){if(!await sicher('Stunde löschen?',`Die geplante Stunde am ${kurzDatum(s.datum)} verschwindet aus der Planung.${hatV?' Ihr Verlaufsplan wird auch gelöscht.':''} Tafelbilder bleiben.`,'Löschen'))return;const v=verlaufVon(id,s);if(v)await PN.datei(id,'verlauf',v.datei,null);return PN.aendern(id,p=>{for(const b of p.bloecke)if(b.stunden)b.stunden=b.stunden.filter(x=>x.id!==s.id)})}
 const n={thema:r.thema,datum:r.datum||s.datum,art:r.art,ampel:+r.ampel,doppel:r.doppel,gelaufen:r.gelaufen};
 if(neu){n._n=s._n;return planStundeEintragen(id,n)}
 if(n.datum!==s.datum){/* Verlauf, Rückblick und Tafelbilder ziehen mit um */const e=verlaufVon(id,s),pr=protokollVon(id,s),ids=heftStundenVon(id,s,e&&e.v.thema),ziel=Object.assign({},s,n);await tafelUmlegen(id,Object.fromEntries(ids.map(i=>[i,n.datum])));
  if(e&&e.v.stunde===s.id)await verlaeufeTauschen(id,[e],[verlaufVerlegt(e.v,ziel,planZeiten(id,ziel))]);if(pr&&!pr.p.ausfall){await PN.datei(id,'protokoll',pr.datei,null);await PN.datei(id,'protokoll',stundenDatei(ziel),Object.assign({},pr.p,{datum:n.datum}))}}
 await PN.aendern(id,p=>{let x=null;for(const b of p.bloecke)for(const y of b.stunden||[])if(y.id===s.id){Object.assign(y,n);x=y}if(x&&n.datum!==s.datum)stundeEinordnen(p,x)})}
/* In die Woche ihres Datums legen, falls es sie gibt */
function stundeEinordnen(p,s){const wid=WOCHE_LEER(montag(vonIso(s.datum))).id,ziel=p.bloecke.find(b=>b.typ==='woche'&&wochenZahl(b.id||'')&&b.id===wid);if(ziel){for(const b of p.bloecke)if(b.stunden)b.stunden=b.stunden.filter(x=>x!==s);ziel.stunden=ziel.stunden||[];ziel.stunden.push(s)}const b=p.bloecke.find(x=>(x.stunden||[]).includes(s));if(b)b.stunden.sort((x,y)=>x.datum<y.datum?-1:x.datum>y.datum?1:0)}
const planStundeEintragen=(id,n)=>PN.aendern(id,p=>{const s=Object.assign({id:'m-'+neueId()},n),w=p.bloecke.find(b=>b.typ==='woche');const b=p.bloecke[n._n]||w;delete s._n;if(!b)return;b.stunden=b.stunden||[];b.stunden.push(s);stundeEinordnen(p,s)});

/* ---------- Jahresweg („Übersicht“ auf der Startseite) ---------- */
const JAHR=(()=>{const norm=s=>String(s||'').toLowerCase().replace(/[„“"”«»]/g,'').trim(),schl=n=>{n=norm(n);return n.length>3&&n.slice(1,3)==='. '?n.slice(3).trim():n},T=864e5,tag=t=>{const d=vonIso(t);return d?d.getTime():null};
 const jahr=()=>{const d=new Date(),j=d.getFullYear()-(d.getMonth()<7?1:0);return{von:new Date(j,7,1).getTime(),bis:new Date(j+1,6,31).getTime()}};
 function ferien(){const r=[];for(const k of hefte())for(const f of freieTage(planungDa(k.id)||{bloecke:[]})){const von=vonIso(f.von).getTime(),bis=plusTage(vonIso(f.bis),1).getTime();if(!r.some(x=>x.von===von&&x.bis===bis))r.push({von,bis})}return r}
 function zeile(k){const p=planungDa(k.id);if(!p)return{k,A:[],st:['','']};const th=k.plan.themen,J=jahr(),at=aktuellesThema(k.plan),akt=at?th.indexOf(at):th.length,g=th.map(()=>[]);
  if(p){const e=[];for(const b of p.bloecke){if(b.typ==='einheit')e.push({nr:parseInt(b.text,10),text:norm(b.text),d:[]});else if(b.typ==='woche'&&e.length)e[e.length-1].d.push(...(b.stunden||[]).filter(s=>s.art!=='frei'&&s.datum))}
   const zu={};th.forEach((t,i)=>{const n=norm(t.name);if(n)e.forEach((x,j)=>{if(zu[j]==null&&x.text.includes(n)){g[i].push(...x.d);zu[j]=i}})});th.forEach((t,i)=>{if(!g[i].length)e.forEach((x,j)=>{if(zu[j]==null&&x.nr===i+1){g[i].push(...x.d);zu[j]=i}})});
   e.forEach((x,j)=>{if(zu[j]!=null)return;for(let q=j-1;q>=0;q--)if(zu[q]!=null){g[zu[q]].push(...x.d);break}})}
  g.forEach(l=>l.sort((a,b)=>a.datum<b.datum?-1:a.datum>b.datum?1:0));let lg=-1;g.forEach((l,i)=>{if(l.length)lg=i});
  const anteil=i=>{if(i!==akt)return i<akt?1:0;const u=th[i].unterthemen;return u.length?u.filter(x=>x.erledigt).length/u.length:0};
  const stand=(t,l,ende)=>{const u=t.unterthemen;let j=u.findIndex(x=>x.aktuell);if(j<0)j=u.findIndex(x=>!x.erledigt);if(j<0)return null;const key=schl(u[j].name);if(key.length<3)return null;const a=l.findIndex(s=>norm(s.thema).includes(key));if(a<0)return null;let st=l.length;if(u[j+1]){const n=schl(u[j+1].name);if(n.length>=3){const q=l.findIndex((s,i)=>i>a&&norm(s.thema).includes(n));if(q>=0)st=q}}
   const z=a+new Set(stunden(k.id).filter(s=>s.uid===u[j].id).map(s=>s.datum)).size;return z<st?tag(l[z].datum):st<l.length?tag(l[st].datum):ende};
  const A=[];th.forEach((t,i)=>{if(!g[i].length)return;const a=tag(g[i][0].datum),z=tag(g[i][g[i].length-1].datum);if(a==null||z==null)return;const bis=z+T;let w=anteil(i);if(i===akt){const s=stand(t,g[i],bis);if(s!=null)w=Math.min(1,Math.max(0,(s-a)/Math.max(1,bis-a)))}A.push({name:t.name,von:a,bis,w,fertig:i<akt,akt:i===akt})});
  const rest=th.map((_,i)=>i).filter(i=>!g[i].length&&i>lg),start=A.length?A[A.length-1].bis:J.von,d=(J.bis-start)/rest.length;if(rest.length&&d>0)rest.forEach((i,n)=>A.push({name:th[i].name,von:start+d*n,bis:start+d*(n+1),w:anteil(i),fertig:i<akt,akt:i===akt,ca:1}));
  return{k,A,st:status(A,p)}}
 function status(A,p){const x=A.find(a=>a.akt),ist=x?x.von+(x.bis-x.von)*x.w:A.length&&A.every(a=>a.fertig)?A[A.length-1].bis:null;if(ist==null||!A.some(a=>!a.ca&&(a.akt||a.fertig)))return['',''];
  const alle=p.bloecke.flatMap(b=>b.stunden||[]).filter(s=>s.art!=='frei'&&vonIso(s.datum)).map(s=>s.datum).sort(),wo=new Set(alle.map(d=>iso(montag(vonIso(d)))));if(!wo.size)return['',''];const i=iso(new Date(ist)),t=iso(new Date()),w=(alle.filter(d=>d>=i&&d<t).length-alle.filter(d=>d>=t&&d<i).length)/(alle.length/wo.size);
  if(Math.abs(w)<.75)return['Im Plan','gut'];const n=Math.max(1,Math.round(Math.abs(w))),s=n===1?'1 Woche':n+' Wochen';return w>0?[s+' hinterher',n<=1?'bald':'spaet']:[s+' voraus','vor']}
 return{ferienAm:freiAm,html(){const l=hefte();if(!l.some(k=>planungDa(k.id)))return'';const J=jahr(),x=t=>(Math.min(1,Math.max(0,(t-J.von)/(J.bis-J.von)))*100).toFixed(2),y=new Date(J.von).getFullYear();
  return`<div class="oben ueT">${schwung('madi','Planungsübersicht','gruss zwei')}</div></div>
  <section class="jw"><div class="jm">${'Aug Sep Okt Nov Dez Jan Feb Mär Apr Mai Jun Jul'.split(' ').map((m,i)=>`<span style="left:${x(new Date(y,7+i,1).getTime())}%">${m}</span>`).join('')}</div><div class="jz">${ferien().map(f=>`<i class="jf" style="left:${x(f.von)}%;width:${(x(f.bis)-x(f.von)).toFixed(2)}%"></i>`).join('')}
  ${l.map(zeile).map(z=>`<button class="jk" ${farbe(z.k.id)} data-t="planung" data-id="${z.k.id}"><span class="jo"><b>${h(z.k.plan.kurs)}</b>${z.st[0]?`<em class="${z.st[1]}">${z.st[0]}</em>`:''}${planungDa(z.k.id)?'':'<i>Noch keine Planung</i><u>Planung anlegen ›</u>'}</span>${z.A.length?`<span class="jl">${z.A.map(a=>`<span class="ja ${a.akt?'akt':''} ${a.ca?'ca':''}" style="left:${x(a.von)}%;width:calc(${(x(a.bis)-x(a.von)).toFixed(2)}% - 3px)" title="${h(a.name)}"><i><u style="width:${Math.round(a.w*100)}%"></u></i><small>${h(a.name)}</small></span>`).join('')}</span>`:''}</button>`).join('')}<i class="jh" style="left:${x(Date.now())}%"></i></div></section>`}}})();

/* ---------- Verlaufsplan bearbeiten und drucken: eigener Rahmen (plan/plan.html, aus dem Mac-Programm) ---------- */
let PLANF=null;const TAFELSTAND=new WeakMap();let tafelNr=0;
const tafelStand=id=>{const l=STUNDEN.get(id);if(!l)return'';if(!TAFELSTAND.has(l))TAFELSTAND.set(l,String(++tafelNr));return TAFELSTAND.get(l)};
/* zur = wohin „Zurück“ führt: ein Ort oder {tafel, seite} */
function verlaufAuf(id,sid,zur){ORT={art:'verlauf',id,sid,zur:zur||ORT};zeichnen()}
function druckAuf(){ORT={art:'druckwoche',zur:ORT};zeichnen()}
function planRahmen(){const an=ORT.art==='verlauf'||ORT.art==='druckwoche',q=ORT.art==='verlauf'?'?k='+encodeURIComponent(ORT.id)+'&id='+encodeURIComponent(ORT.sid):'?woche=1',f=$('plan');if(!an){if(PLANF){PLANF=null;f.hidden=true;f.src='about:blank';druckWeg()}return}if(PLANF===q)return;PLANF=q;f.hidden=false;f.src='plan/plan.html'+q}
/* false = jemand will hierbleiben (noch nicht gesichert) */
async function planVerlassen(){if(!PLANF)return true;const w=$('plan').contentWindow;try{if(w.darfWeg&&!await w.darfWeg())return false}catch(e){console.warn(e)}return true}
function planZurueck(){const z=ORT.zur||{art:'start'};if(z.tafel){ORT={art:'planung',id:z.tafel,teil:'wochen'};zeichnen();return tafelAuf(z.tafel,{seite:z.seite,weiter:true})}ORT=z;zeichnen()}
const PLANBEFEHL={start:()=>({da:true}),
 liste:p=>{const[id,o,...r]=p.split('/');if(!p)return[...hefte().map(k=>({name:k.id,ordner:true,stand:''})),{name:'stundenplan.json',ordner:false,stand:String(PLAN.geaendert||1)}];const k=klasse(id);if(!k)return[];
  if(!o)return[{name:'jahresplan.json',stand:String(k.geaendert)},...(planungDa(id)?[{name:'planung.json',stand:String(PN.hol(id).zp)}]:[]),...(STUNDEN.has(id)?[{name:'tafel.json',stand:tafelStand(id)}]:[])];return['verlauf','protokoll','kopien'].includes(o)&&!r.length?PN.dateien(id,o).map(([name,e])=>({name,stand:String(e.z)})):[]},
 lies:async p=>{const[id,o,n]=p.split('/'),j=(x,s)=>x?{text:JSON.stringify(x),stand:String(s)}:null;if(p==='stundenplan.json')return j(PLAN,PLAN.geaendert||1);const k=klasse(id);if(!k)return null;if(o==='jahresplan.json')return j(k.plan,k.geaendert);if(o==='planung.json')return j(planungDa(id),PN.hol(id).zp);
  if(o==='tafel.json'){const s=tafelStand(id),e=await DB.lies('tafeln',id);return e?{text:e.text,stand:s}:null}const e=(PN.hol(id)[o]||{})[n];return e&&e.v?j(e.v,e.z):null},
 schreib:async(p,text,stand,trotzdem)=>{const[id,o,n]=p.split('/');if(o!=='verlauf'||!n||!klasse(id))throw new Error('Das kann hier nicht gespeichert werden.');const e=PN.hol(id).verlauf[n],da=e&&e.v?String(e.z):'';if(!trotzdem&&da!==String(stand||''))return{konflikt:true,weg:!da};return{stand:String(await PN.datei(id,'verlauf',n,text==null?null:JSON.parse(text)))}},
 bilder:id=>DB.bilder(id),
 zu:()=>planZurueck()};
window.PLANRUF=async([w,...a])=>PLANBEFEHL[w](...a);

/* ---------- Drucken: fertige Seiten im obersten Dokument (Safari auf dem iPad druckt keine Rahmen) ---------- */
function druckWeg(){const a=$('druckraum'),s=$('druckstil');if(a)a.remove();if(s)s.remove();if(document.title!=='Tafelheft')document.title='Tafelheft'}
window.DRUCKEN=async(seiten,stil,quer,name)=>{druckWeg();const r=document.createElement('div'),s=document.createElement('style');r.id='druckraum';s.id='druckstil';s.textContent=`@page{size:A4 ${quer?'landscape':'portrait'};margin:0}@media print{html,body{height:auto!important;overflow:visible!important;background:#fff!important}body>*:not(#druckraum){display:none!important}}@media screen{#druckraum{position:fixed;left:-6000px;top:0;visibility:hidden}}`;
 r.attachShadow({mode:'open'}).innerHTML=`<style>${stil}</style>${seiten.join('')}`;document.head.append(s);document.body.append(r);await Promise.all([...r.shadowRoot.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));if(document.fonts)await document.fonts.ready;document.title=name;window.print()};
addEventListener('afterprint',()=>{document.title='Tafelheft'});

/* ---------- Bedienung ---------- */
const PST=d=>planStunde(d.id,d.s);
const neuMalen=f=>async(d,k)=>{await f(d,k);zeichnen()};
Object.assign(TUN,{
 planung:d=>{if(ORT.id!==d.id)PFRUEHER=false;PBEARB=false;ORT={art:'planung',id:d.id,teil:d.a||'wochen'};zeichnen()},
 pBearb:()=>{PBEARB=!PBEARB;zeichnen()},pFrueher:()=>{PFRUEHER=!PFRUEHER;zeichnen()},
 pAnlegen:neuMalen(async(d,k)=>{const leer=d.a==='leer',p=planungNeu(k.id,leer);if(!leer&&!p.bloecke.some(b=>b.stunden.length))return hinweis('Im Stundenplan steht diese Klasse noch nicht. Trage sie dort zuerst ein oder lege leere Wochen an.');await PN.planung(k.id,p);PBEARB=true}),
 pNach:neuMalen(async(d,k)=>{const z=schulzeit(k.id),hier=iso(new Date());let n=0;await PN.aendern(k.id,p=>{n=nachtragen(k.id,p,z.von>hier?z.von:hier,z.bis)});hinweis(n===1?'Eine Stunde ist eingetragen.':n+' Stunden sind eingetragen.')}),
 frei:neuMalen((d,k)=>freiFenster(k,d.n!=null?freieTage(planungDa(k.id))[d.n]:null,d.a)),
 freiLand:neuMalen(async(d,k)=>{let n=0;for(const x of gleichesJahr(k.id))await PN.aendern(x.id,p=>{for(const f of freieVorschlag(x.id))if(!freieTage(p).some(y=>f.von<=y.bis&&y.von<=f.bis))n+=freiRein(x.id,p,f)});hinweis('Die Ferien sind eingetragen.'+(n?` ${n===1?'Eine Stunde mit Inhalt bleibt':n+' Stunden mit Inhalt bleiben'} an freien Tagen stehen.`:''))}),
 pGelaufen:neuMalen(d=>stundeAendern(d.id,d.s,s=>s.gelaufen=!s.gelaufen)),
 pAmpel:neuMalen(async d=>{if(heftTage(d.id).has(PST(d).datum))return hinweis('Grün, weil es für diesen Tag schon Tafelbilder gibt.');await stundeAendern(d.id,d.s,s=>s.ampel=((s.ampel||0)+1)%3)}),
 pStunde:neuMalen(d=>planStundeFenster(d.id,PST(d))),
 pStundeNeu:neuMalen((d,k)=>{const b=planungDa(k.id).bloecke[d.n],l=(b.stunden||[]).map(s=>s.datum).filter(Boolean).sort(),m=/^(\d{4})-KW(\d+)$/.exec(b.id||'');let t=l.length?plusTage(vonIso(l[l.length-1]),1):new Date();if(!l.length&&m)t=plusTage(montag(new Date(+m[1],0,4)),(m[2]-1)*7);return planStundeFenster(k.id,{id:'',datum:iso(t),thema:'',art:'normal',_n:+d.n},true)}),
 pNotiz:neuMalen(async(d,k)=>{const b=planungDa(k.id).bloecke[d.n],r=await kurzFragen('Notiz zu '+(b.kw||'dieser Woche'),b.notiz,'z. B. Mittwoch Ausflug');if(r)await PN.aendern(k.id,p=>{if(r.text)p.bloecke[d.n].notiz=r.text;else delete p.bloecke[d.n].notiz})}),
 pUeber:neuMalen(async(d,k)=>{const neu=d.a==='neu',b=planungDa(k.id).bloecke[d.n],r=await kurzFragen(neu?'Überschrift vor '+(b.kw||'dieser Woche'):'Überschrift',neu?'':b.text,'z. B. 2. Lineare Funktionen',!neu);if(!r)return;await PN.aendern(k.id,p=>{if(r.weg)p.bloecke.splice(+d.n,1);else if(!r.text)return;else if(neu)p.bloecke.splice(+d.n,0,{typ:'einheit',id:'m-'+neueId(),text:r.text});else p.bloecke[d.n].text=r.text})}),
 pBereich:neuMalen(async(d,k)=>{const b=d.b&&planungDa(k.id).kompetenzen.find(x=>x.id===d.b),r=await kurzFragen(b?'Bereich':'Neuer Bereich',b&&b.titel,'z. B. Funktionen',!!b);if(!r)return;if(r.weg&&b.punkte.length&&!await sicher('Bereich löschen?',`„${b.titel}“ und seine ${b.punkte.length} Punkte verschwinden.`,'Löschen'))return;
  await PN.aendern(k.id,p=>{if(r.weg)p.kompetenzen=p.kompetenzen.filter(x=>x.id!==d.b);else if(!r.text)return;else if(b)p.kompetenzen.find(x=>x.id===d.b).titel=r.text;else p.kompetenzen.push({id:'m-'+neueId(),titel:r.text,punkte:[]})})}),
 pPunkt:neuMalen(async(d,k)=>{const suche=p=>p.kompetenzen.flatMap(x=>x.punkte).find(x=>x.id===d.p);if(d.p&&!PBEARB)return PN.aendern(k.id,p=>{const x=suche(p);x.erledigt=!x.erledigt});
  const a=d.p&&suche(planungDa(k.id)),r=await kurzFragen(a?'Ich kann …':'Neuer Punkt: Ich kann …',a&&a.text,'z. B. eine Gerade zeichnen',!!a);if(!r)return;
  await PN.aendern(k.id,p=>{if(r.weg){for(const b of p.kompetenzen)b.punkte=b.punkte.filter(x=>x.id!==d.p)}else if(!r.text)return;else if(a)suche(p).text=r.text;else p.kompetenzen.find(x=>x.id===d.b).punkte.push({id:'m-'+neueId(),text:r.text,erledigt:false})})}),
 /* wie im Stundenplan: das Tafelbild öffnen, sonst anlegen */
 pTafel:d=>{const s=PST(d);if(heftTage(d.id).has(s.datum))return TUN.pBild(d);return neueStunde(d.id,{datum:s.datum,stunde:s})},
 pBild:d=>{const s=PST(d),v=(verlaufVon(d.id,s)||{}).v,ids=heftStundenVon(d.id,s,v&&v.thema),l=heutige(d.id,s.datum),x=l.find(y=>ids.includes(y.id))||l[0];if(x)return tafelAuf(d.id,{seite:x.seite})},
 rueckblick:neuMalen(d=>rueckblickFenster(d.id,PST(d)||{id:d.s,datum:d.d,thema:'',art:'normal'})),
 offen:neuMalen(async()=>{const l=rueckblickOffen(),r=await frage('Wie lief es?',`<div class="wahlL">${l.map((x,i)=>`<button type="button" class="e" ${farbe(x.k.id)} data-k="${i}"><i></i><span>${h(x.k.plan.kurs)} · ${kurzDatum(x.s.datum)}<small>${h(x.s.thema)}</small></span></button>`).join('')}</div>`,[{t:'Später',w:0}],b=>b.dataset.k);if(typeof r==='string')await rueckblickFenster(l[r].k.id,l[r].s)}),
 verlauf:d=>verlaufAuf(d.id,d.s),druckWoche:()=>druckAuf()});
