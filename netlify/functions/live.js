const L=require('../../lib/odds.js');
let C={t:0,d:null};
const ok=d=>({statusCode:200,headers:{'content-type':'application/json'},body:JSON.stringify(d)});
exports.handler=async()=>{try{
if(C.d&&Date.now()-C.t<20000)return ok(C.d);
const bk=await L.bookmaker();
const[lv,pd]=await Promise.all([L.get('/events?sport=football&status=live'),L.get('/events?sport=football&status=pending')]);
const ev=[...L.list(lv).slice(0,10),...L.list(pd).sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,8)];
const out=await Promise.all(ev.map(async e=>{try{
const d=await L.get('/odds?eventId='+e.id+'&bookmakers='+encodeURIComponent(bk)+'&markets=ML,Totals'),k=L.markets(d,bk),s=d.scores||e.scores||{};
return{id:e.id,home:e.home,away:e.away,date:e.date,status:d.status||e.status,league:(e.league||{}).name,score:[s.home||0,s.away||0],min:L.minute({...e,...d}),ml:k.ml}}catch(x){return null}}));
C={t:Date.now(),d:{bookmaker:bk,events:out.filter(x=>x&&x.ml)}};return ok(C.d)
}catch(e){return{statusCode:500,body:JSON.stringify({error:e.message})}}};
