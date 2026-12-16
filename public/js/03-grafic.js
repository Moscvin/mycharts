// ---------- charts ----------
const priceEl=$('#price');
const tsW=()=>priceEl.clientWidth-chart.priceScale('right').width(); // lățimea zonei de bare (axa timpului a graficului principal e ascunsă când există panouri)
const chart=LC.createChart(priceEl,{...theme,autoSize:true});
// scara de preț ca în TradingView: separator de mii (45,403.40), cu zecimalele simbolului
chart.applyOptions({localization:{...theme.localization,priceFormatter:p=>{const d=main?.options().priceFormat?.precision??2;return (p<0?'−':'')+Math.abs(p).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})}}});
// aceeași lățime a scării pe grafic și pe panouri (altfel axa timpului nu se mai aliniază)
setInterval(()=>{const L=[chart,...Object.values(panes).map(p=>p.chart)];if(L.length<2)return;let w=0;for(const c of L){try{w=Math.max(w,c.priceScale('right').width())}catch(e){}}w=Math.max(72,Math.ceil(w));for(const c of L){const o=c.priceScale('right').options();if(o.minimumWidth!==w)c.priceScale('right').applyOptions({minimumWidth:w})}},1000);
// ---- tragere verticală a prețului (ca în TradingView): toate seriile de pe scara din dreapta folosesc un interval fix cât timp PAN.on
const PAN={on:false,min:0,max:0};const panProv=f=>o=>PAN.on?{priceRange:{minValue:PAN.min,maxValue:PAN.max}}:(f?f(o):o());
['addLineSeries','addAreaSeries','addCandlestickSeries','addBarSeries','addHistogramSeries','addBaselineSeries'].forEach(m=>{const orig=chart[m].bind(chart);chart[m]=(op={})=>{if(!op.priceScaleId||op.priceScaleId==='right')op={...op,autoscaleInfoProvider:panProv(op.autoscaleInfoProvider)};return orig(op)}});
function panRefresh(){if(!chart.priceScale('right').options().autoScale)chart.priceScale('right').applyOptions({autoScale:true});else if(main)main.applyOptions({})}
function panOff(){if(!PAN.on)return;PAN.on=false;panRefresh()}
let main=null, ovSeries={}, ovVals={}, panes={};
let ind=store.get('mc_ind2',null);
if(!ind){const old=store.get('mc_ind',{on:{ema:true,ema2:true,vol:true,rsi:true,lsp:true},p:{}});ind={list:[]};const mp={sma2:'sma',ema2:'ema'};let n=1;
  for(const k in old.on){if(!old.on[k])continue;const t=mp[k]||k;if(!IND[t])continue;ind.list.push({id:n++,k:t,p:[...((old.p||{})[k]||(k==='ema2'?[200]:k==='sma2'?[50]:IND[t].p))]})}}
const saveI=()=>store.set('mc_ind2',ind);const has=k=>ind.list.some(x=>x.k===k&&!x.hide);
const icol=(it,j)=>it.cs?.[j]||IND[it.k].cs?.[j]||['#2962ff','#ff6d00','#089981','#f23645','#7e57c2'][j%5];

let PXD=null;function pxDec(){const a=(RAWD.length?RAWD:data).slice(-300);for(let k=0;k<=8;k++){const m=10**k;if(a.every(d=>[d.open,d.high,d.low,d.close].every(v=>Math.abs(v*m-Math.round(v*m))<1e-6)))return k}return null}
function prec(v){v=Math.abs(v||0);return v>=1000?2:v>=10?3:v>=1?4:v>=0.01?5:8}
function pfmt(v){const p=prec(v);return {type:'price',precision:p,minMove:1/10**p}}
const fmt=(v,p)=>v==null||isNaN(v)?'—':(+v).toLocaleString('en-US',{minimumFractionDigits:p??prec(v),maximumFractionDigits:p??prec(v)});
const fmtV=v=>v>=1e9?(v/1e9).toFixed(2)+' B':v>=1e6?(v/1e6).toFixed(2)+' M':v>=1e3?(v/1e3).toFixed(2)+' K':(+v).toFixed(2);
function heikin(d){let po,pc;return d.map((c,i)=>{const cl=(c.open+c.high+c.low+c.close)/4,op=i?(po+pc)/2:(c.open+c.close)/2;po=op;pc=cl;return {...c,open:op,close:cl,high:Math.max(c.high,op,cl),low:Math.min(c.low,op,cl)}})}
// ---- tipuri de grafic care nu depind de timp, ca în TradingView: Renko, Line break, Kagi, Point & Figure, Range
// se construiesc din barele bursei (RAWD); indicatorii se calculează pe cărămizi, ca în TradingView. Mărimea căsuței: ATR(14), fixată la încărcare.
const XFT=['renko','lb','kagi','pnf','range'],XF=()=>XFT.includes(state.ctype);let XB={};
// setări ca în TradingView (pe fiecare grafic, mc_xfs): metoda mărimii căsuței (ATR / fixă / procent la Kagi), lungimea ATR, sursa, fitiluri, număr de linii, inversare
const XSD={renko:{m:'atr',len:14,box:10,src:'close',wick:true},lb:{n:3},kagi:{m:'atr',len:14,rev:1,pct:1},pnf:{m:'atr',len:14,box:10,rev:3,src:'hl'},range:{m:'atr',len:14,r:10}};
let XS=(()=>{const g=store.get('mc_xfs',{}),o={};for(const k in XSD)o[k]={...XSD[k],...(g[k]||{})};return o})();
function xATR(R,len){const key=state.sym+'|'+state.tf+'|'+len;if(XB[key])return XB[key];let a=null;
  for(let i=1;i<R.length;i++){const c=R[i],p=R[i-1].close,tr=Math.max(c.high-c.low,Math.abs(c.high-p),Math.abs(c.low-p));a=a==null?tr:i<=len?a+(tr-a)/i:(a*(len-1)+tr)/len}
  const st=10**-prec(R.at(-1)?.close);return XB[key]=+Math.max(st,Math.round((a||st)/st)*st).toPrecision(12)}
// mărimea căsuței pentru tipul curent; cel mult ~20.000 de căsuțe pe tot istoricul, ca pagina să nu se blocheze
function xSize(R,v){const c=XS[state.ctype],b=c.m==='atr'?xATR(R,Math.max(2,c.len|0)):Math.abs(+v)||xATR(R,14);
  const hi=Math.max(...R.map(x=>x.high)),lo=Math.min(...R.map(x=>x.low));return Math.max(b,(hi-lo)/20000)}
const xPush=(o,b)=>{if(o.length&&b.time<=o.at(-1).time)b.time=o.at(-1).time+1;o.push(b)};
const xR=x=>+x.toFixed(10),xBar=(time,op,cl,v)=>(op=xR(op),cl=xR(cl),{time,open:op,close:cl,high:Math.max(op,cl),low:Math.min(op,cl),volume:v||0});
const xPath=(c,src)=>src==='ohlc'?(c.close>=c.open?[c.open,c.low,c.high,c.close]:[c.open,c.high,c.low,c.close]):[c.close];
function xRenko(R,b,src,wick){const o=[];if(!R.length)return o;let hi=Math.round(R[0].close/b)*b,lo=hi,mn=Infinity,mx=-Infinity;
  for(const c of R){let v=c.volume;for(const p of xPath(c,src)){mn=Math.min(mn,p);mx=Math.max(mx,p);
    for(;;){let br;if(p>=hi+b-1e-12*b){br=xBar(c.time,hi,hi+b,v);if(wick)br.low=xR(Math.min(br.low,mn));lo=hi;hi+=b}
      else if(p<=lo-b+1e-12*b){br=xBar(c.time,lo,lo-b,v);if(wick)br.high=xR(Math.max(br.high,mx));hi=lo;lo-=b}else break;
      xPush(o,br);v=0;mn=mx=p}}}return o}
function xLB(R,n=3){const o=[];for(const c of R){const p=c.close;if(!o.length){if(p!==c.open)xPush(o,xBar(c.time,c.open,p,c.volume));continue}
  const L=o.at(-1),up=L.close>L.open,N=o.slice(-n),hiN=Math.max(...N.map(x=>x.high)),loN=Math.min(...N.map(x=>x.low));
  if(up?p>L.close:p<L.close)xPush(o,xBar(c.time,L.close,p,c.volume));else if(up?p<loN:p>hiN)xPush(o,xBar(c.time,L.open,p,c.volume))}return o}
// Kagi: inversare la o valoare fixă (ATR sau aleasă) sau la un procent din preț
function xKagi(R,rv){const o=[];if(!R.length)return o;let dir=0,ext=R[0].close,et=R[0].time,start=R[0].close,yang=R[0].close>=R[0].open,sh=Infinity,wa=-Infinity;
  const seg=(t,from,to)=>{if(to>from&&to>sh)yang=true;if(to<from&&to<wa)yang=false;xPush(o,{...xBar(t,from,to),color:yang?CS.up:CS.dn})};
  for(const c of R){const p=c.close;if(!dir){if(Math.abs(p-start)>=rv(start)){dir=p>start?1:-1;ext=p;et=c.time}continue}
    if(dir===1){if(p>ext){ext=p;et=c.time}else if(ext-p>=rv(ext)){seg(et,start,ext);sh=ext;start=ext;dir=-1;ext=p;et=c.time}}
    else{if(p<ext){ext=p;et=c.time}else if(p-ext>=rv(ext)){seg(et,start,ext);wa=ext;start=ext;dir=1;ext=p;et=c.time}}}
  if(dir)seg(et,start,ext);return o}
// Point & Figure: sursa maxim/minim (implicit în TradingView) sau închidere; coloana X continuă întâi pe maxim, O pe minim
function xPnF(R,b,rev=3,src='hl'){const o=[];if(!R.length)return o;const E=1e-9;let base=Math.round(R[0].close/b)*b,col={d:0,hi:base,lo:base,t:R[0].time,v:0};
  const out=x=>xPush(o,{...xBar(x.t,x.d>0?x.lo:x.hi,x.d>0?x.hi:x.lo,x.v),pnf:x.d});
  for(const c of R){const H=src==='hl'?c.high:c.close,L=src==='hl'?c.low:c.close;col.v+=c.volume||0;
    if(col.d>=0){if(H>=col.hi+b-E*b){col.hi+=Math.floor((H-col.hi)/b+E)*b;col.d=1}
      else if(col.d===1&&L<=col.hi-rev*b+E*b){out(col);col={d:-1,hi:col.hi-b,lo:col.hi-Math.floor((col.hi-L)/b+E)*b,t:c.time,v:0}}
      else if(col.d===0&&L<=col.lo-b+E*b){col.lo-=Math.floor((col.lo-L)/b+E)*b;col.d=-1}}
    else{if(L<=col.lo-b+E*b)col.lo-=Math.floor((col.lo-L)/b+E)*b;
      else if(H>=col.lo+rev*b-E*b){out(col);col={d:1,lo:col.lo+b,hi:col.lo+Math.floor((H-col.lo)/b+E)*b,t:c.time,v:0}}}}
  if(col.d)out(col);return o}
function xRange(R,r){const o=[];if(!R.length)return o;let cur={o:R[0].open,h:R[0].open,l:R[0].open,t:R[0].time,v:0};
  const close=cl=>{xPush(o,{time:cur.t,open:xR(cur.o),high:xR(Math.max(cur.h,cl)),low:xR(Math.min(cur.l,cl)),close:xR(cl),volume:cur.v})};
  const step=(p,t)=>{for(let k=0;k<5000;k++){if(p>cur.h){if(p-cur.l>=r){const cl=cur.l+r;cur.h=cl;close(cl);cur={o:cl,h:cl,l:cl,t,v:0};continue}cur.h=p}
    if(p<cur.l){if(cur.h-p>=r){const cl=cur.h-r;cur.l=cl;close(cl);cur={o:cl,h:cl,l:cl,t,v:0};continue}cur.l=p}break}};
  for(const c of R){cur.v+=c.volume||0;xPath(c,'ohlc').forEach(p=>step(p,c.time))}
  close(R.at(-1).close);return o}
function xform(R){if(!R.length)return [];const t=state.ctype,c=XS[t];
  if(t==='renko')return xRenko(R,xSize(R,c.box),c.src,c.wick);
  if(t==='lb')return xLB(R,Math.max(1,Math.min(10,c.n|0)));
  if(t==='kagi'){if(c.m==='pct'){const k=Math.max(0.01,+c.pct||1)/100;return xKagi(R,p=>Math.abs(p)*k)}const b=xSize(R,c.rev);return xKagi(R,()=>b)}
  if(t==='pnf')return xPnF(R,xSize(R,c.box),Math.max(1,c.rev|0),c.src);
  if(t==='range')return xRange(R,xSize(R,c.r));return R}
const XNAME={renko:'Renko',lb:'Line break',kagi:'Kagi',pnf:'Point & Figure',range:'Range'};
var gHN=false;function xfBtn(){try{if(!EMBED&&GACT&&!gHN)return}catch(e){}const b=$('#xfSet');if(b){b.style.display=XF()?'':'none';b.title='Setări '+(XNAME[state.ctype]||'')}}
// dialogul de setări, ca în TradingView (Setări → Simbol)
function xfDialog(){if(!XF())return;const t=state.ctype,c={...XS[t]},m=$('#dsmodal');m.querySelector('.hd').firstChild.textContent='Setări '+XNAME[t]+' ';
  const sel=(k,l,o)=>`<div class="ind"><label>${l}</label><select data-x="${k}">${o.map(([v,n])=>`<option value="${v}"${String(c[k])===v?' selected':''}>${n}</option>`).join('')}</select></div>`;
  const num=(k,l,st='any',min=0)=>`<div class="ind" data-row="${k}"><label>${l}</label><input type="number" data-x="${k}" value="${c[k]}" step="${st}" min="${min}" style="width:110px;background:#2a2e39"></div>`;
  const chk=(k,l)=>`<div class="ind"><input type="checkbox" id="x_${k}" data-x="${k}"${c[k]?' checked':''}><label for="x_${k}">${l}</label></div>`;
  const meth=(extra=[])=>sel('m','Metodă mărime căsuță',[['atr','ATR'],['trad','Tradițională'],...extra])+num('len','Lungime ATR',1,2);
  const atr=RAWD.length?xATR(RAWD,Math.max(2,c.len|0)):0;
  let h='<h5>Intrări</h5>';
  if(t==='renko')h+=meth()+num('box','Mărime căsuță')+sel('src','Sursă',[['close','Închidere'],['ohlc','OHLC']])+'<h5>Stil</h5>'+chk('wick','Fitil');
  if(t==='lb')h+=num('n','Număr de linii',1,1);
  if(t==='kagi')h+=meth([['pct','Procent']])+num('rev','Valoare inversare')+num('pct','Inversare (%)');
  if(t==='pnf')h+=meth()+num('box','Mărime căsuță')+num('rev','Inversare (căsuțe)',1,1)+sel('src','Sursă',[['hl','Maxim/Minim'],['close','Închidere']]);
  if(t==='range')h+=meth()+num('r','Interval (preț)');
  if(c.m)h+=`<div style="padding:4px 10px;color:var(--mut);font-size:12px" id="x_info">ATR(${c.len}) acum: ${fmt(atr)}</div>`;
  h+='<div style="display:flex;justify-content:space-between;padding:10px"><button id="x_def">Implicite</button><button id="x_ok" style="background:#2962ff;color:#fff;padding:7px 18px">OK</button></div>';
  m.querySelector('.bd').innerHTML=h;m.style.display='flex';
  const show=()=>{const mv=m.querySelector('[data-x="m"]')?.value;m.querySelectorAll('[data-row]').forEach(r=>{const k=r.dataset.row;r.style.display=k==='len'?(mv==='atr'?'':'none'):(['box','r'].includes(k)||(k==='rev'&&t==='kagi'))?(mv==='trad'?'':'none'):k==='pct'?(mv==='pct'?'':'none'):''});const i=$('#x_info');if(i)i.style.display=mv==='atr'?'':'none'};
  m.querySelectorAll('[data-x="m"]').forEach(x=>x.onchange=()=>{if(x.value==='trad'&&atr)['box','r','rev'].forEach(k=>{const i=m.querySelector(`[data-row="${k}"] input`);if(i&&!(t==='pnf'&&k==='rev')&&+i.value===XSD[t][k])i.value=atr});show()});show();
  const apply=v=>{XS[t]=v;store.set('mc_xfs',XS);data=xfD();buildMain();renderAll();const n=data.length;requestAnimationFrame(()=>chart.timeScale().setVisibleLogicalRange({from:n-Math.min(n,150),to:n+5}));m.style.display='none'};
  $('#x_def').onclick=()=>apply({...XSD[t]});
  $('#x_ok').onclick=()=>{const v={...c};m.querySelectorAll('[data-x]').forEach(x=>v[x.dataset.x]=x.type==='checkbox'?x.checked:x.type==='number'?+x.value:x.value);apply(v)}}
const xfD=()=>XF()?xform(RAWD):RAWD;
let xfT=0,xfQ=0;function xfLive(){const run=()=>{xfT=Date.now();const nd=xform(RAWD),ch=nd.length!==data.length;if(!ch&&JSON.stringify(nd.at(-1))===JSON.stringify(data.at(-1)))return;
  data=nd;setMainData();if(ch)renderAll();legend(data.length-1)};clearTimeout(xfQ);if(Date.now()-xfT>1000)run();else xfQ=setTimeout(run,1000)}
// ---- serii desenate de noi (API „custom series” din lightweight-charts 4.1+), ca în TradingView
// Lumânări de volum: lățimea corpului e proporțională cu volumul, față de cel mai mare volum din zona vizibilă (minim 12%)
class VolCandles{constructor(){this.d=null;this.o=null}
  renderer(){return {draw:(t,pc)=>this.draw(t,pc)}}
  update(d,o){this.d=d;this.o=o}
  priceValueBuilder(r){return [r.high,r.low,r.close]}
  isWhitespace(r){return r.close==null}
  defaultOptions(){return {upColor:CS.up,downColor:CS.dn,wickVisible:true}}
  draw(target,pc){const d=this.d,o=this.o;if(!d||!d.visibleRange)return;
    target.useBitmapCoordinateSpace(({context:ctx,horizontalPixelRatio:hr,verticalPixelRatio:vr})=>{
      const B=d.bars,a=Math.max(0,d.visibleRange.from),z=Math.min(B.length,d.visibleRange.to);let mx=0;for(let i=a;i<z;i++)mx=Math.max(mx,B[i].originalData.volume||0);
      const full=Math.max(1,d.barSpacing*0.8),ww=Math.max(1,Math.floor(hr));
      for(let i=a;i<z;i++){const b=B[i],r=b.originalData;if(r.close==null)continue;const yo=pc(r.open),yc=pc(r.close),yh=pc(r.high),yl=pc(r.low);if([yo,yc,yh,yl].some(v=>v==null))continue;
        ctx.fillStyle=r.close>=r.open?o.upColor:o.downColor;const x=b.x*hr;
        if(o.wickVisible)ctx.fillRect(Math.round(x-ww/2),Math.round(yh*vr),ww,Math.max(1,Math.round((yl-yh)*vr)));
        const bw=Math.max(1,Math.round(full*(mx?Math.max(.12,(r.volume||0)/mx):1)*hr)),top=Math.round(Math.min(yo,yc)*vr),h=Math.max(1,Math.round(Math.abs(yc-yo)*vr));
        ctx.fillRect(Math.round(x-bw/2),top,bw,h)}})}}
// Arie HLC: linia maximului (verde), a minimului (roșu) și a închiderii, cu umplere între maxim–închidere și închidere–minim
class HlcArea{constructor(){this.d=null;this.o=null}
  renderer(){return {draw:(t,pc)=>this.draw(t,pc)}}
  update(d,o){this.d=d;this.o=o}
  priceValueBuilder(r){return [r.high,r.low,r.close]}
  isWhitespace(r){return r.close==null}
  defaultOptions(){return {highColor:CS.up,lowColor:CS.dn,closeColor:'#868993',highFill:CS.up+'33',lowFill:CS.dn+'33',lineWidth:2}}
  draw(target,pc){const d=this.d,o=this.o;if(!d||!d.visibleRange)return;
    target.useBitmapCoordinateSpace(({context:ctx,horizontalPixelRatio:hr,verticalPixelRatio:vr})=>{
      const B=d.bars,a=Math.max(0,d.visibleRange.from-1),z=Math.min(B.length,d.visibleRange.to+1),P=[];
      for(let i=a;i<z;i++){const r=B[i].originalData;if(r.close==null)continue;const h=pc(r.high),l=pc(r.low),c=pc(r.close);if(h==null||l==null||c==null)continue;P.push({x:B[i].x*hr,h:h*vr,l:l*vr,c:c*vr})}
      if(P.length<1)return;
      const fill=(k1,k2,col)=>{ctx.beginPath();P.forEach((p,i)=>i?ctx.lineTo(p.x,p[k1]):ctx.moveTo(p.x,p[k1]));for(let i=P.length-1;i>=0;i--)ctx.lineTo(P[i].x,P[i][k2]);ctx.closePath();ctx.fillStyle=col;ctx.fill()};
      const line=(k,col)=>{ctx.beginPath();P.forEach((p,i)=>i?ctx.lineTo(p.x,p[k]):ctx.moveTo(p.x,p[k]));ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,o.lineWidth*hr);ctx.lineJoin='round';ctx.stroke()};
      fill('h','c',o.highFill);fill('c','l',o.lowFill);line('h',o.highColor);line('l',o.lowColor);line('c',o.closeColor)})}}
function buildMain(){
  if(main)chart.removeSeries(main);
  const t=state.ctype, o={upColor:CS.up,downColor:CS.dn,borderVisible:CS.border,borderUpColor:CS.up,borderDownColor:CS.dn,wickVisible:CS.wick,wickUpColor:CS.up,wickDownColor:CS.dn};
  main = t==='line'?chart.addLineSeries({color:'#2962ff',lineWidth:2}) : t==='linemk'?chart.addLineSeries({color:'#2962ff',lineWidth:2,pointMarkersVisible:true,pointMarkersRadius:3})
       : t==='step'?chart.addLineSeries({color:'#2962ff',lineWidth:2,lineType:1}) : t==='area'?chart.addAreaSeries({lineColor:'#2962ff',topColor:'#2962ff55',bottomColor:'#2962ff00',lineWidth:2})
       : t==='baseline'?chart.addBaselineSeries({baseValue:{type:'price',price:baseMid()},topLineColor:CS.up,topFillColor1:CS.up+'47',topFillColor2:CS.up+'0d',bottomLineColor:CS.dn,bottomFillColor1:CS.dn+'0d',bottomFillColor2:CS.dn+'47',lineWidth:2})
       : t==='columns'?chart.addHistogramSeries({color:CS.up,base:0,autoscaleInfoProvider:()=>{const r=chart.timeScale().getVisibleLogicalRange(),a=data.slice(Math.max(0,Math.floor(r?.from??0)),Math.ceil(r?.to??data.length)+1).map(x=>x.close);if(!a.length)return null;const lo=Math.min(...a),hi=Math.max(...a);return {priceRange:{minValue:lo-(hi-lo)*.25,maxValue:hi}}}})
       : t==='hilo'?chart.addCandlestickSeries({upColor:'#2962ff',downColor:'#2962ff',borderVisible:false,wickVisible:false})
       : t==='volc'?chart.addCustomSeries(new VolCandles(),{upColor:CS.up,downColor:CS.dn,wickVisible:CS.wick})
       : t==='hlc'?chart.addCustomSeries(new HlcArea(),{highColor:CS.up,lowColor:CS.dn,highFill:CS.up+'33',lowFill:CS.dn+'33'})
       : t==='kagi'?chart.addLineSeries({color:CS.up,lineWidth:2,lineType:1,lastValueVisible:true})
       : t==='bar'?chart.addBarSeries({upColor:CS.up,downColor:CS.dn}) : chart.addCandlestickSeries(o);
  PXD=data.length?pxDec():null;setTimeout(()=>window.alLines&&alLines(),0);if(PXD!=null)main.applyOptions({priceFormat:{type:'price',precision:PXD,minMove:1/10**PXD}});
  setMainData(); redrawDrawings();
}
// tipurile de grafic ca în TradingView: transformă bara c (cu închiderea anterioară pc) în punctul seriei principale
const VALT=['line','linemk','step','area','baseline'];
function mpt(c,pc){const t=state.ctype;
  if(VALT.includes(t))return {time:c.time,value:c.close};
  if(t==='columns')return {time:c.time,value:c.close,color:(pc==null||c.close>=pc?CS.up:CS.dn)+'b3'};
  if(t==='hilo')return {time:c.time,open:c.high,high:c.high,low:c.low,close:c.low};
  if(t==='kagi')return {time:c.time,value:c.close,color:c.color};
  if(t==='hlc')return {time:c.time,high:c.high,low:c.low,close:c.close};
  if(t==='hollow'){const col=pc==null||c.close>=pc?CS.up:CS.dn;return {...c,color:c.close>=c.open?'rgba(0,0,0,0)':col,borderColor:col,wickColor:col}}
  return c}
// linia de bază: la mijlocul prețurilor vizibile (TradingView: nivelul de bază 50%)
function baseMid(){const r=chart?.timeScale().getVisibleLogicalRange();const a=data.slice(Math.max(0,Math.floor(r?.from??0)),Math.ceil(r?.to??data.length)+1);if(!a.length)return 0;return (Math.max(...a.map(x=>x.high))+Math.min(...a.map(x=>x.low)))/2}
let baseT=0;function baseUpd(){if(state.ctype!=='baseline'||!main)return;clearTimeout(baseT);baseT=setTimeout(()=>main.applyOptions({baseValue:{type:'price',price:baseMid()}}),150)}
$('#xfSet').onclick=xfDialog;
function setMainData(){xfBtn();
  const d=state.ctype==='heikin'?heikin(data):data;
  main.applyOptions({priceFormat:pfmt(data.at(-1)?.close)});main.setData(d.map((c,i)=>mpt(c,d[i-1]?.close)));baseUpd();
}
function renderOverlays(){
  Object.values(ovSeries).flat().forEach(s=>chart.removeSeries(s)); ovSeries={};ovVals={};
  for(const it of ind.list){const o=IND[it.k];if(o.pane||!data.length||tfOff(it))continue;
    if(o.special==='vol'){const v=chart.addHistogramSeries({priceScaleId:'vol',priceFormat:{type:'volume'},priceLineVisible:false,lastValueVisible:false,visible:!it.hide});chart.priceScale('vol').applyOptions({scaleMargins:{top:.82,bottom:0}});
      const vd=data.map(d=>({time:d.time,value:d.volume,color:(d.close>=d.open?icol(it,0):icol(it,1)).slice(0,7)+'80'}));v.setData(vd);ovSeries[it.id]=[v];ovVals[it.id]=[{d:vd,c:'#b2b5be',vol:1}];continue}
    const lines=icalc(it);
    ovSeries[it.id]=lines.map((l,j)=>{const s=chart.addLineSeries({color:icol(it,j),lineWidth:it.ws?.[j]||l.w||(o.dots?2:j?1:2),priceLineVisible:false,lastValueVisible:!!it.lbl,crosshairMarkerVisible:false,visible:!it.hide&&!it.lh?.[j],
      lineStyle:o.dots?LC.LineStyle.Dotted:(it.lst?.[j]||0),lineType:o.dots?2:0});s.setData(l.d);return s});
    ovVals[it.id]=lines.map((l,j)=>({d:l.d,c:icol(it,j)}));
  }
  ovLegend(data.length-1);renderCmp();
  main.setMarkers([]);
  const m=has('lsp')?longShortSignals().slice(-8).reverse():[];
  $('#sigs').innerHTML=m.length?m.map(x=>`<div class="sig"><b class="${x.text==='LONG'?'up':'dn'}">${x.text}</b> <span style="color:var(--mut)">· ${new Date(x.time*1000).toLocaleString('ro-RO')}</span></div>`).join(''):'<div style="color:var(--mut)">Niciun semnal</div>';
}
const LGI={eye:'<path d="M1.5 9C3.3 5.4 6 3.5 9 3.5s5.7 1.9 7.5 5.5c-1.8 3.6-4.5 5.5-7.5 5.5S3.3 12.6 1.5 9Z"/><circle cx="9" cy="9" r="2.3"/>',off:'<path d="M1.5 9C3.3 5.4 6 3.5 9 3.5s5.7 1.9 7.5 5.5c-1.8 3.6-4.5 5.5-7.5 5.5S3.3 12.6 1.5 9Z"/><circle cx="9" cy="9" r="2.3"/><path d="M3 15 15 3"/>',set:'<circle cx="9" cy="9" r="2.3"/><path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2M3.9 3.9l1.4 1.4M12.7 12.7l1.4 1.4M3.9 14.1l1.4-1.4M12.7 5.3l1.4-1.4"/><circle cx="9" cy="9" r="5"/>',rm:'<path d="M3 5h12M7 5V3.5h4V5M4.6 5l.8 9.5h7.2l.8-9.5M7.6 8v4M10.4 8v4"/>',more:'<circle cx="4.5" cy="9" r=".9" fill="currentColor"/><circle cx="9" cy="9" r=".9" fill="currentColor"/><circle cx="13.5" cy="9" r=".9" fill="currentColor"/>'},
  lgi=k=>`<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">${LGI[k]}</svg>`,
  btns=id=>{const it=ind.list.find(x=>x.id===id);return `<span class="ib"><b data-a="hide" data-id="${id}" title="${it?.hide?'Arată':'Ascunde'}">${lgi(it?.hide?'off':'eye')}</b><b data-a="set" data-id="${id}" title="Setări">${lgi('set')}</b><b data-a="rm" data-id="${id}" title="Elimină">${lgi('rm')}</b><b data-a="more" data-id="${id}" title="Mai multe">${lgi('more')}</b></span>`};
const iname=it=>`${SHORT[it.k]||IND[it.k].name}${it.p.length?' <span class="pp">'+it.p.join(' ')+'</span>':''}`;
let CMP=store.get('mc_cmp',[]),cmpS=[],cmpD={};const CMPC=['#ff9800','#e91e63','#00bcd4','#8bc34a','#9c27b0'];
async function renderCmp(){cmpS.forEach(x=>{try{chart.removeSeries(x)}catch(e){/* seria era deja eliminată */}});cmpS=[];if(!data.length)return;
  chart.priceScale('right').applyOptions({mode:CMP.length?2:(state.pm||0)});
  for(const [j,sy] of CMP.entries()){const key=sy+state.tf+data[0].time;if(!cmpD[key]){try{const j2=await (await fetch(`${KLURL(sy)}&interval=${state.tf}&limit=1000&startTime=${data[Math.max(0,data.length-1000)].time*1000}`)).json();cmpD[key]=j2.map(k=>({time:k[0]/1000,value:+k[4]}))}catch(e){continue}}
    const s2=chart.addLineSeries({color:CMPC[j%5],lineWidth:2,priceScaleId:'right',priceLineVisible:false,lastValueVisible:true,title:sy});s2.setData(cmpD[key]);cmpS.push(s2)}
  ovLegend(data.length-1)}
function ovLegend(i){const el=$('#ovleg');if(!el)return;setHTML(el,CMP.map((sy,j)=>`<div class="ovr"><span style="color:${CMPC[j%5]}">● ${sy}</span><span class="ib"><b data-cmprm="${j}" title="Elimină">${lgi('rm')}</b></span></div>`).join('')+ind.list.filter(it=>!IND[it.k].pane&&!it.th).map(it=>`<div class="ovr ${it.hide?'off':''}"><span class="n">${iname(it)}</span>${(ovVals[it.id]||[]).map(v=>{const x=v.d[i]?.value;return x==null?'':`<span style="color:${v.c}">${v.vol?fmtV(x):fmt(x)}</span>`}).join(' ')}${btns(it.id)}</div>`).join(''))}
function renderPanes(){
  for(const k in panes){panes[k].chart.remove();panes[k].el.remove();delete panes[k]}
  for(const it of ind.list){const o=IND[it.k];if(!o.pane||!data.length||tfOff(it)||it.th)continue;const k=it.k; // it.th: ascuns cu două atingeri pe telefon, panoul dispare de tot (ca în TradingView)
    const el=document.createElement('div');el.className='pane';el.style.height=(it.h||150)+'px';$('#charts').appendChild(el);
    const rz=document.createElement('div');rz.className='rz';el.appendChild(rz);
    rz.onmousedown=e=>{e.preventDefault();const y0=e.clientY,h0=el.offsetHeight;const mv=ev=>{it.h=Math.max(60,Math.min(600,h0-(ev.clientY-y0)));el.style.height=it.h+'px'};const up=()=>{removeEventListener('mousemove',mv);removeEventListener('mouseup',up);saveI()};addEventListener('mousemove',mv);addEventListener('mouseup',up)};
    const lbl=document.createElement('div');lbl.className='lbl';el.appendChild(lbl);
    const c=LC.createChart(el,{...theme,autoSize:true,timeScale:{...theme.timeScale,visible:false}});
    const vals=[],sers=[];let first,dotsL=null,rsiF=null;
    icalc(it).forEach((l,j)=>{if(l.type==='dots'){dotsL=l.d;return}
      const PF=it.prec!=null&&it.prec!==''?{priceFormat:{type:'price',precision:+it.prec,minMove:10**-it.prec}}:{};const s=l.type==='hist'?c.addHistogramSeries({...PF,priceLineVisible:false,lastValueVisible:it.lbl!==false,visible:!it.hide&&!it.lh?.[j]}):c.addLineSeries({...PF,color:icol(it,j),lineWidth:it.ws?.[j]||l.w||(j?1:2),lineStyle:it.lst?.[j]||0,priceLineVisible:false,lastValueVisible:it.lbl!==false,crosshairMarkerVisible:false,visible:!it.hide&&!it.lh?.[j]});
      s.setData(l.d);if(!first)first=s;vals.push({d:l.d,c:icol(it,j)});sers.push(s);
      if(j===0&&o.range)s.applyOptions({autoscaleInfoProvider:()=>({priceRange:{minValue:o.range[0],maxValue:o.range[1]}})});
      const LV=it.lvs||o.lv;if(j===0&&LV&&!it.nolv)LV.forEach((v,q)=>s.createPriceLine({price:v,color:o.lvc?o.lvc[q][0]:'#787b8680',lineStyle:o.lvc?o.lvc[q][1]:2,lineWidth:1,axisLabelVisible:false}))});
    if(k==='rsi'&&vals[0]&&!it.nolv){const [H,,Lo]=it.lvs||[70,50,30];c.priceScale('right').applyOptions({scaleMargins:{top:.06,bottom:.06}});const o={priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,lineWidth:1};const ts=vals[0].d.filter(x=>x.value!=null).map(x=>x.time);
      const band=c.addBaselineSeries({...o,autoscaleInfoProvider:()=>({priceRange:{minValue:0,maxValue:100}}),baseValue:{type:'price',price:Lo},topLineColor:'#00000000',bottomLineColor:'#00000000',topFillColor1:'#7e57c21a',topFillColor2:'#7e57c21a',bottomFillColor1:'#00000000',bottomFillColor2:'#00000000'});band.setData(ts.map(t=>({time:t,value:H})));
      const ob=c.addBaselineSeries({...o,baseValue:{type:'price',price:H},topLineColor:'#00000000',bottomLineColor:'#00000000',topFillColor1:'#08998166',topFillColor2:'#08998110',bottomFillColor1:'#00000000',bottomFillColor2:'#00000000'});
      const os=c.addBaselineSeries({...o,baseValue:{type:'price',price:Lo},topLineColor:'#00000000',bottomLineColor:'#00000000',topFillColor1:'#00000000',topFillColor2:'#00000000',bottomFillColor1:'#f2364510',bottomFillColor2:'#f2364566'});
      const rv=vals[0].d.filter(x=>x.value!=null);ob.setData(rv.map(x=>({time:x.time,value:Math.max(x.value,H)})));os.setData(rv.map(x=>({time:x.time,value:Math.min(x.value,Lo)})));rsiF={ob,os,band,H,Lo}}
    if(dotsL&&first&&!it.hide){const top=c.addLineSeries({lineVisible:false,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,color:'transparent'});if(o.range)top.applyOptions({autoscaleInfoProvider:()=>({priceRange:{minValue:o.range[0],maxValue:o.range[1]}})});top.setData(vals[0].d);top.setMarkers(dotsL)}
    const upd=i=>{setHTML(lbl,`<span class="n">${iname(it)}</span>`+vals.map(v=>{let j=Math.min(i,v.d.length-1);if(i>=data.length-1)while(j>0&&v.d[j]?.value==null)j--;const x=v.d[j]?.value;return x==null?'':`<span style="color:${v.d[j].color?v.d[j].color.slice(0,7):v.c}">${fmt(x,2)}</span>`}).join('')+btns(it.id))};
    upd(data.length-1);
    if(k==='lsp'&&LSP.res&&LSP.cfg.table!==false&&!it.hide){const tb=document.createElement('div');tb.className='lsptbl';const st=v=>v==null?['ЖДЕМ','#787B8666']:v>=80?['ШОРТ','#FF5252cc']:v<=20?['ЛОНГ','#4CAF50cc']:['ЖДЕМ','#787B8666'];
      tb.innerHTML='<table><tr><th>Таймфрейм</th><th>Сигнал</th></tr>'+LSP.res.rows.map(([n,v])=>{const [t,bg]=st(v);return `<tr><td>${n}</td><td style="background:${bg}">${t}</td></tr>`}).join('')+'</table>';el.appendChild(tb)}
    panes[it.id]={chart:c,el,upd,vals,sers,rsiF};
  }
  syncPanes();paneAxis();
}
document.addEventListener('click',e=>{const b=e.target.closest('.ib b');if(!b)return;if(b.dataset.cmprm!=null){CMP.splice(+b.dataset.cmprm,1);store.set('mc_cmp',CMP);return renderCmp()}const id=+b.dataset.id,i=ind.list.findIndex(x=>x.id===id),it=ind.list[i];if(!it)return;
  const a=b.dataset.a;if(a==='more'){const pn=IND[it.k].pane,mv=d=>()=>{const L=ind.list.map((x,j)=>[x,j]).filter(x=>IND[x[0].k].pane);const pi=L.findIndex(x=>x[0]===it),q=L[pi+d];if(q){ind.list[i]=q[0];ind.list[q[1]]=it;saveI();renderAll()}};
    const br=b.getBoundingClientRect(),at={clientX:br.left,clientY:br.bottom+2};return setTimeout(()=>ctxMenu(at,[...(pn?[{l:'Mută panoul sus',f:mv(-1)},{l:'Mută panoul jos',f:mv(1)},'-']:[]),{l:it.hide?'Arată':'Ascunde',f:()=>{it.hide=!it.hide;saveI();renderAll()}},{l:'Setări…',f:()=>openIset(it)},'-',{l:'Elimină',red:1,f:()=>{ind.list.splice(ind.list.indexOf(it),1);saveI();renderAll()}}]))}
  if(a==='rm')ind.list.splice(i,1);if(a==='hide')it.hide=!it.hide;if(a==='set')return openIset(it);
  if(a==='up'||a==='down'){const pn=ind.list.map((x,j)=>[x,j]).filter(x=>IND[x[0].k].pane);const pi=pn.findIndex(x=>x[0]===it),q=pn[pi+(a==='up'?-1:1)];if(q){ind.list[i]=q[0];ind.list[q[1]]=it}}
  saveI();renderAll()});
function openIset(it){const o=IND[it.k];const LN=o.calc&&data.length?icalc(it).filter(l=>l.type!=='dots'):[];const n=LN.length||(o.cs||[]).length;const m=$('#dsmodal');const x=it.x||{};
  m.querySelector('.hd').firstChild.textContent=o.name+' ';const sel=(id,opts,v)=>`<select id="${id}">${opts.map(([k,l])=>`<option value="${k}" ${String(v)===String(k)?'selected':''}>${l}</option>`).join('')}</select>`;
  const SRCS=[['close','Închidere'],['open','Deschidere'],['high','Maxim'],['low','Minim'],['hl2','hl2'],['hlc3','hlc3'],['ohlc4','ohlc4'],['hlcc4','hlcc4']];
  const usesC=/C\(\)/.test(String(o.calc||''));const LV=it.lvs||o.lv;
  const inp=(it.k==='lsp'?'<div style="padding:10px;color:var(--mut)">Presetul și TF-urile se aleg în panoul LongShort PRO din dreapta.</div>':'')+
   o.p.map((d,j)=>`<div class="ind"><label>${o.pn?.[j]||'Param '+(j+1)}</label><input type="number" step="any" data-pj="${j}" value="${it.p[j]??d}"></div>`).join('')+
   (usesC?`<div class="ind"><label>Sursă</label>${sel('is_src',SRCS,x.src||'close')}</div>`:'')+
   (it.k==='rsi'?`<h5>Netezire (MA)</h5><div class="ind"><label>Tip</label>${sel('is_ma',[['sma','SMA'],['ema','EMA'],['bb','SMA + Bollinger Bands'],['none','Niciuna']],x.ma||'sma')}</div><div class="ind"><label>Deviație standard BB</label><input id="is_bb" type="number" step="0.1" value="${x.bb||2}"></div>`:'')+
   (o.calc?`<div class="ind"><label>Decalaj (bare)</label><input id="is_off" type="number" step="1" value="${x.off||0}"></div>`:'');
  const LS=[[0,'━ continuă'],[2,'╍ întreruptă'],[1,'┈ punctată']];
  const sty=Array.from({length:n},(_,j)=>`<div class="ind"><label><input type="checkbox" data-hj="${j}" ${it.lh?.[j]?'':'checked'}> ${LN[j]?.n||(j?'Linia '+(j+1):o.name.split(' (')[0])}</label><input type="color" data-cj="${j}" value="${icol(it,j).slice(0,7)}"><select data-wj="${j}">${[1,2,3,4].map(w=>`<option ${(it.ws?.[j]||(j?1:2))==w?'selected':''}>${w}</option>`).join('')}</select><select data-sj="${j}">${LS.map(([k,l])=>`<option value="${k}" ${(it.lst?.[j]||0)==k?'selected':''}>${l}</option>`).join('')}</select></div>`).join('')+
   (LV?`<h5><label><input type="checkbox" id="is_lvon" ${it.nolv?'':'checked'}> Niveluri</label></h5>`+LV.map((v,q)=>`<div class="ind"><label>Nivel ${q+1}</label><input type="number" step="any" data-lq="${q}" value="${v}"></div>`).join(''):'')+
   `<h5>Ieșire</h5><div class="ind"><label>Precizie</label>${sel('is_prec',[['','Implicită'],...[0,1,2,3,4,5,6,7,8].map(k=>[k,String(k)])],it.prec??'')}</div>`+
   `<div class="ind"><label><input type="checkbox" id="is_lbl" ${(o.pane?it.lbl!==false:!!it.lbl)?'checked':''}> Etichete pe scara de preț</label></div>`;
  const TG=[['m','Minute'],['h','Ore'],['d','Zile'],['w','Săptămâni / Luni']];
  const vis=TG.map(([k,l])=>`<div class="ind"><label><input type="checkbox" data-tv="${k}" ${it.tfv?.[k]===false?'':'checked'}> ${l}</label></div>`).join('');
  const tabs={'Intrări':inp,'Stil':sty,'Vizibilitate':vis};
  m.querySelector('.bd').innerHTML=`<div class="dtabs">${Object.keys(tabs).map((t,i)=>`<span data-tab="${t}" class="${i?'':'on'}">${t}</span>`).join('')}</div>`+Object.entries(tabs).map(([t,h],i)=>`<div class="dtab" data-tb="${t}" style="${i?'display:none':''}">${h}</div>`).join('')+
   `<div class="mft"><button id="is_def" class="bdef">Implicite</button><span class="sp"></span><button id="is_can" class="bcan">Anulează</button><button id="is_ok" class="bok">OK</button></div>`;
  m.style.display='flex';m.querySelectorAll('[data-tab]').forEach(t=>t.onclick=()=>{m.querySelectorAll('[data-tab]').forEach(y=>y.classList.toggle('on',y===t));m.querySelectorAll('[data-tb]').forEach(y=>y.style.display=y.dataset.tb===t.dataset.tab?'':'none')});
  $('#is_can').onclick=()=>{m.style.display='none'};$('#is_def').onclick=()=>{it.p=[...o.p];['cs','ws','lst','lh','x','lvs','nolv','prec','lbl','tfv'].forEach(k=>delete it[k]);saveI();renderAll();m.style.display='none'};
  $('#is_ok').onclick=()=>{const q=s2=>m.querySelector(s2);m.querySelectorAll('[data-pj]').forEach(y=>it.p[+y.dataset.pj]=+y.value);it.cs=[];it.ws=[];it.lst=[];it.lh=[];
    m.querySelectorAll('[data-cj]').forEach(y=>it.cs[+y.dataset.cj]=y.value);m.querySelectorAll('[data-wj]').forEach(y=>it.ws[+y.dataset.wj]=+y.value);m.querySelectorAll('[data-sj]').forEach(y=>it.lst[+y.dataset.sj]=+y.value);m.querySelectorAll('[data-hj]').forEach(y=>it.lh[+y.dataset.hj]=!y.checked);
    it.x={src:q('#is_src')?.value||'close',off:+(q('#is_off')?.value||0),ma:q('#is_ma')?.value,bb:+(q('#is_bb')?.value||2)};
    if(LV){it.lvs=[...m.querySelectorAll('[data-lq]')].map(y=>+y.value);it.nolv=!q('#is_lvon').checked}
    const pr=q('#is_prec').value;if(pr==='')delete it.prec;else it.prec=+pr;it.lbl=q('#is_lbl').checked;
    it.tfv={};m.querySelectorAll('[data-tv]').forEach(y=>it.tfv[y.dataset.tv]=y.checked);saveI();renderAll();m.style.display='none'}}
// sincronizare orizontală grafic ↔ panouri: un singur abonament pe graficul principal (nu unul nou la fiecare redesenare)
// și, după reconstruirea panourilor, o scurtă blocare: panourile noi nu mai trimit înapoi o zonă veche peste cea aleasă (ex. butoanele 3M/6M)
// setez doar dacă zona chiar diferă: altfel graficele își trimit evenimente unul altuia la nesfârșit (pagina se bloca cu multe panouri)
let syncing=false,syncLock=0,mainSub=false;
const sameR=(a,b)=>a&&b&&Math.abs(a.from-b.from)<0.01&&Math.abs(a.to-b.to)<0.01;
const setR=(o,r)=>{try{const ts=o.timeScale();if(!sameR(ts.getVisibleLogicalRange(),r))ts.setVisibleLogicalRange(r)}catch(e){}};
// axa timpului jos, sub ultimul panou (ca în TradingView), și linia verticală a cursorului prin toate panourile
let xSrc=null;
const xAll=()=>[chart,...Object.values(panes).map(p=>p.chart)];
const xOwn=c=>{xSrc=c;try{c.applyOptions({crosshair:{horzLine:{visible:true,labelVisible:true}}})}catch(e){}};
function xFrom(src,e){xSrc=src;
  if(e.time==null||!e.point){xClear(src);return}
  for(const c of xAll()){if(c===src)continue;const s=c===chart?main:Object.values(panes).find(p=>p.chart===c)?.sers[0];if(!s)continue;
    try{c.applyOptions({crosshair:{horzLine:{visible:false,labelVisible:false}}});c.setCrosshairPosition(0,e.time,s)}catch(er){}}
  if(src!==chart)xLeg(e)}
function xClear(src){for(const c of xAll())if(c!==src)try{c.clearCrosshairPosition()}catch(e){}if(src!==chart)xLeg({})}
function paneAxis(){const ps=Object.values(panes);
  const mh=document.body.classList.contains('mob')?38:0; // pe telefon axa timpului e mai înaltă, ca s-o prinzi cu degetul și să tragi pentru zoom (ca scara de preț)
  document.querySelectorAll('.taxis').forEach(e=>e.classList.remove('taxis'));(ps.length?ps.at(-1).el:$('#price'))?.classList.add('taxis'); // panoul care arată axa timpului (pe telefon are fundal și linie deasupra)
  chart.applyOptions({timeScale:{visible:!ps.length,minimumHeight:mh}});ps.forEach((p,i)=>p.chart.applyOptions({timeScale:{visible:i===ps.length-1,minimumHeight:mh}}));
  ps.forEach(p=>{if(p.xs)return;p.xs=1;p.chart.subscribeCrosshairMove(e=>{if(e.sourceEvent)xFrom(p.chart,e)});p.el.addEventListener('mouseleave',()=>xClear(p.chart));p.el.addEventListener('mouseenter',()=>xOwn(p.chart))})}
function syncPanes(){
  const others=()=>Object.values(panes).map(p=>p.chart);
  if(!mainSub){mainSub=true;chart.timeScale().subscribeVisibleLogicalRangeChange(r=>{if(syncing||!r)return;syncing=true;others().forEach(o=>setR(o,r));syncing=false})}
  Object.values(panes).forEach(p=>{if(p.sub)return;p.sub=1;p.chart.timeScale().subscribeVisibleLogicalRangeChange(r=>{if(syncing||!r||performance.now()<syncLock)return;syncing=true;[chart,...others()].forEach(o=>{if(o!==p.chart)setR(o,r)});syncing=false})});
  syncLock=performance.now()+400;const r=chart.timeScale().getVisibleLogicalRange();if(r)others().forEach(o=>setR(o,r));
}
function renderAll(){renderOverlays();renderPanes()}
const tfGrp=()=>/m$/.test(state.tf)?'m':/h$/.test(state.tf)?'h':/d$/.test(state.tf)?'d':'w';const tfOff=it=>it.tfv&&it.tfv[tfGrp()]===false;
function icalc(it){const o=IND[it.k],x=it.x||{};SRCK=x.src||'close';let r;try{r=o.calc(it.p)||[]}finally{SRCK='close'}
  if(it.k==='rsi'&&x.ma&&r[0]){const v=r[0].d.map(q=>q.value??null),L=it.p[1]||14;let m=null,up=null,dn=null;
    if(x.ma==='ema')m=emaN(v,L);else if(x.ma==='none')m=null;else{m=smaN(v,L);if(x.ma==='bb'){const k=x.bb||2;const sd=v.map((_,i)=>{if(m[i]==null)return null;const w=v.slice(i-L+1,i+1);if(w.some(z=>z==null))return null;return Math.sqrt(w.reduce((a,z)=>a+(z-m[i])**2,0)/L)});up=m.map((z,i)=>z==null||sd[i]==null?null:z+k*sd[i]);dn=m.map((z,i)=>z==null||sd[i]==null?null:z-k*sd[i])}}
    r=[r[0],...(m?[L1(m,null,1)]:[]),...(up?[L1(up,'#089981',1),L1(dn,'#089981',1)]:[])]}
  const off=+x.off||0;if(off)r=r.map(l=>l.d?{...l,d:l.d.map((q,i)=>{const z=l.d[i-off];return {time:q.time,value:z?z.value:undefined}}).filter(q=>q.value!=null)}:l);
  return r}
