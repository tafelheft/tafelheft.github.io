/* Text mit Formeln, aus Tafel/Mac/Plan */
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
const TEXC=new Map();
function tex(t){if(TEXC.has(t))return TEXC.get(t);let r=null;try{const c=MathJax.tex2svg(t.replace(/(\d),(?=\d|\\overline)/g,'$1{,}'),{display:false});c.querySelectorAll('mjx-assistive-mml').forEach(x=>x.remove());if(!c.querySelector('[data-mjx-error],merror,[data-mml-node=merror]'))r=c.outerHTML}catch(_){}TEXC.set(t,r);return r}
function T(s){const t=FT.teile(String(s??'')),ok=t.reduce((n,x)=>n+(x.f?0:x.x.split('**').length-1),0)%2===0;let f=false,r='';
 for(const x of t){if(x.f){r+=tex(x.x)||h('$'+x.x+'$');continue}(ok?x.x.split('**'):[x.x]).forEach((y,i)=>{if(i){f=!f;r+=f?'<b>':'</b>'}r+=h(y).replace(/\n/g,'<br>')})}return r+(f?'</b>':'')}

