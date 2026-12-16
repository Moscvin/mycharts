const LC = LightweightCharts;
// declarată aici (nu în 07-panouri-multigrafic.js), pentru că o folosesc și fișierele încărcate înainte
var gInit;
const isF=x=>x.endsWith('.P'),rawS=x=>x.replace(/^[A-Z]+:/,'').replace(/\.P$/,''),exOf=x=>/^[A-Z]+:/.test(x)?x.split(':')[0]:'BINANCE';
const KLURL=x=>exOf(x)!=='BINANCE'?`mckl:${x}?x=1`:isF(x)?`https://fapi.binance.com/fapi/v1/klines?symbol=${rawS(x)}`:`https://api.binance.com/api/v3/klines?symbol=${x}`;
const baseOf=x=>rawS(x).replace(/(USDT|USDC|FDUSD|BUSD|BTC|ETH|BNB|EUR|TRY|BRL|JPY|USD1|USD)$/,''),quoteOf=x=>rawS(x).slice(baseOf(x).length);
// ---------- alte burse (Bybit, OKX, Gate, Coinbase, Bitget): lumânări, prețuri, liste de simboluri prin API-urile lor publice
const _fetch=window.fetch.bind(window);const J=u=>_fetch(u).then(r=>r.json());
const TFM={'1m':6e4,'3m':18e4,'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'2h':72e5,'4h':144e5,'6h':216e5,'8h':288e5,'12h':432e5,'1d':864e5,'3d':2592e5,'1w':6048e5,'1M':2592e6};
const exPair=(x,sep)=>baseOf(x)+sep+quoteOf(x);
async function pageBack(fn,lim,end,start,per){let out=[],e=end??Date.now();const max=Math.min(60,Math.ceil(lim/per)+2);for(let k=0;k<max&&out.length<lim;k++){const r=(await fn(e)).filter(x=>x[0]<=e&&(start==null||x[0]>=start));if(!r.length)break;out=r.concat(out);e=r[0][0]-1;if(start!=null&&r[0][0]<=start)break}return out.slice(-lim)}
const TC={},TCOK={};async function tcache(k,f,ttl=3000){if(TC[k]&&Date.now()-TC[k].t<ttl)return TC[k].p;const p=f().then(v=>(TCOK[k]=v,v)).catch(e=>{warn('Prețuri '+k,e);if(TC[k])TC[k].t=Date.now()-ttl+Math.min(ttl,10000);return TCOK[k]||[]});TC[k]={t:Date.now(),p};return p}
const nt=(symbol,last,open,hi,lo,qv)=>({symbol,lastPrice:String(last),openPrice:String(open),priceChange:String(last-open),priceChangePercent:String(open?(last/open-1)*100:0),highPrice:String(hi),lowPrice:String(lo),quoteVolume:String(qv||0)});
const EXS={
 BYBIT:{iv:{'1m':'1','3m':'3','5m':'5','15m':'15','30m':'30','1h':'60','2h':'120','4h':'240','6h':'360','12h':'720','1d':'D','1w':'W','1M':'M'},
  kl(x,tf,lim,st,en){const iv=this.iv[tf];if(!iv)throw new Error('Interval indisponibil pe Bybit');const c=isF(x)?'linear':'spot';return pageBack(async e=>((await J(`https://api.bybit.com/v5/market/kline?category=${c}&symbol=${rawS(x)}&interval=${iv}&limit=1000&end=${e}`)).result?.list||[]).map(k=>[+k[0],k[1],k[2],k[3],k[4],k[5],+k[0]+TFM[tf]-1,k[6]]).reverse(),lim,en,st,1000)},
  async list(){const sp=(await J('https://api.bybit.com/v5/market/instruments-info?category=spot')).result.list.filter(x=>x.status==='Trading').map(x=>({s:'BYBIT:'+x.symbol,b:x.baseCoin,q:x.quoteCoin,ex:'BYBIT'}));let li=[],cur='';for(let k=0;k<5;k++){const j=(await J('https://api.bybit.com/v5/market/instruments-info?category=linear&limit=1000'+(cur?'&cursor='+encodeURIComponent(cur):''))).result;li=li.concat(j.list);cur=j.nextPageCursor;if(!cur)break}
    return sp.concat(li.filter(x=>x.status==='Trading'&&x.contractType==='LinearPerpetual').map(x=>({s:'BYBIT:'+x.symbol+'.P',b:x.baseCoin,q:x.quoteCoin,f:1,ex:'BYBIT'})))},
  async tick(L){const out=[];for(const c of ['spot','linear']){const want=L.filter(x=>isF(x)===(c==='linear'));if(!want.length)continue;const all=await tcache('by'+c,()=>J('https://api.bybit.com/v5/market/tickers?category='+c).then(j=>j.result.list));want.forEach(x=>{const t=all.find(y=>y.symbol===rawS(x));if(t)out.push(nt(x,+t.lastPrice,+t.prevPrice24h,+t.highPrice24h,+t.lowPrice24h,+t.turnover24h))})}return out}},
 OKX:{iv:{'1m':'1m','3m':'3m','5m':'5m','15m':'15m','30m':'30m','1h':'1H','2h':'2H','4h':'4H','6h':'6Hutc','12h':'12Hutc','1d':'1Dutc','3d':'3Dutc','1w':'1Wutc','1M':'1Mutc'},
  id:x=>exPair(x,'-')+(isF(x)?'-SWAP':''),
  async kl(x,tf,lim,st,en){const iv=this.iv[tf],E=en??Date.now(),one=e=>J(`https://www.okx.com/api/v5/market/history-candles?instId=${this.id(x)}&bar=${iv}&limit=100&after=${e+1}`).then(j=>(j.data||[]).map(k=>[+k[0],k[1],k[2],k[3],k[4],k[5],+k[0]+TFM[tf]-1,k[7]])).catch(()=>[]);
    if(lim<=100||tf==='1M')return pageBack(async e=>(await one(e)).reverse(),lim,en,st,100);
    const n=Math.ceil(lim/100),ends=[...Array(n)].map((_,i)=>E-i*100*TFM[tf]).filter(e=>st==null||e>=st);let all=[];for(let i=0;i<ends.length;i+=10){const r=await Promise.all(ends.slice(i,i+10).map(one));all=all.concat(...r);if(r.some(a=>!a.length))break}
    const m=new Map();all.forEach(k=>m.set(k[0],k));return [...m.values()].sort((a,b)=>a[0]-b[0]).filter(k=>k[0]<=E&&(st==null||k[0]>=st)).slice(-lim)},
  async list(){const m=(t)=>J('https://www.okx.com/api/v5/public/instruments?instType='+t).then(j=>j.data.filter(x=>x.state==='live'));const [sp,sw]=await Promise.all([m('SPOT'),m('SWAP')]);
    return sp.map(x=>({s:'OKX:'+x.baseCcy+x.quoteCcy,b:x.baseCcy,q:x.quoteCcy,ex:'OKX'})).concat(sw.filter(x=>x.ctType==='linear').map(x=>{const [b,q]=x.instId.split('-');return {s:'OKX:'+b+q+'.P',b,q,f:1,ex:'OKX'}}))},
  async tick(L){const out=[];for(const t of ['SPOT','SWAP']){const want=L.filter(x=>isF(x)===(t==='SWAP'));if(!want.length)continue;const all=await tcache('okx'+t,()=>J('https://www.okx.com/api/v5/market/tickers?instType='+t).then(j=>j.data));want.forEach(x=>{const r=all.find(y=>y.instId===this.id(x));if(r)out.push(nt(x,+r.last,+r.open24h,+r.high24h,+r.low24h,t==='SPOT'?+r.volCcy24h:+r.volCcy24h*+r.last))})}return out}},
 GATE:{iv:{'1m':'1m','5m':'5m','15m':'15m','30m':'30m','1h':'1h','4h':'4h','8h':'8h','1d':'1d','1w':'7d','1M':'30d'},
  kl(x,tf,lim,st,en){const iv=this.iv[tf];if(!iv)throw new Error('Interval indisponibil pe Gate');const id=exPair(x,'_');
    return pageBack(async e=>{const to=Math.floor(e/1000);if(isF(x))return (await J(`https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=${id}&interval=${iv}&limit=1000&to=${to}`)).map(k=>[k.t*1000,k.o,k.h,k.l,k.c,k.v,k.t*1000+TFM[tf]-1,k.sum]);
      return (await J(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${id}&interval=${iv}&limit=1000&to=${to}`)).map(k=>[k[0]*1000,k[5],k[3],k[4],k[2],k[6],k[0]*1000+TFM[tf]-1,k[1]])},lim,en,st,1000)},
  async list(){const [sp,fu]=await Promise.all([J('https://api.gateio.ws/api/v4/spot/currency_pairs'),J('https://api.gateio.ws/api/v4/futures/usdt/contracts')]);
    return sp.filter(x=>x.trade_status==='tradable').map(x=>({s:'GATE:'+x.base+x.quote,b:x.base,q:x.quote,ex:'GATE'})).concat(fu.filter(x=>!x.in_delisting).map(x=>{const [b,q]=x.name.split('_');return {s:'GATE:'+b+q+'.P',b,q,f:1,ex:'GATE'}}))},
  async tick(L){const out=[];const sp=L.filter(x=>!isF(x)),fu=L.filter(isF);
    if(sp.length){const all=await tcache('gs',()=>J('https://api.gateio.ws/api/v4/spot/tickers'));sp.forEach(x=>{const t=all.find(y=>y.currency_pair===exPair(x,'_'));if(t){const l=+t.last,o=l/(1+t.change_percentage/100);out.push(nt(x,l,o,+t.high_24h,+t.low_24h,+t.quote_volume))}})}
    if(fu.length){const all=await tcache('gf',()=>J('https://api.gateio.ws/api/v4/futures/usdt/tickers'));fu.forEach(x=>{const t=all.find(y=>y.contract===exPair(x,'_'));if(t){const l=+t.last,o=l/(1+t.change_percentage/100);out.push(nt(x,l,o,+t.high_24h,+t.low_24h,+t.volume_24h_quote))}})}return out}},
 COINBASE:{iv:{'1m':60,'5m':300,'15m':900,'1h':3600,'6h':21600,'1d':86400},
  kl(x,tf,lim,st,en){const g=this.iv[tf];if(!g)throw new Error('Interval indisponibil pe Coinbase');const id=exPair(x,'-');
    return pageBack(async e=>(await J(`https://api.exchange.coinbase.com/products/${id}/candles?granularity=${g}&start=${new Date(e-g*1000*299).toISOString()}&end=${new Date(e).toISOString()}`)).map(k=>[k[0]*1000,k[3],k[2],k[1],k[4],k[5],k[0]*1000+g*1000-1,k[5]*k[4]]).reverse(),lim,en,st,300)},
  async list(){return (await J('https://api.exchange.coinbase.com/products')).filter(x=>x.status==='online'&&!x.trading_disabled).map(x=>({s:'COINBASE:'+x.base_currency+x.quote_currency,b:x.base_currency,q:x.quote_currency,ex:'COINBASE'}))},
  async tick(L){return (await Promise.all(L.map(x=>tcache('cb'+x,()=>J(`https://api.exchange.coinbase.com/products/${exPair(x,'-')}/stats`)).then(t=>t&&t.last?nt(x,+t.last,+t.open,+t.high,+t.low,+t.volume*+t.last):null)))).filter(Boolean)}},
 BITGET:{iv:{'1m':'1min','3m':'3min','5m':'5min','15m':'15min','30m':'30min','1h':'1h','4h':'4h','6h':'6h','12h':'12h','1d':'1day','3d':'3day','1w':'1week','1M':'1M'},fv:{'1m':'1m','3m':'3m','5m':'5m','15m':'15m','30m':'30m','1h':'1H','4h':'4H','6h':'6H','12h':'12H','1d':'1D','3d':'3D','1w':'1W','1M':'1M'},
  kl(x,tf,lim,st,en){const f=isF(x),iv=(f?this.fv:this.iv)[tf];if(!iv)throw new Error('Interval indisponibil pe Bitget');
    return pageBack(async e=>((await J(f?`https://api.bitget.com/api/v2/mix/market/history-candles?symbol=${rawS(x)}&productType=USDT-FUTURES&granularity=${iv}&endTime=${e}&limit=200`:`https://api.bitget.com/api/v2/spot/market/history-candles?symbol=${rawS(x)}&granularity=${iv}&endTime=${e}&limit=200`)).data||[]).map(k=>[+k[0],k[1],k[2],k[3],k[4],k[5],+k[0]+TFM[tf]-1,k[6]]).sort((a,b)=>a[0]-b[0]),lim,en,st,200)},
  async list(){const [sp,fu]=await Promise.all([J('https://api.bitget.com/api/v2/spot/public/symbols'),J('https://api.bitget.com/api/v2/mix/market/contracts?productType=USDT-FUTURES')]);
    return sp.data.filter(x=>x.status==='online').map(x=>({s:'BITGET:'+x.symbol,b:x.baseCoin,q:x.quoteCoin,ex:'BITGET'})).concat(fu.data.filter(x=>x.symbolStatus==='normal').map(x=>({s:'BITGET:'+x.symbol+'.P',b:x.baseCoin,q:x.quoteCoin,f:1,ex:'BITGET'})))},
  async tick(L){const out=[];const sp=L.filter(x=>!isF(x)),fu=L.filter(isF);
    if(sp.length){const all=await tcache('bgs',()=>J('https://api.bitget.com/api/v2/spot/market/tickers').then(j=>j.data));sp.forEach(x=>{const t=all.find(y=>y.symbol===rawS(x));if(t)out.push(nt(x,+t.lastPr,+t.open,+t.high24h,+t.low24h,+t.quoteVolume))})}
    if(fu.length){const all=await tcache('bgf',()=>J('https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES').then(j=>j.data));fu.forEach(x=>{const t=all.find(y=>y.symbol===rawS(x));if(t){const l=+t.lastPr;out.push(nt(x,l,l/(1+(+t.change24h)),+t.high24h,+t.low24h,+t.quoteVolume))}})}return out}}};
EXS.BITSTAMP={iv:{'1m':60,'3m':180,'5m':300,'15m':900,'30m':1800,'1h':3600,'2h':7200,'4h':14400,'6h':21600,'12h':43200,'1d':86400,'3d':259200},
  kl(x,tf,lim,st,en){const g=this.iv[tf];if(!g)throw new Error('Interval indisponibil pe Bitstamp');const id=rawS(x).toLowerCase();
    return pageBack(async e=>((await J(`https://www.bitstamp.net/api/v2/ohlc/${id}/?step=${g}&limit=1000&end=${Math.floor(e/1000)}`)).data?.ohlc||[]).map(k=>[k.timestamp*1000,k.open,k.high,k.low,k.close,k.volume,k.timestamp*1000+g*1000-1,k.volume*k.close]),lim,en,st,1000)},
  async list(){return (await J('https://www.bitstamp.net/api/v2/trading-pairs-info/')).filter(x=>x.trading==='Enabled').map(x=>{const [b,q]=x.name.split('/');return {s:'BITSTAMP:'+b+q,b,q,ex:'BITSTAMP'}})},
  async tick(L){return (await Promise.all(L.map(x=>tcache('bst'+x,()=>J(`https://www.bitstamp.net/api/v2/ohlc/${rawS(x).toLowerCase()}/?step=86400&limit=1`).then(j=>{const k=j.data.ohlc.at(-1);return [nt(x,+k.close,+k.open,+k.high,+k.low,+k.volume*+k.close)]}),5000)))).flat()}};
// indici de piață (BTC.D, ETH.D, USDT.D, TOTAL, TOTAL2, TOTAL3): istoric și valoare curentă de la CoinMarketCap, prin worker-ul nostru
// (CoinMarketCap nu permite cereri direct din browser); USDT.D = capitalizarea USDT (DefiLlama, pe zile) / TOTAL. Valorile sunt apropiate de TradingView.
const CGI={'BTC.D':'Dominanța Bitcoin (%)','ETH.D':'Dominanța Ethereum (%)','USDT.D':'Dominanța USDT (%)',TOTAL:'Capitalizarea totală crypto',TOTAL2:'Capitalizare fără BTC',TOTAL3:'Capitalizare fără BTC și ETH'};
const MKW='https://mycharts-alerts.moscvin-2002.workers.dev',MKS={'5m':300,'15m':900,'1h':3600,'4h':14400,'1d':86400},
  MKSRC={'5m':'5m','15m':'15m','30m':'15m','1h':'1h','2h':'1h','4h':'4h','6h':'4h','8h':'4h','12h':'4h','1d':'1d','3d':'1d','1w':'1d','1M':'1d'};
async function mkRange(iv,s,e){const g=MKS[iv],out=[],seg=[];for(let a=s;a<e;a+=g*2000)seg.push([a,Math.min(e,a+g*2000)]);
  const R=await Promise.all(seg.map(([a,b])=>J(`${MKW}/dom?iv=${iv}&s=${a}&e=${b}`)));R.forEach(r=>{if(Array.isArray(r))out.push(...r)});
  const m=new Map();out.forEach(x=>{if(x[1]>1&&x[2]>0&&x[3]>0)m.set(x[0],x)});return [...m.values()].sort((a,b)=>a[0]-b[0])}
const mkUsdt=()=>tcache('mkusdt',()=>J(MKW+'/usdt'),3600e3);
function mkVal(k,x,U){const [t,b,e,T]=x;if(k==='BTC.D')return b;if(k==='ETH.D')return e;if(k==='TOTAL')return T;if(k==='TOTAL2')return T*(1-b/100);if(k==='TOTAL3')return T*(1-(b+e)/100);
  if(k==='USDT.D'){if(!U?.length||t<U[0][0])return null;let lo=0,hi=U.length-1;if(t>=U[hi][0])return U[hi][1]/T*100;while(hi-lo>1){const m=(lo+hi)>>1;U[m][0]<=t?lo=m:hi=m}const [t0,v0]=U[lo],[t1,v1]=U[hi];return (v0+(v1-v0)*(t-t0)/((t1-t0)||1))/T*100}return null}
const mkBucket=(t,tf)=>{if(tf==='1M'){const d=new Date(t*1000);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/1000}if(tf==='1w')return Math.floor((t-345600)/604800)*604800+345600;const g=TFM[tf]/1000;return Math.floor(t/g)*g};
// rezervă dacă worker-ul nu răspunde: doar valoarea curentă de la CoinGecko (fără schimbare pe 24h la dominanțe)
async function cgTick(L){const g=(await tcache('cg',()=>J('https://api.coingecko.com/api/v3/global').then(j=>{if(!j.data)throw new Error('CoinGecko');return [j.data]}),60000))[0];if(!g)return [];const T=g.total_market_cap.usd,P=g.market_cap_percentage,ch=g.market_cap_change_percentage_24h_usd||0;
  const V={'BTC.D':P.btc,'ETH.D':P.eth,'USDT.D':P.usdt,TOTAL:T,TOTAL2:T*(1-P.btc/100),TOTAL3:T*(1-(P.btc+P.eth)/100)};
  return L.map(x=>{const k=rawS(x),v=V[k];if(v==null)return null;const isD=k.endsWith('.D'),r=+v.toFixed(isD?2:0),o=isD?r:+(v/(1+ch/100)).toFixed(0);return nt(x,r,o,r,r,0)}).filter(Boolean)}
EXS.CRYPTOCAP={iv:MKSRC,
  async kl(x,tf,lim,st,en){const src=MKSRC[tf];if(!src)throw new Error('Pentru dominanțe și TOTAL intervalul minim e 5 minute');const k=rawS(x),bar=TFM[tf]/1000;
    const e=Math.floor((en??Date.now())/1000),s=st!=null?Math.floor(st/1000)-bar:e-(lim+2)*bar;
    const now=Math.floor(Date.now()/1000);const [P,U,R]=await Promise.all([mkRange(src,Math.max(s,1262304000),e),k==='USDT.D'?mkUsdt():null,e>=now-900&&src!=='5m'?tcache('mk24',()=>mkRange('5m',now-26*3600,now),60000).catch(()=>[]):null]);
    if(R?.length){const lt=P.at(-1)?.[0]||0;R.filter(p=>p[0]>lt).forEach(p=>P.push(p))} // ultima lumânare ține pasul cu valoarea curentă (punctele de 5m)
    const B=new Map();for(const p of P){const v=mkVal(k,p,U);if(v==null)continue;const b=mkBucket(p[0],tf);let c=B.get(b);if(!c)B.set(b,c={o:v,h:v,l:v,c:v});else{c.h=Math.max(c.h,v);c.l=Math.min(c.l,v);c.c=v}}
    const K=[...B.keys()].sort((a,b)=>a-b);const rd=k.endsWith('.D')?z=>+z.toFixed(2):z=>Math.round(z);let prev=null;const rows=K.map(b=>{const c=B.get(b);const o=prev??c.o;prev=c.c;return [b*1000,rd(o),rd(Math.max(c.h,o)),rd(Math.min(c.l,o)),rd(c.c),0,(b+bar)*1000-1,0]});
    return rows.filter(r=>(st==null||r[0]>=st)&&r[0]<=e*1000).slice(-lim)},
  async list(){return Object.keys(CGI).map(k=>({s:'CRYPTOCAP:'+k,b:k,q:k.endsWith('.D')?'%':'USD',ex:'CRYPTOCAP',idx:1}))},
  async tick(L){const now=Math.floor(Date.now()/1000);let P,U;try{[P,U]=await Promise.all([tcache('mk24',()=>mkRange('5m',now-26*3600,now),60000),L.some(x=>rawS(x)==='USDT.D')?mkUsdt():null])}catch(e){P=null}if(!P?.length)return cgTick(L);
    const last=P.at(-1),ago=P.find(p=>p[0]>=last[0]-86400)||P[0],day=P.filter(p=>p[0]>=last[0]-86400);
    return L.map(x=>{const k=rawS(x),v=mkVal(k,last,U),o=mkVal(k,ago,U);if(v==null||o==null)return null;const vs=day.map(p=>mkVal(k,p,U)).filter(z=>z!=null),isD=k.endsWith('.D'),r=z=>+z.toFixed(isD?2:0);
      return nt(x,r(v),r(o),r(Math.max(...vs)),r(Math.min(...vs)),0)}).filter(Boolean)}};
window.fetch=(u,o)=>typeof u==='string'&&u.startsWith('mckl:')?mcKl(u):_fetch(u,o);
async function mcKl(u){const [sym,qs]=u.slice(5).split('?'),P=new URLSearchParams(qs),tf=P.get('interval'),lim=+P.get('limit')||500;let en=P.get('endTime')?+P.get('endTime'):null;const st=P.get('startTime')?+P.get('startTime'):null;if(st!=null&&en==null)en=Math.min(Date.now(),st+lim*TFM[tf]);
  const ex=EXS[exOf(sym)];if(!ex)return new Response('[]',{status:400});try{const rows=await ex.kl(sym,tf,lim,st,en);return new Response(JSON.stringify(rows))}catch(e){return new Response(JSON.stringify({msg:e.message}),{status:400})}}
const EXLIST=Object.keys(EXS);let EXLOADED=0;
function loadExchanges(){if(EMBED){gPull();return}if(EXLOADED)return;EXLOADED=1;EXLIST.forEach(k=>EXS[k].list().then(L=>{const have=new Set(ALLSYM.map(x=>x.s));ALLSYM=ALLSYM.concat(L.filter(x=>!have.has(x.s)));if($('#smodal')?.style.display==='flex')sfill()}).catch(e=>console.warn('listă '+k,e)))}
const $ = s => document.querySelector(s);
let LIVE={},lwsKey='',lwsSocks=[],wlT=0; // watchlist live (declarat devreme: wl() rulează înainte de liveWL)
const WARNT={};const warn=(w,e)=>{const n=Date.now();if(n-(WARNT[w]||0)<10000)return;WARNT[w]=n;console.warn('[MyCharts] '+w,e)}; // avertizare în consolă, max o dată la 10 s pe tip
// mai multe grafice: celula 0 e pagina principală, celelalte sunt iframe-uri ?cell=N; fiecare are graficul ei (simbol, interval, indicatori, desene)
const CELL=Math.max(0,Math.min(7,+new URLSearchParams(location.search).get('cell')||0)),EMBED=CELL>0;
const PERCELL=['mc_state','mc_ind2','mc_draw2','mc_cmp','mc_lsp','mc_rp','mc_xfs'],ck2=k=>CELL&&PERCELL.includes(k)?k+'@'+CELL:k;
const store = { get:(k,d)=>{try{const k2=ck2(k);return JSON.parse(localStorage.getItem(k2)??localStorage.getItem(k))??d}catch{return d}}, set:(k,v)=>{k=ck2(k);try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){console.warn('Salvare eșuată',k,e);
  if(Date.now()-(store._w||0)>30000&&document.body){store._w=Date.now();const t=document.createElement('div');t.className='toast';t.style.borderColor='#f23645';
    t.innerHTML='<b>⚠ Nu s-a putut salva</b><br>';t.append(e&&e.name==='QuotaExceededError'?'Memoria browserului e plină. Șterge desene, layout-uri sau șabloane vechi.':'Browserul a refuzat salvarea ('+(e&&e.name||'eroare')+').');
    document.body.appendChild(t);setTimeout(()=>t.remove(),8000)}return false}} };
const TFS = ['1m','3m','5m','15m','30m','1h','2h','4h','6h','12h','1d','3d','1w','1M'];
const FONT='-apple-system,BlinkMacSystemFont,"Trebuchet MS",Roboto,Ubuntu,sans-serif';
const CS=Object.assign({up:'#089981',dn:'#f23645',bg:'#0f0f0f',grid:false,gridc:'#1c1c1c',txt:'#b8b8b8',cd:true,tz:'utc',wm:false,border:false,wick:true},JSON.parse(localStorage.mc_cs||'{}'));if(CS.txt==='#b2b5be')CS.txt='#b8b8b8';if(!CS.g2){CS.grid=false;CS.g2=1} // grila ascunsă, ca în TradingView (o singură dată; se poate porni din setări) // textul scărilor ca în TradingView
const tzD=t=>{const d=new Date(t*1000);return CS.tz==='utc'?new Date(d.getTime()+d.getTimezoneOffset()*60000):d};
const MON=['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','nov','dec'];const p2=n=>String(n).padStart(2,'0');const MONC=MON.map(m=>m[0].toUpperCase()+m.slice(1)); // pe axa timpului ca în TradingView: Dec, Ian…
const theme = { layout:{background:{color:CS.bg},textColor:CS.txt,fontSize:12,fontFamily:FONT}, grid:{vertLines:{color:CS.gridc,visible:CS.grid},horzLines:{color:CS.gridc,visible:CS.grid}},
  localization:{timeFormatter:t=>{const d=tzD(t),D=`${p2(d.getDate())} ${MONC[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`;let day=false;try{day=barSec()>=86400}catch(e){}return day?D:`${D}  ${p2(d.getHours())}:${p2(d.getMinutes())}`}},
  crosshair:{mode:LC.CrosshairMode.Normal,vertLine:{color:'#9c9c9c',labelBackgroundColor:'#303030'},horzLine:{color:'#9c9c9c',labelBackgroundColor:'#303030'}}, rightPriceScale:{borderVisible:false,minimumWidth:72}, timeScale:{borderVisible:false,timeVisible:true,rightOffset:8,minBarSpacing:0.05,rightBarStaysOnScroll:true,tickMarkFormatter:(t,ty)=>{const d=tzD(t);return ty===0?String(d.getFullYear()):ty===1?MONC[d.getMonth()]:ty===2?String(d.getDate()):`${p2(d.getHours())}:${p2(d.getMinutes())}`}} };

let state = store.get('mc_state', { sym:'BTCUSDT', tf:'1h', ctype:'candle', log:false });
let data = [], RAWD = [], ws = null; // RAWD = barele bursei; data = ce arată graficul (la Renko, Kagi… cărămizile)
