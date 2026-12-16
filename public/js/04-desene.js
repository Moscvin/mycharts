// ---------- side panel ----------
function buildSide(){const cats=[...new Set(Object.values(IND).map(o=>o.cat))];const q=($('#isearch').value||'').toLowerCase();
  $('#icats').innerHTML=['Toți',...cats].map(c=>`<div class="${(window.icat||'Toți')===c?'on':''}" data-c="${c}">${c}</div>`).join('');
  const L=Object.entries(IND).filter(([k,o])=>((window.icat||'Toți')==='Toți'||o.cat===window.icat)&&(!q||o.name.toLowerCase().includes(q)||(SHORT[k]||'').toLowerCase().includes(q)));
  $('#ilist').innerHTML=L.map(([k,o])=>{const n=ind.list.filter(x=>x.k===k).length;return `<div class="irow" data-k="${k}"><span>${o.name}</span><span class="ic2">${o.pane?'panou':'pe grafic'}${n?' · <b>'+n+' activ</b>':''}</span></div>`}).join('');
  document.querySelectorAll('#icats div').forEach(d=>d.onclick=()=>{window.icat=d.dataset.c;buildSide()});
  document.querySelectorAll('.irow').forEach(r=>r.onclick=()=>{const k=r.dataset.k;ind.list.push({id:Date.now(),k,p:[...IND[k].p]});saveI();if(k==='lsp')refreshLSP();else renderAll();buildSide()})}


// ---------- drawings (strat canvas) ----------
const ICON={
 none:'<path d="M5 3l12 8-6 1-3 6z"/>',
 rrect:'<path d="M4 16l9-10 5 4-9 10z"/>',
 ipitch:'<path d="M3 12h4M7 12l13-6M7 12l13 0M7 12l13 6"/>',pitchfan:'<path d="M3 20L21 4M3 20L21 10M3 20L21 16M3 20L15 20"/>',fibtt:'<path d="M5 4v16M10 4v16M14 4v16M20 4v16"/>',fibcirc:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="9"/>',fibspir:'<path d="M12 12a2 2 0 012 2 4 4 0 01-4 4 6 6 0 01-6-6 8 8 0 018-8 10 10 0 0110 10"/>',fibarc:'<path d="M4 20a4 4 0 018 0M4 20a8 8 0 0116 0"/>',fibwedge:'<path d="M4 20L20 6M4 20L20 18M14 11a8 8 0 010 8M18 8a12 12 0 010 11"/>',gannsq:'<rect x="4" y="4" width="16" height="16"/><path d="M4 20L20 4M4 4l16 16M12 4v16M4 12h16"/>',gannsqf:'<rect x="4" y="4" width="16" height="16"/><path d="M4 20L20 4M12 4v16M4 12h16"/>',cypher:'<path d="M3 18l4-12 4 8 5-10 5 14"/>',ellabc:'<path d="M3 6l6 10 5-6 6 10"/>',elltri:'<path d="M3 4l4 16 3-12 3 8 3-5 3 3"/>',ellwxy:'<path d="M3 5l6 12 5-6 7 9"/>',ellwxyxz:'<path d="M2 5l4 12 3-6 4 9 3-6 6 9"/>',cyclic:'<path d="M4 4v16M9 4v16M14 4v16M19 4v16"/>',tcycle:'<path d="M2 18a5 5 0 0110 0 5 5 0 0110 0"/>',sine:'<path d="M2 12c3-8 5-8 8 0s5 8 8 0 3-4 4-4"/>',barpat:'<path d="M5 6v12M9 8v8M13 5v10M17 9v9" stroke-dasharray="2 1"/>',ghost:'<path d="M5 8v8M9 6v8M13 9v7M17 5v9" opacity=".6"/>',proj:'<path d="M4 18l6-10 8 6"/><path d="M10 8a8 8 0 018 6" stroke-dasharray="2 2"/>',avp:'<path d="M4 4v16M4 7h8M4 11h13M4 15h6M4 18h3"/>',dcurve:'<path d="M3 18c4-14 6 0 9-6s5-8 9 2"/>',arc:'<path d="M3 18a9 9 0 0118 0"/>',amark:'<path d="M4 18l10-10M14 8l-1 6M14 8l-6 1" stroke-width="3"/>',pin:'<path d="M12 21s-6-6-6-11a6 6 0 0112 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',table:'<rect x="3" y="5" width="18" height="14"/><path d="M3 10h18M3 15h18M10 5v14"/>',comment:'<path d="M4 5h16v10H9l-5 4z"/>',sign:'<path d="M12 21V5M6 3h12l2 3-2 3H6z"/>', poly:'<path d="M3 17l5-6 4 3 7-8"/><circle cx="3" cy="17" r="1.4"/><circle cx="19" cy="6" r="1.4"/>',
 fcast:'<path d="M3 17l7-6"/><path d="M10 11l8-5" stroke-dasharray="2 2"/>',
 atext:'<rect x="3" y="6" width="16" height="10" rx="2"/><path d="M7 11h8"/>',
 pnote:'<path d="M3 11h16" stroke-dasharray="2 2"/><rect x="12" y="7" width="8" height="8" rx="1.5"/>',
 trend:'<path d="M4 18L18 4"/><circle cx="4" cy="18" r="1.6"/><circle cx="18" cy="4" r="1.6"/>',
 ray:'<path d="M4 18L20 2"/><circle cx="4" cy="18" r="1.6"/><circle cx="11" cy="11" r="1.6"/>',
 ext:'<path d="M1 21L21 1"/><circle cx="7" cy="15" r="1.6"/><circle cx="15" cy="7" r="1.6"/>',
 hline:'<path d="M1 11h20"/><circle cx="11" cy="11" r="1.6"/>',
 hray:'<path d="M5 11h16"/><circle cx="5" cy="11" r="1.6"/>',
 vline:'<path d="M11 1v20"/><circle cx="11" cy="11" r="1.6"/>',
 cross:'<path d="M11 1v20M1 11h20"/>',
 channel:'<path d="M2 14L14 4M8 20L20 10"/>',
 fib:'<path d="M2 4h18M2 9h18M2 13h18M2 18h18"/>',
 rect:'<rect x="3" y="5" width="16" height="12"/>',
 ellipse:'<ellipse cx="11" cy="11" rx="9" ry="6"/>',
 arrow:'<path d="M3 19L18 4M18 4h-7M18 4v7"/>',
 brush:'<path d="M3 17c3-6 5 2 8-4s5-2 8-8"/>',
 text:'<path d="M5 5h12M11 5v13"/>',
 long:'<rect x="3" y="3" width="16" height="8" style="stroke:#089981"/><rect x="3" y="11" width="16" height="8" style="stroke:#f23645"/>',
 short:'<rect x="3" y="3" width="16" height="8" style="stroke:#f23645"/><rect x="3" y="11" width="16" height="8" style="stroke:#089981"/>',
 measure:'<path d="M11 2v18M7 6l4-4 4 4M7 16l4 4 4-4"/>',
 magnet:'<path d="M5 3v8a6 6 0 0012 0V3h-4v8a2 2 0 01-4 0V3z"/>',
 eye:'<path d="M1 11s4-7 10-7 10 7 10 7-4 7-10 7S1 11 1 11z"/><circle cx="11" cy="11" r="3"/>',
 trash:'<path d="M4 6h14M8 6V3h6v3M6 6l1 14h8l1-14"/>'};
Object.assign(ICON,{
 emoji:'<circle cx="11" cy="11" r="9"/><path d="M7 13c1 2 7 2 8 0"/><circle cx="8" cy="9" r=".8"/><circle cx="14" cy="9" r=".8"/>',
 vprof:'<path d="M3 3v16M3 5h9M3 8h14M3 11h17M3 14h11M3 17h6"/>',
 regr:'<path d="M2 17L20 5"/><path d="M2 12L20 0M2 22L20 10" stroke-dasharray="2 2"/>',
 flat:'<path d="M2 5h18M2 18L20 10"/>',disjoint:'<path d="M2 4l18 6M2 18l18-6"/>',
 schiff:'<path d="M2 14h9M11 14L20 6M11 14l9 6"/>',mschiff:'<path d="M2 12h9M11 12L20 5M11 12l9 7"/>',
 fibchan:'<path d="M2 16L16 4M5 20L20 8M3 18L18 6" stroke-dasharray="1 0"/>',fibtime:'<path d="M3 2v18M6 2v18M10 2v18M17 2v18"/>',
 fibfan:'<path d="M2 20L20 2M2 20L20 8M2 20L20 14"/>',gannbox:'<rect x="2" y="3" width="18" height="16"/><path d="M2 11h18M11 3v16M2 7h18M7 3v16"/>',
 gannfan:'<path d="M2 20L8 2M2 20L20 2M2 20L20 14"/>',
 xabcd:'<path d="M2 18L6 6l5 8 4-10 5 14"/>',abcd:'<path d="M2 16L8 5l5 8 7-10"/>',hs:'<path d="M1 18l4-7 3 4 3-11 3 11 3-4 4 7"/>',
 tripat:'<path d="M2 4l5 14 5-11 5 8"/>',ell:'<path d="M2 18l4-8 3 4 5-11 3 6 3-6"/>',drives:'<path d="M1 18l3-5 3 3 4-8 3 3 4-9 3 3"/>',
 avwap:'<path d="M2 18c4-2 6-10 10-10s6 4 8 2"/><circle cx="2" cy="18" r="1.6"/>',
 aup:'<path d="M11 3l6 8h-4v8H9v-8H5z"/>',adown:'<path d="M11 19l6-8h-4V3H9v8H5z"/>',circle:'<circle cx="11" cy="11" r="8"/>',
 curve:'<path d="M2 18Q11 -4 20 18"/>',note:'<path d="M3 3h16v11H9l-4 5v-5H3z"/>',flag:'<path d="M5 20V3M5 3h12l-3 4 3 4H5"/>',
 ruler:'<path d="M2 15L15 2l5 5L7 20z"/><path d="M6 11l2 2M9 8l2 2M12 5l2 2"/>',zoom:'<circle cx="9" cy="9" r="6"/><path d="M14 14l6 6M6 9h6M9 6v6"/>',
 stay:'<path d="M4 18L16 6l3 3L7 21H4z"/><path d="M14 2a5 5 0 016 6"/>',
 info:'<path d="M4 18L18 4"/><rect x="11" y="13" width="9" height="6"/>',
 angle:'<path d="M3 18h16M3 18L17 6"/><path d="M10 18a7 7 0 00-1.5-4.5"/>',
 fibext:'<path d="M2 18L8 6l6 8M14 4h7M14 9h7M14 14h7"/>',
 pitchfork:'<path d="M2 11h9M11 11L20 4M11 11l9 7M11 11h10"/>',
 triangle:'<path d="M3 18L11 4l8 14z"/>',
 path:'<path d="M2 18l5-9 5 5 7-11"/><circle cx="7" cy="9" r="1.4"/><circle cx="12" cy="14" r="1.4"/>',
 hl:'<path d="M4 18L16 6l3 3L7 21H4z"/>',
 pricelabel:'<path d="M3 7h11l5 4-5 4H3z"/>',
 prange:'<path d="M3 4h16M3 18h16M11 4v14M8 7l3-3 3 3M8 15l3 3 3-3"/>',
 drange:'<path d="M4 3v16M18 3v16M4 11h14M7 8l-3 3 3 3M15 8l3 3-3 3"/>',
 lock:'<rect x="5" y="10" width="12" height="9" rx="1"/><path d="M8 10V7a3 3 0 016 0v3"/>'});
const GROUPS=[[['none','Cursor']],
 [['trend','Linie de trend'],['ray','Rază'],['info','Linie info'],['ext','Linie extinsă'],['angle','Unghi de trend'],['hline','Linie orizontală'],['hray','Rază orizontală'],['vline','Linie verticală'],['cross','Linie cruce'],
  ['channel','Canal paralel'],['regr','Trend de regresie'],['flat','Flat top/bottom'],['disjoint','Canal disjunct'],['pitchfork','Pitchfork'],['schiff','Schiff pitchfork'],['mschiff','Schiff pitchfork modificat'],['ipitch','Inside pitchfork'],['pitchfan','Pitchfan']],
 [['fib','Fib retracement'],['fibext','Fib extensie (trend)'],['fibchan','Fib canal'],['fibtime','Fib zone de timp'],['fibfan','Fib evantai viteză'],['fibtt','Fib timp (bazat pe trend)'],['fibcirc','Fib cercuri'],['fibspir','Fib spirală'],['fibarc','Fib arce viteză'],['fibwedge','Fib pană'],['gannbox','Gann box'],['gannfan','Gann fan'],['gannsq','Gann square'],['gannsqf','Gann square fix']],
 [['xabcd','Pattern XABCD'],['abcd','Pattern ABCD'],['hs','Umăr-cap-umăr'],['tripat','Pattern triunghi'],['ell','Val de impuls Elliott (12345)'],['drives','Three drives'],['cypher','Pattern Cypher'],['ellabc','Elliott corecție (ABC)'],['elltri','Elliott triunghi (ABCDE)'],['ellwxy','Elliott combinație dublă (WXY)'],['ellwxyxz','Elliott combinație triplă (WXYXZ)'],['cyclic','Linii ciclice'],['tcycle','Cicluri de timp'],['sine','Linie sinus']],
 [['long','Poziție Long'],['short','Poziție Short'],['prange','Interval de preț'],['drange','Interval de timp'],['measure','Interval preț și timp'],['avwap','VWAP ancorat'],['vprof','Profil de volum (interval fix)'],['fcast','Prognoză'],['barpat','Bars pattern'],['ghost','Ghost feed (Enter termină)'],['proj','Proiecție'],['avp','Profil de volum ancorat']],
 [['brush','Pensulă'],['hl','Marker (evidențiere)'],['arrow','Săgeată'],['aup','Săgeată sus'],['adown','Săgeată jos'],['rect','Dreptunghi'],['circle','Cerc'],['ellipse','Elipsă'],['triangle','Triunghi'],['rrect','Dreptunghi rotit'],['poly','Polilinie (Enter termină)'],['path','Traseu (Enter/dublu-click termină)'],['curve','Curbă'],['dcurve','Curbă dublă'],['arc','Arc'],['amark','Arrow marker']],
 [['emoji','Emoji / iconiță'],['text','Text'],['note','Notă (callout)'],['pricelabel','Etichetă preț'],['flag','Steag'],['atext','Text ancorat'],['pnote','Notă cu preț'],['pin','Pin'],['table','Tabel'],['comment','Comentariu'],['sign','Signpost']]];
const GCUR=store.get('mc_gcur2',GROUPS.map(g=>g[0][0]));
const TOOLS=[['none','Cursor'],'|',['trend','Linie de trend'],['ray','Rază'],['ext','Linie extinsă'],['hline','Linie orizontală'],['hray','Rază orizontală'],['vline','Linie verticală'],['cross','Cruce'],['channel','Canal paralel'],'|',
 ['fib','Fibonacci retracement'],'|',['rect','Dreptunghi'],['ellipse','Elipsă'],['arrow','Săgeată'],['brush','Pensulă'],['text','Text'],'|',['long','Poziție Long'],['short','Poziție Short'],['measure','Măsurare preț/timp'],'|',['magnet','Magnet (OHLC)'],['eye','Ascunde desenele'],['trash','Șterge toate desenele']];
const NPTS={emoji:1,vprof:2,regr:2,flat:3,disjoint:3,schiff:3,mschiff:3,fibchan:3,fibtime:2,fibfan:2,gannbox:2,gannfan:2,xabcd:5,abcd:4,hs:7,tripat:4,ell:6,drives:7,avwap:1,aup:1,adown:1,circle:2,curve:3,note:2,flag:1,ruler:2,zoom:2,info:2,angle:2,fibext:3,pitchfork:3,triangle:3,path:99,hl:0,pricelabel:1,prange:2,drange:2,trend:2,ray:2,ext:2,hline:1,hray:1,vline:1,cross:1,channel:3,fib:2,rect:2,ellipse:2,arrow:2,text:1,long:2,short:2,measure:2,rrect:3,poly:99,fcast:2,atext:1,pnote:1,ipitch:3,pitchfan:3,fibtt:3,fibcirc:2,fibspir:2,fibarc:2,fibwedge:3,gannsq:2,gannsqf:2,cypher:5,ellabc:4,elltri:6,ellwxy:4,ellwxyxz:6,cyclic:2,tcycle:2,sine:2,barpat:2,ghost:99,proj:3,avp:1,dcurve:2,arc:3,amark:2,pin:1,table:1,comment:1,sign:1};
const FIBL=[[0,'#787b86'],[0.236,'#f23645'],[0.382,'#ff9800'],[0.5,'#4caf50'],[0.618,'#089981'],[0.786,'#00bcd4'],[1,'#787b86'],[1.618,'#2962ff'],[2.618,'#f23645']];
const tname=t=>GROUPS.flat().find(x=>x[0]===t)?.[1]||t;
const dname=t=>DN[t]||tname(t); // numele desenului (ca în TradingView), nu codul intern
function buildTools(){$('#tools').innerHTML=GROUPS.map((g,i)=>`<button class="tb" data-g="${i}" data-tool="${GCUR[i]}" title="${tname(GCUR[i])}"><svg viewBox="0 0 22 22">${ICON[GCUR[i]]}</svg>${g.length>1?'<span class="ar" data-fly="'+i+'">›</span>':''}</button>`).join('')+'<div class="tsep"></div>'+
 [['ruler','Riglă (măsurare)'],['zoom','Zoom pe zonă'],'|',['magnet','Magnet (click: pornit/oprit · click-dreapta: slab/puternic · Ctrl: temporar)'],['stay','Rămâi în modul de desen'],['lock','Blochează toate desenele'],['eye','Ascunde/arată desenele'],'|',['trash','Șterge desenele']].map(t=>t==='|'?'<div class="tsep"></div>':`<button data-tool="${t[0]}" title="${t[1]}"><svg viewBox="0 0 22 22">${ICON[t[0]]}</svg>${t[0]==='magnet'?'<span class="mg"></span>':''}</button>`).join('')+'<div class="fly" id="fly"></div>';
 document.querySelectorAll('#tools button').forEach(b=>b.onclick=e=>{if(e.target.dataset.fly!=null){e.stopPropagation();return openFly(+e.target.dataset.fly,b)}setTool(b.dataset.tool)});
 document.querySelectorAll('#tools .tb').forEach(b=>{let tm;b.onmousedown=()=>{tm=setTimeout(()=>openFly(+b.dataset.g,b),400)};b.onmouseup=b.onmouseleave=()=>clearTimeout(tm)});markTools()}
function openFly(i,b){const f=$('#fly');f.innerHTML=GROUPS[i].map(t=>`<div data-t="${t[0]}" class="${t[0]===tool?'on':''}"><svg viewBox="0 0 22 22">${ICON[t[0]]}</svg>${t[1]}</div>`).join('');
 f.style.top=Math.min(b.getBoundingClientRect().top,innerHeight-GROUPS[i].length*36-20)+'px';f.style.display='block';f.querySelectorAll('div').forEach(d=>d.onclick=e=>{e.stopPropagation();GCUR[i]=d.dataset.t;store.set('mc_gcur2',GCUR);f.style.display='none';buildTools();setTool(d.dataset.t)})}
document.addEventListener('click',e=>{if(!e.target.closest('#fly')&&!e.target.dataset.fly)$('#fly')&&($('#fly').style.display='none');if(!e.target.closest('#ctx'))$('#ctx').style.display='none'});
let lastMouse=[0,0],hoverPt=null;window.addEventListener('mousedown',e=>lastMouse=[e.clientX,e.clientY],true);document.addEventListener('click',e=>{if(!e.target.closest('#emo')&&$('#emo')&&Date.now()-(window.emoAt||0)>400)$('#emo').style.display='none'});
let tmpRuler=null,stay=false,locked=false,drawings=store.get('mc_draw2',{}),tool='none',sel=null,creating=null,drag=null,magnet=+store.get('mc_mag',0)||0,hideDraw=false,magMode=+store.get('mc_magm',0)||(magnet||1),CTRL=false;
const MG=()=>CTRL&&tool!=='none'?(magnet?0:magMode):magnet;
addEventListener('keydown',e=>{if(e.key==='Control')CTRL=true});addEventListener('keyup',e=>{if(e.key==='Control')CTRL=false});addEventListener('blur',()=>CTRL=false);
const cv=$('#draw'),cx=cv.getContext('2d');
const list=()=>drawings[state.sym]=drawings[state.sym]||[];
// id stabil pentru desene: alertele țin minte desenul după id, nu după poziția în listă (care se schimbă la reordonare, grupare sau ștergere)
const did=d=>d.id||(d.id='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),dById=(s,id)=>(drawings[s]||[]).find(d=>d.id===id),DRAWAL=['hline','trend','ray','ext','hray','rect'];
const UNDO=[],REDO=[];let lastSnap=JSON.stringify(drawings);
const saveD=()=>{setTimeout(()=>window.otree&&otree(),0);const sn=JSON.stringify(drawings);if(sn!==lastSnap){UNDO.push(lastSnap);if(UNDO.length>100)UNDO.shift();REDO.length=0;lastSnap=sn}store.set('mc_draw2',drawings)};
function undoRedo(u){const from=u?UNDO:REDO,to=u?REDO:UNDO;if(!from.length)return;to.push(lastSnap);lastSnap=from.pop();const o=JSON.parse(lastSnap);for(const k in drawings)delete drawings[k];Object.assign(drawings,o);store.set('mc_draw2',drawings);sel=null;showProps()}
let clip=null;
function redrawDrawings(){}
const barSec=()=>tfSec(chartTf2pine(state.tf));
function t2i(t){const n=data.length;if(!n)return 0;if(t>=data[n-1].time)return n-1+(t-data[n-1].time)/barSec();if(t<=data[0].time)return (t-data[0].time)/barSec();
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;data[m].time<=t?lo=m:hi=m}return lo+(t-data[lo].time)/((data[hi].time-data[lo].time)||1)}
function i2t(i){const n=data.length;if(i>=n-1)return data[n-1].time+(i-(n-1))*barSec();if(i<=0)return data[0].time+i*barSec();const f=Math.floor(i);return data[f].time+(i-f)*(data[f+1].time-data[f].time)}
const lx=i=>{const ts=chart.timeScale(),f=Math.floor(i);if(i===f)return ts.logicalToCoordinate(i);const a=ts.logicalToCoordinate(f),b=ts.logicalToCoordinate(f+1);return a==null||b==null?null:a+(b-a)*(i-f)}; // biblioteca dă 0 pentru poziții între bare (ex. desene importate de pe TradingView la altă oră)
const X=t=>lx(t2i(t)),Y=p=>main.priceToCoordinate(p);
function toPt(x,y,snap=true){let i=chart.timeScale().coordinateToLogical(x);if(i==null)return null;let p=main.coordinateToPrice(y);
  const ri=Math.round(i);const M=MG();if(snap&&M&&data[ri]){i=ri;const c=data[ri];let best=null;for(const v of [c.open,c.high,c.low,c.close]){const dy=Math.abs(Y(v)-y);if(best==null||dy<best[0])best=[dy,v]}if(M===2||best[0]<20)p=best[1]}
  return {time:i2t(snap?Math.round(i*1)/1:i),price:p}}
function dseg(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy;let t=l?((px-x1)*dx+(py-y1)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(x1+t*dx),py-(y1+t*dy))}
function extend(x1,y1,x2,y2,both){const W=cv.width,dx=x2-x1,dy=y2-y1;if(!dx&&!dy)return [x1,y1,x2,y2];const k=4*W/Math.max(Math.abs(dx),1);return both?[x1-dx*k,y1-dy*k,x2+dx*k,y2+dy*k]:[x1,y1,x2+dx*k,y2+dy*k]}
const pct=(a,b)=>((b-a)/a*100).toFixed(2)+'%';
// geometrie: returnează segmente + zone pentru hit-test
function geo(d){if(d.t==='avp'){if(!data.length)return null;const g0=geo({...d,t:'vprof',pts:[d.pts[0],{time:data.at(-1).time,price:d.pts[0].price}]});if(g0)g0.P=[g0.P[0]];return g0}const P=d.pts.map(p=>[X(p.time),Y(p.price)]);if(P.some(p=>p[0]==null||p[1]==null))return null;const W=cv.width/devicePixelRatio,g={seg:[],box:[],P};
  const [a,b,c]=P;
  switch(d.t){
   case 'trend':case 'arrow':g.seg.push(d.xl&&d.xr?extend(...a,...b,true):d.xr?extend(...a,...b,false):d.xl?extend(...b,...a,false):[...a,...b]);break;
   case 'ray':g.seg.push(extend(...a,...b,false));break;
   case 'ext':g.seg.push(extend(...a,...b,true));break;
   case 'hline':g.seg.push([0,a[1],W,a[1]]);break;
   case 'hray':g.seg.push([a[0],a[1],W,a[1]]);break;
   case 'vline':g.seg.push([a[0],0,a[0],5000]);break;
   case 'cross':g.seg.push([0,a[1],W,a[1]],[a[0],0,a[0],5000]);break;
   case 'channel':{g.seg.push([...a,...b]);if(c){const off=c[1]-(a[1]+(b[1]-a[1])*((c[0]-a[0])/((b[0]-a[0])||1)));g.seg.push([a[0],a[1]+off,b[0],b[1]+off]);g.box.push({poly:[a,b,[b[0],b[1]+off],[a[0],a[1]+off]]})}break}
   case 'info':case 'angle':case 'ruler':case 'zoom':g.seg.push([...a,...b]);if(d.t==='ruler'||d.t==='zoom')g.box.push({x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(b[0]-a[0]),h:Math.abs(b[1]-a[1])});break;
   case 'regr':{const r=regr(d);if(r){g.seg.push(r.m,r.u,r.l);g.box.push({poly:[[r.u[0],r.u[1]],[r.u[2],r.u[3]],[r.l[2],r.l[3]],[r.l[0],r.l[1]]]});g.R=r}else g.seg.push([...a,...b]);break}
   case 'flat':g.seg.push([...a,...b]);if(c){g.seg.push([a[0],c[1],b[0],c[1]]);g.box.push({poly:[a,b,[b[0],c[1]],[a[0],c[1]]]})}break;
   case 'disjoint':g.seg.push([...a,...b]);if(c){const e=[a[0],c[1],b[0],c[1]-(b[1]-a[1])];g.seg.push(e);g.box.push({poly:[a,b,[e[2],e[3]],[e[0],e[1]]]})}break;
   case 'schiff':case 'mschiff':if(c){const a2=d.t==='schiff'?[(a[0]+b[0])/2,(a[1]+b[1])/2]:[a[0],(a[1]+b[1])/2];const m=[(b[0]+c[0])/2,(b[1]+c[1])/2];const e=extend(...a2,...m,false);const dx=e[2]-a2[0],dy=e[3]-a2[1];g.seg.push(e,[b[0],b[1],b[0]+dx,b[1]+dy],[c[0],c[1],c[0]+dx,c[1]+dy],[...b,...c],[...a,...b])}else g.seg.push([...a,...b]);break;
   case 'fibchan':g.seg.push([...a,...b]);if(c){const off=c[1]-(a[1]+(b[1]-a[1])*((c[0]-a[0])/((b[0]-a[0])||1)));g.F=[0,.382,.5,.618,1,1.618].map(r=>extend(a[0],a[1]+off*r,b[0],b[1]+off*r,false));g.seg.push(...g.F)}break;
   case 'fibtime':{g.F=[0,1,2,3,5,8,13,21,34,55,89].map(n=>a[0]+(b[0]-a[0])*n);g.F.forEach(x=>g.seg.push([x,0,x,5000]));break}
   case 'fibfan':case 'gannfan':{const R=d.t==='fibfan'?[0,.236,.382,.5,.618,.786,1]:[1/8,1/4,1/3,1/2,1,2,3,4,8];g.F=R.map(r=>d.t==='fibfan'?extend(...a,b[0],a[1]+(b[1]-a[1])*r,false):extend(...a,a[0]+(b[0]-a[0])*Math.min(1,1/r),a[1]+(b[1]-a[1])*Math.min(1,r),false));g.seg.push(...g.F);break}
   case 'gannbox':g.box.push({x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(b[0]-a[0]),h:Math.abs(b[1]-a[1])});break;
   case 'xabcd':case 'abcd':case 'hs':case 'tripat':case 'ell':case 'drives':case 'cypher':case 'ellabc':case 'elltri':case 'ellwxy':case 'ellwxyxz':for(let i=1;i<P.length;i++)g.seg.push([...P[i-1],...P[i]]);break;
   case 'avwap':{const i0=Math.max(0,Math.round(t2i(d.pts[0].time)));let pv=0,v=0;g.V=[];for(let i=i0;i<data.length;i++){const k=data[i];pv+=(k.high+k.low+k.close)/3*k.volume;v+=k.volume;const x=chart.timeScale().logicalToCoordinate(i),y=Y(pv/v);if(x!=null&&y!=null)g.V.push([x,y])}for(let i=1;i<g.V.length;i++)g.seg.push([...g.V[i-1],...g.V[i]]);break}
   case 'aup':case 'adown':case 'flag':g.box.push({x:a[0]-10,y:a[1]-(d.t==='aup'?0:24),w:20,h:24});break;
   case 'circle':{const r=Math.hypot(b[0]-a[0],b[1]-a[1]);g.box.push({x:a[0]-r,y:a[1]-r,w:2*r,h:2*r});break}
   case 'curve':if(c){for(let k=0;k<=20;k++){const t=k/20,q=t2=>[(1-t2)**2*a[0]+2*(1-t2)*t2*c[0]+t2*t2*b[0],(1-t2)**2*a[1]+2*(1-t2)*t2*c[1]+t2*t2*b[1]];if(k)g.seg.push([...q((k-1)/20),...q(t)])}}else g.seg.push([...a,...b]);break;
   case 'emoji':g.box.push({x:a[0]-16,y:a[1]-16,w:32,h:32});break;
   case 'vprof':{const x0=Math.min(a[0],b[0]),w=Math.abs(b[0]-a[0]);let i0=Math.round(t2i(d.pts[0].time)),i1=Math.round(t2i(d.pts[1].time));if(i0>i1)[i0,i1]=[i1,i0];i0=Math.max(0,i0);i1=Math.min(data.length-1,i1);
     let hi=-Infinity,lo=Infinity;for(let i=i0;i<=i1;i++){hi=Math.max(hi,data[i].high);lo=Math.min(lo,data[i].low)}const N=24,st=(hi-lo)/N||1,up=Array(N).fill(0),dn=Array(N).fill(0);
     for(let i=i0;i<=i1;i++){const k=data[i],kl=Math.floor((k.low-lo)/st),kh=Math.min(N-1,Math.floor((k.high-lo)/st)),sh=k.volume/(kh-kl+1);for(let j=Math.max(0,kl);j<=kh;j++)(k.close>=k.open?up:dn)[j]+=sh}
     const tot=up.map((u,j)=>u+dn[j]),mx=Math.max(...tot),poc=tot.indexOf(mx);const sum=tot.reduce((x,y)=>x+y,0);let va=new Set([poc]),acc=tot[poc],L=poc,H=poc;while(acc<sum*.7&&(L>0||H<N-1)){const nl=L>0?tot[L-1]:-1,nh=H<N-1?tot[H+1]:-1;if(nh>=nl){H++;acc+=tot[H];va.add(H)}else{L--;acc+=tot[L];va.add(L)}}
     g.VP={x0,w,lo,st,up,dn,mx,poc,va,N,yT:Y(hi),yB:Y(lo)};g.box.push({x:x0,y:Y(hi),w,h:Y(lo)-Y(hi)});break}
   case 'note':g.seg.push([...a,...b]);g.box.push({x:b[0]-4,y:b[1]-14,w:Math.max(40,(d.text||'').length*8+12),h:28});break;
   case 'rrect':if(c){const v=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...v)||1,n=[-v[1]/L,v[0]/L],h=(c[0]-a[0])*n[0]+(c[1]-a[1])*n[1];const q=[a,b,[b[0]+n[0]*h,b[1]+n[1]*h],[a[0]+n[0]*h,a[1]+n[1]*h]];g.poly=q;for(let i=0;i<4;i++)g.seg.push([...q[i],...q[(i+1)%4]]);g.box.push({poly:q})}else g.seg.push([...a,...b]);break;
   case 'fcast':{g.seg.push([...a,...b]);const dx=b[0]-a[0],dy=b[1]-a[1];g.seg.push([b[0],b[1],b[0]+dx,b[1]+dy]);break}
   case 'pnote':g.seg.push([a[0],a[1],W,a[1]]);g.box.push({x:a[0]-4,y:a[1]-12,w:Math.max(60,(d.text||'').length*7.5+14),h:22});break;
   case 'poly':for(let i=1;i<P.length;i++)g.seg.push([...P[i-1],...P[i]]);break;
   case 'triangle':case 'path':for(let i=1;i<P.length;i++)g.seg.push([...P[i-1],...P[i]]);if(d.t==='triangle'&&c){g.seg.push([...c,...a]);g.box.push({poly:P})}break;
   case 'ipitch':if(c){const o=[(a[0]+b[0])/2,(a[1]+b[1])/2],m=[(b[0]+c[0])/2,(b[1]+c[1])/2];const e=extend(...o,...m,false);const dx=e[2]-o[0],dy=e[3]-o[1];g.seg.push(e,[b[0],b[1],b[0]+dx,b[1]+dy],[c[0],c[1],c[0]+dx,c[1]+dy],[...b,...c],[...a,...o])}else g.seg.push([...a,...b]);break;
   case 'pitchfan':if(c){g.F=[0,.25,.382,.5,.618,.75,1].map(r=>extend(...a,b[0]+(c[0]-b[0])*r,b[1]+(c[1]-b[1])*r,false));g.seg.push(...g.F,[...b,...c])}else g.seg.push([...a,...b]);break;
   case 'fibtt':{g.seg.push([...a,...b]);if(c){g.seg.push([...b,...c]);const dx=b[0]-a[0];g.R=[0,.382,.5,.618,1,1.382,1.618,2,2.618,4.236];g.F=g.R.map(r=>c[0]+dx*r);g.F.forEach(x=>g.seg.push([x,0,x,5000]))}break}
   case 'fibcirc':case 'fibarc':{const R=Math.hypot(b[0]-a[0],b[1]-a[1]);g.R=R;g.seg.push([...a,...b]);g.box.push({x:a[0]-R,y:a[1]-R,w:2*R,h:2*R});break}
   case 'fibspir':{const R=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t0=Math.atan2(b[1]-a[1],b[0]-a[0]),ph=1.618034;let prev=null;for(let k=0;k<=160;k++){const th=-3*Math.PI+k*(5*Math.PI/160),r=R*Math.pow(ph,th*2/Math.PI),pt=[a[0]+r*Math.cos(t0+th),a[1]+r*Math.sin(t0+th)];if(prev)g.seg.push([...prev,...pt]);prev=pt}break}
   case 'fibwedge':{g.seg.push([...a,...b]);if(c)g.seg.push([...a,...c]);break}
   case 'gannsq':case 'gannsqf':{let w=b[0]-a[0],h=b[1]-a[1];if(d.t==='gannsqf'){const m=Math.max(Math.abs(w),Math.abs(h));w=Math.sign(w||1)*m;h=Math.sign(h||1)*m}const x0=Math.min(a[0],a[0]+w),y0=Math.min(a[1],a[1]+h);g.SQ={x0,y0,w:Math.abs(w),h:Math.abs(h)};g.box.push({x:x0,y:y0,w:Math.abs(w),h:Math.abs(h)});g.seg.push([a[0],a[1],a[0]+w,a[1]+h]);break}
   case 'cyclic':{const dx=b[0]-a[0];g.F=[];if(Math.abs(dx)>2)for(let x=a[0],k=0;k<200&&x>-50&&x<W+50;k++,x+=dx)g.F.push(x);g.F.forEach(x=>g.seg.push([x,0,x,5000]));break}
   case 'tcycle':{const dx=Math.abs(b[0]-a[0]);g.TC=[];if(dx>2)for(let x=Math.min(a[0],b[0]),k=0;k<200&&x<W+dx;k++,x+=dx)g.TC.push(x);g.seg.push([...a,...b]);g.TC.forEach(x=>{for(let q=0;q<12;q++){const t1=Math.PI+q*Math.PI/12,t2=t1+Math.PI/12,r=dx/2,cx_=x+r;g.seg.push([cx_+r*Math.cos(t1),a[1]+r*Math.sin(t1),cx_+r*Math.cos(t2),a[1]+r*Math.sin(t2)])}});break}
   case 'sine':{const hp=b[0]-a[0]||1,amp=(a[1]-b[1])/2,mid=(a[1]+b[1])/2;let prev=null;for(let x=0;x<=W;x+=3){const y=mid+amp*Math.cos(Math.PI*(x-a[0])/hp)*-1;const pt=[x,y];if(prev)g.seg.push([...prev,...pt]);prev=pt}break}
   case 'barpat':{let i0=Math.round(t2i(d.pts[0].time)),i1=Math.round(t2i(d.pts[1].time));if(i0>i1)[i0,i1]=[i1,i0];i0=Math.max(0,i0);i1=Math.min(data.length-1,i1);const sh=d.pts[1].price-(data[i0]?.open??0),ts=chart.timeScale();g.BP=[];for(let k=0;k<=i1-i0;k++){const c0=data[i0+k],x=ts.logicalToCoordinate(i1+1+k);if(!c0||x==null)continue;g.BP.push({x,o:Y(c0.open+sh),h:Y(c0.high+sh),l:Y(c0.low+sh),c:Y(c0.close+sh),up:c0.close>=c0.open})}g.seg.push([...a,...b]);if(g.BP.length){const ys=g.BP.flatMap(q=>[q.h,q.l]);g.box.push({x:g.BP[0].x-3,y:Math.min(...ys),w:g.BP.at(-1).x-g.BP[0].x+6,h:Math.max(...ys)-Math.min(...ys)})}break}
   case 'ghost':{for(let i=1;i<P.length;i++)g.seg.push([...P[i-1],...P[i]]);const bw=Math.max(3,chart.timeScale().options().barSpacing||6);g.GC=[];let rs=7;const rnd=()=>{rs=(rs*9301+49297)%233280;return rs/233280};for(let i=1;i<P.length;i++){const [x1,y1]=P[i-1],[x2,y2]=P[i],n=Math.max(1,Math.round(Math.abs(x2-x1)/bw));let py=y1;for(let k=1;k<=n;k++){const cy=y1+(y2-y1)*k/n+(rnd()-.5)*Math.abs(y2-y1)/n*1.5,hi=Math.min(py,cy)-rnd()*bw,lo=Math.max(py,cy)+rnd()*bw;g.GC.push({x:x1+(x2-x1)*k/n,o:py,c:cy,h:hi,l:lo});py=cy}}break}
   case 'proj':{g.seg.push([...a,...b]);if(c)g.seg.push([...b,...c]);break}
   case 'dcurve':{const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],cb=(t,p0,p1,p2,p3)=>(1-t)**3*p0+3*(1-t)**2*t*p1+3*(1-t)*t*t*p2+t**3*p3;let prev=null;for(let k=0;k<=30;k++){const t=k/30,pt=[cb(t,a[0],m[0],m[0],b[0]),cb(t,a[1],a[1]-(b[1]-a[1]),b[1]+(b[1]-a[1]),b[1])];if(prev)g.seg.push([...prev,...pt]);prev=pt}break}
   case 'arc':if(c){const ctl=[2*c[0]-(a[0]+b[0])/2,2*c[1]-(a[1]+b[1])/2];let prev=null;g.AP=[];for(let k=0;k<=30;k++){const t=k/30,pt=[(1-t)**2*a[0]+2*(1-t)*t*ctl[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*ctl[1]+t*t*b[1]];g.AP.push(pt);if(prev)g.seg.push([...prev,...pt]);prev=pt}}else g.seg.push([...a,...b]);break;
   case 'amark':g.seg.push([...a,...b]);break;
   case 'pin':g.box.push({x:a[0]-9,y:a[1]-26,w:18,h:26});break;
   case 'comment':{const w=Math.max(60,(d.text||'').length*7.5+16);g.box.push({x:a[0]-8,y:a[1]-40,w,h:30});break}
   case 'sign':{const w=Math.max(50,(d.text||'').length*7.5+16);g.seg.push([a[0],a[1],a[0],a[1]-50]);g.box.push({x:a[0]-w/2,y:a[1]-72,w,h:22});break}
   case 'table':{const R=(d.text||'').split(';').map(r=>r.split('|'));const nc=Math.max(...R.map(r=>r.length)),cw=Math.max(60,...R.flat().map(t=>t.length*7.5+14));g.TB={R,nc,cw,rh:22};g.box.push({x:a[0],y:a[1],w:nc*cw,h:R.length*22});break}
   case 'pitchfork':if(c){const m=[(b[0]+c[0])/2,(b[1]+c[1])/2];const e=extend(...a,...m,false);const dx=e[2]-a[0],dy=e[3]-a[1];g.seg.push(e,[b[0],b[1],b[0]+dx,b[1]+dy],[c[0],c[1],c[0]+dx,c[1]+dy],[...b,...c])}else g.seg.push([...a,...b]);break;
   case 'fibext':g.seg.push([...a,...b]);if(c){g.seg.push([...b,...c]);[0,.618,1,1.618,2.618].forEach(r=>{const y=Y(d.pts[2].price+(d.pts[1].price-d.pts[0].price)*r);g.seg.push([c[0],y,W,y])})}break;
   case 'pricelabel':g.box.push({x:a[0],y:a[1]-11,w:90,h:22});break;
   case 'prange':case 'drange':g.box.push({x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(b[0]-a[0]),h:Math.abs(b[1]-a[1])});break;
   case 'hl':case 'brush':for(let i=1;i<P.length;i++)g.seg.push([...P[i-1],...P[i]]);break;
   case 'atext':case 'text':g.box.push({x:a[0]-4,y:a[1]-18,w:Math.max(30,(d.text||'').length*8.5),h:24});break;
   case 'rect':case 'ellipse':case 'fib':case 'measure':g.box.push({x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(b[0]-a[0]),h:Math.abs(b[1]-a[1])});
     if(d.t==='fib')FIBL.forEach(([r])=>{const y=Y(d.pts[0].price+(d.pts[1].price-d.pts[0].price)*r);g.seg.push([Math.min(a[0],b[0]),y,W,y])});break;
   case 'long':case 'short':{const st=d.pts[2]?Y(d.pts[2].price):a[1]+(a[1]-b[1]);g.box.push({x:a[0],y:Math.min(a[1],b[1],st),w:Math.max(20,b[0]-a[0]),h:Math.abs(st-b[1])});if(d.pts[2])g.P=[a,b,[b[0],st]];break}
  }return g}
function regr(d){let i0=Math.round(t2i(d.pts[0].time)),i1=Math.round(t2i(d.pts[1].time));if(i0>i1)[i0,i1]=[i1,i0];i0=Math.max(0,i0);i1=Math.min(data.length-1,i1);const n=i1-i0+1;if(n<3)return null;
  let sx=0,sy=0,sxy=0,sxx=0;for(let i=i0;i<=i1;i++){const y=data[i].close;sx+=i;sy+=y;sxy+=i*y;sxx+=i*i}const m=(n*sxy-sx*sy)/(n*sxx-sx*sx),q=(sy-m*sx)/n;let sd=0;for(let i=i0;i<=i1;i++)sd+=(data[i].close-(m*i+q))**2;sd=Math.sqrt(sd/n)*2;
  const L=lx;const x0=L(i0),x1=L(i1);if(x0==null||x1==null)return null;const yy=(i,o)=>Y(m*i+q+o);return {m:[x0,yy(i0,0),x1,yy(i1,0)],u:[x0,yy(i0,sd),x1,yy(i1,sd)],l:[x0,yy(i0,-sd),x1,yy(i1,-sd)]}}
const PATL={xabcd:['X','A','B','C','D'],abcd:['A','B','C','D'],hs:['','LS','','H','','RS',''],tripat:['A','B','C','D'],ell:['0','1','2','3','4','5'],drives:['','1','','2','','3',''],cypher:['X','A','B','C','D'],ellabc:['0','A','B','C'],elltri:['0','A','B','C','D','E'],ellwxy:['0','W','X','Y'],ellwxyxz:['0','W','X','Y','X','Z']};
const BOXT=new Set(['rect','ellipse','gannbox','vprof','measure','prange','drange','fib']);
// mânere: [indice punct pt timp (x), indice punct pt preț (y)]; null = mijloc
const VH=[[0,0],[1,1],[0,1],[1,0],[null,0],[null,1],[0,null],[1,null]];
function vhandles(d){if(!BOXT.has(d.t)||d.pts.length<2)return null;const xs=d.pts.map(p=>X(p.time)),ys=d.pts.map(p=>Y(p.price));
  return VH.map(([ti,pi])=>[ti==null?(xs[0]+xs[1])/2:xs[ti],pi==null?(ys[0]+ys[1])/2:ys[pi]])}
var HT=1; // toleranța la atingere: mai mare pe telefon, unde degetul e mai puțin precis decât mouse-ul
function hit(x,y){const L=list();for(let k=L.length-1;k>=0;k--){const g=geo(L[k]);if(!g)continue;
  const vh=vhandles(L[k]);if(vh){const v=vh.findIndex(p=>Math.hypot(p[0]-x,p[1]-y)<8*HT);if(v>=0)return {d:L[k],h:'v'+v}}
  const h=g.P.findIndex(p=>Math.hypot(p[0]-x,p[1]-y)<8*HT);if(h>=0)return {d:L[k],h};
  if(g.seg.some(s=>dseg(x,y,...s)<6*HT))return {d:L[k],h:-1};
  if(g.box.some(b=>b.poly?inPoly(x,y,b.poly):(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)))return {d:L[k],h:-1}}return null}
function inPoly(x,y,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c}
function label(t,x,y,bg,col='#fff',al='left'){cx.font='12px '+FONT;const w=cx.measureText(t).width+10;const lx=al==='center'?x-w/2:x;cx.fillStyle=bg;cx.fillRect(lx,y-9,w,18);cx.fillStyle=col;cx.textBaseline='middle';cx.fillText(t,lx+5,y)}
const FB=(d,def)=>d.nofill?'#00000000':(d.bg||d.color||'#2962ff').slice(0,7)+(d.op!=null?Math.round(d.op*2.55).toString(16).padStart(2,'0'):def);
const TFG=tf=>/m$/.test(tf)?'m':/h$/.test(tf)?'h':/d$/.test(tf)?'d':/w$/.test(tf)?'w':'M';
const FNT=(d,def)=>`${d.it?'italic ':''}${d.b?'bold ':''}${d.fs||def}px ${FONT}`;
function drawOne(d,selected){const g=geo(d);if(!g)return;if(d.t==='avp')d={...d,t:'vprof'};const col=d.color||'#2962ff';cx.strokeStyle=col;cx.lineWidth=d.w||2;const DASH=d.ls===1?[6,4]:d.ls===2?[2,3]:[];cx.setLineDash(DASH);
  const line=s=>{cx.beginPath();cx.moveTo(s[0],s[1]);cx.lineTo(s[2],s[3]);cx.stroke()};
  const [a,b]=g.P,W=cv.width/devicePixelRatio;
  switch(d.t){
   case 'fib':{const p0=d.pts[0].price,p1=d.pts[1].price,x0=Math.min(a[0],b[0]);let prev=null;
     FIBL.forEach(([r,c])=>{const pr=p1+(p0-p1)*r,y=Y(pr);if(prev!=null){cx.fillStyle=c+'1f';cx.fillRect(x0,prev,W-x0,y-prev)}prev=y;cx.strokeStyle=c;cx.lineWidth=1;line([x0,y,W,y]);
       cx.fillStyle=c;cx.font='12px '+FONT;cx.textBaseline='bottom';cx.fillText(`${r} (${fmt(pr)})`,x0+4,y-2)});
     cx.setLineDash([4,4]);cx.strokeStyle='#787b86';line([...a,...b]);break}
   case 'rrect':if(g.poly){cx.beginPath();g.poly.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.closePath();cx.fillStyle=FB(d,'26');if(!d.nofill)cx.fill();cx.stroke()}break;
   case 'poly':cx.beginPath();g.P.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.stroke();break;
   case 'fcast':{line([...a,...b]);const dx=b[0]-a[0],dy=b[1]-a[1];cx.setLineDash([4,4]);line([b[0],b[1],b[0]+dx,b[1]+dy]);cx.setLineDash(DASH);const p0=d.pts[0].price,p1=d.pts[1].price,pc=(p1/p0-1)*100;label((pc>=0?'+':'')+pc.toFixed(2)+'%',b[0]+dx,b[1]+dy-12,col,'#fff','center');break}
   case 'pnote':{cx.setLineDash([4,4]);line([a[0],a[1],W,a[1]]);cx.setLineDash(DASH);const bx=g.box[0];cx.fillStyle=col;cx.beginPath();cx.roundRect?cx.roundRect(bx.x,bx.y,bx.w,bx.h,4):cx.rect(bx.x,bx.y,bx.w,bx.h);cx.fill();cx.fillStyle=d.tc||'#fff';cx.font=FNT(d,12);cx.textBaseline='middle';cx.fillText(d.text||'',bx.x+7,bx.y+11);break}
   case 'atext':{cx.font=FNT(d,d.fs||13);const bx=g.box[0],tw=cx.measureText(d.text||'Text').width;cx.fillStyle=FB(d,'cc').replace(/[0-9a-f]{2}$/,'cc');if(!d.nofill){cx.beginPath();cx.roundRect?cx.roundRect(a[0]-6,a[1]-16,tw+12,22,4):cx.rect(a[0]-6,a[1]-16,tw+12,22);cx.fill()}cx.fillStyle=d.tc||'#fff';cx.textBaseline='middle';cx.fillText(d.text||'Text',a[0],a[1]-5);break}
   case 'rect':cx.fillStyle=FB(d,'26');cx.fillRect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));cx.strokeRect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));break;
   case 'ellipse':cx.beginPath();cx.ellipse((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(b[0]-a[0])/2,Math.abs(b[1]-a[1])/2,0,0,7);cx.fillStyle=FB(d,'26');cx.fill();cx.stroke();break;
   case 'channel':if(g.box[0]){cx.fillStyle=FB(d,'1f');cx.beginPath();g.box[0].poly.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.fill()}g.seg.forEach(line);break;
   case 'arrow':{line(g.seg[0]);const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);cx.beginPath();cx.moveTo(...b);cx.lineTo(b[0]-12*Math.cos(ang-.45),b[1]-12*Math.sin(ang-.45));cx.lineTo(b[0]-12*Math.cos(ang+.45),b[1]-12*Math.sin(ang+.45));cx.closePath();cx.fillStyle=col;cx.fill();break}
   case 'info':case 'angle':{line(g.seg[0]);const p0=d.pts[0].price,p1=d.pts[1].price,bars=Math.round(t2i(d.pts[1].time)-t2i(d.pts[0].time)),deg=(Math.atan2(a[1]-b[1],b[0]-a[0])*180/Math.PI).toFixed(1);
     if(d.t==='angle'){cx.setLineDash([3,3]);line([a[0],a[1],a[0]+80,a[1]]);cx.setLineDash([]);label(deg+'°',a[0]+40,a[1]+14,'#363a45')}
     else label(`${fmt(p1-p0)} (${pct(p0,p1)}) · ${bars} bare · ${deg}°`,b[0]+8,b[1],'#363a45');break}
   case 'regr':if(g.R){cx.fillStyle=FB(d,'1a');cx.beginPath();g.box[0].poly.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.fill();line(g.R.m);cx.setLineDash([4,4]);line(g.R.u);line(g.R.l);cx.setLineDash([])}else g.seg.forEach(line);break;
   case 'flat':case 'disjoint':if(g.box[0]){cx.fillStyle=FB(d,'1f');cx.beginPath();g.box[0].poly.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.fill()}g.seg.forEach(line);break;
   case 'schiff':case 'mschiff':g.seg.forEach((s2,k)=>{cx.strokeStyle=k===0?'#f23645':k>=3?'#787b86':col;if(k===4)cx.setLineDash([3,3]);line(s2);cx.setLineDash([])});break;
   case 'fibchan':cx.lineWidth=1;(g.F||[]).forEach((s2,k)=>{cx.strokeStyle=FIBL[[0,2,3,4,6,7][k]][1];line(s2)});if(!g.F)line(g.seg[0]);break;
   case 'fibtime':cx.lineWidth=1;g.F.forEach((x,k)=>{cx.strokeStyle=FIBL[k%FIBL.length][1];line([x,0,x,5000]);cx.fillStyle=cx.strokeStyle;cx.font='11px '+FONT;cx.fillText([0,1,2,3,5,8,13,21,34,55,89][k],x+3,14)});break;
   case 'fibfan':case 'gannfan':cx.lineWidth=1;g.F.forEach((s2,k)=>{cx.strokeStyle=FIBL[k%FIBL.length][1];line(s2)});cx.setLineDash([3,3]);cx.strokeStyle='#787b86';cx.strokeRect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));cx.setLineDash([]);break;
   case 'gannbox':{const x0=Math.min(a[0],b[0]),y0=Math.min(a[1],b[1]),w=Math.abs(b[0]-a[0]),h=Math.abs(b[1]-a[1]);cx.lineWidth=1;[0,.25,.382,.5,.618,.75,1].forEach((r,k)=>{cx.strokeStyle=FIBL[k][1];line([x0+w*r,y0,x0+w*r,y0+h]);line([x0,y0+h*r,x0+w,y0+h*r])});cx.fillStyle=col+'14';cx.fillRect(x0,y0,w,h);break}
   case 'xabcd':case 'abcd':case 'hs':case 'tripat':case 'ell':case 'drives':case 'cypher':case 'ellabc':case 'elltri':case 'ellwxy':case 'ellwxyxz':{const P=g.P,L=PATL[d.t];
     if(d.t==='xabcd'||d.t==='abcd'||d.t==='cypher'){cx.fillStyle=FB(d,'26');const tri=(i,j,k)=>{if(!P[k])return;cx.beginPath();cx.moveTo(...P[i]);cx.lineTo(...P[j]);cx.lineTo(...P[k]);cx.fill()};if(d.t==='xabcd'||d.t==='cypher'){tri(0,1,2);tri(2,3,4)}
       const pr=d.pts.map(p=>p.price);cx.setLineDash([3,3]);cx.lineWidth=1;for(let i=2;i<P.length;i++){line([...P[i-2],...P[i]]);const r=Math.abs(pr[i]-pr[i-1])/Math.abs(pr[i-1]-pr[i-2]||1);label(r.toFixed(3),(P[i-2][0]+P[i][0])/2,(P[i-2][1]+P[i][1])/2,'#363a45','#fff','center')}cx.setLineDash([]);cx.lineWidth=d.w||2}
     if(d.t==='hs'&&P[6]){cx.setLineDash([4,4]);line(extend(...P[2],...P[4],true));cx.setLineDash([])}
     cx.strokeStyle=col;g.seg.forEach(line);P.forEach((p,i)=>{if(!L[i])return;const up=(P[i-1]?P[i-1][1]>p[1]:true)&&(P[i+1]?P[i+1][1]>p[1]:true);label(L[i],p[0],p[1]+(up?-14:14),col,'#fff','center')});break}
   case 'avwap':cx.lineWidth=d.w||2;g.seg.forEach(line);if(g.V.length)label('VWAP '+fmt(main.coordinateToPrice(g.V.at(-1)[1])),g.V.at(-1)[0]+4,g.V.at(-1)[1],col);break;
   case 'aup':case 'adown':{const s2=d.t==='aup'?1:-1;cx.fillStyle=col;cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(a[0]+10,a[1]+12*s2);cx.lineTo(a[0]+4,a[1]+12*s2);cx.lineTo(a[0]+4,a[1]+24*s2);cx.lineTo(a[0]-4,a[1]+24*s2);cx.lineTo(a[0]-4,a[1]+12*s2);cx.lineTo(a[0]-10,a[1]+12*s2);cx.fill();break}
   case 'flag':cx.fillStyle=col;cx.fillRect(a[0],a[1]-24,2,24);cx.beginPath();cx.moveTo(a[0]+2,a[1]-24);cx.lineTo(a[0]+16,a[1]-24);cx.lineTo(a[0]+11,a[1]-18);cx.lineTo(a[0]+16,a[1]-12);cx.lineTo(a[0]+2,a[1]-12);cx.fill();if(d.text){cx.fillStyle=col;cx.font='12px '+FONT;cx.fillText(d.text,a[0]+20,a[1]-14)}break;
   case 'circle':{const r=Math.hypot(b[0]-a[0],b[1]-a[1]);cx.beginPath();cx.arc(a[0],a[1],r,0,7);cx.fillStyle=FB(d,'26');cx.fill();cx.stroke();break}
   case 'curve':g.seg.forEach(line);break;
   case 'emoji':cx.font='28px '+FONT;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(d.text||'🚀',a[0],a[1]);cx.textAlign='left';break;
   case 'vprof':{const V=g.VP;if(!V)break;cx.fillStyle='#2962ff0d';cx.fillRect(V.x0,V.yT,V.w,V.yB-V.yT);const bw=V.w*0.7;
     for(let j=0;j<V.N;j++){const y1=Y(V.lo+V.st*(j+1)),y2=Y(V.lo+V.st*j),h=Math.max(1,y2-y1-1),inva=V.va.has(j);const wu=bw*V.up[j]/V.mx,wd=bw*V.dn[j]/V.mx;
       cx.fillStyle=inva?'#089981b3':'#08998155';cx.fillRect(V.x0,y1,wu,h);cx.fillStyle=inva?'#f23645b3':'#f2364555';cx.fillRect(V.x0+wu,y1,wd,h)}
     const yp=Y(V.lo+V.st*(V.poc+.5));cx.strokeStyle='#ff5252';cx.lineWidth=2;line([V.x0,yp,V.x0+V.w,yp]);label('POC '+fmt(V.lo+V.st*(V.poc+.5)),V.x0+V.w+4,yp,'#ff5252');break}
   case 'note':{line(g.seg[0]);const bx=g.box[0];cx.fillStyle=col;cx.beginPath();cx.roundRect?cx.roundRect(bx.x,bx.y,bx.w,bx.h,4):cx.rect(bx.x,bx.y,bx.w,bx.h);cx.fill();cx.fillStyle=d.tc||'#fff';cx.font=FNT(d,13);cx.textBaseline='middle';cx.fillText(d.text||'',bx.x+8,bx.y+14);break}
   case 'ruler':case 'zoom':{if(d.t==='zoom'){cx.fillStyle='#2962ff22';cx.fillRect(Math.min(a[0],b[0]),0,Math.abs(b[0]-a[0]),5000);break}const p0=d.pts[0].price,p1=d.pts[1].price,c2=p1>=p0?'#2962ff':'#f23645';cx.fillStyle=c2+'33';cx.fillRect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));
     const bars=Math.round(t2i(d.pts[1].time)-t2i(d.pts[0].time));label(`${fmt(p1-p0)} (${pct(p0,p1)}) · ${bars} bare`,(a[0]+b[0])/2,Math.max(a[1],b[1])+16,c2,'#fff','center');break}
   case 'triangle':if(g.box[0]){cx.fillStyle=FB(d,'26');cx.beginPath();g.P.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.fill()}g.seg.forEach(line);break;
   case 'fibext':{g.seg.slice(0,2).forEach(s=>{cx.setLineDash([4,4]);cx.strokeStyle='#787b86';line(s)});cx.setLineDash([]);if(d.pts[2])[0,.618,1,1.618,2.618].forEach((r,k)=>{const pr=d.pts[2].price+(d.pts[1].price-d.pts[0].price)*r,y=Y(pr),cc=FIBL[k+2][1];cx.strokeStyle=cc;cx.lineWidth=1;line([g.P[2][0],y,W,y]);cx.fillStyle=cc;cx.font='12px '+FONT;cx.textBaseline='bottom';cx.fillText(`${r} (${fmt(pr)})`,g.P[2][0]+4,y-2)});break}
   case 'ipitch':g.seg.forEach((s2,k)=>{cx.strokeStyle=k===0?'#f23645':k>=3?'#787b86':col;if(k===4)cx.setLineDash([3,3]);line(s2);cx.setLineDash(DASH)});break;
   case 'pitchfan':cx.lineWidth=1;g.seg.forEach((s2,k)=>{cx.strokeStyle=k<g.F.length?FIBL[k%FIBL.length][1]:'#787b86';line(s2)});break;
   case 'fibtt':{cx.setLineDash([4,4]);cx.lineWidth=1;line(g.seg[0]);if(g.seg[1])line(g.seg[1]);cx.setLineDash([]);(g.F||[]).forEach((x,k)=>{cx.strokeStyle=FIBL[k%FIBL.length][1];line([x,0,x,5000]);cx.fillStyle=cx.strokeStyle;cx.font='11px '+FONT;cx.fillText(g.R[k],x+3,14)});break}
   case 'fibcirc':case 'fibarc':{const R=g.R,t0=Math.atan2(b[1]-a[1],b[0]-a[0]);cx.setLineDash([3,3]);cx.lineWidth=1;cx.strokeStyle='#787b86';line(g.seg[0]);cx.setLineDash([]);[.236,.382,.5,.618,.786,1,1.618,2.618].forEach((r,k)=>{if(d.t==='fibarc'&&r>1)return;cx.strokeStyle=FIBL[(k+1)%FIBL.length][1];cx.beginPath();if(d.t==='fibcirc')cx.arc(a[0],a[1],R*r,0,7);else cx.arc(a[0],a[1],R*r,t0-Math.PI/2,t0+Math.PI/2);cx.stroke();cx.fillStyle=cx.strokeStyle;cx.font='11px '+FONT;cx.fillText(r,a[0]+R*r*Math.cos(t0)+3,a[1]+R*r*Math.sin(t0)-3)});break}
   case 'fibspir':cx.lineWidth=d.w||1.5;g.seg.forEach(line);cx.setLineDash([3,3]);cx.strokeStyle='#787b86';cx.lineWidth=1;line([...a,...b]);cx.setLineDash([]);break;
   case 'fibwedge':{g.seg.forEach(line);const c=g.P[2];if(c){const R=Math.hypot(b[0]-a[0],b[1]-a[1]),t1=Math.atan2(b[1]-a[1],b[0]-a[0]),t2=Math.atan2(c[1]-a[1],c[0]-a[0]);cx.lineWidth=1;[.236,.382,.5,.618,.786,1].forEach((r,k)=>{cx.strokeStyle=FIBL[k+1][1];cx.beginPath();cx.arc(a[0],a[1],R*r,Math.min(t1,t2),Math.max(t1,t2));cx.stroke();cx.fillStyle=cx.strokeStyle;cx.font='11px '+FONT;cx.fillText(r,a[0]+R*r*Math.cos(t1)+3,a[1]+R*r*Math.sin(t1))})}break}
   case 'gannsq':case 'gannsqf':{const {x0,y0,w,h}=g.SQ;cx.fillStyle=col+'10';cx.fillRect(x0,y0,w,h);cx.lineWidth=1;cx.strokeStyle=col;cx.strokeRect(x0,y0,w,h);cx.strokeStyle='#787b8699';for(let k=1;k<8;k++){line([x0+w*k/8,y0,x0+w*k/8,y0+h]);line([x0,y0+h*k/8,x0+w,y0+h*k/8])}cx.strokeStyle='#ff9800';line([x0,y0+h,x0+w,y0]);line([x0,y0,x0+w,y0+h]);cx.strokeStyle='#089981';[[.5,1],[1,.5]].forEach(([fx,fy])=>{line([x0,y0+h,x0+w*fx,y0+h-h*fy]);line([x0,y0,x0+w*fx,y0+h*fy])});if(d.t==='gannsq'){cx.strokeStyle='#2962ff';cx.beginPath();cx.ellipse(x0+w/2,y0+h/2,w/2,h/2,0,0,7);cx.stroke()}break}
   case 'cyclic':cx.lineWidth=1;g.seg.forEach(line);g.F.forEach((x,k)=>{cx.fillStyle=col;cx.font='10px '+FONT;cx.fillText(k,x+2,12)});break;
   case 'tcycle':cx.setLineDash([3,3]);line(g.seg[0]);cx.setLineDash(DASH);g.seg.slice(1).forEach(line);break;
   case 'sine':case 'fibspir2':g.seg.forEach(line);break;
   case 'barpat':{cx.setLineDash([3,3]);cx.lineWidth=1;line(g.seg[0]);cx.setLineDash([]);const bw=Math.max(1,(chart.timeScale().options().barSpacing||6)*.6);cx.globalAlpha=.55;g.BP.forEach(q=>{cx.strokeStyle=q.up?CS.up:CS.dn;line([q.x,q.h,q.x,q.l]);cx.fillStyle=cx.strokeStyle;cx.fillRect(q.x-bw/2,Math.min(q.o,q.c),bw,Math.max(1,Math.abs(q.c-q.o)))});cx.globalAlpha=1;break}
   case 'ghost':{const bw=Math.max(1,(chart.timeScale().options().barSpacing||6)*.6);cx.globalAlpha=.5;g.GC.forEach(q=>{const up=q.c<q.o;cx.strokeStyle=up?CS.up:CS.dn;cx.lineWidth=1;line([q.x,q.h,q.x,q.l]);cx.fillStyle=cx.strokeStyle;cx.fillRect(q.x-bw/2,Math.min(q.o,q.c),bw,Math.max(1,Math.abs(q.c-q.o)))});cx.globalAlpha=1;if(selected){cx.setLineDash([3,3]);cx.lineWidth=1;cx.strokeStyle=col;g.seg.forEach(line);cx.setLineDash([])}break}
   case 'proj':{const c=g.P[2];line(g.seg[0]);if(!c)break;cx.setLineDash([4,4]);line(g.seg[1]);cx.setLineDash(DASH);const R=Math.hypot(c[0]-b[0],c[1]-b[1]),t1=Math.atan2(a[1]-b[1],a[0]-b[0]),t2=Math.atan2(c[1]-b[1],c[0]-b[0]);cx.lineWidth=1;cx.beginPath();cx.moveTo(...b);cx.arc(b[0],b[1],R,t1,t2,t2<t1&&t1-t2<Math.PI);cx.closePath();cx.fillStyle=col+'1f';cx.fill();cx.stroke();const p0=d.pts[0].price,p1=d.pts[1].price,p2=d.pts[2].price,r=Math.abs(p2-p1)/Math.abs(p1-p0||1),pc=(p2/p1-1)*100;label(`${r.toFixed(3)} · ${(pc>=0?'+':'')+pc.toFixed(2)}%`,c[0]+6,c[1],col,'#fff');break}
   case 'dcurve':g.seg.forEach(line);break;
   case 'arc':{g.seg.forEach(line);if(g.AP&&!d.nofill){cx.beginPath();cx.moveTo(...g.AP[0]);g.AP.forEach(p=>cx.lineTo(...p));cx.closePath();cx.fillStyle=FB(d,'1f');cx.fill()}break}
   case 'amark':{const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),L=Math.hypot(b[0]-a[0],b[1]-a[1]),w=5,hw=12,hl=Math.min(22,L*.5);const R=(x,y)=>[a[0]+x*Math.cos(ang)-y*Math.sin(ang),a[1]+x*Math.sin(ang)+y*Math.cos(ang)];const pts=[R(0,-w),R(L-hl,-w),R(L-hl,-hw),R(L,0),R(L-hl,hw),R(L-hl,w),R(0,w)];cx.beginPath();cx.moveTo(...pts[0]);pts.forEach(p=>cx.lineTo(...p));cx.closePath();cx.fillStyle=col;cx.fill();break}
   case 'pin':{cx.fillStyle=col;cx.beginPath();cx.moveTo(a[0],a[1]);cx.bezierCurveTo(a[0]-9,a[1]-12,a[0]-9,a[1]-26,a[0],a[1]-26);cx.bezierCurveTo(a[0]+9,a[1]-26,a[0]+9,a[1]-12,a[0],a[1]);cx.fill();cx.fillStyle='#fff';cx.beginPath();cx.arc(a[0],a[1]-17,3.5,0,7);cx.fill();if(d.text&&(selected||d.show!==false))label(d.text,a[0]+12,a[1]-17,'#1e222dee',d.tc||'#d1d4dc');break}
   case 'comment':{const bx=g.box[0];cx.fillStyle=FB(d,'ee').replace(/[0-9a-f]{2}$/,'ee');cx.beginPath();cx.roundRect?cx.roundRect(bx.x,bx.y,bx.w,bx.h,10):cx.rect(bx.x,bx.y,bx.w,bx.h);cx.fill();cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(a[0]+4,bx.y+bx.h-1);cx.lineTo(a[0]+16,bx.y+bx.h-1);cx.fill();cx.fillStyle=d.tc||'#fff';cx.font=FNT(d,13);cx.textBaseline='middle';cx.fillText(d.text||'',bx.x+8,bx.y+15);break}
   case 'sign':{cx.lineWidth=1.5;line(g.seg[0]);const bx=g.box[0];cx.fillStyle=col;cx.beginPath();cx.roundRect?cx.roundRect(bx.x,bx.y,bx.w,bx.h,11):cx.rect(bx.x,bx.y,bx.w,bx.h);cx.fill();cx.beginPath();cx.arc(a[0],a[1],3,0,7);cx.fill();cx.fillStyle=d.tc||'#fff';cx.font=FNT(d,12);cx.textAlign='center';cx.textBaseline='middle';cx.fillText(d.text||'',a[0],bx.y+11);cx.textAlign='left';break}
   case 'table':{const {R,nc,cw,rh}=g.TB;cx.font=FNT(d,12);cx.textBaseline='middle';R.forEach((r,i)=>{for(let j=0;j<nc;j++){const x=a[0]+j*cw,y=a[1]+i*rh;cx.fillStyle=i===0?col+'cc':'#1e222de6';cx.fillRect(x,y,cw,rh);cx.strokeStyle='#363a45';cx.lineWidth=1;cx.strokeRect(x,y,cw,rh);cx.fillStyle=d.tc||'#d1d4dc';cx.fillText(r[j]||'',x+7,y+rh/2)}});break}
   case 'pitchfork':g.seg.forEach((s,k)=>{cx.strokeStyle=k===0?'#f23645':k===3?'#787b86':col;line(s)});break;
   case 'hl':cx.strokeStyle=col+'55';cx.lineWidth=14;cx.lineCap='round';g.seg.forEach(line);cx.lineCap='butt';break;
   case 'pricelabel':{const t=fmt(d.pts[0].price);cx.font='12px '+FONT;const w=cx.measureText(t).width+18;cx.fillStyle=col;cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(a[0]+8,a[1]-11);cx.lineTo(a[0]+8+w,a[1]-11);cx.lineTo(a[0]+8+w,a[1]+11);cx.lineTo(a[0]+8,a[1]+11);cx.fill();cx.fillStyle='#fff';cx.textBaseline='middle';cx.fillText(t,a[0]+14,a[1]);break}
   case 'prange':case 'drange':{const p0=d.pts[0].price,p1=d.pts[1].price,x0=Math.min(a[0],b[0]),y0=Math.min(a[1],b[1]),w=Math.abs(b[0]-a[0]),h=Math.abs(b[1]-a[1]);cx.fillStyle='#2962ff26';cx.fillRect(x0,y0,w,h);cx.lineWidth=1;
     if(d.t==='prange'){line([x0,a[1],x0+w,a[1]]);line([x0,b[1],x0+w,b[1]]);line([(a[0]+b[0])/2,a[1],(a[0]+b[0])/2,b[1]]);label(`${fmt(p1-p0)} (${pct(p0,p1)})`,(a[0]+b[0])/2,y0-12,'#2962ff','#fff','center')}
     else{line([a[0],y0,a[0],y0+h]);line([b[0],y0,b[0],y0+h]);line([a[0],(a[1]+b[1])/2,b[0],(a[1]+b[1])/2]);const bars=Math.round(t2i(d.pts[1].time)-t2i(d.pts[0].time)),sec=Math.abs(d.pts[1].time-d.pts[0].time);label(`${bars} bare · ${sec>=86400?(sec/86400).toFixed(1)+'z':(sec/3600).toFixed(1)+'h'}`,(a[0]+b[0])/2,y0+h+14,'#2962ff','#fff','center')}break}
   case 'text':cx.font=FNT(d,16);cx.fillStyle=d.tc||col;cx.textBaseline='alphabetic';cx.fillText(d.text||'Text',a[0],a[1]);break;
   case 'hline':case 'hray':g.seg.forEach(line);label(fmt(d.pts[0].price),W-cx.measureText(fmt(d.pts[0].price)).width-14,a[1],col);break;
   case 'measure':{const p0=d.pts[0].price,p1=d.pts[1].price,up=p1>=p0,c2=up?'#2962ff':'#f23645';cx.fillStyle=c2+'33';cx.fillRect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));
     cx.strokeStyle=c2;cx.lineWidth=1;line([(a[0]+b[0])/2,a[1],(a[0]+b[0])/2,b[1]]);line([a[0],(a[1]+b[1])/2,b[0],(a[1]+b[1])/2]);
     const bars=Math.round(t2i(d.pts[1].time)-t2i(d.pts[0].time));label(`${fmt(p1-p0)} (${pct(p0,p1)}) · ${bars} bare`,(a[0]+b[0])/2,(up?Math.min(a[1],b[1])-14:Math.max(a[1],b[1])+14),c2,'#fff','center');break}
   case 'long':case 'short':{const e=d.pts[0].price,tg=d.pts[1].price,sp=d.pts[2]?d.pts[2].price:e-(tg-e),x0=a[0],w=Math.max(20,b[0]-a[0]),ye=a[1],yt=Y(tg),ys=Y(sp);
     cx.fillStyle='#08998140';cx.fillRect(x0,Math.min(ye,yt),w,Math.abs(yt-ye));cx.fillStyle='#f2364540';cx.fillRect(x0,Math.min(ye,ys),w,Math.abs(ys-ye));
     cx.strokeStyle='#787b86';cx.lineWidth=1;line([x0,ye,x0+w,ye]);const rr=Math.abs(tg-e)/Math.abs(e-sp||1);
     label(`Target: ${fmt(tg)} (${pct(e,tg)})`,x0+w/2,yt+(yt<ye?-12:12),'#089981','#fff','center');label(`Stop: ${fmt(sp)} (${pct(e,sp)})`,x0+w/2,ys+(ys>ye?12:-12),'#f23645','#fff','center');
     label(`${d.t==='long'?'Long':'Short'} · R:R ${rr.toFixed(2)}`,x0+w/2,ye,'#363a45','#fff','center');break}
   default:cx.setLineDash(DASH);g.seg.forEach(line);
  }
  if(d.label&&g.P.length>1){const [a2,b2]=g.P;label(d.label,(a2[0]+b2[0])/2,(a2[1]+b2[1])/2-12,'#00000000',d.tc||col,'center')}
  if(selected&&d.pl!==false){const W2=cv.width/devicePixelRatio,sw=chart.priceScale('right').width();cx.restore();cx.save();
    d.pts.forEach(p=>{const y=Y(p.price);if(y!=null)label(fmt(p.price),W2-sw+2,y,'#2962ff');const xx=X(p.time),H2=cv.height/devicePixelRatio-chart.timeScale().height();if(xx!=null){const dt=new Date(p.time*1000);label(dt.toLocaleDateString('ro-RO',{day:'2-digit',month:'short'})+' '+dt.toTimeString().slice(0,5),xx,H2+12,'#2962ff','#fff','center')}});
    const r2=$('#price').getBoundingClientRect();cx.beginPath();cx.rect(0,0,r2.width-sw,r2.height-chart.timeScale().height());cx.clip()}
  if(selected){(vhandles(d)||g.P).forEach(p=>{cx.beginPath();cx.arc(p[0],p[1],5,0,7);cx.fillStyle='#0f0f0f';cx.fill();cx.strokeStyle='#2962ff';cx.lineWidth=2;cx.setLineDash([]);cx.stroke()})}}
function drawLspLabels(){const lr=chart.timeScale().getVisibleLogicalRange();if(!lr)return;cx.font='bold 10px '+FONT;
  for(const sg of LSP.res.sigs){const i=Math.round(t2i(sg.time));if(i<lr.from-1||i>lr.to+1)continue;const c=data[i];if(!c)continue;const x=chart.timeScale().logicalToCoordinate(i);if(x==null)continue;
    const L=sg.text==='LONG',y=L?Y(c.low)+4:Y(c.high)-4,w=cx.measureText(sg.text).width+10,h=15,dir=L?1:-1,top=L?y+6:y-6-h;
    cx.fillStyle=L?'rgba(76,175,80,.8)':'rgba(255,82,82,.8)';cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+5,y+6*dir);cx.lineTo(x-5,y+6*dir);cx.fill();
    cx.beginPath();cx.roundRect?cx.roundRect(x-w/2,top,w,h,2):cx.rect(x-w/2,top,w,h);cx.fill();cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(sg.text,x,top+h/2+.5);cx.textAlign='left'}}
function _render(){const r=$('#price').getBoundingClientRect(),dpr=devicePixelRatio,W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);
  const sw=chart.priceScale('right').width();
  if(CS.cd&&data.length&&main){const L=data.at(-1),y=Y(L.close),rem=Math.max(0,L.time+barSec()-Date.now()/1000);if(y!=null&&rem<86400*40){const d=Math.floor(rem/86400),h=Math.floor(rem%86400/3600),m=Math.floor(rem%3600/60),s2=Math.floor(rem%60);
    const t=d?`${d}d ${h}h`:h?`${p2(h)}:${p2(m)}:${p2(s2)}`:`${p2(m)}:${p2(s2)}`;cx.font='12px '+FONT;cx.fillStyle=L.close>=L.open?CS.up:CS.dn;cx.beginPath();cx.roundRect?cx.roundRect(r.width-sw,y+8,sw,16,[0,0,2,2]):cx.rect(r.width-sw,y+8,sw,16);cx.fill();cx.fillStyle='#fff';cx.textBaseline='middle';cx.fillText(t,r.width-sw+8,y+16)}}
  if(CS.wm){cx.font='bold 64px '+FONT;cx.fillStyle='#ffffff0d';cx.textAlign='center';cx.fillText(state.sym+', '+state.tf,(r.width-sw)/2,r.height/2);cx.textAlign='left'}
  cx.save();cx.beginPath();cx.rect(0,0,r.width-sw,r.height-chart.timeScale().height());cx.clip();
  if(ind.list.some(x=>x.k==='lsp'&&(!x.hide||x.th))&&LSP.res&&data.length&&main)drawLspLabels(); // etichetele LONG/SHORT rămân și când indicatorii sunt ascunși cu două atingeri (ca în TradingView)
  if(hoverPt&&MG()&&tool!=='none'&&data.length){const hx=X(hoverPt.time),hy=Y(hoverPt.price);if(hx!=null&&hy!=null){cx.beginPath();cx.arc(hx,hy,4,0,7);cx.fillStyle='#2962ff';cx.fill();cx.strokeStyle='#fff';cx.lineWidth=1.5;cx.stroke();
    cx.setLineDash([2,3]);cx.strokeStyle='#2962ff99';cx.beginPath();cx.moveTo(0,hy);cx.lineTo(hx,hy);cx.stroke();cx.setLineDash([])}}
  if(!hideDraw&&data.length&&main){list().forEach(d=>{try{if(!d.hid&&(!d.vis||d.vis.includes(TFG(state.tf))))drawOne(d,d===sel)}catch(e){console.error('draw',d.t,e)}});if(tmpRuler)drawOne(tmpRuler,false);if(creating)drawOne(creating,true)}cx.restore()}
function render(){try{_render()}catch(e){console.error('render',e)}requestAnimationFrame(render)}
requestAnimationFrame(render);
document.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-tool="magnet"]');if(!b)return;e.preventDefault();e.stopPropagation();const r=b.getBoundingClientRect();
  const pick=m=>{magMode=m;magnet=m;store.set('mc_magm',m);store.set('mc_mag',m);markTools()};
  setTimeout(()=>ctxMenu({clientX:r.right+4,clientY:r.top},[{l:(magMode===1?'✓ ':'   ')+'Magnet slab',k:'',f:()=>pick(1)},{l:(magMode===2?'✓ ':'   ')+'Magnet puternic',k:'',f:()=>pick(2)},'-',{l:magnet?'Oprește magnetul':'Pornește magnetul',k:'',f:()=>setTool('magnet')}]),0)},true);
const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
function setTool(t){if(gTFwd(t))return;if(t==='magnet'){magnet=magnet?0:magMode;store.set('mc_mag',magnet);return markTools()}if(t==='stay'){stay=!stay;return markTools()}if(t==='eye'){hideDraw=!hideDraw;return markTools()}if(t==='lock'){locked=!locked;sel=null;showProps();return markTools()}
  if(t==='trash'){if(list().length&&confirm('Ștergi toate desenele pentru '+state.sym+'?')){drawings[state.sym]=[];saveD();sel=null;showProps()}return}
  tool=t;creating=null;sel=null;showProps();markTools();cv.style.pointerEvents=t==='none'?'none':'auto';cv.style.cursor=t==='none'?'':'crosshair'}
function markTools(){if(EMBED&&gInit)gPost({t:'tools'});if(!EMBED&&gInit&&GACT&&!gTMark)return gridTools();const mg=document.querySelector('#tools .mg');if(mg)mg.textContent=magMode===2?'P':'S',mg.style.opacity=magnet?1:.45;document.querySelectorAll('#tools button').forEach(b=>{const pr=(b.dataset.tool==='magnet'&&!!magnet)||(b.dataset.tool==='stay'&&stay)||(b.dataset.tool==='eye'&&hideDraw)||(b.dataset.tool==='lock'&&locked);b.classList.toggle('on',b.dataset.tool===tool||pr);b.classList.toggle('pr',pr)})}
buildTools();
// hover: activează canvas-ul doar peste un desen
$('#price').addEventListener('mousedown',e=>{if(e.target===cv||e.button!==0)return;if(tool==='none'&&!e.shiftKey&&!locked&&!hideDraw&&hit(...pos(e))){e.stopPropagation();e.preventDefault();cv.style.pointerEvents='auto';cv.dispatchEvent(new MouseEvent('mousedown',e));return}
  if(e.shiftKey&&tool==='none'){setTool('ruler');const ev=new MouseEvent('mousedown',e);cv.dispatchEvent(ev)}},true);
$('#price').addEventListener('mousemove',e=>{if(tool!=='none'||drag||locked||hideDraw){if(tool==='none'&&!drag)cv.style.pointerEvents='none';return}const [x,y]=pos(e),h=hit(x,y);cv.style.pointerEvents=h?'auto':'none';cv.style.cursor=h?(typeof h.h==='string'?({v4:'ns-resize',v5:'ns-resize',v6:'ew-resize',v7:'ew-resize'}[h.h]||'nwse-resize'):h.h>=0?'pointer':'move'):''});
cv.addEventListener('mousedown',e=>{const [x,y]=pos(e);e.preventDefault();
  if(tool==='none'){let h=hit(x,y);if(h&&(e.ctrlKey||e.metaKey)){const c=JSON.parse(JSON.stringify(h.d));delete c.lk;list().push(c);h={d:c,h:-1}}sel=h?h.d:null;showProps();if(h&&!h.d.lk)drag={d:h.d,h:h.h,start:toPt(x,y,false),orig:JSON.parse(JSON.stringify(h.d.pts)),sx:x,sy:y,grp:h.d.g&&h.h<0?list().filter(o=>o!==h.d&&o.g===h.d.g&&!o.lk).map(o=>({o,orig:JSON.parse(JSON.stringify(o.pts))})):[]};return}
  const p=toPt(x,y);if(!p)return;
  if(tool==='brush'||tool==='hl'){creating={t:tool,pts:[p],color:tool==='hl'?'#ffeb3b':'#ff9800',w:2};return}
  if(tool==='text'){const t=prompt('Text:');if(t){list().push({t:'text',pts:[p],text:t,color:'#d1d4dc'});saveD()}return setTool('none')}
  if(!creating){creating={t:tool,pts:[p],color:/^(fib|gann)/.test(tool)?'#787b86':tool==='avwap'?'#ff9800':tool==='aup'?'#089981':tool==='adown'||tool==='flag'?'#f23645':'#2962ff',w:2};if(NPTS[tool]===1)return finish();creating.pts.push({...p});creating.dx=x;creating.dy=y;return}
  creating.pts[creating.pts.length-1]=constrain(p,creating.pts[creating.pts.length-2],e);
  if(creating.pts.length>=NPTS[tool])finish();else creating.pts.push({...p})});
function finish(){const d=creating;creating=null;if((d.t==='long'||d.t==='short')&&d.pts.length===2){const e=d.pts[0].price,t=d.pts[1].price;d.pts.push({time:d.pts[1].time,price:e-(t-e)})}
  if(d.t==='ruler'){tmpRuler=d;setTool('none');return}
  if(d.t==='zoom'){const i0=t2i(d.pts[0].time),i1=t2i(d.pts[1].time);if(Math.abs(i1-i0)>2)chart.timeScale().setVisibleLogicalRange({from:Math.min(i0,i1),to:Math.max(i0,i1)});return setTool('none')}
  if(d.t==='emoji'){const E=$('#emo');E.innerHTML=['🚀','🔥','💰','📈','📉','✅','❌','⚠️','🎯','⭐','💎','🐂','🐻','👀','👍','👎','😀','😱','🤑','💥','⛔','🟢','🔴','🔵','❤️','⚡','🏁','📌','🔔','🧠','⬆️','⬇️','➡️','⬅️','🔺','🔻','🟡','🟠','🟣','⚪','⚫','💵','💸','🏦','📊','🕒','🧭','🎁','🚨','👑','🐸','🐳','🦅','🏆','💡','🧨','📣','🔒','🌕','🌑','☕','🛑'].map(x=>`<span>${x}</span>`).join('');
    window.emoAt=Date.now();E.style.display='flex';E.style.left=(lastMouse[0]+10)+'px';E.style.top=Math.min(lastMouse[1],innerHeight-260)+'px';
    E.querySelectorAll('span').forEach(sp=>sp.onclick=ev=>{ev.stopPropagation();d.text=sp.textContent;E.style.display='none';list().push(d);saveD();sel=d;showProps()});setTool('none');return}
  if(['note','flag','atext','pnote','pin','comment','sign','table'].includes(d.t)){const t=prompt(d.t==='table'?'Tabel (coloane cu | , rânduri cu ;):':'Text:',d.t==='flag'?'':d.t==='pnote'?'Țintă':d.t==='atext'?'Text':d.t==='table'?'Nivel|Preț;Intrare|0;Stop|0;Țintă|0':d.t==='sign'?'Semnal':d.t==='pin'?'Notă':d.t==='comment'?'Comentariu':'Notă');if(t==null)return setTool('none');d.text=t}
  list().push(d);saveD();if(stay){const t=tool;creating=null;sel=null;showProps();return}sel=d;setTool('none');sel=d;showProps()}
const LINET=new Set(['trend','ray','ext','info','angle','arrow']);
function constrain(p,a,e){if(!e.shiftKey||!a||!LINET.has(creating?.t||drag?.d?.t))return p;const ax=X(a.time),ay=Y(a.price),bx=X(p.time),by=Y(p.price);const ang=Math.round(Math.atan2(by-ay,bx-ax)/(Math.PI/4))*(Math.PI/4),len=Math.hypot(bx-ax,by-ay);
  const q=toPt(ax+len*Math.cos(ang),ay+len*Math.sin(ang),false);return q||p}
window.addEventListener('mousemove',e=>{const [x,y]=pos(e);hoverPt=(tool!=='none'&&MG()&&x>=0&&y>=0&&x<cv.clientWidth&&y<cv.clientHeight)?toPt(x,y):null;
  if(creating){const p=toPt(x,y);if(!p)return;if(creating.t==='brush'||creating.t==='hl'){if(e.buttons)creating.pts.push(p)}else{creating.pts[creating.pts.length-1]=constrain(p,creating.pts[creating.pts.length-2],e);if(e.buttons&&creating.pts.length===2&&Math.hypot(x-creating.dx,y-creating.dy)>6)creating.dragged=true}return}
  if(drag){const d=drag.d;if(typeof drag.h==='string'){const [ti,pi]=VH[+drag.h.slice(1)],p=toPt(x,y);if(p){if(ti!=null)d.pts[ti].time=p.time;if(pi!=null)d.pts[pi].price=p.price}}
    else if(drag.h>=0){const p=toPt(x,y);if(p){if(d.t==='hline'||d.t==='hray')p.time=d.pts[0].time;d.pts[drag.h]=p}}
    else{const di=(chart.timeScale().coordinateToLogical(x)-chart.timeScale().coordinateToLogical(drag.sx)),dp=main.coordinateToPrice(y)-main.coordinateToPrice(drag.sy);
      const mvp=a=>a.map(o=>({time:i2t(t2i(o.time)+Math.round(di)),price:o.price+dp}));d.pts=mvp(drag.orig);(drag.grp||[]).forEach(g=>g.o.pts=mvp(g.orig))}}}); // un grup se mută împreună
window.addEventListener('mouseup',()=>{if(creating&&creating.dragged&&NPTS[creating.t]===2&&creating.pts.length===2){creating.dragged=false;finish();return}
  if(creating&&creating.dragged&&creating.pts.length>=2&&NPTS[creating.t]>2){creating.dragged=false;creating.pts.push({...creating.pts.at(-1)})}if(creating?.t==='brush'||creating?.t==='hl'){if(creating.pts.length>1){list().push(creating);saveD()}creating=null;setTool('none')}if(drag){drag=null;saveD()}});
window.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=='color')return;
  const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(mod&&k==='z'&&!e.shiftKey){e.preventDefault();return undoRedo(true)}if(mod&&(k==='y'||(k==='z'&&e.shiftKey))){e.preventDefault();return undoRedo(false)}
  if(mod&&k==='c'&&sel){clip=JSON.parse(JSON.stringify(sel));return}
  if(mod&&k==='v'&&clip){const c=JSON.parse(JSON.stringify(clip));const sh=Math.max(3,Math.round((chart.timeScale().getVisibleLogicalRange()?.to-chart.timeScale().getVisibleLogicalRange()?.from)/30||3));c.pts.forEach(p=>p.time=i2t(t2i(p.time)+sh));delete c.lk;list().push(c);sel=c;saveD();showProps();return}
  if(sel&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&!sel.lk){e.preventDefault();const st=e.shiftKey?10:1,pr=(main.coordinateToPrice(0)-main.coordinateToPrice(1))*st;
    sel.pts.forEach(p=>{if(e.key==='ArrowLeft')p.time=i2t(t2i(p.time)-st);if(e.key==='ArrowRight')p.time=i2t(t2i(p.time)+st);if(e.key==='ArrowUp')p.price+=pr;if(e.key==='ArrowDown')p.price-=pr});saveD();return}
  if(e.key==='Enter'&&['path','poly','ghost'].includes(creating?.t)){creating.pts.pop();if(creating.pts.length>1)finish();else{creating=null;setTool('none')}}
  if(e.key==='Escape'){if(['path','poly','ghost'].includes(creating?.t)&&creating.pts.length>2){creating.pts.pop();finish()}else{creating=null;setTool('none')}}
  if((e.key==='Delete'||e.key==='Backspace')&&sel&&!sel.lk){drawings[state.sym]=list().filter(d=>d!==sel);sel=null;saveD();showProps()}});
cv.addEventListener('dblclick',e=>{if(!creating&&tool==='none'){const h0=hit(...pos(e));if(h0&&!['text'].includes(h0.d.t)){sel=h0.d;showProps();return openDset(h0.d)}}if(['path','poly','ghost'].includes(creating?.t)){creating.pts.splice(-2);if(creating.pts.length>1)finish();else{creating=null;setTool('none')}return}const h=hit(...pos(e));if(h&&h.d.t==='text'){const t=prompt('Text:',h.d.text);if(t!=null){h.d.text=t;saveD()}}});
// iconițe pe fiecare rând, ca în TradingView (după cuvintele din text; altfel un spațiu gol de aceeași lățime, ca textele să fie aliniate)
const CTXI=[[/^Reseteaz/,'<path d="M8 14a6 6 0 1 0 2-4.5M8 6v4h4"/>'],[/^Copiaz/,'<rect x="10" y="10" width="10" height="10" rx="2"/><path d="M7 17V9a2 2 0 0 1 2-2h8"/>'],[/[Aa]lert/,'<circle cx="14" cy="15" r="6"/><path d="M14 12v3l2 2M8 8l3-2M20 8l-3-2"/>'],[/^Linie orizontal/,'<path d="M5 14h18"/><circle cx="14" cy="14" r="1.5"/>'],[/^Compar/,'<path d="M14 8v12M8 14h12"/>'],[/^Adaugă indicator|^Indicatori/,'<path d="M6 18c3-7 5-7 8-2s5 5 8-4"/>'],[/^Șabloane/,'<rect x="7" y="7" width="6" height="6"/><rect x="15" y="7" width="6" height="6"/><rect x="7" y="15" width="6" height="6"/><rect x="15" y="15" width="6" height="6"/>'],[/^Ascunde|^Arată/,'<path d="M5 14s3-5 9-5 9 5 9 5-3 5-9 5-9-5-9-5Z"/><circle cx="14" cy="14" r="2"/>'],[/^(Elimin|Șterge)/,'<path d="M7 9h14M11 9V7h6v2M9 9l1 12h8l1-12"/>'],[/^Captur/,'<rect x="6" y="9" width="16" height="11" rx="2"/><circle cx="14" cy="14.5" r="3"/><path d="M11 9l1-2h4l1 2"/>'],[/^Setări/,'<circle cx="14" cy="14" r="3"/><path d="M14 6v2M14 20v2M6 14h2M20 14h2M8.3 8.3l1.4 1.4M18.3 18.3l1.4 1.4M8.3 19.7l1.4-1.4M18.3 9.7l1.4-1.4"/>'],[/^Blocheaz|^Deblocheaz/,'<rect x="8" y="13" width="12" height="8" rx="1"/><path d="M10 13v-3a4 4 0 0 1 8 0v3"/>'],[/^Cloneaz|^Duplic/,'<rect x="10" y="10" width="10" height="10" rx="2"/><path d="M7 17V9a2 2 0 0 1 2-2h8"/>'],[/^(Opre|Porne)/,'<circle cx="14" cy="14" r="7"/><path d="M12 11v6M16 11v6"/>']];
const ctxIco=l=>{const t=String(l).replace(/<[^>]+>/g,'').replace(/^[✓\u2003 ]+/,'');const f=CTXI.find(([r])=>r.test(t));return `<i class="cxi">${f?`<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${f[1]}</svg>`:''}</i>`};
const ctxMenu=(e,items)=>{const m=$('#ctx');m.innerHTML=items.map(x=>x==='-'?'<hr>':`<div data-i="${items.indexOf(x)}" ${x.red?'class="red"':''}><span>${/class="cti"/.test(x.l)?'':ctxIco(x.l)}${x.l}</span>${x.star?`<b class="star${x.star.on()?' on':''}" title="Favorit: apare în bara de sus">${x.star.on()?'★':'☆'}</b>`:`<kbd>${x.k||''}</kbd>`}</div>`).join('');m.style.display='block';
  m.style.left=Math.min(e.clientX,innerWidth-m.offsetWidth-6)+'px';m.style.top=Math.min(e.clientY,innerHeight-m.offsetHeight-6)+'px';m.querySelectorAll('[data-i]').forEach(d=>d.onclick=ev=>{const x=items[+d.dataset.i];if(x.star&&ev.target.closest('.star')){ev.stopPropagation();x.star.f();const st=d.querySelector('.star'),on=x.star.on();st.classList.toggle('on',on);st.textContent=on?'★':'☆';return}m.style.display='none';x.f()})};
cv.addEventListener('contextmenu',e=>{e.preventDefault();const h=hit(...pos(e));if(!h)return;e.stopPropagation();sel=h.d;showProps();
  ctxMenu(e,[{l:'Setări…',f:()=>openDset(sel)},...(DRAWAL.includes(sel.t)?[{l:'Adaugă alertă pe desen…',k:'Alt+A',f:()=>{const id=did(sel);saveD();alDialog(null,null,{src:'draw',did:id,dt:sel.t,...(sel.t==='rect'?{c:'enter'}:{})})}}]:[]),'-',{l:'Clonează',k:'Ctrl+Drag',f:()=>$('#dclone').click()},{l:'Copiază',k:'Ctrl+C',f:()=>clip=JSON.parse(JSON.stringify(sel))},'-',
   {l:'Adu în față',f:()=>{drawings[state.sym]=list().filter(x=>x!==sel).concat(sel);saveD()}},{l:'Trimite în spate',f:()=>{drawings[state.sym]=[sel].concat(list().filter(x=>x!==sel));saveD()}},'-',
   {l:sel.lk?'Deblochează':'Blochează',f:()=>{sel.lk=!sel.lk;saveD();showProps()}},{l:'Ascunde',f:()=>{sel.hid=true;sel=null;saveD();showProps()}},{l:'Elimină',k:'Del',red:1,f:()=>$('#ddel').click()},'-',{l:'Elimină toate desenele',red:1,f:()=>setTool('trash')}])});
cv.addEventListener('wheel',e=>{cv.style.pointerEvents='none'},{passive:true});
function showProps(){$('#dprops').style.display=sel?'flex':'none';if(sel){$('#dcolor').value=(sel.color||'#2962ff').slice(0,7);$('#dwidth').value=sel.w||2;$('#dstyle').value=sel.ls||0;$('#dlock').style.opacity=sel.lk?1:.4}}
$('#dstyle').onchange=e=>{if(sel){sel.ls=+e.target.value;saveD()}};
$('#dlock').onclick=()=>{if(sel){sel.lk=!sel.lk;saveD();showProps()}};
$('#dset').onclick=()=>{if(sel)openDset(sel)};
function openDset(d){const ln=LINET.has(d.t)||['ray','ext','trend','arrow'].includes(d.t);const FILLT=['rect','ellipse','channel','regr','flat','disjoint','xabcd','abcd','circle','triangle','pitchfork','long','short'].includes(d.t);const TXT=['text','note','flag','emoji','callout','atext','pnote','pin','comment','sign','table'].includes(d.t);
  const m=$('#dsmodal');m.querySelector('.hd').firstChild.textContent=(typeof DN!=='undefined'&&dname(d.t))+' ';const tz=t=>{const x=tzD(t);return `${x.getFullYear()}-${p2(x.getMonth()+1)}-${p2(x.getDate())}T${p2(x.getHours())}:${p2(x.getMinutes())}`};
  const row=(l,h)=>`<div class="ind"><label>${l}</label>${h}</div>`,chk=(id,on,l)=>`<div class="ind"><input type="checkbox" id="${id}" ${on?'checked':''}><label for="${id}">${l}</label></div>`;
  const tabs={Stil:row('Linie',`<input type="color" id="ds_c" value="${(d.color||'#2962ff').slice(0,7)}"><select id="ds_w">${[1,2,3,4].map(w=>`<option ${(d.w||2)==w?'selected':''}>${w}</option>`).join('')}</select><select id="ds_ls"><option value="0">───</option><option value="1" ${d.ls===1?'selected':''}>- - -</option><option value="2" ${d.ls===2?'selected':''}>·····</option></select>`)+
     (FILLT?chk('ds_fill',!d.nofill,'Fundal')+row('Culoare fundal',`<input type="color" id="ds_bg" value="${(d.bg||d.color||'#2962ff').slice(0,7)}"><input type="range" id="ds_op" min="0" max="100" value="${d.op??15}" style="width:110px"><span id="ds_opv">${d.op??15}%</span>`):'')+
     (ln?chk('ds_xl',d.xl,'Extinde la stânga')+chk('ds_xr',d.xr,'Extinde la dreapta'):'')+chk('ds_pl',d.pl!==false,'Etichete de preț pe axă')+chk('ds_lk',d.lk,'Blocat'),
   Text:row('Text',`<textarea id="ds_text" rows="3" style="flex:2;background:#2a2e39;color:#d1d4dc;border:0;padding:6px;font:inherit">${esc(d.text||d.label||'')}</textarea>`)+row('Stil text',`<input type="color" id="ds_tc" value="${(d.tc||(d.t==='note'?'#ffffff':d.color||'#2962ff')).slice(0,7)}"><select id="ds_fs">${[10,11,12,13,14,16,20,24,28,32,40].map(z=>`<option ${(d.fs||(d.t==='note'?13:d.t==='text'?16:12))==z?'selected':''}>${z}</option>`).join('')}</select><button id="ds_b" class="${d.b?'on':''}" style="font-weight:700">B</button><button id="ds_it" class="${d.it?'on':''}" style="font-style:italic">I</button>`),
   Coordonate:d.pts.map((p,i)=>row(`#${i+1}`,`<input type="number" step="any" data-pi="${i}" value="${+p.price.toPrecision(10)}" title="Preț" style="background:#2a2e39;padding:4px;width:110px;border:0;color:#d1d4dc"><input type="datetime-local" data-ti="${i}" value="${p.time?tz(p.time):''}" title="Timp" style="background:#2a2e39;border:0;color:#d1d4dc;padding:3px">`)).join(''),
   Vizibilitate:'<div style="padding:6px 10px;color:var(--mut);font-size:12px">Arată desenul pe intervalele:</div>'+[['m','Minute (1m–30m)'],['h','Ore (1h–12h)'],['d','Zile (D, 3D)'],['w','Săptămâni (W)'],['M','Luni (M)']].map(([k,l])=>chk('ds_v'+k,!d.vis||d.vis.includes(k),l)).join('')};
  m.querySelector('.bd').innerHTML=`<div class="dtabs">${Object.keys(tabs).map((t,i)=>`<span data-tab="${t}" class="${i?'':'on'}">${t}</span>`).join('')}</div>`+Object.entries(tabs).map(([t,h],i)=>`<div class="dtab" data-tb="${t}" style="${i?'display:none':''}">${h}</div>`).join('')+
   `<div style="display:flex;justify-content:space-between;padding:10px"><button id="ds_cancel">Anulează</button><button id="ds_ok" style="background:#2962ff;color:#fff;padding:7px 18px">OK</button></div>`;
  m.style.display='flex';m.querySelectorAll('[data-tab]').forEach(t=>t.onclick=()=>{m.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x===t));m.querySelectorAll('[data-tb]').forEach(x=>x.style.display=x.dataset.tb===t.dataset.tab?'':'none')});
  ['ds_b','ds_it'].forEach(id=>$('#'+id).onclick=()=>$('#'+id).classList.toggle('on'));if($('#ds_op'))$('#ds_op').oninput=e=>$('#ds_opv').textContent=e.target.value+'%';
  const bak=JSON.stringify(d);
  const apply=()=>{const v=id=>$('#'+id);d.color=v('ds_c').value;d.w=+v('ds_w').value;d.ls=+v('ds_ls').value;if(v('ds_fill')){d.nofill=!v('ds_fill').checked;d.bg=v('ds_bg').value;d.op=+v('ds_op').value}
    if(v('ds_xl')){d.xl=v('ds_xl').checked;d.xr=v('ds_xr').checked}d.pl=v('ds_pl').checked;d.lk=v('ds_lk').checked;
    const t=v('ds_text').value;if(TXT)d.text=t;else d.label=t;d.tc=v('ds_tc').value;d.fs=+v('ds_fs').value;d.b=v('ds_b').classList.contains('on');d.it=v('ds_it').classList.contains('on');
    m.querySelectorAll('[data-pi]').forEach(inp=>d.pts[+inp.dataset.pi].price=+inp.value);
    m.querySelectorAll('[data-ti]').forEach(inp=>{if(!inp.value)return;let ms=Date.parse(inp.value+(CS.tz==='utc'?':00Z':''));if(!isNaN(ms)){const t0=ms/1000,bs=barSec();d.pts[+inp.dataset.ti].time=Math.floor(t0/bs)*bs}});
    const vs=['m','h','d','w','M'].filter(k=>v('ds_v'+k).checked);d.vis=vs.length===5?undefined:vs;};
  m.querySelectorAll('input,select,textarea').forEach(x=>x.addEventListener('input',()=>{apply();}));
  $('#ds_cancel').onclick=()=>{Object.keys(d).forEach(k=>delete d[k]);Object.assign(d,JSON.parse(bak));m.style.display='none'};
  $('#ds_ok').onclick=()=>{apply();saveD();showProps();m.style.display='none'}}
$('#dcolor').oninput=e=>{if(sel){sel.color=e.target.value;saveD()}};
$('#dwidth').onchange=e=>{if(sel){sel.w=+e.target.value;saveD()}};
$('#ddel').onclick=()=>{if(sel){drawings[state.sym]=list().filter(d=>d!==sel);sel=null;saveD();showProps()}};
$('#dclone').onclick=()=>{if(sel){const c=JSON.parse(JSON.stringify(sel));c.pts.forEach(p=>p.price*=1.01);list().push(c);sel=c;saveD()}};
chart.subscribeClick(e=>{tmpRuler=null;if(tool==='none'&&sel){sel=null;showProps()}});
