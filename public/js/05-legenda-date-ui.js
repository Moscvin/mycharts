// ---------- legend ----------
function symIcon(){const el=$('#symico');if(!el||el.dataset.s===state.sym)return;el.dataset.s=state.sym;const b=baseOf(state.sym);el.innerHTML=coinImg(b,20);
  const im=el.querySelector('img');let lk=document.querySelector('link[rel~="icon"]');if(!lk){lk=document.createElement('link');lk.rel='icon';document.head.appendChild(lk)}if(im){const t=new Image();t.onload=()=>{lk.href=t.src};t.src=im.src}}
function legend(i){window.dwin&&dwin(i);symIcon();const d=data[i];if(!d)return;const pr=data[i-1]?.close??d.open,ch=d.close-pr,cl=ch>=0?'up':'dn';
  const base=baseOf(state.sym),q=quoteOf(state.sym);
  const F=v=>fmt(v,PXD??undefined);
  // titlul (cu iconița) se refac doar când se schimbă simbolul sau intervalul; altfel iconița se reîncărca la fiecare tick și clipea
  const lg=$('#legend'),key=state.sym+'|'+state.tf;if(lg.dataset.k!==key||!lg.querySelector('.o')){lg.dataset.k=key;lg.innerHTML=`<div class="t">${coinImg(base,18)}<span>${base} / ${q==='USDT'?'TetherUS':q}${isF(state.sym)?' Perpetual':''}</span><i class="dt">·</i><span>${state.tf}</span><i class="dt">·</i><span>${exOf(state.sym).replace(/\B[A-Z]+/g,m=>m.toLowerCase())}</span></div><div class="o"></div>`}
  lg.querySelector('.o').innerHTML=`<span>O<span class="${cl}">${F(d.open)}</span></span><span>H<span class="${cl}">${F(d.high)}</span></span><span>L<span class="${cl}">${F(d.low)}</span></span><span>C<span class="${cl}">${F(d.close)}</span></span><span class="${cl}">${ch>=0?'+':'−'}${F(Math.abs(ch))} (${ch>=0?'+':'−'}${Math.abs(ch/pr*100).toFixed(2)}%)</span>`}
const xLeg=e=>{XH=!!e.point&&e.logical!=null;const i=e.logical!=null&&e.logical>=0&&e.logical<=data.length-1?Math.round(e.logical):data.length-1;legend(i);ovLegend(i);for(const k in panes)panes[k].upd(i)};
chart.subscribeCrosshairMove(e=>{if(e.sourceEvent||!xSrc||xSrc===chart)xLeg(e);if(e.sourceEvent)xFrom(chart,e)});priceEl.addEventListener('mouseleave',()=>xClear(chart));priceEl.addEventListener('mouseenter',()=>xOwn(chart));

// ---------- data (Binance public, fără cheie, fără limite de cont) ----------
let LOADTOK=0; // doar ultima încărcare contează (clickuri rapide pe intervale nu mai amestecă datele)
async function load(){const tok=++LOADTOK;gridSt();
  $('#status').textContent='Se încarcă…';
  if(ws){ws.onclose=null;ws.onmessage=null;ws.close();ws=null}
  try{
    let all=[],end;if(RP.on&&RP.t)end=Math.min(Date.now(),(RP.t+1000*(TSEC[state.tf]||3600))*1000);
    for(let k=0;k<3;k++){ // ~3000 lumânări
      const r=await fetch(`${KLURL(state.sym)}&interval=${state.tf}&limit=1000${end?`&endTime=${end}`:''}`);
      if(!r.ok){let m='Simbol invalid';try{m=(await r.json()).msg||m}catch(e){}throw new Error(m)}const j=await r.json();if(tok!==LOADTOK)return;if(!j.length)break;
      all=j.concat(all);end=j[0][0]-1;if(j.length<1000)break;
    }
    RAWD=all.map(k=>({time:k[0]/1000,open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5]}));data=xfD();
    state.auto=true;try{applyAxis()}catch(e){warn('applyAxis',e)}
    if(RP.on){rpStop();RP.sub=null;RP.full=data;if(RP.pick){buildMain();renderAll()}else{const i=RP.t?data.findIndex(b=>b.time>RP.t):-1;RP.idx=Math.max(20,i<0?data.length:i);rpShow();rpFocus()}$('#status').textContent='';legend(data.length-1);return}
    // graficul apare imediat; LongShort PRO (istoric pe TF-uri mari) vine după
    LSP.res=null;buildMain();renderAll();lspPanel();chart.timeScale().setVisibleLogicalRange({from:data.length-150,to:data.length+5});
    $('#status').textContent='';legend(data.length-1);document.title=`${state.sym} ${data.at(-1).close} · MyCharts`;
    live();
    computeLSP().then(()=>{if(tok===LOADTOK&&LSP.res){renderAll();lspPanel()}}).catch(e=>warn('LongShort PRO',e));
  }catch(e){if(tok===LOADTOK)$('#status').textContent='Eroare: '+e.message}
}
let tick=0;
function live(){
  if(ws&&ws.close&&!(ws instanceof WebSocket)){ws.close()}
  if(exOf(state.sym)!=='BINANCE'){const sym=state.sym,tf=state.tf;let stop=false;ws={onclose:null,close(){stop=true}};
    const poll=async()=>{if(stop)return;try{if(!RP.on&&sym===state.sym&&tf===state.tf&&data.length){const j=await (await fetch(`${KLURL(sym)}&interval=${tf}&limit=2`)).json();if(!stop&&Array.isArray(j))j.forEach((r,i)=>{if(r[0]/1000<data.at(-1).time)return;onK({t:r[0],o:r[1],h:r[2],l:r[3],c:r[4],v:r[5],x:i<j.length-1})})}}catch(e){warn('Polling '+exOf(sym)+' '+sym,e)}setTimeout(poll,2000)};setTimeout(poll,2000);return}
  if(ws){ws.onclose=null;ws.onmessage=null;try{ws.close()}catch(e){}}
  const wsSym=rawS(state.sym).toUpperCase(),wsTf=state.tf;
  ws=new WebSocket(`${isF(state.sym)?'wss://fstream.binance.com/ws/':'wss://stream.binance.com:9443/ws/'}${rawS(state.sym).toLowerCase()}@kline_${state.tf}`);
  ws.onmessage=m=>{if(RP.on)return;const k=JSON.parse(m.data).k;if(!k||k.s!==wsSym||k.i!==wsTf||wsTf!==state.tf||wsSym!==rawS(state.sym).toUpperCase())return;onK(k)};
  ws.onclose=()=>setTimeout(live,3000);
}
function onK(k){const c={time:k.t/1000,open:+k.o,high:+k.h,low:+k.l,close:+k.c,volume:+k.v};if(RAWD.length&&c.time<RAWD.at(-1).time)return;
    if(RAWD.at(-1)?.time===c.time)RAWD[RAWD.length-1]=c;else RAWD.push(c);
    if(XF()){document.title=`${state.sym} ${c.close} · MyCharts`;xfLive();if(k.x)refreshLSP();return}
    const hd=state.ctype==='heikin'?heikin(data.slice(-200)).at(-1):c;
    main.update(mpt(hd,state.ctype==='heikin'?heikin(data.slice(-200)).at(-2)?.close:data.at(-2)?.close));
    document.title=`${state.sym} ${c.close} · MyCharts`;legend(data.length-1);
    if(k.x||Date.now()-tick>30000){tick=Date.now();renderOverlays()}
    if(k.x)refreshLSP();else if(Date.now()-liveT>500){liveT=Date.now();liveInd()}
}
// actualizare live a indicatorilor în interiorul barei (ca TradingView): recalculez și modific doar ultimul punct, fără reconstruire
var XH=false,liveT=0;
function liveInd(){if(!data.length||RP.on)return;const n=data.length,d=data[n-1];
  for(const it of ind.list){const o=IND[it.k];if(tfOff(it))continue;try{
    if(o.special==='vol'){const S=ovSeries[it.id]?.[0],V=ovVals[it.id]?.[0];if(!S||!V)continue;const p={time:d.time,value:d.volume,color:(d.close>=d.open?icol(it,0):icol(it,1)).slice(0,7)+'80'};
      if(V.d.at(-1)?.time===p.time)V.d[V.d.length-1]=p;else V.d.push(p);S.update(p);continue}
    const P=o.pane?panes[it.id]:null,S=o.pane?P?.sers:ovSeries[it.id],V=o.pane?P?.vals:ovVals[it.id];if(!S||!V)continue;
    let q=0;for(const l of icalc(it)){if(o.pane&&l.type==='dots')continue;const s=S[q],v=V[q];q++;if(!s||!v)continue;v.d=l.d;const pt=l.d.at(-1);if(l.fut)s.setData(l.d);else if(pt&&pt.time===d.time)s.update(pt)}
    const R=P?.rsiF,r=P?.vals[0]?.d.at(-1);if(R&&r?.value!=null&&r.time===d.time){R.ob.update({time:r.time,value:Math.max(r.value,R.H)});R.os.update({time:r.time,value:Math.min(r.value,R.Lo)});R.band.update({time:r.time,value:R.H})}
  }catch(e){warn('Indicator live '+it.k,e)}}
  if(!XH){ovLegend(n-1);for(const k in panes)panes[k].upd(n-1)}
}

// ---------- UI ----------
const TFL={'1d':'D','3d':'3D','1w':'W','1M':'M'};
// ca în TradingView: în bară apar intervalele favorite (★ în meniul ▾) și intervalul curent; favoritele sunt comune tuturor graficelor (mc_tffav)
const tfFav=()=>store.get('mc_tffav',[]);
function tfBar(){const F=tfFav();$('#tfs').innerHTML=TFS.filter(t=>F.includes(t)||t===state.tf).map(t=>`<button data-tf="${t}" title="${TFN[t]}">${TFL[t]||t}</button>`).join('');
  document.querySelectorAll('#tfs button').forEach(b=>b.onclick=()=>gSetTf(b.dataset.tf))}
window.gSetTf=t=>{state.tf=t;store.set('mc_state',state);markTf();load()};
addEventListener('storage',e=>{if(e.key==='mc_tffav')markTf()});
const markTf=()=>{tfBar();ctIcon();document.querySelectorAll('#tfs button').forEach(b=>b.classList.toggle('on',b.dataset.tf===state.tf));document.querySelector('#tfs button.on')?.scrollIntoView({inline:'nearest',block:'nearest'})};
// lista tuturor intervalelor, ca săgeata ▾ din TradingView: pe ecran îngust D/W/M nu încap în bară
const TFN={'1m':'1 minut','3m':'3 minute','5m':'5 minute','15m':'15 minute','30m':'30 minute','1h':'1 oră','2h':'2 ore','4h':'4 ore','6h':'6 ore','12h':'12 ore','1d':'1 zi','3d':'3 zile','1w':'1 săptămână','1M':'1 lună'};
$('#tfMore').onclick=ev=>{ev.stopPropagation();const r=$('#tfMore').getBoundingClientRect(),grp=t=>/m$/.test(t)?1:/h$/.test(t)?2:3;let g=0;const it=[];
  TFS.forEach(t=>{if(grp(t)!==g){if(g)it.push('-');g=grp(t)}it.push({l:(t===state.tf?'✓ ':'    ')+TFN[t],f:()=>gSetTf(t),star:{on:()=>tfFav().includes(t),f:()=>{const F=tfFav();store.set('mc_tffav',F.includes(t)?F.filter(x=>x!==t):F.concat(t));markTf()}}})});
  ctxMenu({clientX:r.left,clientY:r.bottom+2},it)};
$('#tfs').addEventListener('wheel',e=>{if(e.deltaY&&$('#tfs').scrollWidth>$('#tfs').clientWidth){$('#tfs').scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
$('#sym').value=state.sym;$('#ctype').value=state.ctype;
// iconițele tipurilor de grafic (desenate de noi, în stilul TradingView)
const CTI={candle:'<path d="M8 5v3M8 17v2M16 4v4M16 15v5"/><rect x="6.5" y="8" width="3" height="9" fill="currentColor"/><rect x="14.5" y="8" width="3" height="7"/>',
  heikin:'<path d="M8 4v4M8 16v4M16 5v3M16 17v2"/><rect x="6.5" y="8" width="3" height="8" fill="currentColor"/><rect x="14.5" y="8" width="3" height="9" fill="currentColor"/>',
  bar:'<path d="M8 5v14M5 8h3M8 16h3M16 4v13M13 7h3M16 14h3"/>',hollow:'<path d="M8 5v3M8 17v2M16 4v4M16 15v5"/><rect x="6.5" y="8" width="3" height="9"/><rect x="14.5" y="8" width="3" height="7"/>',
  volc:'<path d="M7 5v3M7 17v2M16 4v4M16 15v5"/><rect x="5" y="8" width="4" height="9" fill="currentColor"/><rect x="15" y="8" width="2" height="7"/>',
  line:'<path d="M3 17l5-6 4 3 4-7 5 4"/>',linemk:'<path d="M3 17l5-6 4 3 4-7 5 4"/><circle cx="8" cy="11" r="1.6" fill="currentColor"/><circle cx="12" cy="14" r="1.6" fill="currentColor"/><circle cx="16" cy="7" r="1.6" fill="currentColor"/>',
  step:'<path d="M3 17h4v-6h5v3h4V7h5"/>',area:'<path d="M3 17l5-6 4 3 4-7 5 4"/><path d="M3 17l5-6 4 3 4-7 5 4V20H3z" fill="currentColor" opacity=".25" stroke="none"/>',
  hlc:'<path d="M3 9l5-3 4 2 4-4 5 3M3 18l5-3 4 2 4-4 5 3M3 14l5-4 4 3 4-5 5 4"/>',baseline:'<path d="M3 12h18" stroke-dasharray="2 2"/><path d="M3 15l4-6 4 5 4-7 3 3 3-2"/>',
  columns:'<path d="M5 20V12M9 20V9M13 20V13M17 20V6M21 20V10" stroke-width="2.4"/>',hilo:'<rect x="5" y="6" width="4" height="10"/><rect x="14" y="9" width="4" height="9"/>',
  renko:'<rect x="3" y="14" width="5" height="5"/><rect x="8" y="9" width="5" height="5"/><rect x="13" y="4" width="5" height="5" fill="currentColor"/>',
  lb:'<rect x="4" y="13" width="4" height="7"/><rect x="10" y="7" width="4" height="9"/><rect x="16" y="4" width="4" height="7" fill="currentColor"/>',
  kagi:'<path d="M4 19V9h5v6h5V5h5v9" stroke-width="1.8"/>',pnf:'<path d="M4 5l3 3M7 5l-3 3M4 11l3 3M7 11l-3 3"/><circle cx="12.5" cy="9.5" r="2"/><circle cx="12.5" cy="15.5" r="2"/><path d="M17 8l3 3M20 8l-3 3"/>',
  range:'<path d="M5 5v14M10 7v10M15 4v12M20 8v12" stroke-width="2.6"/>'};
const ctSvg=(t,n=22)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">${CTI[t]||CTI.candle}</svg>`;
// grupuri ca în meniul TradingView
const CTG=[['candle','hollow','volc','heikin','bar','hilo'],['line','linemk','step'],['area','hlc','baseline','columns'],['renko','lb','kagi','pnf','range']];
const ctName=t=>[...$('#ctype').options].find(o=>o.value===t)?.textContent.replace(/^\S+\s(?=Lumânări$)/u,'')||t;
function ctIcon(){const b=$('#ctBtn');if(!b)return;b.innerHTML=ctSvg(state.ctype);b.title=ctName(state.ctype)}
const ctSet=t=>{const s=$('#ctype');s.value=t;s.dispatchEvent(new Event('change',{bubbles:true}))};
$('#ctBtn').onclick=ev=>{ev.stopPropagation();const r=$('#ctBtn').getBoundingClientRect(),it=[];
  CTG.forEach((g,i)=>{if(i)it.push('-');g.forEach(t=>it.push({l:`<i class="cti">${ctSvg(t,20)}</i>${ctName(t)}`,k:t===state.ctype?'✓':'',f:()=>ctSet(t)}))});
  ctxMenu({clientX:r.left,clientY:r.bottom+2},it);$('#ctx').classList.add('ctm')};
markTf();
$('#sym').onchange=()=>{state.sym=$('#sym').value.toUpperCase().trim();store.set('mc_state',state);load()};
$('#ctype').onchange=()=>{const was=XF();state.ctype=$('#ctype').value;store.set('mc_state',state);ctIcon();try{gridSt()}catch(e){}if(RP.on&&XF()){rpExit()}data=xfD();buildMain();if(was||XF()){renderAll();const n=data.length;requestAnimationFrame(()=>chart.timeScale().setVisibleLogicalRange({from:n-Math.min(n,150),to:n+5}))}else renderOverlays()};
state.pm=state.pm??(state.log?1:0);state.auto=true;
function applyAxis(){if(state.auto&&typeof PAN!=='undefined')PAN.on=false;chart.priceScale('right').applyOptions({mode:state.pm,autoScale:state.auto,invertScale:!!state.inv});document.querySelectorAll('#axb [data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m==='pct'?state.pm===2:b.dataset.m==='log'?state.pm===1:state.auto));store.set('mc_state',state)}
document.querySelectorAll('#axb [data-m]').forEach(b=>b.onclick=()=>{const m=b.dataset.m;if(m==='auto')state.auto=!state.auto;else{const v=m==='pct'?2:1;state.pm=state.pm===v?0:v}applyAxis()});applyAxis();
chart.priceScale('right').applyOptions({});chart.timeScale().subscribeVisibleLogicalRangeChange(r=>{baseUpd();$('#rtBtn').style.display=r&&r.to<data.length-3?'block':'none'});
$('#rtBtn').onclick=()=>chart.timeScale().scrollToRealTime();
// dezactivează auto când utilizatorul trage de axa de preț (ca în TV)
$('#price').addEventListener('mousedown',e=>{const r=$('#price').getBoundingClientRect();if(e.clientX>r.right-chart.priceScale('right').width()){state.auto=false;setTimeout(applyAxis,0)}},true);
$('#price').addEventListener('dblclick',e=>{const r=$('#price').getBoundingClientRect();if(e.clientX>r.right-chart.priceScale('right').width()){state.auto=true;applyAxis()}});
// setări grafic
$('#csBtn').onclick=()=>{const m=$('#dsmodal');m.querySelector('.hd').firstChild.textContent='Setări grafic ';
  const c=(k,l)=>`<div class="ind"><label>${l}</label><input type="color" data-cs="${k}" value="${CS[k]}"></div>`,b=(k,l)=>`<div class="ind"><input type="checkbox" id="cs_${k}" data-cb="${k}" ${CS[k]?'checked':''}><label for="cs_${k}">${l}</label></div>`;
  m.querySelector('.bd').innerHTML='<h5>Lumânări</h5>'+c('up','Corp creștere')+c('dn','Corp scădere')+b('border','Contur')+b('wick','Fitil')+'<h5>Fundal și grilă</h5>'+c('bg','Fundal')+c('gridc','Culoare grilă')+b('grid','Arată grila')+c('txt','Text axe')+
   '<h5>Altele</h5>'+b('cd','Numărătoare până la închiderea barei')+b('wm','Filigran simbol')+`<div class="ind"><label>Fus orar</label><select id="cs_tz"><option value="utc" ${CS.tz==='utc'?'selected':''}>UTC</option><option value="local" ${CS.tz==='local'?'selected':''}>Ora locală (${Intl.DateTimeFormat().resolvedOptions().timeZone})</option></select></div>`+
   '<div style="display:flex;justify-content:space-between;padding:10px"><button id="cs_def">Implicite</button><button id="cs_ok" style="background:#2962ff;color:#fff;padding:7px 18px">OK</button></div>';
  m.style.display='flex';
  $('#cs_def').onclick=()=>{localStorage.removeItem('mc_cs');location.reload()};
  $('#cs_ok').onclick=()=>{m.querySelectorAll('[data-cs]').forEach(x=>CS[x.dataset.cs]=x.value);m.querySelectorAll('[data-cb]').forEach(x=>CS[x.dataset.cb]=x.checked);CS.tz=$('#cs_tz').value;localStorage.mc_cs=JSON.stringify(CS);location.reload()}};
if(!EMBED)fetch('https://api.binance.com/api/v3/ticker/price').then(r=>r.json()).then(j=>$('#syms').innerHTML=j.filter(x=>x.symbol.endsWith('USDT')).map(x=>`<option value="${x.symbol}">`).join('')).catch(()=>{});
let WLS=store.get('mc_wls',null);if(!WLS)WLS=[{n:'CRYPTO',o:true,s:store.get('mc_wl',['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','DOGEUSDT','ADAUSDT'])}];
let LSTS=store.get('mc_lists',null);if(!LSTS)LSTS={cur:'Principală',all:{'Principală':WLS}};WLS=LSTS.all[LSTS.cur]||WLS;
let WCFG=Object.assign({sort:null,cols:{last:1,chg:1,pct:1,vol:0},flags:{}},store.get('mc_wcfg',{}));const saveW=()=>store.set('mc_wcfg',WCFG);
let curSec=0;const WL=[];const syncWL=()=>{WL.length=0;WLS.forEach(x=>x.s.forEach(y=>{if(!WL.includes(y))WL.push(y)}));LSTS.all[LSTS.cur]=WLS;store.set('mc_wls',WLS);store.set('mc_lists',LSTS)};syncWL();
const FLAGS=['#f23645','#2962ff','#089981','#ff9800','#9c27b0','#00bcd4','#e91e63'];const PREV={},FLS={};
// lista ta de pe TradingView (adăugată o singură dată în browserul tău)
if(!store.get('mc_tv_imp2',0)){store.set('mc_tv_imp2',1);
  [['TRADINGVIEW · CRIPTO',['BYBIT:CLUSDT.P','BYBIT:SOLUSDT','ETHUSDT','BTCUSDT','BYBIT:LINKUSDT','BNBUSDT','XRPUSDT','BYBIT:HYPEUSDT','BYBIT:AAVEUSDT.P','BYBIT:LDOUSDT','BYBIT:UNIUSDT','BYBIT:PONSUSDT.P','INJUSDT','BYBIT:NEARUSDT']],
   ['TRADINGVIEW · ACȚIUNI / MĂRFURI',['BYBIT:NVDAUSDT.P','BYBIT:INTCUSDT.P','BYBIT:AMDSTOCKUSDT.P','BYBIT:SNDKUSDT.P','XAUUSDT.P','XAGUSDT.P']]].forEach(([n,sy])=>{if(!WLS.some(x=>x.n===n))WLS.push({n,o:true,s:sy})});
  LSTS.all[LSTS.cur]=WLS;syncWL();wl()}
// migrare: în secțiunile TRADINGVIEW, aceeași bursă ca în lista de pe TradingView (Bybit unde TradingView folosește Bybit)
setTimeout(()=>{if(!store.get('mc_tv_imp4',0)){store.set('mc_tv_imp4',1);const cr=WLS.find(x=>/TRADINGVIEW.*CRIPTO/.test(x.n)),ac=WLS.find(x=>/TRADINGVIEW.*ACȚIUNI/.test(x.n));
  if(cr){['CRYPTOCAP:BTC.D','CRYPTOCAP:USDT.D','CRYPTOCAP:TOTAL2','BITSTAMP:BTCUSD','BYBIT:MNTUSDT'].forEach(x=>cr.s.includes(x)||cr.s.push(x))}if(ac&&!ac.s.includes('COPPERUSDT.P'))ac.s.push('COPPERUSDT.P');if(cr||ac){syncWL();wl()}}},0);
// migrare: dominanțele (BTC.D, ETH.D, USDT.D) se mută într-o secțiune proprie „Dominanță”, pusă după secțiunea din care au plecat
setTimeout(()=>{if(store.get('mc_dom1',0))return;store.set('mc_dom1',1);const D=['CRYPTOCAP:BTC.D','CRYPTOCAP:ETH.D','CRYPTOCAP:USDT.D'];if(WLS.some(x=>x.n==='Dominanță'))return;
  let at=-1;WLS.forEach((x,i)=>{const n=x.s.length;x.s=x.s.filter(y=>!D.includes(y));if(x.s.length<n&&at<0)at=i});WLS.splice(at<0?WLS.length:at+1,0,{n:'Dominanță',s:D.slice()});syncWL();wl()},0);
if(!store.get('mc_tv_imp3',0)){store.set('mc_tv_imp3',1);
  const MV={'CLUSDT.P':'BYBIT:CLUSDT.P',SOLUSDT:'BYBIT:SOLUSDT',LINKUSDT:'BYBIT:LINKUSDT',HYPEUSDT:'BYBIT:HYPEUSDT','AAVEUSDT.P':'BYBIT:AAVEUSDT.P',LDOUSDT:'BYBIT:LDOUSDT',UNIUSDT:'BYBIT:UNIUSDT','PONSUSDT.P':'BYBIT:PONSUSDT.P',NEARUSDT:'BYBIT:NEARUSDT',
    'NVDAUSDT.P':'BYBIT:NVDAUSDT.P','INTCUSDT.P':'BYBIT:INTCUSDT.P','AMDUSDT.P':'BYBIT:AMDSTOCKUSDT.P','SNDKUSDT.P':'BYBIT:SNDKUSDT.P'};
  let ch=0;Object.values(LSTS.all).forEach(L=>L.forEach(x=>{if(!/^TRADINGVIEW/.test(x.n))return;const n=[...new Set(x.s.map(y=>MV[y]||y))];if(n.join()!==x.s.join()){x.s=n;ch++}}));
  if(ch){for(const [a,b] of Object.entries(MV))if(WCFG.flags[a]&&!WCFG.flags[b]){WCFG.flags[b]=WCFG.flags[a];if(!Object.values(LSTS.all).some(L=>L.some(x=>x.s.includes(a))))delete WCFG.flags[a]}
    saveW();syncWL();wl()}}
const TVL={XAU:'metal/gold',XAG:'metal/silver',XPT:'metal/platinum',XPD:'metal/palladium',COPPER:'metal/copper',CL:'crude-oil',BZ:'crude-oil',NATGAS:'natural-gas',AAPL:'apple',AMD:'advanced-micro-devices',AMZN:'amazon',NVDA:'nvidia',TSLA:'tesla',MSFT:'microsoft',GOOGL:'alphabet',META:'meta-platforms',NFLX:'netflix',INTC:'intel',MSTR:'microstrategy',COIN:'coinbase',PLTR:'palantir',SNDK:'sandisk',ORCL:'oracle',AVGO:'broadcom',TSM:'taiwan-semiconductor',MU:'micron-technology',BABA:'alibaba',HOOD:'robinhood',PYPL:'paypal',UBER:'uber',DIS:'walt-disney',JPM:'jpmorgan-chase',V:'visa',WMT:'walmart',KO:'coca-cola',MCD:'mcdonalds',NKE:'nike',CRM:'salesforce',ADBE:'adobe',QCOM:'qualcomm',ASML:'asml',ARM:'arm',SMCI:'super-micro-computer',MARA:'marathon-digital',IBM:'ibm',CSCO:'cisco',GME:'gamestop',AMC:'amc-entertainment',SHOP:'shopify',SPY:'spdr-s-and-p-500-etf-trust',QQQ:'invesco',IBIT:'ishares',CRCL:'circle',SONY:'sony',XIAOMI:'xiaomi',SAMSUNG:'samsung',DELL:'dell',SNOW:'snowflake',NET:'cloudflare',CRWD:'crowdstrike',RIVN:'rivian',NIO:'nio',LLY:'eli-lilly',PFE:'pfizer',GS:'goldman-sachs',BAC:'bank-of-america',XOM:'exxon'};
const ICSRC=l=>{if(/^total\d*$|^others/.test(l))return ['https://s3-symbol-logo.tradingview.com/crypto-total-market-cap--big.svg'];const U=l.toUpperCase().replace(/^1000+|^1M/,'').replace(/\.D$/,'');const U2=U.replace(/STOCK$/,'');if(U2!==U&&TVL[U2]&&!TVL[U])return [`https://s3-symbol-logo.tradingview.com/${TVL[U2]}--big.svg`];const a=[`https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/32/color/${U.toLowerCase()}.png`,`https://assets.coincap.io/assets/icons/${U.toLowerCase()}@2x.png`,`https://bin.bnbstatic.com/static/assets/logos/${U}.png`,`https://s3-symbol-logo.tradingview.com/crypto/XTVC${U}--big.svg`];if(TVL[U])a.unshift(`https://s3-symbol-logo.tradingview.com/${TVL[U]}--big.svg`);return a};
const ICOK={};function coinErr(im,l,ch){const L=ICSRC(l),i=(+im.dataset.f||0)+1;if(i<L.length){im.dataset.f=i;ICOK[l]=i;im.src=L[i]}else{ICOK[l]=-1;const sp=document.createElement('span');sp.className='ci';sp.style.cssText='display:inline-grid;place-items:center;font-size:10px;font-weight:700;border-radius:50%;background:#2a2e39;width:'+im.style.width+';height:'+im.style.height;sp.textContent=ch;im.replaceWith(sp)}}
function coinImg(b,sz=18){const l=b.toLowerCase(),k=ICOK[l]||0;if(k<0)return `<span class="ci" style="display:inline-grid;place-items:center;font-size:10px;font-weight:700;border-radius:50%;background:#2a2e39;width:${sz}px;height:${sz}px">${b[0]}</span>`;return `<img class="ci" style="width:${sz}px;height:${sz}px" src="${ICSRC(l)[k]}" data-f="${k}" onerror="coinErr(this,'${l}','${b[0]}')">`}
// actualizare pe loc: schimbă doar nodurile care diferă; iconițele (img) rămân aceleași, deci nu se mai reîncarcă la fiecare tick
function morph(o,n){if(o.nodeType!==n.nodeType||o.nodeName!==n.nodeName){if(o.nodeType===1&&o.classList?.contains('ci')&&n.nodeName==='IMG'&&o.nodeName==='SPAN')return;o.replaceWith(n);return}
  if(o.nodeType===3||o.nodeType===8){if(o.nodeValue!==n.nodeValue)o.nodeValue=n.nodeValue;return}
  if(o.nodeName==='IMG'){if(o.getAttribute('onerror')!==n.getAttribute('onerror')||o.style.width!==n.style.width)o.replaceWith(n);return}
  for(const a of [...o.attributes])if(!n.hasAttribute(a.name))o.removeAttribute(a.name);
  for(const a of [...n.attributes])if(o.getAttribute(a.name)!==a.value)o.setAttribute(a.name,a.value);morphKids(o,n)}
// rândurile cu data-s se potrivesc după simbol, nu după poziție: dacă un rând lipsește o clipă, celelalte nu-și mai iau iconița vecinului
const mkey=e=>e.nodeType===1&&e.dataset&&e.dataset.s!=null?(e.dataset.si||'')+'|'+e.dataset.s:null;
function morphKids(o,n){const B=[...n.childNodes];if(B.some(mkey)){const old=new Map();for(const c of [...o.childNodes]){const k=mkey(c);if(k!=null)old.set(k,c)}
    let ref=o.firstChild;for(const b of B){const k=mkey(b);let c=k!=null?old.get(k):(ref&&mkey(ref)==null?ref:null);if(k!=null)old.delete(k);
      if(c){if(c!==ref)o.insertBefore(c,ref);else ref=ref.nextSibling;morph(c,b)}else o.insertBefore(b,ref)}
    while(ref){const nx=ref.nextSibling;ref.remove();ref=nx}return}
  const A=[...o.childNodes];B.forEach((b,i)=>{if(A[i])morph(A[i],b);else o.appendChild(b)});for(let i=B.length;i<A.length;i++)A[i].remove()}
function setHTML(el,h){const t=document.createElement(el.tagName);t.innerHTML=h;morphKids(el,t)}
const ICC=['#f7931a','#627eea','#f3ba2f','#9945ff','#23292f','#c2a633','#0033ad','#e84142','#2a5ada','#8247e5'];
async function tickers(list){const ALL=list,oth=list.filter(x=>exOf(x)!=='BINANCE');list=list.filter(x=>exOf(x)==='BINANCE');const sp=list.filter(x=>!isF(x)),fu=list.filter(isF);let out=[];
  if(oth.length){const g={};oth.forEach(x=>(g[exOf(x)]=g[exOf(x)]||[]).push(x));for(const k in g)if(EXS[k])try{out=out.concat(await EXS[k].tick(g[k]))}catch(e){warn('Prețuri 24h '+k,e)}}
  if(sp.length)out=out.concat(await (await fetch('https://api.binance.com/api/v3/ticker/24hr?symbols='+encodeURIComponent(JSON.stringify(sp)))).json());
  if(fu.length){const rs=await Promise.all(fu.map(x=>fetch('https://fapi.binance.com/fapi/v1/ticker/24hr?symbol='+rawS(x)).then(r=>r.json()).then(t=>({...t,symbol:x})).catch(()=>null)));out=out.concat(rs.filter(Boolean))}
  return ALL.map(x=>out.find(t=>t.symbol===x)).filter(Boolean)}
const DX={};
async function dxLoad(sy){const now=Date.now();if(DX[sy]&&now-DX[sy].at<60000)return DX[sy];const o={at:now};
  try{const k=await (await fetch(`${KLURL(sy)}&interval=1d&limit=400`)).json();o.d=k.map(x=>({t:x[0]/1000,o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[7]}))}catch(e){o.d=[]}
  if(isF(sy)&&exOf(sy)==='BINANCE'){try{const r=rawS(sy);const [pi,oi]=await Promise.all([fetch('https://fapi.binance.com/fapi/v1/premiumIndex?symbol='+r).then(x=>x.json()),fetch('https://fapi.binance.com/fapi/v1/openInterest?symbol='+r).then(x=>x.json())]);o.fund=+pi.lastFundingRate;o.next=+pi.nextFundingTime;o.mark=+pi.markPrice;o.oi=+oi.openInterest}catch(e){warn('Funding/OI '+sy,e)}}
  return DX[sy]=o}
function techRating(D){if(D.length<210)return null;const c=D.map(x=>x.c),last=c.at(-1);let ma=[],os=[];
  for(const n of [10,20,30,50,100,200]){const s1=sma(c,n).at(-1),e1=ema(c,n).at(-1);ma.push(Math.sign(last-s1),Math.sign(last-e1))}
  const r=rsi(c,14).at(-1);os.push(r<30?1:r>70?-1:0);const H=D.map(x=>x.h),L=D.map(x=>x.l),hh=highest(H,14).at(-1),ll=lowest(L,14).at(-1),st=100*(last-ll)/((hh-ll)||1);os.push(st<20?1:st>80?-1:0);
  const tp=D.map(x=>(x.h+x.l+x.c)/3),m=sma(tp,20).at(-1),md=tp.slice(-20).reduce((a,x)=>a+Math.abs(x-m),0)/20,cci=(tp.at(-1)-m)/(0.015*md||1);os.push(cci<-100?1:cci>100?-1:0);
  const mc=sub(ema(c,12),ema(c,26)),sg=emaN(mc,9);os.push(Math.sign(mc.at(-1)-sg.at(-1)));os.push(Math.sign(c.at(-1)-c.at(-11)));const ao=sub(sma(D.map(x=>(x.h+x.l)/2),5),sma(D.map(x=>(x.h+x.l)/2),34));os.push(Math.sign(ao.at(-1)-ao.at(-2)));
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,cnt=a=>({b:a.filter(x=>x>0).length,n:a.filter(x=>!x).length,s:a.filter(x=>x<0).length});return {ma:avg(ma),os:avg(os),all:(avg(ma)+avg(os))/2,cm:cnt(ma),co:cnt(os)}}
const RLBL=v=>v>.5?['Cumpărare puternică','#089981']:v>.1?['Cumpărare','#089981']:v<-.5?['Vânzare puternică','#f23645']:v<-.1?['Vânzare','#f23645']:['Neutru','#b2b5be'];
function gauge(v,title){const [l,cl]=RLBL(v),a=Math.PI*(1-(v+1)/2),x=50+38*Math.cos(a),y=48-38*Math.sin(a);
  return `<div class="gg"><svg viewBox="0 0 100 56" width="100%"><path d="M12 48A38 38 0 0 1 88 48" fill="none" stroke="#2a2e39" stroke-width="7"/><path d="M12 48A38 38 0 0 1 30 15" fill="none" stroke="#f2364599" stroke-width="7"/><path d="M70 15A38 38 0 0 1 88 48" fill="none" stroke="#08998199" stroke-width="7"/><line x1="50" y1="48" x2="${x}" y2="${y}" stroke="#d1d4dc" stroke-width="2"/><circle cx="50" cy="48" r="3" fill="#d1d4dc"/></svg><div style="color:${cl};font-weight:600;font-size:13px">${l}</div><div class="gt">${title}</div></div>`}
let dxTok=0;
async function detailCard(t,c,pos){const sy=t.symbol,q=quoteOf(sy);const sg=v=>v>=0?'+':'−',ch=+t.priceChange,cp=+t.priceChangePercent;
  // ca în TradingView: simbol 14px, descriere + bursă, tip în gri, preț 28px cu moneda alături, schimbarea pe rândul de sub
  const head=`<div class="dt1">${coinImg(baseOf(sy),24)}${sy.replace(/^[A-Z]+:/,'')}</div><div class="dsc">${baseOf(sy)} / ${q==='USDT'?'TetherUS':q}<i>${exOf(sy)}</i></div><div class="dkind">${isF(sy)?'Perpetual':'Spot'}<i>Crypto</i></div>
   <div class="bigw"><span class="big">${fmt(t.lastPrice)}</span><span class="cur">${q}</span></div>
   <div class="dch ${c}"><span>${sg(ch)}${fmt(Math.abs(ch),prec(+t.lastPrice))}</span><span>${sg(cp)}${Math.abs(cp).toFixed(2)}%</span></div>
   <div class="mko"><svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="3.5" fill="currentColor"/><circle cx="9" cy="9" r="6.5" fill="none" stroke="currentColor" stroke-opacity=".35"/></svg>Piață deschisă</div>
   <div class="row"><span>${fmt(t.lowPrice)}</span><span>Interval zilnic</span><span>${fmt(t.highPrice)}</span></div><div class="bar"><i style="left:${pos}%"></i></div>`;
  const tok=++dxTok;const D=await dxLoad(sy);if(tok!==dxTok)return;const d=D.d||[];
  let h52='',perf='',st='',tech='';
  if(d.length){const y=d.slice(-365),hi=Math.max(...y.map(x=>x.h)),lo=Math.min(...y.map(x=>x.l)),p52=(t.lastPrice-lo)/((hi-lo)||1)*100;
    h52=`<div class="row"><span>${fmt(lo)}</span><span>Interval 52 săpt.</span><span>${fmt(hi)}</span></div><div class="bar"><i style="left:${p52}%"></i></div>`;
    const last=+t.lastPrice,ago=n=>d.length>n?d[d.length-1-n].c:d[0].c,yt=d.find(x=>new Date(x.t*1000).getUTCFullYear()===new Date().getUTCFullYear());
    const P=[['1S',ago(7)],['1L',ago(30)],['3L',ago(90)],['6L',ago(180)],['YTD',yt?yt.o:d[0].o],['1A',ago(365)]].map(([n,b])=>[n,(last/b-1)*100]);
    perf='<h5 class="dh">Performanță</h5><div class="perf">'+P.map(([n,v])=>`<div style="background:${v>=0?'#22ab9433':'#f7525f33'}"><b class="${v>=0?'up':'dn'}">${v>=0?'+':'−'}${Math.abs(v).toFixed(2)}%</b><span>${n}</span></div>`).join('')+'</div>';
    const av=d.slice(-31,-1).reduce((a,x)=>a+x.v,0)/30;
    st='<h5 class="dh">Statistici cheie</h5>'+[['Volum 24h',fmtV(+t.quoteVolume)+' '+q],['Volum mediu (30z)',fmtV(av)+' '+q],['Preț mediu ponderat 24h',fmt(+t.weightedAvgPrice||0)],['Deschidere 24h',fmt(+t.openPrice)],['Tranzacții 24h',(+t.count||0).toLocaleString('ro')],['Maxim istoric (400z)',fmt(Math.max(...d.map(x=>x.h)))],
      ...(D.fund!=null?[['Funding rate',`<span class="${D.fund>=0?'up':'dn'}">${(D.fund*100).toFixed(4)}%</span>`],['Următorul funding',new Date(D.next).toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'})],['Preț mark',fmt(D.mark)],['Open interest',fmtV(D.oi)+' '+baseOf(sy)+' (~'+fmtV(D.oi*D.mark)+' '+q+')']]:[])].map(([a,b])=>`<div class="row kv"><span>${a}</span><span>${b}</span></div>`).join('');
    const R=techRating(d);if(R)tech=`<h5 class="dh">Analiză tehnică (1Z)</h5><div class="ggs">${gauge(R.os,'Oscilatoare')}${gauge(R.all,'Rezumat')}${gauge(R.ma,'Medii mobile')}</div><div class="gcnt">MA: <b class="up">${R.cm.b} cumpărare</b> · ${R.cm.n} neutru · <b class="dn">${R.cm.s} vânzare</b><br>Oscilatoare: <b class="up">${R.co.b}</b> · ${R.co.n} · <b class="dn">${R.co.s}</b></div>`}
  setHTML($('#detail'),head+h52+perf+tech+st)}
function liveWL(){const spot=[],fut=[];WL.filter(x=>exOf(x)==='BINANCE').forEach(x=>isF(x)?fut.push(x):spot.push(x));const key=spot.join(',')+'|'+fut.join(',');if(key===lwsKey)return;lwsKey=key;lwsSocks.forEach(w=>{w.onclose=null;w.close()});lwsSocks=[];
  const mk=(base,list,fu)=>{if(!list.length)return;const ws=new WebSocket(base+'/stream?streams='+list.map(x=>rawS(x).toLowerCase()+'@ticker').join('/'));
    ws.onmessage=m=>{const d=JSON.parse(m.data).data;if(!d)return;const name=fu?d.s+'.P':d.s;LIVE[name]={symbol:name,lastPrice:d.c,priceChange:d.p,priceChangePercent:d.P,quoteVolume:d.q,lowPrice:d.l,highPrice:d.h,openPrice:d.o,weightedAvgPrice:d.w,count:d.n,_t:Date.now()};if(Date.now()-wlT>900){wlT=Date.now();wl()}};
    ws.onclose=()=>{if(lwsKey===key)setTimeout(()=>{lwsKey='';liveWL()},3000)};lwsSocks.push(ws)};
  mk('wss://stream.binance.com:9443',spot,false);mk('wss://fstream.binance.com',fut,true)}
// schimbarea ca în TradingView: față de deschiderea zilei (00:00 UTC), nu pe 24 h glisante
const DOPEN={};const utc0=()=>{const d=new Date();return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())};
function dayChg(t){if(!t)return t;const D=DOPEN[t.symbol],z=utc0();
  if(!D||D.t!==z){if(!D||(D.t!==z&&!D.busy&&Date.now()-(D.at||0)>60000)){const o=DOPEN[t.symbol]={t:D?.t,o:D?.o,busy:true,at:Date.now()};
    fetch(`${KLURL(t.symbol)}&interval=1d&limit=1`).then(r=>r.json()).then(k=>{const r=Array.isArray(k)&&k.at(-1);if(r&&+r[0]===z){o.t=z;o.o=+r[1]}else o.no=1}).catch(e=>warn('Deschiderea zilei '+t.symbol,e)).finally(()=>o.busy=false)}
    return t}
  const last=+t.lastPrice;return {...t,priceChange:String(last-D.o),priceChangePercent:String(D.o?(last/D.o-1)*100:0),openPrice:String(D.o)}}
// zecimale ca în TradingView (după pasul de preț): maximul de zecimale semnificative văzute la preț, max, min, deschidere
const TICKD={};function tdp(t){const dec=v=>{if(v==null||v==='')return -1;const m=String(v).match(/\.(\d*?)0*$/);return m?m[1].length:0};
  const d=Math.min(8,Math.max(TICKD[t.symbol]??-1,...[t.lastPrice,t.highPrice,t.lowPrice,t.openPrice].map(dec)));if(d<0)return undefined;TICKD[t.symbol]=d;return d}
async function wl(){if(EMBED)return;try{liveWL();const isFresh=x=>LIVE[x]&&Date.now()-LIVE[x]._t<6000,miss=WL.filter(x=>!isFresh(x));const got=miss.length?await tickers(miss):[];const j=WL.map(x=>isFresh(x)?LIVE[x]:got.find(t=>t.symbol===x)).filter(Boolean).map(dayChg);const C=WCFG.cols,COLS=[['last','Ultim'],['chg','Schimb.'],['pct','Schimb.%'],['vol','Volum']].filter(x=>C[x[0]]);
  document.querySelectorAll('.wlh,#wl').forEach(e=>e.style.setProperty('--wcols',`1.4fr ${COLS.map(()=>'.9fr').join(' ')}`));
  const ar=k=>WCFG.sort&&WCFG.sort.c===k?(WCFG.sort.d>0?' ▴':' ▾'):'';
  const so=k=>WCFG.sort&&WCFG.sort.c===k?' class="so"':'';$('#wlh').innerHTML=`<span data-sc="sym"${so('sym')}>Simbol${ar('sym')}</span>`+COLS.map(([k,l])=>`<span data-sc="${k}"${so(k)}>${l}${ar(k)}</span>`).join('');
  document.querySelectorAll('#wlh [data-sc]').forEach(h=>h.onclick=()=>{const k=h.dataset.sc;WCFG.sort=!WCFG.sort||WCFG.sort.c!==k?{c:k,d:-1}:WCFG.sort.d<0?{c:k,d:1}:null;saveW();wl()});
  const val=(t,k)=>k==='sym'?t.symbol:k==='last'?+t.lastPrice:k==='chg'?+t.priceChange:k==='pct'?+t.priceChangePercent:+t.quoteVolume;
  const row=t=>{const dp=tdp(t),c=+t.priceChange>=0?'up':'dn',b=baseOf(t.symbol),pv=PREV[t.symbol],ls=fmt(t.lastPrice,dp);PREV[t.symbol]=+t.lastPrice;let H=FLS[t.symbol];if(!H)H={s:ls,i:ls.length,d:0,t:0};else if(H.s!==ls){let i=0;while(i<ls.length&&H.s[i]===ls[i])i++;H={s:ls,i,d:pv!=null&&+t.lastPrice!==pv?(+t.lastPrice>pv?1:-1):H.d,t:Date.now()}}FLS[t.symbol]=H;const el=Date.now()-H.t,hc=H.d>0?'up':H.d<0?'dn':'',hl=hc&&el<500?` style="animation:${H.d>0?'hu':'hd'} .5s -${el}ms"`:'';const F=WCFG.flags[t.symbol];
    const cell={last:`<span class="lp"${hl}>${hc&&H.i<ls.length?`${ls.slice(0,H.i)}<span class="${hc}">${ls.slice(H.i)}</span>`:ls}</span>`,chg:`<span class="${c}">${fmt(t.priceChange,dp).replace(/^-/,'−')}</span>`,pct:`<span class="${c}">${(+t.priceChangePercent).toFixed(2).replace(/^-/,'−')}%</span>`,vol:`<span>${fmtV(+t.quoteVolume)}</span>`};
    return `<div class="wl ${t.symbol===state.sym?'act':''}" draggable="true" data-s="${t.symbol}" style="${F?`box-shadow:inset 3px 0 ${F}`:''}"><span class="s" title="${t.symbol}">${coinImg(b)}${t.symbol.replace(/^[A-Z]+:/,'')}<span class="x" data-rm="${t.symbol}" title="Scoate din listă">✕</span></span>${COLS.map(([k])=>cell[k]).join('')}</div>`};
  const ord=arr=>{if(!WCFG.sort)return arr;const {c:k,d}=WCFG.sort;return arr.slice().sort((a,b2)=>{const A=j.find(x=>x.symbol===a),B=j.find(x=>x.symbol===b2);if(!A||!B)return 0;const x=val(A,k),y=val(B,k);return (typeof x==='string'?x.localeCompare(y):x-y)*d})};
  const WLHTML=WLS.map((sec,si)=>`<div class="wsec ${si===curSec?'cur':''}" data-si="${si}"><span class="wt"><span class="wv">${sec.o?'▾':'▸'}</span>${sec.n}</span><span class="wa"><b data-ren="${si}" title="Redenumește">✎</b><b data-del="${si}" title="Șterge secțiunea">✕</b></span></div>`+
    (sec.o?ord(sec.s).map(sy=>{const t=j.find(x=>x.symbol===sy);return t?row(t).replace('data-s=',`data-si="${si}" data-s=`):''}).join(''):'')).join('')+'<div class="wnew" id="wnew">＋ Secțiune nouă</div>';if(WLHTML!==window.__wlh){window.__wlh=WLHTML;setHTML($('#wl'),WLHTML)}
  document.querySelectorAll('.wsec').forEach(h=>h.onclick=ev=>{const si=+h.dataset.si;if(ev.target.dataset.ren!=null){const n=prompt('Nume secțiune:',WLS[si].n);if(n){WLS[si].n=n.toUpperCase();syncWL();wl()}return}
    if(ev.target.dataset.del!=null){if(confirm('Ștergi secțiunea '+WLS[si].n+' și simbolurile din ea?')){WLS.splice(si,1);if(!WLS.length)WLS.push({n:'CRYPTO',o:true,s:[]});curSec=0;syncWL();wl()}return}
    curSec=si;WLS[si].o=!WLS[si].o;syncWL();wl()});
  document.querySelectorAll('.wsec').forEach(h=>{h.ondragover=e=>e.preventDefault();h.ondrop=e=>{e.preventDefault();const [fs,sy]=e.dataTransfer.getData('text').split('|'),ts=+h.dataset.si;WLS[+fs].s=WLS[+fs].s.filter(x=>x!==sy);if(!WLS[ts].s.includes(sy))WLS[ts].s.push(sy);syncWL();wl()}});
  document.querySelectorAll('.wl').forEach(e=>{e.ondragstart=ev=>ev.dataTransfer.setData('text',e.dataset.si+'|'+e.dataset.s);e.ondragover=ev=>ev.preventDefault();
    e.ondrop=ev=>{ev.preventDefault();const [fs,sy]=ev.dataTransfer.getData('text').split('|'),ts=+e.dataset.si;if(sy===e.dataset.s)return;WLS[+fs].s=WLS[+fs].s.filter(x=>x!==sy);const arr=WLS[ts].s.filter(x=>x!==sy);arr.splice(arr.indexOf(e.dataset.s),0,sy);WLS[ts].s=arr;syncWL();wl()}});
  $('#wnew').onclick=()=>{const n=prompt('Nume secțiune nouă:','ALTCOIN');if(n){WLS.push({n:n.toUpperCase(),o:true,s:[]});curSec=WLS.length-1;syncWL();wl()}};
  document.querySelectorAll('.wl').forEach(e=>e.onclick=ev=>{if(ev.target.dataset.rm){const si=+e.dataset.si;WLS[si].s=WLS[si].s.filter(x=>x!==ev.target.dataset.rm);syncWL();return wl()}if(gridGo(e.dataset.s))return;state.sym=e.dataset.s;$('#sym').value=state.sym;store.set('mc_state',state);load();wl()});
  const t=j.find(x=>x.symbol===state.sym)||dayChg((await tickers([state.sym]))[0]);
  const c=+t.priceChange>=0?'up':'dn',pos=(t.lastPrice-t.lowPrice)/((t.highPrice-t.lowPrice)||1)*100;
  detailCard(t,c,pos);
}catch(e){warn('Detalii watchlist',e)}}
$('#wladd').onclick=()=>openSearch('add');
$('#wlimp').onclick=()=>$('#wlfile').click();
$('#wlfile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const txt=await f.text();e.target.value='';
  const known=new Set(ALLSYM.map(x=>x.s));const toks=txt.split(/[,\n\r]+/).map(t=>t.trim()).filter(Boolean);let sec=null,added=0;const skip=[];
  const getSec=n=>{let x=WLS.find(w=>w.n===n);if(!x){x={n,o:true,s:[]};WLS.push(x)}return x};
  for(const t of toks){if(t.startsWith('###')){sec=getSec(t.slice(3).trim().toUpperCase()||'LISTĂ');continue}
    let sy=(t.includes(':')?t.split(':')[1]:t).toUpperCase().replace(/^\s+|\s+$/g,'');
    if(!known.has(sy)){const alt=[sy+'T',sy.replace(/USD$/,'USDT'),sy.replace(/\.P$/,'')+'.P',sy.replace(/USD$/,'USDT')+'.P',sy==='XAUUSD'?'XAUTUSDT':'',sy==='SILVER'||sy==='XAGUSD'?'XAGUSDT.P':'',sy==='GOLD'?'XAUTUSDT':''].find(a=>known.has(a));if(alt)sy=alt;else{skip.push(t);continue}}
    const target=sec||getSec('IMPORT TRADINGVIEW');if(!target.s.includes(sy)){target.s.push(sy);added++}}
  syncWL();wl();alert(`Importat: ${added} simboluri.`+(skip.length?`\nNu există pe Binance (sărite): ${skip.join(', ')}`:''))};
// modal indicatori
$('#indBtn').onclick=()=>{$('#modal').style.display='flex';$('#isearch').value='';$('#isearch').focus();buildSide()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#modal').style.display='none'});
$('#mclose').onclick=()=>$('#modal').style.display='none';
$('#modal').onclick=e=>{if(e.target.id==='modal')$('#modal').style.display='none'};
const filt=()=>buildSide();const _f0=()=>{const q=$('#isearch').value.toLowerCase();document.querySelectorAll('#modal .ind').forEach(r=>r.style.display=r.textContent.toLowerCase().includes(q)?'':'none')};
$('#isearch').oninput=filt;
setTimeout(()=>{$('#gotoBtn').onclick=()=>{const v=prompt('Mergi la dată (AAAA-LL-ZZ sau AAAA-LL-ZZ HH:MM):',new Date().toISOString().slice(0,10));if(!v)return;const t=Date.parse(v.trim().replace(' ','T')+(CS.tz==='utc'&&!/Z$/.test(v)?(v.length>10?':00Z':'T00:00:00Z'):''));if(isNaN(t))return alert('Dată invalidă');goDate(t/1000)};
 $('#clock').style.cursor='pointer';$('#clock').title='Schimbă fusul orar (UTC / local)';$('#clock').onclick=()=>{CS.tz=CS.tz==='utc'?'local':'utc';localStorage.mc_cs=JSON.stringify(CS);location.reload()}},0);
// mergi la dată
window.goDate=async ts=>{if(!data.length)return;if(ts<data[0].time){$('#status').textContent='Se încarcă istoric…';let end=RAWD[0].time*1000-1,more=[];
  for(let k=0;k<20&&end/1000>ts-barSec()*100;k++){const j=await (await fetch(`${KLURL(state.sym)}&interval=${state.tf}&limit=1000&endTime=${end}`)).json();if(!j.length)break;more=j.concat(more);end=j[0][0]-1}
  RAWD=more.map(k=>({time:k[0]/1000,open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5]})).concat(RAWD);data=xfD();buildMain();renderAll();$('#status').textContent=''}
  const i=data.findIndex(d=>d.time>=ts);const c=i<0?data.length-1:i;const go=()=>chart.timeScale().setVisibleLogicalRange({from:c-60,to:c+60});go();setTimeout(go,300)};
// intervale jos + ceas
const RG=[['1D',86400,'1m'],['5D',432000,'5m'],['1M',2592000,'30m'],['3M',7776000,'1h'],['6M',15552000,'2h'],['YTD',0,'1d'],['1Y',31536000,'1d'],['5Y',157680000,'1w'],['All',-1,'1M']];
$('#ranges').innerHTML=RG.map(r=>`<button data-r="${r[1]}" data-tf="${r[2]}" title="${r[0]} (interval ${r[2]})">${r[0]}</button>`).join('')+'<span class="sep"></span><button id="gotoBtn" title="Mergi la dată"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg></button><input type="datetime-local" id="gotoIn" style="position:absolute;opacity:0;pointer-events:none;width:0">';
document.querySelectorAll('#ranges button[data-r]').forEach(b=>b.onclick=async()=>{if(b.dataset.tf!==state.tf){state.tf=b.dataset.tf;store.set('mc_state',state);markTf();await load()}if(!data.length)return;document.querySelectorAll('#ranges button').forEach(x=>x.classList.toggle('on',x===b));const r=+b.dataset.r,to=data.at(-1).time;
  if(r<0)return chart.timeScale().fitContent();const from=r===0?Date.UTC(new Date().getUTCFullYear(),0,1)/1000:to-r;
  chart.timeScale().setVisibleRange({from:Math.max(from,data[0].time),to})});
setInterval(()=>{const d=tzD(Date.now()/1000);$('#clock').textContent=`${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())} ${CS.tz==='utc'?'UTC':'(UTC'+(d.getTimezoneOffset()>0?'-':'+')+Math.abs(d.getTimezoneOffset()/60)+')'}`},1000);
wl();setInterval(wl,5000);
