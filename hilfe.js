/* Tafelheft im Browser – Führung beim ersten Öffnen und Handbuch.
   Ändert sich ein Knopf oder ein Name in der App, hier mit anpassen. */

/* ---------- Handbuch ----------
   s = nummerierte Schritte, z = Zeichen mit Erklärung ([Symbol aus HILFE_ZEICHEN, Text]), e = Einleitung, w = Hinweis */
const HANDBUCH=[
 ['Anfangen',[
  {id:'start',n:'Erste Schritte',s:['Tippe auf der Startseite auf <b>Neue Klasse</b>. Gib den Namen ein und tippe auf <b>Anlegen</b>.','Das Heft der Klasse öffnet sich. Tippe auf <b>Erstes Tafelbild anlegen</b>.','Schreib, worum es in der Stunde geht, und tippe auf <b>Tafelbild anlegen</b>.','Schreib mit dem Stift. Gespeichert wird von selbst.','Zurück kommst du oben links mit <b>Heft</b>.'],w:'Du kannst nichts kaputt machen: Mit dem Pfeil nach links nimmst du an der Tafel den letzten Schritt zurück.'},
  {id:'home',n:'Auf den Home-Bildschirm legen',e:'So startet Tafelheft wie eine normale App, ohne die Leisten von Safari. Und das iPad löscht deine Hefte nicht nach einiger Zeit.',s:['Öffne Tafelheft in Safari.','Tippe auf das <b>Teilen</b>-Symbol (Viereck mit Pfeil nach oben).','Tippe auf <b>Zum Home-Bildschirm</b> und dann auf <b>Hinzufügen</b>.','Öffne Tafelheft ab jetzt immer über das neue Symbol.'],w:'Mach das am besten ganz am Anfang. Safari und das Symbol haben getrennte Speicher: Hefte aus Safari sind im Symbol nicht von selbst da. Du kannst sie als Datei sichern und dort wieder holen.'},
  {id:'klasse',n:'Eine Klasse einrichten',e:'Jede Klasse hat ein eigenes Heft mit eigener Farbe.',s:['Öffne die Klasse und tippe oben rechts auf <b>Bearbeiten</b>.','Bei <b>Themen</b> trägst du die Themen und Unterthemen des Schuljahrs ein. Links daneben wählst du ein Symbol.','Darunter kommen Klassenarbeiten, Termine und Links.','Bei <b>Aussehen</b> änderst du Farbe, Schrift, Begrüßung und Sprache.','Tippe oben links auf <b>Fertig</b>.'],w:'Du musst nicht alles gleich eintragen. Tafelbilder gehen auch ganz ohne Themen.'},
  {id:'plan',n:'Den Stundenplan eintragen',s:['Tippe oben auf <b>Stundenplan</b> und dann rechts auf <b>Bearbeiten</b>.','Tippe auf ein freies Feld und wähle die Klasse. Bei einer Doppelstunde setzt du das Häkchen.','Brauchst du für eine Klasse keine Tafelbilder? Wähle ganz unten <b>Neue Klasse ohne Tafelbilder …</b>. Sie steht dann nur im Stundenplan.','Passen die Zeiten nicht? Tippe auf <b>Uhrzeiten</b>.','Tippe auf <b>Fertig</b>.'],w:'Danach stehen deine Stunden von heute auf der Startseite. Ein Tipp darauf öffnet gleich das richtige Tafelbild. Gibt es A- und B-Wochen, wählst du das im Feld bei „Wann“. Klassen ohne Tafelbilder tippst du im Stundenplan an, um Name oder Farbe zu ändern, sie zu löschen oder doch ein Heft anzulegen.'}]],
 ['An der Tafel',[
  {id:'tafel',n:'Schreiben und Werkzeuge',e:'Die Werkzeuge stehen über der Seite. Das farbige Werkzeug ist gerade an.',z:[['stift','<b>Stift</b>: schreiben und zeichnen'],['marker','<b>Textmarker</b>: etwas hervorheben'],['radierer','<b>Radierer</b>: löscht ganze Striche oder nur Teile'],['lasso','<b>Lasso</b>: Kreise etwas ein. Dann kannst du es verschieben, vergrößern, verdoppeln oder löschen.'],['text','<b>Text</b>: Tippe auf die Seite und schreib mit der Tastatur.'],['formel','<b>Formel</b>: für Brüche, Wurzeln und mehr'],['laser','<b>Laserpointer</b>: zeigt auf etwas und verschwindet wieder'],['zurueck','<b>Rückgängig</b>: nimmt den letzten Schritt zurück'],['geo','<b>Geodreieck</b>: antippen zum Zeigen, noch einmal zum Weglegen'],['zirkel','<b>Zirkel</b>: genauso'],['funktion','<b>Funktion zeichnen</b>: zeichnet den Graphen für dich'],['timer','<b>Timer</b>: zum Beispiel für eine Arbeitsphase'],['mehr','<b>Mehr</b>: neue Stunde, Stundenthema, Datum, Hintergrund, Seite löschen']],w:'Farbe und Strichstärke wählst du über den farbigen Punkt in der Leiste.'},
  {id:'finger',n:'Mein Finger schreibt nicht',e:'Das ist Absicht: So kannst du die Hand auflegen, ohne dass sie Striche macht.',s:['Tippe an der Tafel auf den farbigen Punkt in der Leiste.','Schalte <b>Nur der Stift zeichnet</b> aus.','Jetzt schreibt auch der Finger.'],w:'Ist der Schalter an, blätterst du mit dem Finger: einfach nach links oder rechts wischen.'},
  {id:'stunde',n:'Eine neue Stunde beginnen',s:['Öffne die Klasse und tippe oben auf <b>Neue Stunde</b>.','Trage das Stundenthema ein. Prüfe das Datum und wähle das Thema.','Tippe auf <b>Tafelbild anlegen</b>.'],w:'Das geht auch direkt an der Tafel: über <b>Mehr</b> (drei Punkte) und <b>Neue Stunde …</b>. Dort änderst du auch Stundenthema und Datum.'},
  {id:'seiten',n:'Seiten: blättern und hinzufügen',e:'Eine Stunde kann viele Seiten haben.',z:[['pfeile','<b>Pfeile</b>: vorige und nächste Seite. Wischen mit dem Finger geht auch.'],['plus','<b>Plus</b>: eine neue leere Seite'],['zahl','<b>Seitenzahl</b>: antippen zeigt alle Seiten auf einen Blick'],['mehr','<b>Mehr</b>: Karo, Linien oder leer wählen, oder die Seite löschen']],w:'Zum Vergrößern ziehst du zwei Finger auseinander. Zurück kommst du unten rechts mit der Prozentzahl.'},
  {id:'bild',n:'Bild oder PDF einfügen',s:['Tippe an der Tafel auf <b>Einfügen</b> (das Bild mit dem Plus).','Wähle <b>Foto, Bild oder PDF</b>. Oder <b>Kopiertes Bild</b>, wenn du eins im Internet kopiert hast.','Bei einem PDF wählst du die Seiten aus: als eigene Tafelseiten oder als Bild auf dieser Seite.','Verschieben und vergrößern kannst du das Bild mit dem Lasso.'],w:'Fragt das iPad bei einem kopierten Bild nach, tippe auf „Einsetzen“.'},
  {id:'beamer',n:'Auf den Beamer bringen',s:['Wische auf dem iPad von der oberen rechten Ecke nach unten.','Tippe auf das Symbol mit den zwei Rechtecken (Bildschirmsynchronisierung).','Wähle das Gerät in deinem Raum, zum Beispiel das Apple TV.','Tippe an der Tafel ganz oben rechts auf <b>Nur die Tafel zeigen</b>. Dann verschwinden die Knöpfe.','Der runde Knopf oben rechts holt sie zurück.'],w:'Die Klasse sieht alles, was auf deinem iPad zu sehen ist. Schalte am besten Mitteilungen aus.'}]],
 ['Wiederfinden und teilen',[
  {id:'finden',n:'Alte Tafelbilder wiederfinden',s:['Öffne die Klasse.','Tippe am rechten Rand auf den <b>Kalender</b>: Dort stehen alle Stunden nach Monaten.','Oder tippe auf das <b>Symbol eines Themas</b>: Dort stehen die Stunden zu diesem Thema.','Tippe auf eine Stunde. Die Tafel öffnet sich auf dieser Seite.']},
  {id:'schueler',n:'Tafelbilder an die Klasse geben',s:['Öffne die Klasse und tippe oben auf <b>Für Schüler</b>.','Wähle: die letzte Stunde, ein Thema oder alle Stunden.','Tippe auf <b>PDF erstellen</b> und dann auf <b>Teilen</b>.','Wähle <b>In Dateien sichern</b> und lade die Datei dort hoch, wo deine Klasse sie findet, zum Beispiel bei itslearning.'],w:'Bist du mit Dropbox verbunden? Dann gibt es dort auch einen festen Link. Du gibst ihn der Klasse einmal, und das PDF dahinter erneuert sich von selbst. Jeder mit dem Link kann es öffnen. Zeige darum keine Namen und keine Fotos von Schülern.'}]],
 ['Sichern',[
  {id:'sichern',n:'Meine Hefte sichern',e:'Ohne Cloud liegen deine Hefte nur auf diesem Gerät. Sichere sie regelmäßig, falls es kaputtgeht. Die Wolke oben rechts erinnert dich: Gelb oder Orange heißt, es wird Zeit.',s:['Tippe auf der Startseite auf die <b>Wolke</b> oben rechts.','Warte kurz und tippe dann auf <b>Sichern</b>.','Wähle <b>In Dateien sichern</b> und einen Ordner, zum Beispiel auf einem USB-Stick.','Fragt das iPad nach der alten Datei, tippe auf <b>Ersetzen</b>.'],w:'In der Online-Dateiablage der Schule musst du erst einen Ordner öffnen, zum Beispiel „Dokumente“. Direkt in „Persönlicher Speicher“ geht es nicht.'},
  {id:'cloud',n:'Von selbst sichern mit Dropbox',s:['Tippe oben auf <b>Einstellungen</b>.','Tippe bei Dropbox auf <b>Verbinden</b> und melde dich an.','Ab jetzt sichert Tafelheft von selbst, sobald du Internet hast.'],w:'Verbindest du ein zweites Gerät mit derselben Dropbox, sind deine Hefte auch dort. Frag im Zweifel deine Schule, ob du Dropbox nutzen darfst.'},
  {id:'holen',n:'Hefte auf ein neues Gerät holen',s:['Tippe auf der Startseite auf <b>Klassen aus Datei holen</b>.','Wähle deine Sicherung. Sie heißt „Tafelheft Sicherung“.','Wähle die Klassen aus und tippe auf <b>Holen</b>.'],w:'Vorhandene Klassen werden dabei nie ersetzt. So kannst du auch eine Klasse an eine Kollegin oder einen Kollegen weitergeben: in der Klasse auf <b>Bearbeiten</b> und ganz unten auf <b>Als Datei sichern</b>.'},
  {id:'loeschen',n:'Eine Klasse löschen',s:['Sichere die Klasse vorher als Datei: in der Klasse auf <b>Bearbeiten</b>, ganz unten auf <b>Als Datei sichern</b>.','Tippe daneben auf <b>Klasse löschen</b> und bestätige.'],w:'Löschen lässt sich nicht rückgängig machen. Nur mit der Datei bekommst du die Klasse zurück.'},
  {id:'daten',n:'Was ist mit dem Datenschutz?',e:'Tafelheft hat keinen eigenen Server. Deine Hefte liegen auf deinem Gerät und nur dann in einer Cloud, wenn du selbst eine verbindest.',w:'Bitte trage keine Schülernamen ein.'}]]];
const hilfeThema=id=>HANDBUCH.flatMap(g=>g[1]).find(t=>t.id===id);
const hilfeSeite=t=>`<h2>${h(t.n)}</h2>${t.e?`<p>${t.e}</p>`:''}${t.s?`<ol class="hs">${t.s.map(x=>`<li><span>${x}</span></li>`).join('')}</ol>`:''}${t.z?`<ul class="hz">${t.z.map(([s,x])=>`<li><i>${s==='zahl'?'<b>1 / 3</b>':`<svg class="s" viewBox="0 0 24 24" aria-hidden="true">${HILFE_ZEICHEN[s]}</svg>`}</i><span>${x}</span></li>`).join('')}</ul>`:''}${t.w?`<p class="hw"><b>Gut zu wissen:</b> ${t.w}</p>`:''}`;
/* ohne Thema: auf schmalen Fenstern erst die Liste, auf breiten steht rechts gleich „Erste Schritte“ */
function hilfeAuf(id){const d=$('hilfe'),t=hilfeThema(id||'start');
 d.innerHTML=`<header><button class="knopf rand hzur" data-h="">‹ Alle Themen</button><b>Handbuch</b><span class="luecke"></span><button class="knopf rand" data-h="tour">Führung starten</button><button class="knopf voll" data-h="zu">Fertig</button></header>
 <div class="hb"><nav class="rolle">${HANDBUCH.map(([g,l])=>`<h3>${h(g)}</h3>${l.map(x=>`<button data-h="${x.id}" class="${x===t?'an':''}"${x===t?' aria-current="true"':''}>${h(x.n)}</button>`).join('')}`).join('')}</nav><article class="rolle">${hilfeSeite(t)}</article></div>`;
 d.classList.toggle('offen',!!id);if(!d.open)d.showModal()}
$('hilfe').addEventListener('click',e=>{const d=$('hilfe'),b=e.target.closest('[data-h]');if(!b)return;const w=b.dataset.h;if(w==='zu')return d.close();if(w==='tour'){d.close();return fuehrungStart()}
 const y=d.querySelector('nav').scrollTop;hilfeAuf(w);d.querySelector('nav').scrollTop=y});
$('hilfe').addEventListener('close',()=>{if(TAFEL&&TAFEL.bereit)$('tafel').contentWindow.focus()});

/* ---------- Führung ----------
   Sprechblasen zeigen auf den Knopf, um den es geht. o = Ort, z = Ziel, t = Text, ok = Knopf in der Blase (fehlt er, muss man das Ziel antippen),
   tipp = Antippen des Ziels zählt als „Weiter“. Verlässt man den Weg, passt sich die Führung dem Ort an. */
const imHeft=x=>$('app').querySelector(x),anTafel=(...l)=>l.map(x=>$('tafel').contentDocument.querySelector(x));
const TOUR=[
 {o:'start',z:()=>[hefte().length?imHeft('.kachel[data-t=heft]'):imHeft('[data-t=klasseNeu]')],t:()=>hefte().length?'Jede Klasse hat ein eigenes <b>Heft</b>. Tippe auf eine Klasse.':'Zuerst brauchst du eine Klasse. Tippe auf <b>Neue Klasse</b> und gib ihr einen Namen.'},
 {n:'heft',o:'heft',z:()=>[imHeft('.reiter button'),imHeft('.reiter button:last-child')],t:'Das ist das Heft der Klasse. Mit den <b>Reitern</b> blätterst du: Haus für die Startseite, Kalender für alle Stunden, darunter deine Themen.',ok:'Weiter'},
 {o:'heft',z:()=>[imHeft('[data-t=bearb]')],t:'Unter <b>Bearbeiten</b> trägst du Themen und Klassenarbeiten ein und wählst Farbe und Schrift. Das hat Zeit bis später.',ok:'Weiter',tipp:1},
 {n:'auf',o:'heft',z:()=>[imHeft('.heftstart [data-t=seite]')||imHeft('.heftstart [data-t=neueStunde]')||imHeft('.leiste [data-t=neueStunde]')],t:()=>imHeft('.heftstart [data-t=seite]')?'Hier geht es immer zum <b>aktuellen Tafelbild</b>. Tippe darauf.':'Jetzt zur Tafel! Tippe hier und lege ein <b>Tafelbild</b> an. Du kannst es später wieder löschen.',ok:'Tafel überspringen',nach:'schueler'},
 {n:'tafel',o:'tafel',z:()=>anTafel('.tool[data-t=pen]','.tool[data-t=laser]'),t:'Das sind deine <b>Werkzeuge</b>: Stift, Textmarker, Radierer, Lasso, Text, Formel, Einfügen und Laserpointer. Probier den Stift ruhig aus!',ok:'Weiter'},
 {o:'tafel',z:()=>anTafel('#farbB'),t:'Hier wählst du <b>Farbe</b> und <b>Strichstärke</b>. Willst du mit dem Finger schreiben? Dann schalte hier „Nur der Stift zeichnet“ aus.',ok:'Weiter',tipp:1},
 {o:'tafel',z:()=>anTafel('#einB'),t:'Hier fügst du ein <b>Foto, Bild oder PDF</b> ein.',ok:'Weiter',tipp:1},
 {o:'tafel',z:()=>anTafel('#navP'),t:'Mit dem <b>Plus</b> kommt eine neue Seite dazu. Mit den <b>Pfeilen</b> blätterst du. Ein Tipp auf die Zahl zeigt alle Seiten.',ok:'Weiter'},
 {o:'tafel',z:()=>anTafel('#more'),t:'Unter <b>Mehr</b> beginnst du eine neue Stunde, änderst das Datum oder löschst eine Seite. Dort findest du auch die <b>Hilfe</b>.',ok:'Weiter',tipp:1},
 {o:'tafel',z:()=>anTafel('#beamB'),t:'Für den <b>Beamer</b>: Dieser Knopf blendet alle Knöpfe aus. Oben rechts holst du sie wieder zurück.',ok:'Weiter',tipp:1},
 {n:'zurueck',o:'tafel',z:()=>anTafel('#heftB'),t:'Gespeichert wird <b>von selbst</b>. Tippe auf <b>Heft</b>, dann geht es zurück.'},
 {n:'schueler',o:'heft',z:()=>[imHeft('[data-t=schueler]')],t:'Mit <b>Für Schüler</b> machst du aus deinen Tafelbildern ein PDF für die Klasse.',ok:'Weiter'},
 {n:'raus',o:'heft',z:()=>[imHeft('.leiste [data-a=start]')],t:'Tippe auf <b>Alle Klassen</b>. Dann kommst du zurück zur Startseite.'},
 {n:'plan',o:'start',z:()=>[imHeft('.haupt [data-a=plan]')],t:'Trage hier deinen <b>Stundenplan</b> ein. Dann stehen deine Stunden jeden Tag auf der Startseite, und ein Tipp öffnet das richtige Tafelbild. Auch Klassen <b>ohne Tafelbilder</b> kannst du dort eintragen.',ok:'Weiter',tipp:1},
 {n:'wolke',o:'start',z:()=>[imHeft('.wolke')],t:()=>CLOUD.zustand().dienst?'Die <b>Wolke</b> zeigt, ob deine Hefte gesichert sind. Wird sie gelb, tippe darauf.':'Deine Hefte liegen nur auf diesem Gerät. Tippe ab und zu auf die <b>Wolke</b>, um sie zu sichern. Wird sie gelb, ist es Zeit.',ok:'Weiter',tipp:1},
 {o:'start',z:()=>[imHeft('.haupt [data-t=hilfe]')],t:'Geschafft! Unter <b>Hilfe</b> findest du das Handbuch mit allen Anleitungen. Dort kannst du auch diese Führung noch einmal starten.',ok:'Fertig',tipp:1}];
const tourNr=n=>TOUR.findIndex(s=>s.n===n);
/* Seiten, die nicht auf dem Weg liegen */
const TOUR_NEBEN={
 bearb:{z:()=>[imHeft('.leiste [data-t=heft]')],t:'Trage ein, was du schon weißt. Alles lässt sich später ändern. Danach tippst du hier auf <b>Fertig</b>.',ok:'Verstanden'},
 plan:{z:()=>[imHeft('[data-t=planBearb]')],t:'Tippe auf <b>Bearbeiten</b> und dann auf ein freies Feld, um eine Stunde einzutragen. Braucht eine Klasse keine Tafelbilder, wähle dort <b>Neue Klasse ohne Tafelbilder …</b>. Das geht auch später.',ok:'Weiter'},
 einst:{z:()=>[imHeft('.haupt [data-a=start]')],t:'Tippe auf <b>Startseite</b>, dann geht die Führung weiter.'}};
let TI=-1,tourUhr=0,tourStill='',tourDok=null,tourAlt='',tourZiel=null;
const tourOrt=()=>TAFEL?'tafel':ORT.art;
function tourAnpassen(o){const a=TOUR[TI].o;if(a===o||TOUR_NEBEN[o])return;const vor=TI<tourNr('tafel');
 TI=o==='tafel'?tourNr(vor?'tafel':'zurueck'):o==='heft'?tourNr(vor?'heft':a==='tafel'?'schueler':'raus'):vor?0:tourNr('plan')}
/* Liegt etwas über der Seite (Fenster, Menü, Seitenübersicht), wartet die Führung */
function tourVerdeckt(){if($('frage').open||$('hilfe').open||$('decke'))return true;if(!TAFEL)return ORT.art==='plan'&&PLANBEARB;if(!TAFEL.bereit)return true;
 const d=$('tafel').contentDocument,g=x=>d.getElementById(x);return d.body.classList.contains('clean')||!g('menu').hidden||!g('pop').hidden||!!g('uebersicht')||g('dlg').classList.contains('on')||!g('fxBar').hidden}
/* Älteres Safari gibt die Maße in einer mit „zoom“ verkleinerten Leiste unverkleinert an */
let zoomAlt=null;function tourMass(e){if(zoomAlt===null){const p=document.createElement('div');p.style.cssText='position:fixed;visibility:hidden;width:100px;zoom:.5';document.body.append(p);zoomAlt=p.getBoundingClientRect().width>75;p.remove()}
 const r=e.getBoundingClientRect(),f=e.ownerDocument!==document?$('tafel').getBoundingClientRect():{left:0,top:0},l=e.closest('#toolsP'),z=zoomAlt&&l&&+l.style.zoom||1;return{l:f.left+r.left*z,o:f.top+r.top*z,r:f.left+r.right*z,u:f.top+r.bottom*z}}
function tourZeige(){if(TI<0)return;const ring=$('tourRing'),b=$('tour'),weg=()=>{ring.hidden=b.hidden=true;tourZiel=null},o=tourOrt();
 if(tourStill&&tourStill!==o)tourStill='';if(TAFEL&&TAFEL.bereit&&tourDok!==$('tafel').contentDocument){tourDok=$('tafel').contentDocument;tourDok.addEventListener('click',tourTipp,true)}
 if(tourVerdeckt())return weg();tourAnpassen(o);if(tourStill)return weg();
 let s,l;for(;;){s=TOUR_NEBEN[o]||TOUR[TI];l=s.z().filter(Boolean);if(l.length)break;if(TOUR_NEBEN[o])return weg();if(++TI>=TOUR.length)return fuehrungEnde();if(TOUR[TI].o!==o)return weg()}
 tourZiel=l;const text=typeof s.t==='function'?s.t():s.t,neu=o+TI+text;
 if(neu!==tourAlt){tourAlt=neu;$('tourText').innerHTML=text;$('tourOk').hidden=!s.ok;$('tourOk').textContent=s.ok||'';$('tourOk').classList.toggle('leise',!!s.nach);$('tourNr').textContent=TOUR_NEBEN[o]?'':`${TI+1} von ${TOUR.length}`;if(!TAFEL)l[0].scrollIntoView({block:'nearest'})}
 const m=l.map(tourMass),r={l:Math.min(...m.map(x=>x.l)),o:Math.min(...m.map(x=>x.o)),r:Math.max(...m.map(x=>x.r)),u:Math.max(...m.map(x=>x.u))};if(r.r-r.l<2)return weg();
 const W=document.documentElement.clientWidth,H=document.documentElement.clientHeight,pd=5,g=14,klemme=(x,a,z)=>Math.max(a,Math.min(z,x));
 Object.assign(ring.style,{left:r.l-pd+'px',top:r.o-pd+'px',width:r.r-r.l+2*pd+'px',height:r.u-r.o+2*pd+'px'});ring.hidden=b.hidden=false;
 const bw=b.offsetWidth,bh=b.offsetHeight,mx=(r.l+r.r)/2,my=(r.o+r.u)/2,pf=b.querySelector('.pf');let x,y;const unten=H-r.u-pd-g>bh+8,oben=r.o-pd-g>bh+8,links=r.l-pd-g-bw>8;
 if(unten||oben){x=klemme(mx-bw/2,8,W-bw-8);y=unten?r.u+pd+g:r.o-pd-g-bh;pf.style.left=klemme(mx-x-7,14,bw-28)+'px';pf.style.top=unten?'-7px':bh-7+'px'}
 else{x=links?r.l-pd-g-bw:klemme(r.r+pd+g,8,W-bw-8);y=klemme(my-bh/2,8,H-bh-8);pf.style.left=links?bw-7+'px':'-7px';pf.style.top=klemme(my-y-7,14,bh-28)+'px'}
 b.style.left=x+'px';b.style.top=y+'px'}
/* Antippen des Ziels: erst den Knopf selbst arbeiten lassen */
function tourTipp(e){if(TI<0||!tourZiel||!tourZiel.some(z=>z.contains(e.target)))return;const s=TOUR[TI];if(TOUR_NEBEN[tourOrt()]||!s.tipp)return setTimeout(tourZeige,30);if(TI===TOUR.length-1)fuehrungEnde();else{TI++;setTimeout(tourZeige,30)}}
document.addEventListener('click',tourTipp,true);
$('tourOk').onclick=()=>{const o=tourOrt();if(TOUR_NEBEN[o]){if(o==='plan'){if(TI>=tourNr('plan'))TI=Math.max(TI,tourNr('wolke'));ORT={art:'start'};zeichnen()}else tourStill=o}
 else{const s=TOUR[TI];TI=s.nach?tourNr(s.nach):TI+1;if(TI>=TOUR.length)return fuehrungEnde()}tourZeige()};
$('tourX').onclick=()=>{fuehrungEnde();hinweis('Die Führung und das Handbuch findest du unter „Hilfe“.')};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&TI>=0&&!$('tour').hidden)fuehrungEnde()});
addEventListener('resize',()=>tourZeige());
function fuehrungStart(){if(!TAFEL&&ORT.art!=='start'){ORT={art:'start'};PLANBEARB=false;zeichnen()}TI=TAFEL?tourNr('tafel'):0;tourStill=tourAlt='';clearInterval(tourUhr);tourUhr=setInterval(tourZeige,200);tourZeige()}
function fuehrungEnde(){TI=-1;clearInterval(tourUhr);tourDok=tourZiel=null;$('tour').hidden=$('tourRing').hidden=true}

/* Beim ersten Öffnen. In Safari auf dem iPad zuerst der Home-Bildschirm: Er hat einen eigenen Speicher. */
async function willkommen(){if(EINST.fuehrung||ORT.art!=='start'||TAFEL||$('frage').open||$('hilfe').open)return;
 const da=aktive().length>0,safari=navigator.standalone===false&&!da;
 if(safari){const r=await frage('Willkommen bei Tafelheft','<p>Lege Tafelheft zuerst auf deinen Home-Bildschirm. Dann startet es wie eine App, und deine Hefte sind besser geschützt.</p><ol><li>Tippe in Safari auf das Teilen-Symbol (Viereck mit Pfeil nach oben).</li><li>Tippe auf „Zum Home-Bildschirm“ und dann auf „Hinzufügen“.</li><li>Öffne Tafelheft über das neue Symbol. Dort beginnt die Führung.</li></ol><p class="neben">Hefte, die du hier in Safari anlegst, sind dort nicht von selbst da.</p>',[{t:'Trotzdem hier weitermachen',w:1}]);if(!r)return}
 const r=await frage(da?'Neu: eine kleine Führung':'Willkommen bei Tafelheft',`<p>${da?'Tafelheft hat jetzt eine Führung und ein Handbuch.':'Dein Heft für jede Klasse und deine Tafel für den Unterricht.'}</p><p>Soll ich dir kurz zeigen, wo du was findest? Du kannst jederzeit aufhören. Später findest du alles unter „Hilfe“.</p>`,[{t:'Nicht jetzt',w:0},{t:'Führung starten',w:1,art:'voll'}]);
 EINST.fuehrung=1;await DB.setze('werte',EINST,'einst');if(r&&r.wahl)fuehrungStart()}
