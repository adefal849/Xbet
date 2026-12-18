const L=require('../../lib/odds.js');
// Renvoie le score final de chaque match : le règlement des paris est calculé dans le navigateur.
exports.handler=async ev=>{try{const ids=(JSON.parse(ev.body||'{}').ids||[]).slice(0,20);
const out=await Promise.all(ids.map(async id=>{try{const d=await L.get('/events/'+encodeURIComponent(id)),s=d.scores||{};
return{id,status:d.status,score:[s.home||0,s.away||0],final:!['live','pending'].includes(d.status)&&!!d.scores}}catch(e){return{id,final:false}}}));
return{statusCode:200,headers:{'content-type':'application/json'},body:JSON.stringify(out)}}catch(e){return{statusCode:500,body:JSON.stringify({error:e.message})}}};
