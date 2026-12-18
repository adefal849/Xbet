const OD='https://api.odds-api.io/v3';
const get=async p=>{const r=await fetch(OD+p+(p.includes('?')?'&':'?')+'apiKey='+process.env.ODDS_API_KEY);if(!r.ok)throw new Error('Odds-API '+r.status+' '+(await r.text()).slice(0,150));return r.json()};
let BK;
async function bookmaker(){if(BK)return BK;if(process.env.BOOKMAKER)return BK=process.env.BOOKMAKER;
const l=await(await fetch(OD+'/bookmakers')).json(),a=(Array.isArray(l)?l:l.bookmakers||l.data||[]).map(b=>b.name||b);
BK=a.find(n=>/1x\s?bet/i.test(n));if(!BK)throw new Error('1xBet absent de ta formule Odds-API.io : renseigne BOOKMAKER dans Netlify');return BK}
const list=d=>Array.isArray(d)?d:d.events||d.data||[];
// La minute n’est pas fournie par l’API : estimation à partir de l’heure de coup d’envoi et des périodes
const minute=e=>{if(e.status!=='live')return 0;const t=(Date.now()-new Date(e.date))/6e4,p=(e.scores&&e.scores.periods)||{};return Math.round(Math.max(1,Math.min(90,p.p2?Math.max(46,t-15):Math.min(45,t))))};
const pr=(o,k)=>{const v=parseFloat(o&&o[k]);return v>1?v:0};
function markets(e,bk){const ms=(e.bookmakers||{})[bk]||[],m=n=>ms.find(x=>(x.name||'').toLowerCase()===n);
const ml=((m('ml')||{}).odds||[])[0],tot=((m('totals')||{}).odds||[]).map(o=>({l:o.hdp,o:pr(o,'over'),u:pr(o,'under')})).filter(t=>t.o&&t.u);
const sp=((m('spread')||{}).odds||[]).map(o=>({l:+o.hdp,h:pr(o,'home'),a:pr(o,'away')})).filter(t=>t.h&&t.a),tt=r=>((ms.find(x=>r.test(x.name||''))||{}).odds||[]).map(o=>({l:+o.hdp,o:pr(o,'over'),u:pr(o,'under')})).filter(t=>t.o&&t.u);
return{sp,tth:tt(/team total home/i),tta:tt(/team total away/i),ml:ml&&pr(ml,'home')?[pr(ml,'home'),pr(ml,'draw'),pr(ml,'away')]:null,tot,all:ms,names:ms.map(x=>x.name)}}
const f=n=>n<2?1:n*f(n-1),po=(l,k)=>Math.exp(-l)*Math.pow(l,k)/f(k);
function grid(a,b,gh,ga){let H=0,D=0,A=0,bt=0,tg=[],top=[],dd={},th={},ta={},tt={};
for(let i=0;i<9;i++)for(let j=0;j<9;j++){const p=po(a,i)*po(b,j),h=gh+i,v=ga+j;h>v?H+=p:h==v?D+=p:A+=p;if(h&&v)bt+=p;tg[h+v]=(tg[h+v]||0)+p;dd[h-v]=(dd[h-v]||0)+p;th[h]=(th[h]||0)+p;ta[v]=(ta[v]||0)+p;tt[h+v]=(tt[h+v]||0)+p;top.push([h+'-'+v,p])}
const s=H+D+A;top.sort((x,y)=>y[1]-x[1]);
return{s,dd,th,ta,tt,H:H/s,D:D/s,A:A/s,bt:bt/s,top:top.slice(0,3).map(t=>[t[0],t[1]/s]),ov:x=>tg.reduce((u,v,k)=>k>x?u+v:u,0)/s}}
// Buts restants attendus (domicile, extérieur) déduits des cotes 1X2 + total de buts de 1xBet, sans marge
function solve(mk,gh,ga,min){const s=mk.ml.reduce((u,x)=>u+1/x,0),pm=mk.ml.map(x=>1/x/s);let mu=2.6*(90-min)/90;
const t=mk.tot.filter(x=>x.l%1==.5).sort((a,b)=>Math.abs(1/a.o-1/a.u)-Math.abs(1/b.o-1/b.u))[0];
if(t){const need=Math.floor(t.l)-gh-ga,pO=(1/t.o)/(1/t.o+1/t.u);
if(need>=0){let lo=.01,hi=9;for(let i=0;i<40;i++){mu=(lo+hi)/2;let c=0;for(let k=0;k<=need;k++)c+=po(mu,k);1-c<pO?lo=mu:hi=mu}}}
let lo=.02,hi=.98,x=.5;for(let i=0;i<40;i++){x=(lo+hi)/2;const g=grid(mu*x,mu*(1-x),gh,ga);g.H-g.A<pm[0]-pm[2]?lo=x:hi=x}
return[mu*x,mu*(1-x)]}
// d : distribution {k:proba}, s : somme. Valeur = sg*k+off : >0 gagné, 0 remboursé, <0 perdu. Lignes en quart : deux demi-mises.
const line=(d,s,sg,off)=>{const ps=off%.5?[off-.25,off+.25]:[off];let w=0,p=0;for(const x of ps)for(const k in d){const v=sg*k+x,q=d[k]/s;if(v>1e-9)w+=q;else if(Math.abs(v)<1e-9)p+=q}return{w:w/ps.length,p:p/ps.length}};
module.exports={line,get,bookmaker,list,minute,pr,markets,grid,solve};
