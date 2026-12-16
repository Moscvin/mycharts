// ---------- math ----------
const sma=(a,n)=>a.map((_,i)=>i<n-1?null:a.slice(i-n+1,i+1).reduce((s,x)=>s+x,0)/n);
const ema=(a,n)=>{const k=2/(n+1);let p=null;return a.map((x,i)=>{if(x==null)return null;p=p==null?x:x*k+p*(1-k);return i<n-1?null:p})};
const rma=(a,n)=>{let p=null;return a.map((x,i)=>{if(i<n-1)return null;if(p==null){p=a.slice(0,n).reduce((s,y)=>s+y,0)/n;return p}p=(p*(n-1)+x)/n;return p})};
const stdev=(a,n)=>a.map((_,i)=>{if(i<n-1)return null;const w=a.slice(i-n+1,i+1),m=w.reduce((s,x)=>s+x,0)/n;return Math.sqrt(w.reduce((s,x)=>s+(x-m)**2,0)/n)});
const tr=d=>d.map((c,i)=>i?Math.max(c.high-c.low,Math.abs(c.high-d[i-1].close),Math.abs(c.low-d[i-1].close)):c.high-c.low);
const highest=(a,n)=>a.map((_,i)=>i<n-1?null:Math.max(...a.slice(i-n+1,i+1)));
const lowest=(a,n)=>a.map((_,i)=>i<n-1?null:Math.min(...a.slice(i-n+1,i+1)));
const rsi=(c,n)=>{const g=c.map((x,i)=>i?Math.max(x-c[i-1],0):0),l=c.map((x,i)=>i?Math.max(c[i-1]-x,0):0);const ag=rma(g,n),al=rma(l,n);return ag.map((v,i)=>v==null?null:al[i]===0?100:100-100/(1+v/al[i]))};
function supertrend(d,n,m){const atr=rma(tr(d),n);let dir=1,up=0,dn=0;return d.map((c,i)=>{if(atr[i]==null)return null;const hl=(c.high+c.low)/2;let u=hl-m*atr[i],l=hl+m*atr[i];
  const pc=i?d[i-1].close:c.close;u=pc>up?Math.max(u,up):u;l=pc<dn?Math.min(l,dn):l;if(dir===-1&&c.close>dn)dir=1;else if(dir===1&&c.close<up)dir=-1;up=u;dn=l;return {v:dir===1?u:l,dir}})}

// ---------- indicator registry ----------
let SRCK='close';const SRCF={close:d=>d.close,open:d=>d.open,high:d=>d.high,low:d=>d.low,hl2:d=>(d.high+d.low)/2,hlc3:d=>(d.high+d.low+d.close)/3,ohlc4:d=>(d.open+d.high+d.low+d.close)/4,hlcc4:d=>(d.high+d.low+2*d.close)/4};const C=()=>data.map(SRCF[SRCK]||SRCF.close);
const ser=(vals)=>vals.slice(0,data.length).map((v,i)=>v==null?{time:data[i].time}:{time:data[i].time,value:v});
const H_=()=>data.map(d=>d.high),L_=()=>data.map(d=>d.low),V_=()=>data.map(d=>d.volume),HL2=()=>data.map(d=>(d.high+d.low)/2),HLC3=()=>data.map(d=>(d.high+d.low+d.close)/3);
const wma=(a,n)=>a.map((_,i)=>{if(i<n-1||a[i]==null)return null;let s=0,w=0;for(let j=0;j<n;j++){const v=a[i-j];if(v==null)return null;s+=v*(n-j);w+=n-j}return s/w});
const nz=a=>{const o=a.findIndex(x=>x!=null);return o<0?{o:0,v:[]}:{o,v:a.slice(o)}};
const lift=(a,f)=>{const {o,v}=nz(a);const r=f(v);return a.map((_,i)=>i<o?null:r[i-o])};
const emaN=(a,n)=>lift(a,v=>ema(v,n)),smaN=(a,n)=>lift(a,v=>sma(v,n)),wmaN=(a,n)=>lift(a,v=>wma(v,n)),rmaN=(a,n)=>lift(a,v=>rma(v,n));
const sub=(a,b)=>a.map((x,i)=>x==null||b[i]==null?null:x-b[i]);
const hma=(a,n)=>wmaN(sub(wma(a,Math.floor(n/2)).map(x=>x==null?null:2*x),wma(a,n)),Math.floor(Math.sqrt(n)));
const linreg=(a,n)=>a.map((_,i)=>{if(i<n-1)return null;let sx=0,sy=0,sxy=0,sxx=0;for(let j=0;j<n;j++){const y=a[i-n+1+j];sx+=j;sy+=y;sxy+=j*y;sxx+=j*j}const m=(n*sxy-sx*sy)/(n*sxx-sx*sx);return (sy-m*sx)/n+m*(n-1)});
const L1=(a,c,w)=>({d:ser(a),c,w});
// linie decalată k bare înainte, care continuă după ultima bară (ca norul Ichimoku și Alligator pe TradingView)
const futL=(a,k,c,w)=>{const L=L1(a.map((_,i)=>i>=k?a[i-k]:null),c,w),n=data.length;if(n<2||!k)return L;const bs=data[n-1].time-data[n-2].time;for(let j=1;j<=k;j++){const v=a[n-1-k+j];L.d.push(v==null?{time:data[n-1].time+j*bs}:{time:data[n-1].time+j*bs,value:v})}L.fut=k;return L};
const IND={
 sma:{name:'Medie mobilă simplă (SMA)',cat:'Medii mobile',p:[9],pn:['Lungime'],cs:['#2962ff'],calc:p=>[L1(sma(C(),p[0]))]},
 ema:{name:'Medie mobilă exponențială (EMA)',cat:'Medii mobile',p:[9],pn:['Lungime'],cs:['#06b6d4'],calc:p=>[L1(ema(C(),p[0]))]},
 wma:{name:'Medie mobilă ponderată (WMA)',cat:'Medii mobile',p:[9],pn:['Lungime'],cs:['#f59e0b'],calc:p=>[L1(wma(C(),p[0]))]},
 hma:{name:'Hull Moving Average',cat:'Medii mobile',p:[9],pn:['Lungime'],cs:['#a855f7'],calc:p=>[L1(hma(C(),p[0]))]},
 dema:{name:'Double EMA (DEMA)',cat:'Medii mobile',p:[9],pn:['Lungime'],cs:['#ec4899'],calc:p=>{const e=ema(C(),p[0]),e2=emaN(e,p[0]);return [L1(e.map((x,i)=>x==null||e2[i]==null?null:2*x-e2[i]))]}},
 tema:{name:'Triple EMA (TEMA)',cat:'Medii mobile',p:[9],pn:['Lungime'],cs:['#14b8a6'],calc:p=>{const e=ema(C(),p[0]),e2=emaN(e,p[0]),e3=emaN(e2,p[0]);return [L1(e.map((x,i)=>x==null||e3[i]==null?null:3*x-3*e2[i]+e3[i]))]}},
 smma:{name:'Smoothed MA (RMA)',cat:'Medii mobile',p:[7],pn:['Lungime'],cs:['#84cc16'],calc:p=>[L1(rma(C(),p[0]))]},
 vwma:{name:'Volume Weighted MA (VWMA)',cat:'Medii mobile',p:[20],pn:['Lungime'],cs:['#eab308'],calc:p=>{const pv=sma(data.map(d=>d.close*d.volume),p[0]),v=sma(V_(),p[0]);return [L1(pv.map((x,i)=>x==null||!v[i]?null:x/v[i]))]}},
 lsma:{name:'Least Squares MA (regresie liniară)',cat:'Medii mobile',p:[25],pn:['Lungime'],cs:['#38bdf8'],calc:p=>[L1(linreg(C(),p[0]))]},
 macross:{name:'MA Cross (2 medii)',cat:'Medii mobile',p:[9,21],pn:['Rapidă','Lentă'],cs:['#22c55e','#ef4444'],calc:p=>[L1(sma(C(),p[0])),L1(sma(C(),p[1]))]},
 ribbon:{name:'Panglică EMA (EMA Ribbon)',cat:'Medii mobile',p:[20,25,30,35,40,45,50,55],pn:['EMA1','EMA2','EMA3','EMA4','EMA5','EMA6','EMA7','EMA8'],cs:['#ff9800','#ffa726','#ffb74d','#ffcc80','#90caf9','#64b5f6','#42a5f5','#2196f3'],calc:p=>p.map(n=>L1(ema(C(),n),null,1))},
 bb:{name:'Bollinger Bands',cat:'Volatilitate',p:[20,2],pn:['Lungime','Deviație'],cs:['#ff6d00','#2962ff','#2962ff'],calc:p=>{const m=sma(C(),p[0]),sd=stdev(C(),p[0]);return [L1(m),L1(m.map((v,i)=>v&&v+p[1]*sd[i]),null,1),L1(m.map((v,i)=>v&&v-p[1]*sd[i]),null,1)]}},
 env:{name:'Envelopes',cat:'Volatilitate',p:[20,10],pn:['Lungime','Procent'],cs:['#2962ff','#ff6d00','#ff6d00'],calc:p=>{const m=sma(C(),p[0]);return [L1(m),L1(m.map(v=>v&&v*(1+p[1]/100)),null,1),L1(m.map(v=>v&&v*(1-p[1]/100)),null,1)]}},
 kc:{name:'Keltner Channels',cat:'Volatilitate',p:[20,2,10],pn:['Lungime','Multiplicator','Lungime ATR'],cs:['#2962ff','#2962ff','#2962ff'],calc:p=>{const m=ema(C(),p[0]),a=rma(tr(data),p[2]||10);return [L1(m),L1(m.map((v,i)=>v&&a[i]&&v+p[1]*a[i]),null,1),L1(m.map((v,i)=>v&&a[i]&&v-p[1]*a[i]),null,1)]}},
 donch:{name:'Donchian Channels',cat:'Volatilitate',p:[20],pn:['Lungime'],cs:['#2962ff','#ff6d00','#2962ff'],calc:p=>{const h=highest(H_(),p[0]),l=lowest(L_(),p[0]);return [L1(h,null,1),L1(h.map((v,i)=>v==null?null:(v+l[i])/2)),L1(l,null,1)]}},
 vwap:{name:'VWAP',cat:'Volum',p:[],pn:[],cs:['#2962ff'],calc:()=>{let pv=0,v=0,day=-1;return [L1(data.map(d=>{const dd=Math.floor(d.time/86400);if(dd!==day){day=dd;pv=0;v=0}pv+=(d.high+d.low+d.close)/3*d.volume;v+=d.volume;return v?pv/v:null}))]}},
 st:{name:'Supertrend',cat:'Trend',p:[10,3],pn:['ATR','Factor'],cs:['#089981','#f23645'],calc:p=>{const x=supertrend(data,p[0],p[1]);return [L1(x.map(z=>z&&z.dir===1?z.v:null)),L1(x.map(z=>z&&z.dir===-1?z.v:null))]}},
 ichi:{name:'Ichimoku Cloud',cat:'Trend',p:[9,26,52],pn:['Tenkan','Kijun','Senkou B'],cs:['#2962ff','#b71c1c','#43a047','#ff5252','#43a047'],calc:p=>{const mid=n=>{const lo=lowest(L_(),n);return highest(H_(),n).map((h,i)=>h==null?null:(h+lo[i])/2)}; // minimul calculat o dată (înainte: o dată pe bară, 12 s la 3000 bare)
    const t=mid(p[0]),k=mid(p[1]),b=mid(p[2]),a=t.map((v,i)=>v!=null&&k[i]!=null?(v+k[i])/2:null),sh=(arr,n)=>arr.map((_,i)=>i-n>=0?arr[i-n]:null);const D=p[1]-1,c=C(),lag=c.map((_,i)=>i+D<c.length?c[i+D]:null);return [L1(t,null,1),L1(k,null,1),futL(a,D,null,1),futL(b,D,null,1),L1(lag,null,1)]}},
 psar:{name:'Parabolic SAR',cat:'Trend',p:[0.02,0.2],pn:['Pas','Maxim'],cs:['#2962ff'],dots:true,calc:p=>{const st=p[0],mx=p[1];let up,af,ep,sar;return [L1(data.map((c,i)=>{if(!i)return null;let first=false;
    if(i===1){up=c.close>data[0].close;ep=up?c.high:c.low;sar=up?data[0].low:data[0].high;first=true;af=st}
    sar=sar+af*(ep-sar);
    if(up){if(sar>c.low){first=true;up=false;sar=Math.max(c.high,ep);ep=c.low;af=st}}else if(sar<c.high){first=true;up=true;sar=Math.min(c.low,ep);ep=c.high;af=st}
    if(!first){if(up){if(c.high>ep){ep=c.high;af=Math.min(af+st,mx)}}else if(c.low<ep){ep=c.low;af=Math.min(af+st,mx)}}
    if(up){sar=Math.min(sar,data[i-1].low);if(i>1)sar=Math.min(sar,data[i-2].low)}else{sar=Math.max(sar,data[i-1].high);if(i>1)sar=Math.max(sar,data[i-2].high)}
    return sar}))]}},
 pivots:{name:'Pivot Points Standard (zilnic)',cat:'Trend',p:[],pn:[],cs:['#ff9800','#f23645','#f23645','#089981','#089981'],calc:()=>{const day=t=>Math.floor(t/86400);const D={};data.forEach(d=>{const k=day(d.time),x=D[k]||(D[k]={h:-1e18,l:1e18,c:0});x.h=Math.max(x.h,d.high);x.l=Math.min(x.l,d.low);x.c=d.close});
    const lv=data.map(d=>{const pr=D[day(d.time)-1];if(!pr)return null;const P0=(pr.h+pr.l+pr.c)/3;return [P0,2*P0-pr.l,P0+(pr.h-pr.l),2*P0-pr.h,P0-(pr.h-pr.l)]});return [0,1,2,3,4].map(j=>L1(lv.map(x=>x&&x[j]),null,1))}},
 zz:{name:'ZigZag',cat:'Trend',p:[5],pn:['Deviație %'],cs:['#ff9800'],calc:p=>{const o=data.map(()=>null);if(!data.length)return [L1(o)];let dir=0,pv=data[0].close;const piv=[[0,pv]];
    data.forEach((d,i)=>{if(dir>=0&&d.high>pv){pv=d.high;piv[piv.length-1]=[i,pv]}if(dir<0&&d.low<pv){pv=d.low;piv[piv.length-1]=[i,pv]}
      if(dir>=0&&d.low<pv*(1-p[0]/100)){dir=-1;pv=d.low;piv.push([i,pv])}else if(dir<=0&&d.high>pv*(1+p[0]/100)){dir=1;pv=d.high;piv.push([i,pv])}});
    for(let k=1;k<piv.length;k++){const [i0,v0]=piv[k-1],[i1,v1]=piv[k];for(let i=i0;i<=i1;i++)o[i]=v0+(v1-v0)*(i-i0)/((i1-i0)||1)}return [L1(o)]}},
 vol:{name:'Volum',cat:'Volum',p:[],pn:[],cs:['#26a69a','#ef5350'],special:'vol'},
 rsi:{name:'Relative Strength Index (RSI)',cat:'Oscilatoare',pane:1,p:[14,14],pn:['Lungime','Lungime MA (RSI-based MA)'],cs:['#7e57c2','#fdd835'],lv:[70,50,30],range:[0,100],calc:p=>{const r=rsi(C(),p[0]);return [L1(r),L1(smaN(r,p[1]||14),null,1)]}},
 stochrsi:{name:'Stochastic RSI',cat:'Oscilatoare',pane:1,p:[3,3,14,14],pn:['K','D','RSI','Stoch'],cs:['#2962ff','#ff6d00'],lv:[80,20],range:[0,100],calc:p=>{const r=rsi(C(),p[2]);const {o,v}=nz(r);const h=highest(v,p[3]),l=lowest(v,p[3]);const st=v.map((x,i)=>h[i]==null?null:h[i]===l[i]?0:100*(x-l[i])/(h[i]-l[i]));const k=smaN(st,p[0]),d=smaN(k,p[1]);const pad=a=>r.map((_,i)=>i<o?null:a[i-o]);return [L1(pad(k)),L1(pad(d))]}},
 macd:{name:'MACD',cat:'Oscilatoare',pane:1,p:[12,26,9],pn:['Rapidă','Lentă','Semnal'],cs:['#2962ff','#ff6d00'],lv:[0],calc:p=>{const m=sub(ema(C(),p[0]),ema(C(),p[1])),sg=emaN(m,p[2]);
    return [{type:'hist',d:m.map((v,i)=>v==null||sg[i]==null?{time:data[i].time}:{time:data[i].time,value:v-sg[i],color:v-sg[i]>=0?(i&&v-sg[i]>=(m[i-1]-sg[i-1])?'#26a69a':'#b2dfdb'):(i&&v-sg[i]<=(m[i-1]-sg[i-1])?'#ff5252':'#ffcdd2')})},L1(m),L1(sg)]}},
 stoch:{name:'Stochastic',cat:'Oscilatoare',pane:1,p:[14,1,3],pn:['%K','Netezire K','%D'],cs:['#2962ff','#ff6d00'],lv:[80,50,20],range:[0,100],calc:p=>{const h=highest(H_(),p[0]),l=lowest(L_(),p[0]);const k0=data.map((d,i)=>h[i]==null?null:h[i]===l[i]?50:100*(d.close-l[i])/(h[i]-l[i]));const k=smaN(k0,p[1]);return [L1(k),L1(smaN(k,p[2]))]}},
 cci:{name:'Commodity Channel Index (CCI)',cat:'Oscilatoare',pane:1,p:[20],pn:['Lungime'],cs:['#2962ff'],lv:[100,0,-100],calc:p=>{const tp=HLC3(),m=sma(tp,p[0]);return [L1(tp.map((v,i)=>{if(m[i]==null)return null;const md=tp.slice(i-p[0]+1,i+1).reduce((s,x)=>s+Math.abs(x-m[i]),0)/p[0];return md?(v-m[i])/(0.015*md):0}))]}},
 willr:{name:'Williams %R',cat:'Oscilatoare',pane:1,p:[14],pn:['Lungime'],cs:['#7e57c2'],lv:[-20,-50,-80],range:[-100,0],calc:p=>{const h=highest(H_(),p[0]),l=lowest(L_(),p[0]);return [L1(data.map((d,i)=>h[i]==null||h[i]===l[i]?null:-100*(h[i]-d.close)/(h[i]-l[i])))]}},
 ao:{name:'Awesome Oscillator',cat:'Oscilatoare',pane:1,p:[5,34],pn:['Rapidă','Lentă'],cs:['#089981'],calc:p=>{const a=sub(sma(HL2(),p[0]),sma(HL2(),p[1]));return [{type:'hist',d:a.map((v,i)=>v==null?{time:data[i].time}:{time:data[i].time,value:v,color:i&&v>=a[i-1]?'#089981':'#f23645'})}]}},
 alma:{name:'Arnaud Legoux MA (ALMA)',cat:'Medii mobile',p:[9,0.85,6],pn:['Lungime','Offset','Sigma'],cs:['#2962ff'],calc:p=>{const [n,of,sg]=p,m=of*(n-1),sd=n/sg,w=[...Array(n)].map((_,j)=>Math.exp(-((j-m)**2)/(2*sd*sd))),ws=w.reduce((a,b)=>a+b,0),c=C();return [L1(c.map((_,i)=>{if(i<n-1)return null;let s=0;for(let j=0;j<n;j++)s+=w[j]*c[i-n+1+j];return s/ws}))]}},
 mcg:{name:'McGinley Dynamic',cat:'Medii mobile',p:[14],pn:['Lungime'],cs:['#2962ff'],calc:p=>{let md=null;return [L1(C().map(c=>{md=md==null?c:md+(c-md)/(p[0]*Math.pow(c/md,4));return md}))]}},
 gmma:{name:'Guppy Multiple Moving Average',cat:'Medii mobile',p:[],pn:[],cs:['#00bcd4','#00acc1','#0097a7','#00838f','#006064','#004d40','#ef5350','#e53935','#d32f2f','#c62828','#b71c1c','#880e4f'],calc:()=>[3,5,8,10,12,15,30,35,40,45,50,60].map(n=>L1(ema(C(),n),null,1))},
 mac:{name:'Moving Average Channel',cat:'Medii mobile',p:[20,20],pn:['Lungime sus','Lungime jos'],cs:['#2962ff','#f23645'],calc:p=>[L1(sma(H_(),p[0])),L1(sma(L_(),p[1]))]},
 alli:{name:'Williams Alligator',cat:'Trend',p:[13,8,5],pn:['Fălci','Dinți','Buze'],cs:['#2962ff','#e91e63','#66bb6a'],calc:p=>{const sh=(a,k)=>a.map((_,i)=>i>=k?a[i-k]:null);return [futL(rma(HL2(),p[0]),8),futL(rma(HL2(),p[1]),5),futL(rma(HL2(),p[2]),3)]}},
 fract:{name:'Williams Fractals',cat:'Trend',p:[2],pn:['Perioade'],cs:['#f23645','#089981'],dots:true,calc:p=>{const n=p[0],h=H_(),l=L_();const up=h.map((v,i)=>{if(i<n||i>=h.length-n)return null;for(let j=1;j<=n;j++)if(h[i-j]>=v||h[i+j]>=v)return null;return v}),dn=l.map((v,i)=>{if(i<n||i>=l.length-n)return null;for(let j=1;j<=n;j++)if(l[i-j]<=v||l[i+j]<=v)return null;return v});return [L1(up),L1(dn)]}},
 cks:{name:'Chande Kroll Stop',cat:'Trend',p:[10,1,9],pn:['P','X','Q'],cs:['#f23645','#089981'],calc:p=>{const a=rma(tr(data),p[0]),hs=highest(H_(),p[0]).map((v,i)=>v==null||a[i]==null?null:v-p[1]*a[i]),ls=lowest(L_(),p[0]).map((v,i)=>v==null||a[i]==null?null:v+p[1]*a[i]);return [L1(lift(hs,v=>highest(v,p[2]))),L1(lift(ls,v=>lowest(v,p[2])))]}},
 tsix:{name:'Trend Strength Index',cat:'Trend',pane:1,p:[14],pn:['Lungime'],cs:['#2962ff'],lv:[0],range:[-1,1],calc:p=>{const n=p[0],c=C();return [L1(c.map((_,i)=>{if(i<n-1)return null;let sx=0,sy=0,sxy=0,sxx=0,syy=0;for(let j=0;j<n;j++){const y=c[i-n+1+j];sx+=j;sy+=y;sxy+=j*y;sxx+=j*j;syy+=y*y}const d=Math.sqrt((n*sxx-sx*sx)*(n*syy-sy*sy));return d?(n*sxy-sx*sy)/d:0}))]}},
 kst:{name:'Know Sure Thing (KST)',cat:'Oscilatoare',pane:1,p:[9],pn:['Semnal'],cs:['#089981','#f23645'],lv:[0],calc:p=>{const c=C(),roc=n=>c.map((v,i)=>i<n?null:(v/c[i-n]-1)*100);const k=[[10,10,1],[15,10,2],[20,10,3],[30,15,4]].map(([r,s,w])=>smaN(roc(r),s).map(v=>v==null?null:v*w));const t=k[0].map((_,i)=>k.some(a=>a[i]==null)?null:k[0][i]+k[1][i]+k[2][i]+k[3][i]);return [L1(t),L1(smaN(t,p[0]))]}},
 efi:{name:'Elder Force Index',cat:'Volum',pane:1,p:[13],pn:['Lungime'],cs:['#f23645'],lv:[0],calc:p=>[L1(emaN(data.map((d,i)=>i?(d.close-data[i-1].close)*d.volume:null),p[0]))]},
 chosc:{name:'Chaikin Oscillator',cat:'Volum',pane:1,p:[3,10],pn:['Rapidă','Lentă'],cs:['#ec407a'],lv:[0],calc:p=>{let a=0;const ad=data.map(d=>a+=d.high===d.low?0:((d.close-d.low)-(d.high-d.close))/(d.high-d.low)*d.volume);return [L1(sub(ema(ad,p[0]),ema(ad,p[1])))]}},
 kvo:{name:'Klinger Oscillator',cat:'Volum',pane:1,p:[34,55,13],pn:['Rapidă','Lentă','Semnal'],cs:['#2962ff','#089981'],lv:[0],calc:p=>{const h=HLC3(),sv=data.map((d,i)=>i&&h[i]-h[i-1]<0?-d.volume:d.volume),k=sub(ema(sv,p[0]),ema(sv,p[1]));return [L1(k),L1(emaN(k,p[2]))]}},
 netv:{name:'Net Volume',cat:'Volum',pane:1,p:[],pn:[],cs:['#2962ff'],lv:[0],calc:()=>[L1(data.map((d,i)=>i?(d.close>data[i-1].close?d.volume:d.close<data[i-1].close?-d.volume:0):0))]},
 mass:{name:'Mass Index',cat:'Volatilitate',pane:1,p:[10],pn:['Lungime'],cs:['#2962ff'],calc:p=>{const sp=data.map(d=>d.high-d.low),e1=ema(sp,9),e2=emaN(e1,9),r=e1.map((v,i)=>v==null||e2[i]==null?null:v/e2[i]);return [L1(r.map((_,i)=>{if(i<p[0]-1)return null;let s=0;for(let j=0;j<p[0];j++){if(r[i-j]==null)return null;s+=r[i-j]}return s}))]}},
 rvol:{name:'Relative Volatility Index',cat:'Volatilitate',pane:1,p:[10,14],pn:['Lungime deviație','Lungime'],cs:['#7e57c2','#fdd835'],lv:[80,50,20],range:[0,100],calc:p=>{const c=C(),sd=stdev(c,p[0]),u=emaN(sd.map((v,i)=>v==null?null:c[i]>c[i-1]?v:0),p[1]),d=emaN(sd.map((v,i)=>v==null?null:c[i]<=c[i-1]?v:0),p[1]);const r=u.map((v,i)=>v==null||d[i]==null||v+d[i]===0?null:100*v/(v+d[i]));return [L1(r),L1(smaN(r,14),null,1)]}},
 sd:{name:'Standard Deviation',cat:'Volatilitate',pane:1,p:[20],pn:['Lungime'],cs:['#2962ff'],calc:p=>[L1(stdev(C(),p[0]))]},
 rvgi:{name:'Relative Vigor Index',cat:'Oscilatoare',pane:1,p:[10],pn:['Lungime'],cs:['#089981','#f23645'],lv:[0],calc:p=>{const sw=a=>a.map((_,i)=>i<3||a[i-3]==null?null:(a[i-3]+2*a[i-2]+2*a[i-1]+a[i])/6);const n=sw(data.map(d=>d.close-d.open)),dd=sw(data.map(d=>d.high-d.low));const sm=a=>a.map((_,i)=>{if(i<p[0]-1)return null;let s=0;for(let j=0;j<p[0];j++){if(a[i-j]==null)return null;s+=a[i-j]}return s});const N=sm(n),D=sm(dd),r=N.map((v,i)=>v==null||!D[i]?null:v/D[i]);return [L1(r),L1(sw(r))]}},
 smie:{name:'SMI Ergodic Indicator/Oscillator',cat:'Oscilatoare',pane:1,p:[5,20,5],pn:['Scurtă','Lungă','Semnal'],cs:['#2962ff','#ff6d00'],lv:[0],calc:p=>{const c=C(),pc=c.map((v,i)=>i?v-c[i-1]:0),a=emaN(emaN(pc,p[1]),p[0]),b=emaN(emaN(pc.map(Math.abs),p[1]),p[0]),e=a.map((v,i)=>v==null||!b[i]?null:v/b[i]),sg=emaN(e,p[2]);return [L1(e),L1(sg),{type:'hist',d:e.map((v,i)=>v==null||sg[i]==null?{time:data[i].time}:{time:data[i].time,value:v-sg[i],color:v-sg[i]>=0?'#08998188':'#f2364588'})}]}},
 bop:{name:'Balance of Power',cat:'Oscilatoare',pane:1,p:[],pn:[],cs:['#f23645'],lv:[0],calc:()=>[L1(data.map(d=>d.high===d.low?0:(d.close-d.open)/(d.high-d.low)))]},
 crsi:{name:'Connors RSI',cat:'Oscilatoare',pane:1,p:[3,2,100],pn:['Lungime RSI','Lungime UpDown','Lungime ROC'],cs:['#2962ff'],lv:[70,50,30],range:[0,100],calc:p=>{const c=C();let st=0;const sk=c.map((v,i)=>st=!i?0:v>c[i-1]?(st>0?st+1:1):v<c[i-1]?(st<0?st-1:-1):0);const r1=rsi(c,p[0]),r2=rsi(sk,p[1]),roc=c.map((v,i)=>i?(v/c[i-1]-1)*100:0),pr=roc.map((v,i)=>{if(i<p[2])return null;let k=0;for(let j=1;j<=p[2];j++)if(roc[i-j]<v)k++;return k/p[2]*100});return [L1(r1.map((v,i)=>v==null||r2[i]==null||pr[i]==null?null:(v+r2[i]+pr[i])/3))]}},
 rci:{name:'Rank Correlation Index (RCI)',cat:'Oscilatoare',pane:1,p:[10],pn:['Lungime'],cs:['#2962ff','#fdd835'],lv:[80,0,-80],range:[-100,100],calc:p=>{const n=p[0],c=C();const rc=c.map((_,i)=>{if(i<n-1)return null;const w=c.slice(i-n+1,i+1);let d=0;for(let j=0;j<n;j++){const tr_=n-j,v=w[j];let r=1,eq=0;for(const x of w){if(x>v)r++;else if(x===v)eq++}const pr_=r+(eq-1)/2;d+=(tr_-pr_)**2}return (1-6*d/(n*(n*n-1)))*100});return [L1(rc),L1(smaN(rc,14),null,1)]}},
 mom:{name:'Momentum',cat:'Oscilatoare',pane:1,p:[10],pn:['Lungime'],cs:['#2962ff'],lv:[0],calc:p=>[L1(C().map((v,i,a)=>i<p[0]?null:v-a[i-p[0]]))]},
 roc:{name:'Rate of Change (ROC)',cat:'Oscilatoare',pane:1,p:[9],pn:['Lungime'],cs:['#2962ff'],lv:[0],calc:p=>[L1(C().map((v,i,a)=>i<p[0]?null:100*(v-a[i-p[0]])/a[i-p[0]]))]},
 trix:{name:'TRIX',cat:'Oscilatoare',pane:1,p:[18],pn:['Lungime'],cs:['#f23645'],lv:[0],calc:p=>{const l=C().map(Math.log),e=emaN(emaN(ema(l,p[0]),p[0]),p[0]);return [L1(e.map((v,i)=>v==null||e[i-1]==null?null:10000*(v-e[i-1])))]}},
 uo:{name:'Ultimate Oscillator',cat:'Oscilatoare',pane:1,p:[7,14,28],pn:['Rapidă','Medie','Lentă'],cs:['#f23645'],lv:[70,30],range:[0,100],calc:p=>{const bp=data.map((d,i)=>d.close-Math.min(d.low,i?data[i-1].close:d.low)),T=tr(data);const av=n=>bp.map((_,i)=>{if(i<n)return null;let a=0,b=0;for(let j=i-n+1;j<=i;j++){a+=bp[j];b+=T[j]}return b?a/b:0});const a1=av(p[0]),a2=av(p[1]),a3=av(p[2]);return [L1(a3.map((v,i)=>v==null?null:100*(4*a1[i]+2*a2[i]+v)/7))]}},
 cmo:{name:'Chande Momentum Oscillator',cat:'Oscilatoare',pane:1,p:[9],pn:['Lungime'],cs:['#2962ff'],lv:[50,0,-50],calc:p=>{const c=C();return [L1(c.map((_,i)=>{if(i<p[0])return null;let u=0,d=0;for(let j=i-p[0]+1;j<=i;j++){const x=c[j]-c[j-1];x>0?u+=x:d-=x}return u+d?100*(u-d)/(u+d):0}))]}},
 tsi:{name:'True Strength Index',cat:'Oscilatoare',pane:1,p:[25,13,13],pn:['Lungă','Scurtă','Semnal'],cs:['#2962ff','#f23645'],lv:[0],calc:p=>{const c=C(),m=c.map((v,i)=>i?v-c[i-1]:0),a=m.map(Math.abs);const n1=emaN(emaN(m,p[0]),p[1]),n2=emaN(emaN(a,p[0]),p[1]);const t=n1.map((v,i)=>v==null||!n2[i]?null:100*v/n2[i]);return [L1(t),L1(emaN(t,p[2]))]}},
 ppo:{name:'Price Oscillator (PPO)',cat:'Oscilatoare',pane:1,p:[12,26,9],pn:['Rapidă','Lentă','Semnal'],cs:['#2962ff','#ff6d00'],lv:[0],calc:p=>{const f=ema(C(),p[0]),sl=ema(C(),p[1]);const x=f.map((v,i)=>v==null||!sl[i]?null:100*(v-sl[i])/sl[i]),sg=emaN(x,p[2]);
    return [{type:'hist',d:x.map((v,i)=>v==null||sg[i]==null?{time:data[i].time}:{time:data[i].time,value:v-sg[i],color:v-sg[i]>=0?(i&&v-sg[i]>=(x[i-1]-sg[i-1])?'#26a69a':'#b2dfdb'):(i&&v-sg[i]<=(x[i-1]-sg[i-1])?'#ff5252':'#ffcdd2')})},L1(x),L1(sg)]}},
 dpo:{name:'Detrended Price Oscillator',cat:'Oscilatoare',pane:1,p:[21],pn:['Lungime'],cs:['#43a047'],lv:[0],calc:p=>{const m=sma(C(),p[0]),b=Math.floor(p[0]/2)+1;return [L1(C().map((v,i)=>m[i-b]==null?null:v-m[i-b]))]}},
 fisher:{name:'Fisher Transform',cat:'Oscilatoare',pane:1,p:[9],pn:['Lungime'],cs:['#2962ff','#ff6d00'],lv:[1.5,0.75,0,-0.75,-1.5],calc:p=>{const h=highest(HL2(),p[0]),l=lowest(HL2(),p[0]),hl=HL2();let v=0,f=0;const F=hl.map((x,i)=>{if(h[i]==null)return null;v=.66*((x-l[i])/((h[i]-l[i])||1)-.5)+.67*v;v=Math.max(-.999,Math.min(.999,v));f=.5*Math.log((1+v)/(1-v))+.5*f;return f});return [L1(F),L1(F.map((x,i)=>i?F[i-1]:null))]}},
 cop:{name:'Coppock Curve',cat:'Oscilatoare',pane:1,p:[10,14,11],pn:['WMA','ROC lung','ROC scurt'],cs:['#2962ff'],lv:[0],calc:p=>{const c=C(),r=n=>c.map((v,i)=>i<n?null:100*(v-c[i-n])/c[i-n]);const a=r(p[1]),b=r(p[2]);return [L1(wmaN(a.map((v,i)=>v==null||b[i]==null?null:v+b[i]),p[0]))]}},
 aroon:{name:'Aroon',cat:'Trend',pane:1,p:[14],pn:['Lungime'],cs:['#ff6d00','#2962ff'],range:[0,100],calc:p=>{const n=p[0];const up=data.map((_,i)=>{if(i<n)return null;let m=i;for(let j=i-n;j<=i;j++)if(data[j].high>=data[m].high)m=j;return 100*(n-(i-m))/n}),dn=data.map((_,i)=>{if(i<n)return null;let m=i;for(let j=i-n;j<=i;j++)if(data[j].low<=data[m].low)m=j;return 100*(n-(i-m))/n});return [L1(up),L1(dn)]}},
 adx:{name:'ADX / DMI',cat:'Trend',pane:1,p:[14],pn:['Lungime'],cs:['#089981','#f23645','#ff6d00'],lv:[25],calc:p=>{const n=p[0],T=tr(data);const pdm=data.map((d,i)=>{if(!i)return 0;const u=d.high-data[i-1].high,dn=data[i-1].low-d.low;return u>dn&&u>0?u:0});const ndm=data.map((d,i)=>{if(!i)return 0;const u=d.high-data[i-1].high,dn=data[i-1].low-d.low;return dn>u&&dn>0?dn:0});
    const a=rma(T,n),pd=rma(pdm,n).map((v,i)=>v==null||!a[i]?null:100*v/a[i]),nd=rma(ndm,n).map((v,i)=>v==null||!a[i]?null:100*v/a[i]);const dx=pd.map((v,i)=>v==null?null:(v+nd[i])?100*Math.abs(v-nd[i])/(v+nd[i]):0);return [L1(pd),L1(nd),L1(rmaN(dx,n))]}},
 vortex:{name:'Vortex Indicator',cat:'Trend',pane:1,p:[14],pn:['Lungime'],cs:['#2962ff','#f23645'],calc:p=>{const n=p[0],T=tr(data),vp=data.map((d,i)=>i?Math.abs(d.high-data[i-1].low):0),vm=data.map((d,i)=>i?Math.abs(d.low-data[i-1].high):0);const s=(a,i)=>{let x=0;for(let j=i-n+1;j<=i;j++)x+=a[j];return x};return [L1(data.map((_,i)=>i<n?null:s(vp,i)/s(T,i))),L1(data.map((_,i)=>i<n?null:s(vm,i)/s(T,i)))]}},
 chop:{name:'Choppiness Index',cat:'Trend',pane:1,p:[14],pn:['Lungime'],cs:['#2962ff'],lv:[61.8,38.2],range:[0,100],calc:p=>{const n=p[0],T=tr(data),h=highest(H_(),n),l=lowest(L_(),n);return [L1(data.map((_,i)=>{if(h[i]==null)return null;let s=0;for(let j=i-n+1;j<=i;j++)s+=T[j];return 100*Math.log10(s/((h[i]-l[i])||1))/Math.log10(n)}))]}},
 bbpow:{name:'Bull Bear Power',cat:'Trend',pane:1,p:[13],pn:['Lungime'],cs:['#089981'],lv:[0],calc:p=>{const e=ema(C(),p[0]);return [{type:'hist',d:data.map((d,i)=>e[i]==null?{time:d.time}:{time:d.time,value:d.high-e[i]+d.low-e[i],color:d.high-e[i]+d.low-e[i]>=0?'#089981':'#f23645'})}]}},
 atr:{name:'Average True Range (ATR)',cat:'Volatilitate',pane:1,p:[14],pn:['Lungime'],cs:['#f23645'],calc:p=>[L1(rma(tr(data),p[0]))]},
 bbp:{name:'Bollinger Bands %B',cat:'Volatilitate',pane:1,p:[20,2],pn:['Lungime','Deviație'],cs:['#26a69a'],lv:[1,0.5,0],calc:p=>{const m=sma(C(),p[0]),sd=stdev(C(),p[0]);return [L1(C().map((c,i)=>m[i]==null||!sd[i]?null:(c-(m[i]-p[1]*sd[i]))/(2*p[1]*sd[i])))]}},
 bbw:{name:'Bollinger Bands Width',cat:'Volatilitate',pane:1,p:[20,2],pn:['Lungime','Deviație'],cs:['#2962ff'],calc:p=>{const m=sma(C(),p[0]),sd=stdev(C(),p[0]);return [L1(m.map((v,i)=>v==null?null:200*p[1]*sd[i]/v))]}},
 hv:{name:'Volatilitate istorică',cat:'Volatilitate',pane:1,p:[10],pn:['Lungime'],cs:['#2962ff'],calc:p=>{const c=C(),r=c.map((v,i)=>i?Math.log(v/c[i-1]):0),sd=stdev(r,p[0]);return [L1(sd.map(v=>v==null?null:100*v*Math.sqrt(365)))]}},
 obv:{name:'On Balance Volume (OBV)',cat:'Volum',pane:1,p:[],pn:[],cs:['#2962ff'],calc:()=>{let o=0;return [L1(data.map((d,i)=>{if(i)o+=d.close>data[i-1].close?d.volume:d.close<data[i-1].close?-d.volume:0;return o}))]}},
 mfi:{name:'Money Flow Index (MFI)',cat:'Volum',pane:1,p:[14],pn:['Lungime'],cs:['#7e57c2'],lv:[80,20],range:[0,100],calc:p=>{const tp=HLC3();return [L1(tp.map((_,i)=>{if(i<p[0])return null;let pos=0,neg=0;for(let j=i-p[0]+1;j<=i;j++){const f=tp[j]*data[j].volume;tp[j]>tp[j-1]?pos+=f:neg+=f}return neg?100-100/(1+pos/neg):100}))]}},
 cmf:{name:'Chaikin Money Flow',cat:'Volum',pane:1,p:[20],pn:['Lungime'],cs:['#43a047'],lv:[0],calc:p=>{const mf=data.map(d=>d.high===d.low?0:((d.close-d.low)-(d.high-d.close))/(d.high-d.low)*d.volume);const a=sma(mf,p[0]),b=sma(V_(),p[0]);return [L1(a.map((v,i)=>v==null||!b[i]?null:v/b[i]))]}},
 ad:{name:'Accumulation/Distribution',cat:'Volum',pane:1,p:[],pn:[],cs:['#999915'],calc:()=>{let a=0;return [L1(data.map(d=>{a+=d.high===d.low?0:((d.close-d.low)-(d.high-d.close))/(d.high-d.low)*d.volume;return a}))]}},
 pvt:{name:'Price Volume Trend',cat:'Volum',pane:1,p:[],pn:[],cs:['#2962ff'],calc:()=>{let a=0;return [L1(data.map((d,i)=>{if(i)a+=(d.close-data[i-1].close)/data[i-1].close*d.volume;return a}))]}},
 eom:{name:'Ease of Movement',cat:'Volum',pane:1,p:[14],pn:['Lungime'],cs:['#43a047'],lv:[0],calc:p=>{const e=data.map((d,i)=>i&&d.volume?((d.high+d.low)/2-(data[i-1].high+data[i-1].low)/2)*(d.high-d.low)/d.volume*1e4:0);return [L1(sma(e,p[0]))]}},
 volosc:{name:'Volume Oscillator',cat:'Volum',pane:1,p:[5,10],pn:['Rapidă','Lentă'],cs:['#2962ff'],lv:[0],calc:p=>{const f=ema(V_(),p[0]),sl=ema(V_(),p[1]);return [L1(f.map((v,i)=>v==null||!sl[i]?null:100*(v-sl[i])/sl[i]))]}},
 lsp:{name:'LongShort PRO',cat:'Indicatorii mei',pane:1,p:[],pn:[],cs:['#2962FF','#FF5252'],lv:[80,85,20,15,50],lvc:[['#FF5252',2],['#FF525280',2],['#4CAF50',2],['#4CAF5080',2],['#787B86cc',1]],range:[0,100],calc:()=>{const L=LSP.res;if(!L)return [];
    return [{d:ser(L.K),w:1},{d:ser(L.D),w:1},{type:'dots',d:L.dots.filter(m=>m.time<=data.at(-1).time)}]}},
};
const SHORT={sma:'SMA',ema:'EMA',wma:'WMA',hma:'HMA',dema:'DEMA',tema:'TEMA',smma:'SMMA',vwma:'VWMA',lsma:'LSMA',macross:'MA Cross',ribbon:'EMA Ribbon',bb:'BB',env:'Env',kc:'KC',donch:'DC',vwap:'VWAP',st:'Supertrend',ichi:'Ichimoku',psar:'SAR',pivots:'Pivots',zz:'ZigZag',vol:'Vol',rsi:'RSI',stochrsi:'Stoch RSI',macd:'MACD',stoch:'Stoch',cci:'CCI',willr:'%R',ao:'AO',mom:'Mom',roc:'ROC',trix:'TRIX',uo:'UO',cmo:'ChandeMO',tsi:'TSI',ppo:'PPO',dpo:'DPO',fisher:'Fisher',cop:'Coppock',aroon:'Aroon',adx:'ADX',vortex:'VI',chop:'CHOP',bbpow:'BBPower',atr:'ATR',bbp:'BB %B',bbw:'BBW',hv:'HV',obv:'OBV',mfi:'MFI',cmf:'CMF',ad:'Accum/Dist',pvt:'PVT',eom:'EOM',volosc:'Vol Osc',lsp:'LongShort PRO'};

// ---------- LongShort PRO (port din LongShortPRO_Clona.pine) ----------
const LSP_PRESETS={'Ручные настройки':null,'Базовый сетап':'BASE','BTC Лонг':['60','240'],'Золото Лонг':['30','60','120'],
 'BTC Лонг ⭐ PRO':['30','60','240','360'],'ETH Лонг ⭐ PRO':['30','60','240','360'],'ETH Лонг (4ч) ⭐ PRO':['60','240'],
 'BTC Шорт ⭐ PRO':['60','240','360'],'ETH Шорт ⭐ PRO':['60','240','360'],'Серебро Лонг ⭐ PRO':['30','60','120'],
 'Золото Лонг ⭐ PRO':['60','240','360'],'Серебро Лонг (V2) ⭐ PRO':['60','240','360'],'Альты Лонг ⭐ PRO':['240','360','1D'],
 'Альты Лонг (4ч) ⭐ PRO':['120','240','1D'],'Альты Шорт ⭐ PRO':['60','240','360'],'Nasdaq 100 E-mini ⭐ PRO':['15','30','60']};
const LSP={cfg:store.get('mc_lsp',{preset:'Базовый сетап',useCur:false,tfs:['5','','','','',''],onlySel:true,minor:false,closed:true}),res:null,cache:{}};
const tfSec=tf=>{const m=tf.match(/^(\d*)([SDWM]?)$/);const n=+(m[1]||1);return m[2]==='S'?n:m[2]==='D'?n*86400:m[2]==='W'?n*604800:m[2]==='M'?n*2592000:n*60};
const chartTf2pine=tf=>({'1m':'1','3m':'3','5m':'5','15m':'15','30m':'30','1h':'60','2h':'120','4h':'240','6h':'360','12h':'720','1d':'1D','3d':'3D','1w':'1W','1M':'1M'})[tf];
const BIN={'1':'1m','3':'3m','5':'5m','15':'15m','30':'30m','60':'1h','120':'2h','240':'4h','360':'6h','480':'8h','720':'12h','1D':'1d','3D':'3d','1W':'1w','1M':'1M'};
const tfLbl=tf=>{const u=tf.slice(-1),n=tf.length>1?tf.slice(0,-1):'1';if(u==='D')return n+'Д';if(u==='W')return n+'Н';if(u==='M')return n+'М';const m=+tf;return m%60===0?m/60+'Ч':tf+'м'};
function lspTfs(){const c=LSP.cfg,pr=LSP_PRESETS[c.preset];
  if(pr===null)return {cur:c.useCur,tfs:c.tfs.filter(Boolean)};
  if(pr!=='BASE')return {cur:false,tfs:pr};
  const cs=tfSec(chartTf2pine(state.tf));
  const b=cs<=180?['1','3','5']:cs<=900?['5','15','30']:cs<=3600?['15','30','60']:cs<=14400?['30','60','240','360']:cs<86400?['240','360','1D']:cs<=86400?['360','1D','2D']:cs<=259200?['1D','2D','1W']:cs<=604800?['1D','1W','1M']:['1W','1M','3M'];
  return {cur:false,tfs:b};
}
// EMA ca în Pine (seed = SMA a primelor n valori valide)
function pema(a,n){const out=Array(a.length).fill(null),k=2/(n+1);let p=null,buf=[];
  a.forEach((x,i)=>{if(x==null)return;if(p==null){buf.push(x);if(buf.length===n){p=buf.reduce((s,y)=>s+y,0)/n;out[i]=p}return}p=x*k+p*(1-k);out[i]=p});return out}
function lspK(d){const H=d.map(x=>x.high),L=d.map(x=>x.low);const hh=highest(H,20),ll=lowest(L,20);
  const st=d.map((x,i)=>hh[i]==null?null:hh[i]===ll[i]?null:100*(x.close-ll[i])/(hh[i]-ll[i]));return pema(pema(st,4),4)}
async function fetchTf(tf){
  const key=state.sym+'|'+tf;const c=LSP.cache[key];if(c&&Date.now()-c.at<30000)return c.d;
  let bin=BIN[tf],grp=1;
  if(!bin){const m=tf.match(/^(\d+)([DWM])$/);if(m){bin={D:'1d',W:'1w',M:'1M'}[m[2]];grp=+m[1]}}
  const kl=async q=>{const r=await fetch(`${KLURL(state.sym)}&interval=${bin}${q}`);const j=await r.json();if(!Array.isArray(j))throw new Error(j?.msg||('Lumânări '+tf));return j.map(k=>({time:k[0]/1000,open:+k[1],high:+k[2],low:+k[3],close:+k[4],end:k[6]/1000+0.001}))};
  // istoric HTF pentru TOATE barele graficului (ca TradingView), nu doar ultimele 1000: altfel semnalele vechi lipsesc
  const need=data.length?data[0].time:0;let raw;
  if(c?.raw?.length&&c.need<=need){const nw=await kl('&limit=100');const t0=nw[0]?.time??Infinity;raw=c.raw.filter(x=>x.time<t0).concat(nw)}
  else{raw=await kl('&limit=1000');
    for(let p=0;p<11&&raw.length>1;p++){const dur=raw[1].time-raw[0].time;if(raw[0].time-300*dur<=need)break;const old=await kl(`&limit=1000&endTime=${raw[0].time*1000-1}`);if(!old.length)break;raw=old.filter(x=>x.time<raw[0].time).concat(raw)}}
  let d=raw;
  if(grp>1){const g=[];const unit=tfSec(tf.slice(-1)==='M'?'1M':'1'+tf.slice(-1));d.forEach(x=>{const id=tf.slice(-1)==='M'?(()=>{const t=new Date(x.time*1000);return Math.floor((t.getUTCFullYear()*12+t.getUTCMonth())/grp)})():Math.floor(x.time/(unit*grp));
    const l=g.at(-1);if(l&&l.id===id){l.high=Math.max(l.high,x.high);l.low=Math.min(l.low,x.low);l.close=x.close;l.end=x.end}else g.push({...x,id})});d=g}
  LSP.cache[key]={at:Date.now(),d,raw,need};return d;
}
async function computeLSP(){
  if(!data.length)return;const d0=data,sym0=state.sym,tf0=state.tf;
  const {cur,tfs}=lspTfs();
  const K=lspK(data),D=pema(K,4);
  const chartDur=tfSec(chartTf2pine(state.tf));
  const htf=await Promise.all(tfs.map(async tf=>{try{const d=await fetchTf(tf);const k=lspK(d);
    // valoare confirmată: ultima bară HTF închisă până la sfârșitul barei de grafic
    let j=-1;const v=data.map(c=>{const e=c.time+chartDur;while(j+1<d.length&&d[j+1].end<=e+0.002)j++;return j>=0?k[j]:null});
    return {tf,v,live:k.at(-1)}}catch(e){warn('LongShort PRO '+tf,e);return {tf,v:data.map(()=>null),live:null}}}));
  const inL=v=>v!=null&&v<=20,inS=v=>v!=null&&v>=80,any=cur||tfs.length>0;
  const cs=chartDur,sel=cur||tfs.some(t=>tfSec(t)===cs),vis=!LSP.cfg.onlySel||sel;
  let pl=false,ps=false;const sigs=[],dots=[];
  const CL=LSP.cfg.closed!==false,last=data.length-1;
  data.forEach((c,i)=>{if(CL&&i===last)return;
    const prev=h=>i?h.v[i-1]:null;
    const aL=any&&(!cur||inL(K[i]))&&htf.every(h=>inL(prev(h)));
    const aS=any&&(!cur||inS(K[i]))&&htf.every(h=>inS(prev(h)));
    if(aL&&!pl&&vis){sigs.push({time:c.time,position:'belowBar',color:'#4CAF50',shape:'arrowUp',text:'LONG'});dots.push({time:c.time,position:'inBar',color:'#27F12E',shape:'circle',size:1.5})}
    if(aS&&!ps&&vis){sigs.push({time:c.time,position:'aboveBar',color:'#FF5252',shape:'arrowDown',text:'SHORT'});dots.push({time:c.time,position:'inBar',color:'#FF2A2A',shape:'circle',size:1.5})}
    if(LSP.cfg.minor&&i&&K[i-1]!=null&&D[i-1]!=null){if(K[i-1]<=D[i-1]&&K[i]>D[i])dots.push({time:c.time,position:'inBar',color:'#4CAF50',shape:'circle',size:0.5});if(K[i-1]>=D[i-1]&&K[i]<D[i])dots.push({time:c.time,position:'inBar',color:'#FF5252',shape:'circle',size:0.5})}
    pl=aL;ps=aS;});
  dots.sort((a,b)=>a.time-b.time);
  const rows=[];if(cur)rows.push(['Текущий',CL?K[last-1]:K.at(-1)]);htf.forEach(h=>rows.push([tfLbl(h.tf),CL?h.v[last-1]:h.live]));
  if(CL){K[last]=null;D[last]=null}
  if(data!==d0||state.sym!==sym0||state.tf!==tf0)return; // între timp s-a schimbat simbolul/intervalul
  LSP.res={K,D,sigs,dots,rows};
}
function longShortSignals(){return LSP.res?LSP.res.sigs:[]}
function lspPanel(){
  const c=LSP.cfg,st=v=>v==null?['ЖДЕМ','#787B8666']:v>=80?['ШОРТ','#FF5252cc']:v<=20?['ЛОНГ','#4CAF50cc']:['ЖДЕМ','#787B8666'];
  const opts=['1','3','5','15','30','60','120','240','360','720','1D','2D','3D','1W','1M'];
  const man=LSP_PRESETS[c.preset]===null;
  $('#lspbox').innerHTML=`<select id="lsp_pre" style="width:100%">${Object.keys(LSP_PRESETS).map(k=>`<option ${k===c.preset?'selected':''}>${k}</option>`).join('')}</select>
  ${man?`<div class="ind"><input type="checkbox" id="lsp_cur" ${c.useCur?'checked':''}><label for="lsp_cur">TF curent</label></div>`+c.tfs.map((t,i)=>`<div class="ind"><label>TF ${i+2}</label><select data-i="${i}" class="lsp_tf"><option value="">—</option>${opts.map(o=>`<option value="${o}" ${o===t?'selected':''}>${tfLbl(o)}</option>`).join('')}</select></div>`).join(''):''}
  <div class="ind"><input type="checkbox" id="lsp_only" ${c.onlySel?'checked':''}><label for="lsp_only">Puncte doar pe TF-urile alese</label></div>
  <div class="ind"><input type="checkbox" id="lsp_closed" ${c.closed!==false?'checked':''}><label for="lsp_closed">Doar bare închise (ca strategia din TV)</label></div>
  <div class="ind"><input type="checkbox" id="lsp_tbl" ${c.table!==false?'checked':''}><label for="lsp_tbl">Tabel pe grafic</label></div>
  <div class="ind"><input type="checkbox" id="lsp_minor" ${c.minor?'checked':''}><label for="lsp_minor">Puncte mici K×D</label></div>
  <table style="width:100%;border-collapse:collapse;margin-top:4px;font-size:12px"><tr style="background:#787B86"><th>Таймфрейм</th><th>Сигнал</th></tr>
  ${(LSP.res?.rows||[]).map(([n,v])=>{const [t,bg]=st(v);return `<tr><td style="background:#787B8633;padding:3px">${n}</td><td style="background:${bg};padding:3px;text-align:center">${t}</td></tr>`}).join('')}</table>`;
  const save=()=>{store.set('mc_lsp',c);refreshLSP()};
  $('#lsp_pre').onchange=e=>{c.preset=e.target.value;save()};
  $('#lsp_only').onchange=e=>{c.onlySel=e.target.checked;save()};
  $('#lsp_closed').onchange=e=>{c.closed=e.target.checked;save()};
  $('#lsp_tbl').onchange=e=>{c.table=e.target.checked;save()};
  $('#lsp_minor').onchange=e=>{c.minor=e.target.checked;save()};
  if(man){$('#lsp_cur').onchange=e=>{c.useCur=e.target.checked;save()};document.querySelectorAll('.lsp_tf').forEach(x=>x.onchange=()=>{c.tfs[x.dataset.i]=x.value;save()})}
}
async function refreshLSP(){await computeLSP();renderAll();lspPanel()}
