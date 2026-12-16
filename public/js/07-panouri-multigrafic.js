// ---- auto-recuperare: dacă scara de preț dispare (lățime 0) sau graficul rămâne fără date, readucem vizualizarea
const SAFE_TF=['1m','3m','5m','15m','30m','1h','2h','4h','6h','12h','1d','3d','1w','1M'];
(function sanitizeState(){let ch=0;if(!SAFE_TF.includes(state.tf)){state.tf='1h';ch=1}if(![0,1,2].includes(state.pm)){state.pm=0;ch=1}if(typeof state.auto!=='boolean'){state.auto=true;ch=1}if(typeof state.sym!=='string'||!state.sym){state.sym='BTCUSDT';ch=1}if(ch)store.set('mc_state',state)})();
// ---- zoom/scroll ca în TradingView: Alt+R reset, săgeți ←/→ derulare, ↑/↓ zoom, butonul auto urmează scara reală
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]'))return;if(document.querySelector('#smodal')?.style.display==='flex'||document.querySelector('#smodal')?.style.display==='block')return;
  if(sel||RP.on&&e.shiftKey||e.altKey||e.metaKey)return;const ts=chart.timeScale(),lr=ts.getVisibleLogicalRange();if(!lr)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const st=(e.shiftKey?10:1)*(e.key==='ArrowLeft'?-1:1);ts.setVisibleLogicalRange({from:lr.from+st,to:lr.to+st})}
  if(e.ctrlKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();const w=lr.to-lr.from,nw=Math.max(10,Math.min(5000,w*(e.key==='ArrowUp'?.8:1.25)));ts.setVisibleLogicalRange({from:lr.to-nw,to:lr.to})}});
setInterval(()=>{try{const a=chart.priceScale('right').options().autoScale&&!PAN.on;if(a!==state.auto){state.auto=a;document.querySelectorAll('#axb [data-m]').forEach(b=>{if(b.dataset.m==='auto')b.classList.toggle('on',a)})}}catch(e){warn('Sincronizare autoscale',e)}},400);
(function(){let D=null;const el=$('#price');
  el.addEventListener('mousedown',e=>{if(e.button!==0||tool!=='none'||!main||!data.length||state.pm!==0||e.target.closest('#rpbar,#legend,#ovleg,#dprops,button'))return;const r=el.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,w=tsW(),h=chart.paneSize?chart.paneSize().height:el.clientHeight-30;if(x>w||y>h)return;
    const top=main.coordinateToPrice(0),bot=main.coordinateToPrice(h);if(top==null||bot==null)return;const sm=chart.priceScale('right').options().scaleMargins||{top:.2,bottom:.1},V=top-bot;D={y0:e.clientY,h,min:bot+V*sm.bottom,max:top-V*sm.top,V,moved:false}},true);
  addEventListener('mousemove',e=>{if(!D||!(e.buttons&1))return;const dy=e.clientY-D.y0;if(!D.moved&&Math.abs(dy)<3)return;D.moved=true;const sh=dy*D.V/D.h;PAN.on=true;PAN.min=D.min+sh;PAN.max=D.max+sh;panRefresh()});
  addEventListener('mouseup',()=>{D=null});
  el.addEventListener('dblclick',e=>{const r=el.getBoundingClientRect();if(e.clientX-r.left>tsW()){panOff();state.auto=true;applyAxis()}})})();
let HEAL=0;setInterval(()=>{try{if(!data.length||!main||RP.on)return;const w=chart.priceScale('right').width();if(w>=5)return;
  HEAL++;console.warn('auto-recuperare grafic',HEAL);state.pm=0;state.auto=true;store.set('mc_state',state);
  chart.priceScale('right').applyOptions({mode:0,autoScale:true});applyAxis();chart.timeScale().resetTimeScale();chart.timeScale().scrollToRealTime();buildMain();renderAll()}catch(e){console.error('heal',e)}},2500);
// ---------- fereastră de date
// ca în TradingView: dată și oră sus, secțiuni cu iconiță și separator de 4px, valorile colorate după lumânare
const DWZ=['Du','Lu','Ma','Mi','Jo','Vi','Sâ'],DWI={c:'<svg width="28" height="28" viewBox="0 0 28 28" fill="currentColor"><path d="M9 6h1v3h1.5v10H10v3H9v-3H7.5V9H9V6Zm-.5 4v8h2v-8h-2ZM18 7h1v4h1.5v8H19v3h-1v-3h-1.5v-8H18V7Zm-.5 5v6h2v-6h-2Z"/></svg>',i:'<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor"><path d="M5 17c3-6 5-6 8-1s5 5 10-3"/></svg>'};
// numele liniilor ca în TradingView; pentru o singură linie se folosește numele scurt al indicatorului
const DWLN={rsi:['RSI','RSI-based MA'],stochrsi:['K','D'],stoch:['%K','%D'],macd:['Histogram','MACD','Signal'],bb:['Basis','Upper','Lower'],kc:['Basis','Upper','Lower'],env:['Basis','Upper','Lower'],donch:['Basis','Upper','Lower'],mac:['Upper','Lower'],macross:['MA 1','MA 2'],adx:['+DI','−DI','ADX'],pivots:['P','R1','R2','S1','S2'],fract:['Up','Down'],rvol:['RVI','MA'],rci:['RCI'],gmma:[],aroon:['Aroon Up','Aroon Down'],vortex:['VI +','VI −'],kst:['KST','Signal'],tsi:['TSI','Signal'],trix:['TRIX','Signal'],rvgi:['RVGI','Signal'],smie:['SMI','Signal','Oscillator'],kvo:['Klinger','Signal'],fisher:['Fisher','Trigger'],ichi:['Conversion Line','Base Line','Lagging Span','Leading Span A','Leading Span B'],alli:['Jaw','Teeth','Lips'],cks:['Stop Long','Stop Short'],st:['Up Trend','Down Trend'],ppo:['PPO','Signal','Histogram'],bbpow:['Bull Bear Power'],vol:['Volume'],mfi:['MF'],obv:['OBV'],atr:['ATR'],cci:['CCI'],willr:['%R'],mom:['Mom'],roc:['ROC'],cmo:['ChandeMO'],uo:['UO'],ao:['AO'],dpo:['DPO'],cmf:['MF'],chop:['CHOP'],sd:['StdDev'],hv:['HV'],bbp:['%B'],bbw:['BBW'],efi:['EFI'],eom:['EOM'],pvt:['PVT'],ad:['Accumulation/Distribution'],netv:['Net Volume'],volosc:['Volume Osc'],chosc:['Chaikin Osc'],mass:['Mass'],rvol:['RVI'],bop:['BOP'],crsi:['CRSI'],rci:['RCI'],cop:['Coppock'],tsix:['Trend Strength Index'],vwap:['VWAP'],psar:['ParabolicSAR'],zz:['ZigZag']};
const dwLn=(it,j,n)=>{if(it.k==='ribbon'||it.k==='gmma')return 'EMA '+((it.k==='gmma'?[3,5,8,10,12,15,30,35,40,45,50,60]:it.p)[j]??(j+1));const a=DWLN[it.k];if(a&&a[j])return a[j];if(n===1)return String(iname(it)).split(' ')[0];return 'Linia '+(j+1)};
window.dwin=i=>{if(rpan!=='dw')return;const d=data[i];if(!d)return;const t=tzD(d.time),r=(k,v,c)=>`<div class="dwr"><span>${k}</span><span${c?` style="color:${c}"`:''}>${v}</span></div>`,hd=(ic,n)=>`<div class="dwh">${DWI[ic]}<span>${n}</span></div>`;
  const pc=prec(d.close),cl=d.close>=d.open?CS.up:CS.dn,pv=data[i-1],ch=pv?d.close-pv.close:null,sg=x=>(x<0?'−':'+')+fmt(Math.abs(x),pc);
  let h=r('Dată',`${DWZ[t.getDay()]} ${t.getDate()} ${MON[t.getMonth()]} '${String(t.getFullYear()).slice(2)}`)+r('Oră',`${p2(t.getHours())}:${p2(t.getMinutes())}`)+`<div class="dwsec">`+hd('c',`${state.sym} · ${state.tf} · ${exOf(state.sym).replace(/\B[A-Z]+/g,m=>m.toLowerCase())}`)+r('Deschidere',fmt(d.open,pc),cl)+r('Maxim',fmt(d.high,pc),cl)+r('Minim',fmt(d.low,pc),cl)+r('Închidere',fmt(d.close,pc),cl)+r('Schimbare',ch==null?'∅':`${sg(ch)} (${ch<0?'−':'+'}${Math.abs(ch/pv.close*100).toFixed(2)}%)`,ch==null?'':ch>=0?CS.up:CS.dn)+r('Volum',fmtV(d.volume),cl)+'</div>';
  for(const it of ind.list){const o=IND[it.k];let vs=[];if(!o.pane)vs=(ovVals[it.id]||[]).map(v=>[v.d[i]?.value,v.c]);else vs=(panes[it.id]?.vals||[]).map(v=>{let x=v.d[i];if(!x||x.time!==d.time)x=v.d.find(q=>q.time===d.time);return [x?.value,v.c]});
    if(!vs.length)continue;h+=`<div class="dwsec">`+hd('i',iname(it))+vs.map((v,j)=>r(dwLn(it,j,vs.length),v[0]==null?'∅':fmt(v[0],2),v[0]==null?'':v[1])).join('')+'</div>'}
  setHTML($('#dwin'),h)};
// ---------- arbore obiecte
const DN={trend:'Linie de trend',ray:'Rază',hline:'Linie orizontală',vline:'Linie verticală',rect:'Dreptunghi',fib:'Fibonacci',text:'Text',emoji:'Emoji',long:'Poziție long',short:'Poziție short'};
window.otree=()=>{if(rpan!=='ot')return;const L=list();// ca în TradingView: rândul de butoane, simbolul îngroșat cu iconiță de lumânări, indicatorii și desenele sub el, butoanele doar la hover
  $('#otree').innerHTML=`<div class="altb"><button id="otCl" ${sel?'':'disabled'} title="Clonează desenul selectat"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="10" y="10" width="11" height="11" rx="2"/><path d="M7 17V9a2 2 0 0 1 2-2h8"/></svg></button><button id="otUp" ${sel?'':'disabled'} title="Adu în față"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><path d="M14 21V8M9 13l5-5 5 5"/></svg></button><button id="otDn" ${sel?'':'disabled'} title="Trimite în spate"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><path d="M14 7v13M9 15l5 5 5-5"/></svg></button><span style="flex:1"></span><button id="otDel2" title="Șterge toate desenele"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9h16M11 9V7h6v2M8 9l1 13h10l1-13M12 13v6M16 13v6"/></svg></button></div><div class="otr otm">${DWI.c}<span>${state.sym} · ${state.tf}</span></div>`+
   ind.list.map(it=>`<div class="otr ${it.hide?'off':''}">${DWI.i}<span class="otn">${iname(it)}</span><span class="ib" style="display:inline-flex">${btns(it.id).replace(/<span class="ib">|<\/span>$/g,'')}</span></div>`).join('')+
   (L.length?L.map((d,i)=>`<div class="otr ${d===sel?'sel':''} ${d.hid?'off':''}" data-oi="${i}"><span class="otd" style="background:${d.color||'#2962ff'}"></span><span class="otn">${dname(d.t)}${d.text?' — '+String(d.text).slice(0,18):''}</span><span class="otb"><b data-oh="${i}" title="Ascunde/arată">👁</b><b data-ol="${i}" title="Blochează">${d.lk?'🔒':'🔓'}</b><b data-ox="${i}" title="Șterge">✕</b></span></div>`).join(''):'');$('#otDel2').onclick=()=>setTool('trash');
  const mv=k=>{const j=L.indexOf(sel);if(j<0)return;const t=j+k;if(t<0||t>=L.length)return;L.splice(j,1);L.splice(t,0,sel);saveD();otree()};
  $('#otCl').onclick=()=>{if(!sel)return;const c=JSON.parse(JSON.stringify(sel));delete c.lk;L.push(c);sel=c;saveD();showProps();otree()};$('#otUp').onclick=()=>mv(1);$('#otDn').onclick=()=>mv(-1);
  document.querySelectorAll('[data-oi]').forEach(e=>e.onclick=ev=>{if(ev.target.tagName==='B')return;sel=L[+e.dataset.oi];showProps();otree()});
  document.querySelectorAll('[data-oh]').forEach(b=>b.onclick=()=>{const d=L[+b.dataset.oh];d.hid=!d.hid;saveD();otree()});
  document.querySelectorAll('[data-ol]').forEach(b=>b.onclick=()=>{const d=L[+b.dataset.ol];d.lk=!d.lk;saveD();otree()});
  document.querySelectorAll('[data-ox]').forEach(b=>b.onclick=()=>{const d=L.splice(+b.dataset.ox,1)[0];if(d===sel){sel=null;showProps()}saveD();otree()})};
$('#otDel').onclick=()=>setTool('trash');
// secțiuni pliabile / ascunse
const UI=store.get('mc_ui',{col:{},hid:{}});const NAMES={lsp:'LongShort PRO',sigs:'Ultimele semnale'};
function applyUI(){document.querySelectorAll('.cbody').forEach(b=>{const c=b.dataset.c;b.style.display=UI.col[c]?'none':'';const h=document.querySelector(`[data-c="${c}"] .ct`);if(h){if(h.dataset.l==null)h.dataset.l=h.textContent.slice(2);const a=UI.col[c]?'▸':'▾';if(h.parentElement.classList.contains('sh'))h.innerHTML=h.dataset.l+`<i class="ca">${a}</i>`;else h.textContent=a+' '+h.dataset.l}});
  document.querySelectorAll('.hide').forEach(b=>b.closest('.sec').style.display=UI.hid[b.dataset.h]?'none':'');
  const H=Object.keys(UI.hid).filter(k=>UI.hid[k]);$('#hidden').innerHTML=H.map(k=>`<button data-show="${k}" style="color:var(--mut);font-size:12px">＋ Arată ${NAMES[k]}</button>`).join('');
  document.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>{delete UI.hid[b.dataset.show];store.set('mc_ui',UI);applyUI()})}
document.querySelectorAll('.ct').forEach(t=>t.onclick=()=>{const c=t.parentElement.dataset.c;UI.col[c]=!UI.col[c];store.set('mc_ui',UI);applyUI()});
document.querySelectorAll('.hide').forEach(b=>b.onclick=()=>{UI.hid[b.dataset.h]=true;store.set('mc_ui',UI);applyUI()});
applyUI();
// căutare simboluri
let ALLSYM=[];window.gAllSym=()=>ALLSYM;if(!EMBED)fetch('https://api.binance.com/api/v3/exchangeInfo?permissions=SPOT').then(r=>r.json()).then(j=>{ALLSYM=ALLSYM.concat(j.symbols.filter(x=>x.status==='TRADING').map(x=>({s:x.symbol,b:x.baseAsset,q:x.quoteAsset,ex:'BINANCE'})))}).catch(()=>{});
if(!EMBED)fetch('https://fapi.binance.com/fapi/v1/exchangeInfo').then(r=>r.json()).then(j=>{ALLSYM=ALLSYM.concat(j.symbols.filter(x=>x.status==='TRADING'&&x.contractType==='PERPETUAL').map(x=>({s:x.symbol+'.P',b:x.baseAsset,q:x.quoteAsset,f:1,ex:'BINANCE'})))}).catch(()=>{});
function openSearch(mode){loadExchanges();$('#smodal').style.display='flex';$('#smodal').dataset.mode=mode;$('#smodal .hd').firstChild.textContent=mode==='cmp'?'Compară simbol ':mode==='add'?'Adaugă în '+(WLS[curSec]||WLS[0]).n+' ':'Căutare simbol ';$('#ssearch').placeholder=mode==='cmp'?'Compară cu: BTC, SOL, PEPE…':mode==='add'?'Adaugă în '+(WLS[curSec]||WLS[0]).n+': BTC, SOL…':'Simbol: BTC, SOL, PEPE…';$('#ssearch').value='';$('#sclear').onclick=()=>{$('#ssearch').value='';SIDX=0;sfill();$('#ssearch').focus()};sfill();$('#ssearch').focus()}
let SCAT='all',SIDX=0,REC=store.get('mc_recent',[]),VOLS={};
const loadVols=()=>{if(loadVols.d)return;loadVols.d=1;fetch('https://api.binance.com/api/v3/ticker/24hr?type=MINI').then(r=>r.json()).then(j=>j.forEach(t=>VOLS[t.symbol]={v:+t.quoteVolume,p:+t.lastPrice,c:+t.openPrice?(t.lastPrice/t.openPrice-1)*100:0})).then(sfill).catch(()=>{});
  fetch('https://fapi.binance.com/fapi/v1/ticker/24hr').then(r=>r.json()).then(j=>j.forEach(t=>VOLS[t.symbol+'.P']={v:+t.quoteVolume,p:+t.lastPrice,c:+t.priceChangePercent})).then(sfill).catch(()=>{})};
const SCATS=[['all','Toate'],['spot','Spot'],['perp','Perpetual'],['USDT','USDT'],['USDC','USDC'],['FDUSD','FDUSD'],['BTC','BTC'],['ETH','ETH'],['EUR','EUR'],['USD','USD'],['fav','În watchlist']];let SEX='all';
const CGS={},CGN=store.get('mc_cgn',{});let cgT=0;
function cgSearch(q){q=q.toLowerCase();if(q.length<3||CGS[q]||!/[a-z]/.test(q))return;clearTimeout(cgT);cgT=setTimeout(async()=>{try{const j=await (await fetch('https://api.coingecko.com/api/v3/search?query='+encodeURIComponent(q))).json();CGS[q]=(j.coins||[]).slice(0,25).map((c,i)=>{const b=c.symbol.toUpperCase();if(!CGN[b])CGN[b]=c.name;return [b,i]});store.set('mc_cgn',CGN);if($('#smodal').style.display==='flex')sfill()}catch(e){warn('Căutare după nume',e)}},300)}
function sfill(){loadVols();const raw=$('#ssearch').value.toUpperCase().trim(),q=raw.replace(/[^A-Z0-9.]/g,'');cgSearch(raw.replace(/[^A-Za-z0-9 ]/g,'').trim());const NM=new Map(CGS[raw.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim()]||[]);const inWL=new Set(WLS.flatMap(x=>x.s));
  $('#scats').innerHTML=SCATS.map(([k,l])=>`<span data-cat="${k}" class="${SCAT===k?'on':''}">${l}</span>`).join('')+`<select id="sex" style="margin-left:auto"><option value="all">Toate sursele</option>${['BINANCE',...EXLIST].map(k=>`<option ${SEX===k?'selected':''}>${k}</option>`).join('')}</select>`;$('#sex').onchange=e=>{SEX=e.target.value;SIDX=0;sfill()};
  document.querySelectorAll('#scats span').forEach(x=>x.onclick=()=>{SCAT=x.dataset.cat;SIDX=0;sfill();$('#ssearch').focus()});
  const exOk=x=>SEX==='all'||(x.ex||'BINANCE')===SEX;const catOk=x=>exOk(x)&&(SCAT==='all'||(SCAT==='spot'?!x.f:SCAT==='perp'?x.f:SCAT==='fav'?inWL.has(x.s):x.q===SCAT));
  const sc=x=>{let r=0;if(x.ex&&x.ex!=='BINANCE')r+=60;const xs=rawS(x.s)+(x.f?'.P':'');if(NM.has(x.b)&&!x.b.includes(q))r-=150-NM.get(x.b)*5;if(q){if(xs===q||xs===q+'USDT')r-=1e3;else if(x.b===q)r-=500;else if(x.b.startsWith(q))r-=200;else if(x.s.startsWith(q))r-=100}if(!['USDT','USDC','FDUSD'].includes(x.q))r+=150;if(x.f)r+=5;return r-Math.log10((VOLS[x.s]?.v||0)+1)*10};
  let L;const recent=!q&&SCAT==='all'&&REC.length;
  if(recent)L=REC.map(s2=>ALLSYM.find(x=>x.s===s2)).filter(Boolean);else L=ALLSYM.filter(x=>catOk(x)&&(!q||x.s.includes(q)||x.b.includes(q)||NM.has(x.b)||(x.ex+':').startsWith(q.split(':')[0]+':')&&x.s.includes(q))).sort((a,b)=>sc(a)-sc(b)).slice(0,80);
  SIDX=Math.min(SIDX,Math.max(0,L.length-1));
  const hl=t=>q&&t.includes(q)?t.replace(q,`<mark>${q}</mark>`):t;
  $('#slist').innerHTML=(recent?'<div class="shd">Căutări recente <b id="sclr">Șterge</b></div>':'')+(L.map((x,i)=>{const v=VOLS[x.s];return `<div class="srow ${i===SIDX?'kb':''}" data-s="${x.s}">${coinImg(x.b,36)}<div class="sn"><b>${hl(rawS(x.s)+(x.f?'.P':''))}</b><span class="q">${CGN[x.b]?esc(CGN[x.b])+' · ':''}${x.b} / ${x.q}<span class="tag">${x.f?'perpetual':'spot'} crypto</span></span></div>
    <span class="sp">${v?fmt(v.p):''}${v?` <i class="${v.c>=0?'up':'dn'}">${v.c>=0?'+':'−'}${Math.abs(v.c).toFixed(2)}%</i>`:''}</span><span class="ex">${x.ex||'BINANCE'}${inWL.has(x.s)?' <span style="color:#2962ff">★</span>':''}</span></div>`}).join('')||'<div style="padding:16px;color:var(--mut)">Niciun simbol găsit. Caut pe Binance, Bybit, OKX, Gate, Coinbase și Bitget (spot și perpetual).</div>');
  $('#sclr')&&($('#sclr').onclick=()=>{REC=[];store.set('mc_recent',REC);sfill()});
  document.querySelectorAll('.srow').forEach(r=>r.onclick=()=>{const sy=r.dataset.s;REC=[sy,...REC.filter(x=>x!==sy)].slice(0,12);store.set('mc_recent',REC);
    if($('#smodal').dataset.mode==='cmp'){$('#smodal').style.display='none';if(sy!==state.sym&&!CMP.includes(sy)){CMP.push(sy);store.set('mc_cmp',CMP);renderCmp()}return}if($('#smodal').dataset.mode==='add'){const sec=WLS[curSec]||WLS[0];if(!sec.s.includes(sy)){sec.s.push(sy);sec.o=true;syncWL();wl()}sfill()}else{state.sym=sy;$('#sym').value=sy;store.set('mc_state',state);$('#smodal').style.display='none';load();wl()}})}
$('#ssearch').oninput=()=>{SIDX=0;sfill()};$('#ssearch').onkeydown=e=>{const R=document.querySelectorAll('.srow');if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();SIDX=Math.max(0,Math.min(R.length-1,SIDX+(e.key==='ArrowDown'?1:-1)));R.forEach((r,i)=>r.classList.toggle('kb',i===SIDX));R[SIDX]?.scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'){(R[SIDX]||R[0])?.click()}};
// tastează oriunde pe grafic -> deschide căutarea (ca în TV)
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||document.querySelector('.mwrap[style*="flex"],#modal[style*="flex"]'))return;if(/^[a-zA-Z0-9]$/.test(e.key)){e.preventDefault();if(gDo(w=>{w.openSearch('go');const i=w.document.getElementById('ssearch');i.value=e.key.toUpperCase();w.sfill();w.focus();i.focus()}))return;openSearch('go');$('#ssearch').value=e.key.toUpperCase();sfill()}});
$('#sclose').onclick=()=>$('#smodal').style.display='none';$('#smodal').onclick=e=>{if(e.target.id==='smodal')$('#smodal').style.display='none'};
$('#sym').onfocus=e=>{e.target.blur();if(gDo(w=>w.openSearch('go')))return;openSearch('go')};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#smodal').style.display='none'});
markTf();buildSide();load();
// ---- mai multe grafice în aceeași fereastră, ca în TradingView: layout (1–8 grafice) și sincronizare simbol / interval / cursor / timp
const GLAY={'1':['"a"','1fr','1fr'],'2v':['"a b"','1fr 1fr','1fr'],'2h':['"a" "b"','1fr','1fr 1fr'],'3v':['"a b c"','1fr 1fr 1fr','1fr'],'3h':['"a" "b" "c"','1fr','1fr 1fr 1fr'],
  '3l':['"a b" "a c"','1fr 1fr','1fr 1fr'],'3t':['"a a" "b c"','1fr 1fr','1fr 1fr'],'3r':['"a c" "b c"','1fr 1fr','1fr 1fr'],'3b':['"a b" "c c"','1fr 1fr','1fr 1fr'],'4':['"a b" "c d"','1fr 1fr','1fr 1fr'],
  '4v':['"a b c d"','1fr 1fr 1fr 1fr','1fr'],'4h':['"a" "b" "c" "d"','1fr','1fr 1fr 1fr 1fr'],'4l':['"a b" "a c" "a d"','2fr 1fr','1fr 1fr 1fr'],'4t':['"a a a" "b c d"','1fr 1fr 1fr','2fr 1fr'],'5':['"a a b b c c" "d d d e e e"','repeat(6,1fr)','1fr 1fr'],
  '6':['"a b c" "d e f"','1fr 1fr 1fr','1fr 1fr'],'6h':['"a b" "c d" "e f"','1fr 1fr','1fr 1fr 1fr'],'8':['"a b c d" "e f g h"','repeat(4,1fr)','1fr 1fr']};
const gN=l=>new Set(GLAY[l][0].replace(/["\s]/g,'')).size;
const GDEF={l:'1',sync:{sym:false,tf:false,x:true,t:false}};
const gcfg=()=>{const g=store.get('mc_grid',GDEF);return {...GDEF,...g,sync:{...GDEF.sync,...(g.sync||{})}}};
let GACT=0;const GBC='BroadcastChannel' in window?new BroadcastChannel('mc_grid'):null;
const gPost=m=>{try{GBC?.postMessage({...m,c:CELL})}catch(e){}};
function gridToast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),4000)}
let gUser=0;['pointerdown','wheel','keydown'].forEach(ev=>addEventListener(ev,()=>{gUser=performance.now()},true));
addEventListener('pointermove',e=>{if(e.buttons)gUser=performance.now()},true);
const gMine=()=>performance.now()-gUser<1500;
// graficul activ: cel pe care ai dat click ultima dată (chenar albastru); watchlist-ul îi schimbă simbolul
addEventListener('pointerdown',e=>{if(EMBED)gPost({t:'act'});else if($('#center').contains(e.target))gridAct(0)},true);
function gridAct(i){const ch=GACT!==i;GACT=i;document.querySelectorAll('#grid>*').forEach(x=>x.classList.toggle('gact',+(x.dataset.cell||0)===i));if(ch)gridHdr()}
function gridGo(sym){if(EMBED||!GACT)return false;gPost({t:'go',to:GACT,sym});return true}
function gridApply(){if(EMBED)return;const G=gcfg(),L=GLAY[G.l]||GLAY['1'],n=gN(G.l in GLAY?G.l:'1');let g=$('#grid');
  if(!g){g=document.createElement('div');g.id='grid';$('#center').before(g);g.appendChild($('#center'));$('#center').dataset.cell=0}
  g.style.gridTemplateAreas=L[0];g.style.gridTemplateColumns=L[1];g.style.gridTemplateRows=L[2];$('#center').style.gridArea='a';
  const cells=[...g.querySelectorAll('.gcell')];
  for(let i=1;i<n;i++){let c=cells.find(x=>+x.dataset.cell===i);if(!c){c=document.createElement('div');c.className='gcell';c.dataset.cell=i;c.innerHTML=`<iframe data-src="?cell=${i}" title="Grafic ${i+1}"></iframe>`;g.appendChild(c)}c.style.gridArea='abcdefgh'[i]}
  cells.filter(x=>+x.dataset.cell>=n).forEach(x=>x.remove());
  g.classList.toggle('multi',n>1);if(GACT>=n)gridAct(0);else gridAct(GACT);setTimeout(gLoadQ,data.length?0:800)}
function gridPop(){const P=$('#gpop')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'gpop'}));if(P.style.display==='block'){P.style.display='none';return}
  const G=gcfg(),S=[['sym','Simbol'],['tf','Interval'],['x','Cursor (crosshair)'],['t','Timp (zona vizibilă)']];
  P.innerHTML=`<h4>Layout</h4><div class="gts">${Object.entries(GLAY).map(([k,L])=>`<div class="gt${k===G.l?' on':''}" data-l="${k}" title="${gN(k)} ${gN(k)>1?'grafice':'grafic'}" style="grid-template-areas:${L[0].replace(/"/g,"'")};grid-template-columns:${L[1]};grid-template-rows:${L[2]}">${[...new Set(L[0].replace(/["\s]/g,''))].map(a=>`<i style="grid-area:${a}"></i>`).join('')}</div>`).join('')}</div>
    <h4>Sincronizare în layout</h4>${S.map(([k,l])=>`<label><input type="checkbox" data-s="${k}"${G.sync[k]?' checked':''}> ${l}</label>`).join('')}`;
  const r=$('#gridBtn').getBoundingClientRect();P.style.display='block';P.style.top=r.bottom+4+'px';P.style.left=Math.max(8,Math.min(r.left,innerWidth-P.offsetWidth-8))+'px';
  P.querySelectorAll('[data-l]').forEach(d=>d.onclick=()=>{store.set('mc_grid',{...gcfg(),l:d.dataset.l});gridApply();P.querySelectorAll('[data-l]').forEach(x=>x.classList.toggle('on',x===d))});
  P.querySelectorAll('[data-s]').forEach(c=>c.onchange=()=>{const g=gcfg();g.sync[c.dataset.s]=c.checked;store.set('mc_grid',g);if(c.checked&&(c.dataset.s==='sym'||c.dataset.s==='tf'))gPost({t:'st',sym:state.sym,tf:state.tf})})}
if(!EMBED){$('#gridBtn').onclick=e=>{e.stopPropagation();gridPop()};addEventListener('mousedown',e=>{const P=$('#gpop');if(P&&P.style.display==='block'&&!P.contains(e.target)&&!$('#gridBtn').contains(e.target))P.style.display='none'})}
else document.body.classList.add('embed');
// simbol / interval: fiecare încărcare anunță ce arată; celelalte grafice o urmează dacă sincronizarea e pornită
function gridSt(){if(!gInit)return;if(EMBED)gPost({t:'hdr'});else if(GACT)setTimeout(gridHdr,0);const s=gcfg().sync;if(s.sym||s.tf)gPost({t:'st',sym:state.sym,tf:state.tf})}
function gridRecv(m){const s=gcfg().sync;let ch=0;if(s.sym&&m.sym&&m.sym!==state.sym){state.sym=m.sym;$('#sym').value=m.sym;ch=1}if(s.tf&&m.tf&&m.tf!==state.tf&&SAFE_TF.includes(m.tf)){state.tf=m.tf;markTf();ch=1}if(ch){store.set('mc_state',state);load()}}
// cursor: linia verticală la aceeași oră în toate graficele (orizontala doar în graficul de sub mouse)
let gxF=0,gxM=null;chart.subscribeCrosshairMove(e=>{if(!e.sourceEvent||!gcfg().sync.x)return;gxM={t:'x',time:e.point?e.time??null:null};if(!gxF)gxF=requestAnimationFrame(()=>{gxF=0;gPost(gxM)})});
priceEl.addEventListener('mouseleave',()=>{if(gcfg().sync.x)gPost({t:'x',time:null})});
function gridX(t){if(t==null||!data.length){xClear(null);return}let lo=0,hi=data.length-1;if(t<data[0].time)return xClear(null);while(lo<hi){const m=(lo+hi+1)>>1;if(data[m].time<=t)lo=m;else hi=m-1}
  const bt=data[lo].time;xSrc=null;for(const c of xAll()){const sr=c===chart?main:Object.values(panes).find(p=>p.chart===c)?.sers[0];if(!sr)continue;try{c.applyOptions({crosshair:{horzLine:{visible:false,labelVisible:false}}});c.setCrosshairPosition(0,bt,sr)}catch(e){}}}
// timp: aceeași zonă de timp vizibilă (doar graficul pe care îl miști trimite)
let gtF=0,gtLock=0;chart.timeScale().subscribeVisibleTimeRangeChange(r=>{if(!r||!gcfg().sync.t||!gMine()||performance.now()<gtLock)return;clearTimeout(gtF);gtF=setTimeout(()=>gPost({t:'tr',from:r.from,to:r.to}),30)});
if(GBC)GBC.onmessage=({data:m})=>{if(!m||m.c===CELL)return;
  if(m.t==='act'&&!EMBED)gridAct(m.c);
  else if(m.t==='go'&&m.to===CELL){state.sym=m.sym;$('#sym').value=m.sym;store.set('mc_state',state);load()}
  else if(m.t==='hello'&&!EMBED){const s=gcfg().sync;if(s.sym||s.tf)gPost({t:'st',sym:state.sym,tf:state.tf})}
  else if(m.t==='st')gridRecv(m);
  else if(m.t==='hdr'&&!EMBED&&m.c===GACT)gridHdr();
  else if(m.t==='tools'&&!EMBED&&m.c===GACT)gridTools();
  else if(m.t==='full'&&!EMBED)document.querySelector(`.gcell[data-cell="${m.c}"]`)?.classList.toggle('gfull',!!m.on);
  else if(m.t==='alert'&&!EMBED){const o=state.sym;state.sym=m.sym;try{alDialog(m.price)}finally{state.sym=o}}
  else if(m.t==='x'&&gcfg().sync.x)gridX(m.time);
  else if(m.t==='tr'&&gcfg().sync.t&&data.length){gtLock=performance.now()+400;try{chart.timeScale().setVisibleRange({from:m.from,to:m.to})}catch(e){}}};

// ---- o singură bară de sus, ca în TradingView: butoanele ei lucrează pe graficul activ (chenarul albastru)
// graficele în plus au antetul strâns (înălțime 0); bara de sus le apasă butonul geamăn, iar dialogurile lor se deschid pe toată zona graficelor
let gLQ=0;function gLoadQ(){if(EMBED)return;const f=document.querySelector('#grid iframe[data-src]:not([src])');if(!f)return;const t=++gLQ;f.onload=()=>setTimeout(()=>{if(t===gLQ)gLoadQ()},700);f.src=f.dataset.src}
function gPull(){try{if(parent.loadExchanges)parent.loadExchanges();const pull=()=>{const a=parent.gAllSym?.();if(a&&a.length!==ALLSYM.length){ALLSYM=a;if($('#smodal')?.style.display==='flex')sfill()}};pull();[600,1500,3000,6000].forEach(d=>setTimeout(pull,d))}catch(e){warn('Listă simboluri',e)}}
window.gState=()=>({sym:state.sym,tf:state.tf,ctype:state.ctype});
const gWin=()=>{if(EMBED||!GACT)return null;return document.querySelector(`.gcell[data-cell="${GACT}"] iframe`)?.contentWindow||null};
function gDo(f){const w=gWin();if(!w||!w.gState)return false;try{w.gHdrFlag=Date.now();f(w)}catch(e){warn('Grafic activ',e)}return true}

// bara de desene din stânga e una singură: alegerea unei unelte merge la graficul activ, iar bara arată starea lui
var gTMark=false;function gTFwd(t){return !EMBED&&typeof gInit!=='undefined'&&gInit&&gDo(w=>w.setTool(t))&&(setTimeout(gridTools,30),true)}
window.gTools=()=>({tool,magnet,magMode,stay,hideDraw,locked});
function gridTools(){if(EMBED)return;const w=gWin();let s=null;if(w)try{s=w.gTools()}catch(e){}const o={tool,magnet,magMode,stay,hideDraw,locked};
  if(s){tool=s.tool;magnet=s.magnet;magMode=s.magMode;stay=s.stay;hideDraw=s.hideDraw;locked=s.locked}
  gTMark=true;try{markTools()}finally{gTMark=false;tool=o.tool;magnet=o.magnet;magMode=o.magMode;stay=o.stay;hideDraw=o.hideDraw;locked=o.locked}}
// antetul arată simbolul, intervalul și tipul graficului activ
function gridHdr(){if(EMBED)return;const w=gWin();let s=null;if(w)try{s=w.gState()}catch(e){}const o={sym:state.sym,tf:state.tf,ctype:state.ctype};if(s)Object.assign(state,s);
  try{$('#sym').value=state.sym;$('#ctype').value=state.ctype;markTf();symIcon();gHN=true;xfBtn()}catch(e){}finally{gHN=false;Object.assign(state,o)}gridTools()}
if(!EMBED){
  $('header').addEventListener('click',e=>{const w=gWin();if(!w||!w.gState)return;const b=e.target.closest('button');if(!b||['gridBtn','layBtn','hFull','hSet'].includes(b.id))return;
    if(b.dataset.tf&&w.gSetTf){e.preventDefault();e.stopPropagation();w.gSetTf(b.dataset.tf);setTimeout(gridHdr,50);return}
    const t=b.id?w.document.getElementById(b.id):null;if(!t)return;
    e.preventDefault();e.stopPropagation();const g=$('#grid').getBoundingClientRect(),br=b.getBoundingClientRect();w.gHdrFlag=Date.now();w.gHdrBtn=t;w.gHdrPos={x:br.left-g.left,y:0};t.click();setTimeout(gridHdr,50)},true);
  $('header').addEventListener('change',e=>{if(e.target.id!=='ctype')return;const w=gWin();if(!w||!w.gState)return;e.stopPropagation();const s=w.document.getElementById('ctype');s.value=e.target.value;s.onchange();gridHdr()},true);
}else{
  // dialog deschis în graficul acesta -> cere pagina principală să-l întindă pe toată zona graficelor
  let gF=false;const vis=q=>{const x=document.querySelector(q);return !!x&&getComputedStyle(x).display!=='none'};
  // meniurile (#mnu, #ctx) contează doar dacă au fost deschise de bara de sus, nu click-dreapta pe grafic
  let gM=false;setInterval(()=>{const mv=vis('#mnu')||vis('#ctx');if(!gM&&mv&&Date.now()-(window.gHdrFlag||0)<1500)gM=true;if(gM&&!mv){gM=false;window.gHdrFlag=0}
    const on=['#modal','#smodal','#dsmodal'].some(vis)||gM;if(on!==gF){gF=on;gPost({t:'full',on})}},120);
  // meniul deschis din bara de sus: sub butonul lui, după ce graficul s-a întins
  addEventListener('resize',()=>{const P=window.gHdrPos;if(!P||!gM)return;['#mnu','#ctx'].forEach(q=>{const m=$(q);if(!vis(q))return;m.style.top=Math.max(4,Math.min(P.y+4,innerHeight-m.offsetHeight-8))+'px';m.style.left=Math.max(8,Math.min(P.x,innerWidth-m.offsetWidth-8))+'px'})});
}
// alertele și setările sunt comune: când alt grafic le schimbă, le recitesc
addEventListener('storage',e=>{if(e.key==='mc_alerts'){ALS=store.get('mc_alerts',[]);try{alLines();if(!EMBED)alDraw()}catch(x){}}if(EMBED&&e.key==='mc_cs')location.reload()});
gridApply();gInit=true;if(EMBED)gPost({t:'hello'});
// Escape închide fereastra de dialog deschisă, ca în TradingView (fără salvare, ca Anulează)
addEventListener('keydown',e=>{if(e.key!=='Escape')return;const m=[...document.querySelectorAll('.mwrap,#modal')].filter(x=>getComputedStyle(x).display!=='none').pop();if(m){m.style.display='none';e.stopPropagation()}},true);
