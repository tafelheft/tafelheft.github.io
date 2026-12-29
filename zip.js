/* Sicherung als Datei: gleiche ZIP wie „Klassen als Datei sichern“ in der iPad-App (KlassenDatei.swift). */
const ZIP=(()=>{
 const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n});
 const crc=b=>{let c=~0;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return~c>>>0};
 const kaputt=()=>new Error('Die Datei ist beschädigt oder unvollständig.');
 const strom=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
 const felder=l=>{const b=new Uint8Array(l.reduce((s,x)=>s+x[1],0));let i=0;for(const[w,n]of l)for(let k=0;k<n;k++)b[i++]=Math.floor(w/2**(8*k))%256;return b};
 async function schreiben(dateien,fortschritt){const teile=[],vz=[];let pos=0;const t=new Date(),uhr=t.getHours()<<11|t.getMinutes()<<5,tag=(t.getFullYear()-1980)<<9|(t.getMonth()+1)<<5|t.getDate(),enc=new TextEncoder();
  for(let i=0;i<dateien.length;i++){const f=dateien[i],roh=new Uint8Array(await f.blob.arrayBuffer()),name=enc.encode(f.name.normalize('NFC'));let art=0,inhalt=f.blob,groesse=roh.length;
   if(!f.name.endsWith('.jpg')&&roh.length){const k=await strom(roh,new CompressionStream('deflate-raw'));if(k.length<roh.length){art=8;inhalt=k;groesse=k.length}}
   if(pos+groesse>3.9e9)throw new Error('Die Datei würde zu groß. Bitte sichere die Klassen einzeln.');
   const g=[[20,2],[0x0800,2],[art,2],[uhr,2],[tag,2],[crc(roh),4],[groesse,4],[roh.length,4],[name.length,2],[0,2]];
   teile.push(felder([[0x04034b50,4],...g]),name,inhalt);vz.push(felder([[0x02014b50,4],[20,2],...g,[0,2],[0,2],[0,2],[0,4],[pos,4]]),name);pos+=30+name.length+groesse;
   if(fortschritt)fortschritt((i+1)/dateien.length)}
  const l=vz.reduce((s,x)=>s+x.length,0);
  return new Blob([...teile,...vz,felder([[0x06054b50,4],[0,2],[0,2],[dateien.length,2],[dateien.length,2],[l,4],[pos,4],[0,2]])],{type:'application/zip'})}
 async function inhalt(datei){const ab=Math.max(0,datei.size-66000),e=new DataView(await datei.slice(ab).arrayBuffer());let p=e.byteLength-22;
  while(p>=0&&e.getUint32(p,true)!==0x06054b50)p--;
  if(p<0)throw new Error('Das ist keine Sicherung aus Tafelheft, oder die Datei ist unvollständig.');
  const n=e.getUint16(p+10,true),vl=e.getUint32(p+12,true),vp=e.getUint32(p+16,true);if(vp+vl>datei.size)throw kaputt();
  const v=new DataView(await datei.slice(vp,vp+vl).arrayBuffer()),r=[];let q=0;const dec=new TextDecoder();
  for(let i=0;i<n;i++){if(q+46>v.byteLength||v.getUint32(q,true)!==0x02014b50)throw kaputt();const nl=v.getUint16(q+28,true);
   r.push({name:dec.decode(new Uint8Array(v.buffer,q+46,nl)).normalize('NFC'),art:v.getUint16(q+10,true),crc:v.getUint32(q+16,true),gepackt:v.getUint32(q+20,true),groesse:v.getUint32(q+24,true),kopf:v.getUint32(q+42,true)});
   q+=46+nl+v.getUint16(q+30,true)+v.getUint16(q+32,true)}
  return r}
 async function daten(e,datei){const k=new DataView(await datei.slice(e.kopf,e.kopf+30).arrayBuffer());if(k.byteLength<30||k.getUint32(0,true)!==0x04034b50)throw kaputt();
  const a=e.kopf+30+k.getUint16(26,true)+k.getUint16(28,true);let b=new Uint8Array(await datei.slice(a,a+e.gepackt).arrayBuffer());
  if(e.art===8){try{b=await strom(b,new DecompressionStream('deflate-raw'))}catch(_){throw kaputt()}}else if(e.art)throw kaputt();
  if(b.length!==e.groesse||crc(b)!==e.crc)throw kaputt();return b}
 return{schreiben,inhalt,daten}})();
