/* Cloud-Speicher der Lehrkraft. Jeder Dienst bietet dieselben vier Befehle:
   ordner(pfad) → [{name, rev, ordner}]   lies(pfad) → Blob   schreib(pfad, blob, rev|null) → neue rev   vorbereiten(pfad) = Ordner anlegen
   schreib mit rev=null legt nur neu an; hat ein anderes Gerät inzwischen geschrieben, kommt der Fehler KONFLIKT. */
class CloudFehler extends Error{constructor(art,text,warte){super(text||art);this.art=art;this.warte=warte||0}}
const CLOUD=(()=>{
 const K=window.TH_KONFIG||{},ADR=()=>location.origin+location.pathname.replace(/[^/]*$/,'');
 let Z={dienst:'',konto:{},stand:{},zuletzt:0};/* gespeicherter Zustand (werte/cloud) */
 const sichern=()=>DB.setze('werte',Z,'cloud');
 const b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const zufall=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
 async function netz(url,o,ok){let r;const ab=new AbortController(),uhr=setTimeout(()=>ab.abort(),120000+(o&&o.body&&o.body.size||0)/50);
  try{r=await fetch(url,Object.assign({signal:ab.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'},o))}
  catch(e){throw new CloudFehler('netz','Der Cloud-Speicher ist gerade nicht erreichbar.')}finally{clearTimeout(uhr)}
  if(r.ok||(ok||[]).includes(r.status))return r;
  if(r.status===401)throw new CloudFehler('anmelden','Bitte neu anmelden.');
  if(r.status===429||r.status===503)throw new CloudFehler('warten','Der Cloud-Speicher bittet um eine Pause.',Math.min(3600,Math.max(30,+r.headers.get('Retry-After')||60)));
  if(r.status===409||r.status===412)throw new CloudFehler('konflikt');
  if(r.status===507)throw new CloudFehler('voll','Dein Cloud-Speicher ist voll.');
  throw new CloudFehler('dienst',`Der Cloud-Speicher meldet einen Fehler (${r.status}).`)}
 const form=o=>({method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(o)});

 /* ---------- Anmeldung (OAuth) ---------- */
 const OA={
  dropbox:{seite:'https://www.dropbox.com/oauth2/authorize',schein:'https://api.dropboxapi.com/oauth2/token',mehr:{token_access_type:'offline'}},
  onedrive:{seite:'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',schein:'https://login.microsoftonline.com/common/oauth2/v2.0/token',mehr:{scope:'Files.ReadWrite.AppFolder offline_access openid profile',response_mode:'query'}},
  google:{seite:'https://accounts.google.com/o/oauth2/v2/auth',mehr:{scope:'https://www.googleapis.com/auth/drive.file',include_granted_scopes:'false'}}};
 /* still = ohne Rückfrage (prompt=none): klappt nur, wenn man beim Dienst noch angemeldet ist und schon zugestimmt hat */
 async function anmeldeAdresse(d,ohneRueckweg,still){const geheim=zufall(48),st=zufall(16),q=new URLSearchParams(Object.assign({client_id:K[d]},OA[d].mehr));
  if(d==='google')q.set('response_type','token');
  else{q.set('response_type','code');q.set('code_challenge_method','S256');q.set('code_challenge',b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(geheim)))))}
  if(d!=='dropbox'){const n=Z.dienst===d&&Z.konto.name;if(n)q.set('login_hint',n);if(still)q.set('prompt','none');else if(!n)q.set('prompt','select_account')}
  if(!ohneRueckweg){q.set('redirect_uri',ADR());q.set('state',st)}
  localStorage.setItem('th.anmeldung',JSON.stringify({d,geheim,st,zeit:Date.now(),ohneRueckweg:!!ohneRueckweg,still:!!still}));
  return OA[d].seite+'?'+q}
 function schein(j){Z.konto.zugang=j.access_token;Z.konto.bis=Date.now()+Math.max(60,(+j.expires_in||3600)-120)*1000;if(j.refresh_token)Z.konto.neu=j.refresh_token}
 /* Wem gehört der Zugang? {wer: feste Kennung, name: Anmeldename} – bleibt auf dem Gerät */
 const ausweis=t=>{try{const j=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));return{wer:j.sub,name:j.preferred_username}}catch(_){return{}}};
 async function googleWer(t){const u=(await(await netz('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,permissionId)',{headers:{Authorization:'Bearer '+t}})).json()).user||{};return{wer:u.permissionId,name:u.emailAddress}}
 async function tausche(d,code,geheim,mitAdresse,still){const o={client_id:K[d],grant_type:'authorization_code',code,code_verifier:geheim};if(mitAdresse)o.redirect_uri=ADR();
  const r=await netz(OA[d].schein,form(o),[400]),j=await r.json();if(!r.ok||!j.access_token)throw new CloudFehler('anmelden','Die Anmeldung hat nicht geklappt. Bitte noch einmal versuchen.');
  await verbinden(d,()=>schein(j),j.id_token?ausweis(j.id_token):{},still)}
 async function verbinden(d,f,w,still){const gleich=Z.dienst===d&&(!w.wer||!Z.konto.wer||w.wer===Z.konto.wer);
  /* still nie in ein anderes Konto wechseln */
  if(still&&!(gleich&&w.wer))throw new CloudFehler('anmelden','Bitte neu anmelden.');
  if(!gleich){Z={dienst:d,konto:{},stand:{},zuletzt:0};ids.clear()}f();if(w.wer)Z.konto.wer=w.wer;if(w.name)Z.konto.name=w.name;Z.konto.seit=Date.now();if(still)sperre(50);else localStorage.removeItem('th.still');MELDUNG='';PAUSE=0;await sichern()}
 /* Nach der Anmeldung kommt die Seite mit ?code=… bzw. #access_token=… zurück. true = verbunden, 'still' = still erneuert, false = nichts (auch: stiller Versuch ohne Erfolg) */
 async function rueckkehr(){const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.slice(1)),st=q.get('state')||h.get('state');if(!st)return false;
  let a=null;try{a=JSON.parse(localStorage.getItem('th.anmeldung'))}catch(_){}
  history.replaceState(null,'',ADR());localStorage.removeItem('th.anmeldung');
  if(a&&a.still&&a.st===st)try{return await einloesen(a,q,h)&&'still'}catch(e){console.warn('Stille Anmeldung:',e.message);if(e.art==='netz')sperre(10);return false}
  if(!a||a.st!==st||Date.now()-a.zeit>36e5)throw new CloudFehler('anmelden','Die Anmeldung ist abgelaufen. Bitte noch einmal versuchen.');
  return einloesen(a,q,h)}
 async function einloesen(a,q,h){if(q.get('error')||h.get('error'))throw new CloudFehler('anmelden',(q.get('error')||h.get('error'))==='access_denied'?'Die Anmeldung wurde abgebrochen.':'Die Anmeldung wurde abgelehnt. Bei einem Schulkonto muss sie eventuell die Schul-IT erlauben.');
  const t=h.get('access_token');if(t){let w={};try{w=await googleWer(t)}catch(e){if(a.still)throw e}await verbinden(a.d,()=>schein({access_token:t,expires_in:h.get('expires_in')}),w,a.still)}
  else await tausche(a.d,q.get('code'),a.geheim,true,a.still);
  return true}
 /* ---------- Stille Neuanmeldung ----------
    Microsoft: Zugang einer Web-App gilt fest 24 Stunden, Google: etwa 1 Stunde. Erneuern geht nur über einen kurzen Besuch der Anmeldeseite.
    th.still = Zeitpunkt, vor dem kein weiterer Versuch erlaubt ist (verhindert Endlosschleifen).
    darf() fragt die Oberfläche: Ist gerade nichts offen? Ergebnis: Adresse zum Hingehen oder '' */
 const sperre=min=>localStorage.setItem('th.still',Date.now()+min*6e4);
 const stillFaellig=()=>{const d=Z.dienst,k=Z.konto;if((d!=='onedrive'&&d!=='google')||!K[d]||!k.wer||LAEUFT||!navigator.onLine||Date.now()<+localStorage.getItem('th.still'))return false;
  return MELDUNG==='anmelden'||(d==='google'?Date.now()>(k.bis||0)-3e5:Date.now()-(k.seit||0)>12*36e5)};
 async function stillAdresse(darf){if(!stillFaellig()||!darf())return'';const d=Z.dienst;
  /* ist die Anmeldeseite nicht erreichbar, bliebe die App sonst auf einer Fehlerseite stehen */
  const ab=new AbortController(),uhr=setTimeout(()=>ab.abort(),4000);try{await fetch(OA[d].seite,{mode:'no-cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ab.signal})}catch(_){return''}finally{clearTimeout(uhr)}
  if(Z.dienst!==d||!stillFaellig()||!darf())return'';const a=await anmeldeAdresse(d,false,true);if(!darf())return'';sperre(720);return a}
 async function mitCode(code){let a=null;try{a=JSON.parse(localStorage.getItem('th.anmeldung'))}catch(_){}
  if(!a||!a.ohneRueckweg)throw new CloudFehler('anmelden','Bitte zuerst Schritt 1 antippen.');await tausche(a.d,code.trim(),a.geheim,false);localStorage.removeItem('th.anmeldung')}
 async function zugang(neu){const k=Z.konto,d=Z.dienst;if(!neu&&k.zugang&&Date.now()<k.bis)return k.zugang;
  if(!k.neu)throw new CloudFehler('anmelden','Bitte neu anmelden.');
  const o={client_id:K[d],grant_type:'refresh_token',refresh_token:k.neu};if(d==='onedrive')o.scope=OA.onedrive.mehr.scope;
  const r=await netz(OA[d].schein,form(o),[400]);if(!r.ok)throw new CloudFehler('anmelden','Bitte neu anmelden.');schein(await r.json());await sichern();return Z.konto.zugang}
 /* Anfrage mit Zugangsschein; ist er abgelaufen, einmal erneuern */
 async function api(url,o,ok){o=o||{};const los=async n=>netz(url,Object.assign({},o,{headers:Object.assign({Authorization:'Bearer '+await zugang(n)},o.headers)}),ok);
  try{return await los(false)}catch(e){if(e.art==='anmelden'&&Z.konto.neu)return los(true);throw e}}
 const json=o=>({'Content-Type':'application/json',...o});

 /* ---------- Dropbox (eigener App-Ordner) ---------- */
 const dropbox={name:'Dropbox',
  async ordner(p){const r=[];let j,url='https://api.dropboxapi.com/2/files/list_folder',b={path:p,limit:2000};
   do{const a=await api(url,{method:'POST',headers:json(),body:JSON.stringify(b)},[409]);j=await a.json();
    if(!a.ok){if(String(j.error_summary).startsWith('path/not_found'))return[];throw new CloudFehler('dienst','Dropbox kann den Ordner nicht lesen.')}
    for(const e of j.entries)r.push({name:e.name,rev:e.rev,ordner:e['.tag']==='folder'});url='https://api.dropboxapi.com/2/files/list_folder/continue';b={cursor:j.cursor}}while(j.has_more);return r},
  lies:async p=>(await api('https://content.dropboxapi.com/2/files/download',{method:'POST',headers:{'Dropbox-API-Arg':JSON.stringify({path:p})}})).blob(),
  async schreib(p,blob,rev){const r=await api('https://content.dropboxapi.com/2/files/upload',{method:'POST',headers:{'Content-Type':'application/octet-stream','Dropbox-API-Arg':JSON.stringify({path:p,mode:rev?{'.tag':'update',update:rev}:'add',autorename:false,mute:true})},body:blob},[409]),j=await r.json();
   if(!r.ok)throw new CloudFehler(/insufficient_space/.test(j.error_summary)?'voll':/conflict/.test(j.error_summary)?'konflikt':'dienst',/insufficient_space/.test(j.error_summary)?'Deine Dropbox ist voll.':'Dropbox hat die Datei nicht angenommen.');return j.rev},
  async vorbereiten(){}};

 /* PDF für Schüler mit festem Link. Überschreiben (nicht löschen und neu anlegen), sonst ändert sich der Link. */
 const dbx=async(weg,b)=>{const los=()=>api('https://api.dropboxapi.com/2/'+weg,{method:'POST',headers:json(),body:JSON.stringify(b)},[401,409]);let r=await los();if(r.status===401){const t=(await r.json()).error_summary||'';if(/missing_scope/.test(t))throw new CloudFehler('recht');await zugang(true);r=await los();if(r.status===401)throw new CloudFehler('anmelden','Bitte neu anmelden.')}return{ok:r.ok,j:await r.json()}};
 const nurDropbox=()=>{if(Z.dienst!=='dropbox')throw new CloudFehler('dienst','Der feste Link geht nur mit Dropbox.')};
 const pdf={
  async hoch(d,blob){nurDropbox();const f=(await dropbox.ordner('/Schueler')).find(x=>x.name.toLowerCase()===d.toLowerCase());await dropbox.schreib('/Schueler/'+d,blob,f?f.rev:null)},
  async link(d){nurDropbox();const path='/Schueler/'+d;let{ok,j}=await dbx('sharing/create_shared_link_with_settings',{path}),u=ok&&j.url;
   if(!ok&&/shared_link_already_exists/.test(j.error_summary)){const l=await dbx('sharing/list_shared_links',{path,direct_only:true});u=l.ok&&l.j.links[0]&&l.j.links[0].url}
   if(!u)throw new CloudFehler('dienst','Dropbox hat keinen Link geliefert. Vielleicht ist das Teilen in deinem Konto gesperrt.');
   /* raw=1 öffnet das PDF direkt, ohne die Dropbox-Seite */u=new URL(u);u.searchParams.delete('dl');u.searchParams.set('raw','1');return u.href},
  async weg(d){nurDropbox();const{ok,j}=await dbx('files/delete_v2',{path:'/Schueler/'+d});if(!ok&&!/not_found/.test(j.error_summary))throw new CloudFehler('dienst','Das PDF konnte nicht aus der Dropbox gelöscht werden.')}};

 /* ---------- OneDrive (eigener App-Ordner) ---------- */
 const G='https://graph.microsoft.com/v1.0/me/drive/special/approot',enc=p=>p.split('/').map(encodeURIComponent).join('/');
 const onedrive={name:'OneDrive',
  async ordner(p){const r=[];let url=(p?`${G}:${enc(p)}:/children`:`${G}/children`)+'?$select=name,eTag,folder&$top=200';
   while(url){const a=await api(url,{},[404]);if(a.status===404)return[];const j=await a.json();for(const e of j.value)r.push({name:e.name,rev:e.eTag,ordner:!!e.folder});url=j['@odata.nextLink']}return r},
  async lies(p){const j=await(await api(`${G}:${enc(p)}`)).json();return(await netz(j['@microsoft.graph.downloadUrl'])).blob()},
  schreib:async(p,blob,rev)=>(await(await api(`${G}:${enc(p)}:/content`+(rev?'':'?@microsoft.graph.conflictBehavior=fail'),{method:'PUT',headers:Object.assign({'Content-Type':'application/octet-stream'},rev?{'If-Match':rev}:{}),body:blob})).json()).eTag,
  async vorbereiten(){}};

 /* ---------- Google Drive (Ordner „Tafelheft“, die App sieht nur eigene Dateien) ---------- */
 const GD='https://www.googleapis.com/drive/v3/files',ids=new Map();
 const gdListe=async(vater,name)=>{const r=[];let t='';const q=`'${vater}' in parents and trashed=false`+(name?` and name='${name.replace(/['\\]/g,'\\$&')}'`:'');
  do{const j=await(await api(`${GD}?`+new URLSearchParams({q,fields:'nextPageToken,files(id,name,mimeType,headRevisionId)',pageSize:'1000',orderBy:'createdTime',...(t?{pageToken:t}:{})}))).json();r.push(...j.files);t=j.nextPageToken}while(t);return r};
 const ORD='application/vnd.google-apps.folder';
 async function gdId(p,anlegen){if(ids.has(p))return ids.get(p);let vater='root',weg='';
  const teile=('/Tafelheft'+p).split('/').slice(1);for(let i=0;i<teile.length;i++){weg+='/'+teile[i];const k=weg.slice('/Tafelheft'.length);if(ids.has(k)){vater=ids.get(k);continue}
   let f=(await gdListe(vater,teile[i]))[0];if(!f){if(!anlegen)return null;f=await(await api(GD,{method:'POST',headers:json(),body:JSON.stringify({name:teile[i],mimeType:ORD,parents:[vater]})})).json()}
   ids.set(k,f.id);vater=f.id}return vater}
 const google={name:'Google Drive',
  async ordner(p){const v=await gdId(p,false);if(!v)return[];const r=[],da=new Set();for(const f of await gdListe(v)){if(da.has(f.name))continue;da.add(f.name);ids.set(p+'/'+f.name,f.id);r.push({name:f.name,rev:f.headRevisionId,ordner:f.mimeType===ORD})}return r},
  lies:async p=>(await api(`${GD}/${await gdId(p,false)}?alt=media`)).blob(),
  async schreib(p,blob,rev){const i=p.lastIndexOf('/'),ist=await gdId(p,false);
   if(ist){const j=await(await api(`${GD}/${ist}?fields=headRevisionId`)).json();if(j.headRevisionId!==rev)throw new CloudFehler('konflikt');
    return(await(await api(`https://www.googleapis.com/upload/drive/v3/files/${ist}?uploadType=media&fields=headRevisionId`,{method:'PATCH',headers:{'Content-Type':'application/octet-stream'},body:blob})).json()).headRevisionId}
   if(rev)throw new CloudFehler('konflikt');
   const g='th'+zufall(12),b=new Blob([`--${g}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:p.slice(i+1),parents:[await gdId(p.slice(0,i),true)]})}\r\n--${g}\r\nContent-Type: application/octet-stream\r\n\r\n`,blob,`\r\n--${g}--`]);
   const j=await(await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,headRevisionId',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+g},body:b})).json();ids.set(p,j.id);return j.headRevisionId},
  async vorbereiten(p){await gdId(p,true)}};

 /* ---------- Nextcloud (WebDAV mit App-Passwort; die Schule muss Web-Apps erlauben) ---------- */
 const nc=(p,o,ok)=>netz(Z.konto.adresse+'/remote.php/dav/files/'+encodeURIComponent(Z.konto.name)+'/Tafelheft'+enc(p),Object.assign({},o,{headers:Object.assign({Authorization:'Basic '+btoa(String.fromCharCode(...new TextEncoder().encode(Z.konto.name+':'+Z.konto.kennwort)))},o.headers)}),ok);
 const nextcloud={name:'Nextcloud',
  async ordner(p){const r=await nc(p+'/',{method:'PROPFIND',headers:{Depth:'1','Content-Type':'application/xml'},body:'<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:getetag/><d:resourcetype/></d:prop></d:propfind>'},[404]);if(r.status===404)return[];
   const x=new DOMParser().parseFromString(await r.text(),'application/xml');return[...x.getElementsByTagNameNS('DAV:','response')].slice(1).map(e=>{const h=e.getElementsByTagNameNS('DAV:','href')[0].textContent.replace(/\/$/,''),t=e.getElementsByTagNameNS('DAV:','getetag')[0];
    return{name:decodeURIComponent(h.slice(h.lastIndexOf('/')+1)),rev:t&&t.textContent,ordner:e.getElementsByTagNameNS('DAV:','collection').length>0}})},
  lies:async p=>(await nc(p,{method:'GET'})).blob(),
  async schreib(p,blob,rev){const r=await nc(p,{method:'PUT',headers:Object.assign({'Content-Type':'application/octet-stream'},rev?{'If-Match':rev}:{'If-None-Match':'*'}),body:blob});let t=r.headers.get('ETag')||r.headers.get('OC-ETag');
   if(!t){const i=p.lastIndexOf('/');t=(await nextcloud.ordner(p.slice(0,i))).find(f=>f.name===p.slice(i+1)).rev}return t},
  async vorbereiten(p){await nc('',{method:'MKCOL'},[405]);let w='';for(const t of p.split('/').filter(Boolean)){w+='/'+t;await nc(w,{method:'MKCOL'},[405])}}};
 async function nextcloudAnmelden(adresse,name,kennwort){adresse=adresse.trim().replace(/\/(index\.php|apps|login|remote\.php).*$/,'').replace(/\/+$/,'');if(!/^https?:\/\//.test(adresse))adresse='https://'+adresse;
  if(!/^https:/.test(adresse))throw new CloudFehler('dienst','Die Adresse muss mit https:// beginnen.');
  const alt=Z;Z={dienst:'nextcloud',konto:{adresse,name:name.trim(),kennwort:kennwort.trim()},stand:alt.dienst==='nextcloud'&&alt.konto.adresse===adresse&&alt.konto.name===name.trim()?alt.stand:{},zuletzt:0};
  try{await nextcloud.vorbereiten('/Klassen')}catch(e){Z=alt;throw e.art==='netz'?new CloudFehler('netz','Deine Nextcloud lässt Web-Apps nicht zu, oder die Adresse stimmt nicht. Die Schul-IT müsste die Adresse '+location.origin+' dort erlauben.'):e.art==='anmelden'?new CloudFehler('anmelden','Name oder App-Passwort stimmt nicht.'):e}
  MELDUNG='';PAUSE=0;await sichern()}

 const DIENSTE={dropbox,onedrive,google,nextcloud};

 /* ---------- Abgleich ----------
    Je Klasse: klasse.json (Name, Themen …; die neuere Fassung gilt), tafel.json.gz (wird Seite für Seite zusammengeführt) und bilder/<id>.jpg (einmal). */
 let LAEUFT=null,NOCHMAL=false,/* false | {nur} */MELDUNG='',PAUSE=0,TEXT='';
 const pack=async t=>new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
 const entpack=async b=>new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text();
 const parallel=async(l,n,f)=>{let i=0;await Promise.all(Array.from({length:Math.min(n,l.length)},async()=>{while(i<l.length)await f(l[i++])}))};
 async function klasse(A,k,liste){/* k = örtliche Klasse oder nur {id} */
  const W='/Klassen/'+k.id,st=Z.stand[k.id]=Z.stand[k.id]||{bilder:[]},da=new Map(liste.map(f=>[f.name,f])),neu=!liste.length;if(neu)await A.vorbereiten(W+'/bilder');
  if(!da.has('klasse.json'))st.revK=st.zeitK=0;if(!da.has('tafel.json.gz')){st.revT=st.abdruck=null;st.bilder=[]}/* in der Cloud gelöscht: neu hochladen */
  /* 1. klasse.json */
  const o=da.get('klasse.json');let ort=APP.klasse(k.id);
  if(o&&o.rev!==st.revK){const j=JSON.parse(await(await A.lies(W+'/klasse.json')).text());
   ort=APP.klasse(k.id);if(!ort||(j.geaendert||0)>(ort.geaendert||0))await APP.klasseUebernehmen(Object.assign({},j,{id:k.id}));st.revK=o.rev;st.zeitK=j.geaendert||0;ort=APP.klasse(k.id)}
  if(ort.geaendert>(st.zeitK||0)||!o){const z=ort.geaendert;st.revK=await A.schreib(W+'/klasse.json',new Blob([JSON.stringify({plan:ort.plan,geaendert:z,geloescht:ort.geloescht},null,1)]),o?st.revK:null);st.zeitK=z}
  if(ort.geloescht)return;
  /* 2. Tafel holen und zusammenführen */
  const t=da.get('tafel.json.gz');let rev=t?t.rev:null;
  if(t&&t.rev!==st.revT){const fern=await entpack(await A.lies(W+'/tafel.json.gz'));await bilderHolen(A,k.id,W,fern,st);await APP.tafelZusammenfuehren(k.id,fern);st.revT=t.rev;st.abdruck=tafelAbdruck(fern)}
  /* 3. Tafel bringen, wenn sie hier anders ist: erst neue Bilder, dann die Seiten */
  const e=await DB.lies('tafeln',k.id),text=e&&e.text,ab=tafelAbdruck(text);
  if(text&&ab!==st.abdruck){const oben=new Set(st.bilder),fehlt=[...bildIds(text)].filter(b=>!oben.has(b));
   if(fehlt.length){const schon=new Set((await A.ordner(W+'/bilder')).map(f=>f.name));let n=0;
    await parallel(fehlt,3,async b=>{if(!schon.has(bildDatei(b))){const blob=await DB.lies('bilder',k.id+'/'+b);if(!blob)return;TEXT=`Bilder hochladen: ${++n} von ${fehlt.length}`;melden();
      try{await A.schreib(W+'/bilder/'+bildDatei(b),blob,null)}catch(x){if(x.art!=='konflikt')throw x}}st.bilder.push(b)});await sichern()}
   st.revT=await A.schreib(W+'/tafel.json.gz',await pack(text),rev);st.abdruck=ab}
  /* 4. Planung, Verlaufspläne, Rückblicke: eine Datei, Stück für Stück zusammengeführt (planung.js) */
  const p=da.get('planung.json');if(!p)st.revP=st.planAb=null;
  if(p&&p.rev!==st.revP){const fern=await(await A.lies(W+'/planung.json')).text();await APP.planungMischen(k.id,JSON.parse(fern));st.revP=p.rev;st.planAb=TM.hash(fern)}
  const pt=APP.planungText(k.id),pa=pt&&TM.hash(pt);if(pt&&pa!==st.planAb){st.revP=await A.schreib(W+'/planung.json',new Blob([pt]),p?p.rev:null);st.planAb=pa}
  await sichern()}
 async function bilderHolen(A,id,W,text,st){const hier=new Set(await DB.bildNamen(id)),fehlt=[...bildIds(text)].filter(b=>!hier.has(b));let n=0;
  await parallel(fehlt,4,async b=>{TEXT=`Bilder laden: ${++n} von ${fehlt.length}`;melden();let x;try{x=await A.lies(W+'/bilder/'+bildDatei(b))}catch(e){if(e.art==='dienst'||e.art==='konflikt')return;throw e}
   await DB.setze('bilder',new Blob([x],{type:'image/jpeg'}),id+'/'+b);st.bilder.push(b)})}
 async function stundenplan(A,wurzel){const o=wurzel.find(f=>f.name==='stundenplan.json'),s=Z.stand._plan=Z.stand._plan||{};
  if(o&&o.rev!==s.rev){const j=JSON.parse(await(await A.lies('/stundenplan.json')).text());if((j.geaendert||0)>(APP.stundenplan().geaendert||0))await APP.stundenplanUebernehmen(j);s.rev=o.rev;s.zeit=j.geaendert||0}
  const p=APP.stundenplan();if((p.geaendert||0)>(s.zeit||0)){s.rev=await A.schreib('/stundenplan.json',new Blob([JSON.stringify(p,null,1)]),o?s.rev:null);s.zeit=p.geaendert}}
 async function runde(nur){const A=DIENSTE[Z.dienst];
  if(!nur)await stundenplan(A,await A.ordner(''));
  const fern=nur?[]:(await A.ordner('/Klassen')).filter(f=>f.ordner).map(f=>f.name),alle=nur?[nur]:[...new Set([...APP.klassenAlle().map(k=>k.id),...fern])];
  for(const id of alle){if(!/^[a-z0-9-]+$/.test(id))continue;const k=APP.klasse(id);
   /* Wer gerade schreibt, geht vor: bei einem Konflikt noch einmal von vorn (höchstens dreimal) */
   for(let v=0;;v++){try{await klasse(A,k||{id},await A.ordner('/Klassen/'+id));break}catch(e){if(e.art==='spaeter'){NOCHMAL={nur:NOCHMAL&&NOCHMAL.nur!==id?null:id};break}if(e.art!=='konflikt'||v>=2)throw e}}}
  if(!nur)Z.voll=Date.now();Z.zuletzt=Date.now();await sichern()}
 const melden=()=>APP.cloudGeaendert();
 /* nur = Kennung einer Klasse (während des Unterrichts), sonst alles */
 async function abgleich(nur,vonHand){if(!Z.dienst)return;if(LAEUFT){NOCHMAL={nur:NOCHMAL&&NOCHMAL.nur!==nur?null:nur||null};return LAEUFT}if(!vonHand&&(Date.now()<PAUSE||MELDUNG==='anmelden'||!navigator.onLine))return;
  LAEUFT=(async()=>{TEXT='Wird abgeglichen …';melden();
   try{await runde(nur);MELDUNG='';TEXT=''}
   catch(e){ids.clear();console.warn('Cloud:',e.art||'',e.message);MELDUNG=e.art==='anmelden'?'anmelden':(e.art?e.message:'')||'Der Abgleich hat nicht geklappt. Er wird später wiederholt.';TEXT='';PAUSE=Date.now()+(e.warte||60)*1000;try{await sichern()}catch(_){}}})();
  try{await LAEUFT}finally{LAEUFT=null;melden();if(NOCHMAL){const w=NOCHMAL.nur;NOCHMAL=false;setTimeout(()=>abgleich(w),8000)}}}
 return{laden:async()=>{Z=(await DB.lies('werte','cloud'))||Z},pdf,rueckkehr,mitCode,anmeldeAdresse,stillAdresse,nextcloudAnmelden,abgleich,
  trennen:async()=>{if(LAEUFT)await LAEUFT.catch(()=>{});Z={dienst:'',konto:{},stand:{},zuletzt:0};MELDUNG='';ids.clear();await sichern();melden()},
  frei:d=>d==='nextcloud'||!!K[d],
  zustand:()=>({dienst:Z.dienst,name:Z.dienst?DIENSTE[Z.dienst].name:'',laeuft:!!LAEUFT,text:TEXT,fehler:MELDUNG,zuletzt:Z.zuletzt,voll:Z.voll||0}),
  _pruef:{DIENSTE,setzen:z=>{Z=z}}}})();
