/* Verlaufsplan in der Web-App: Dieser Rahmen benutzt das Programm aus der Mac-App (Tafel/Mac/Plan). Was dort die Hülle macht, macht hier die Web-App (planung.js, PLANRUF) oder plan-web.js (Drucken). */
window.MathJax={svg:{fontCache:'none'},startup:{typeset:false},options:{enableMenu:false,enableAssistiveMml:false}};
const WEBDRUCK={};
const HUELLE=([w,...a])=>WEBDRUCK[w]?WEBDRUCK[w](...a):parent.PLANRUF([w,...a]);
/* Bilder liegen in der Datenbank: Adressen dafür einmal je Klasse holen */
const BILDADR=new Map();
async function bilderDa(k){const s=k.st['tafel.json'];let m=BILDADR.get(k.ordner);if(m&&m.s===s)return;const alt=m?m.u:new Map(),u=new Map();for(const[n,b]of await parent.PLANRUF(['bilder',k.ordner]))u.set(n,alt.get(n)||URL.createObjectURL(b));BILDADR.set(k.ordner,{s,u})}
const bildAdr=(k,p)=>{const m=BILDADR.get(k.ordner);return m&&m.u.get(p.replace(/^bilder\//,'').replace(/\.jpg$/,''))||''};
