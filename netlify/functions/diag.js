const L=require('../../lib/odds.js');
// Ouvre /api/diag : 1xBet dans les same game parlays ? champs de liens ? noms exacts des marchés ?
exports.handler=async()=>{try{const bk=await L.bookmaker(),r={bookmaker:bk};
try{r.sgp_1xbet=JSON.stringify(await L.get('/sgp/bookmakers')).toLowerCase().includes('1xbet')}catch(e){r.sgp='erreur : '+e.message}
const ev=L.list(await L.get('/events?sport=football&status=pending'))[0];
if(ev){const d=await L.get('/odds?eventId='+ev.id+'&bookmakers='+encodeURIComponent(bk)),f=[];
JSON.stringify(d,(k,v)=>{if(/link|url|href/i.test(k))f.push(k+'='+String(v).slice(0,80));return v});
r.liens=[...new Set(f)].slice(0,10);r.marches=(((d.bookmakers||{})[bk])||[]).map(x=>x.name)}
return{statusCode:200,headers:{'content-type':'application/json'},body:JSON.stringify(r,null,1)}}catch(e){return{statusCode:500,body:e.message}}};
