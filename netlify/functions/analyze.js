const L=require('../../lib/odds.js'),AF=require('../../lib/aff.js');
const SYS=`Tu es l’analyste d’un site de pronostics football qui s’appuie sur les cotes 1xBet. Tu réponds en français.
Règles de règlement standard (temps réglementaire, prolongations exclues sauf mention) : 1X2 ; double chance (1X, 12, X2) ; remboursé si nul (nul = mise remboursée) ; handicap européen (3 issues) et asiatique (ligne entière : remboursement si égalité ; quart de ligne : mise coupée en deux demi-paris) ; totaux de buts (ligne en x,5 : pas de remboursement ; ligne entière : remboursement si égalité ; x,25 et x,75 : demi-mise remboursée ou demi-mise gagnée/perdue) ; les deux équipes marquent ; score exact ; mi-temps/fin de match ; première/dernière équipe à marquer ; victoire sans encaisser ; pair/impair ; buts par équipe ; corners et cartons ; combinés (toutes les sélections doivent gagner, cote totale = produit des cotes, une sélection annulée vaut cote 1). En direct, les cotes sont suspendues pendant les actions dangereuses et la cote peut changer avant validation.
Exemple à 0-0 : victoire d’une équipe, plus de X buts et les deux équipes marquent « oui » perdent pour l’instant ; nul, moins de X buts et « non » gagnent pour l’instant. Le champ situation_actuelle te donne cet état exact.
Fonctions propres à 1xBet (cash-out, modification de pari, assurance, bonus…) : tu ne peux pas les vérifier, ne les affirme jamais.
Contraintes : utilise UNIQUEMENT les chiffres du JSON reçu (probabilités du modèle, cotes 1xBet, marches_1xbet). N’invente ni cote, ni statistique, ni événement. Les probabilités viennent d’un modèle déduit des cotes 1xBet et du score : un avantage (e) proche de 0 est normal, car la cote de 1xBet est déjà une estimation très fine. Propose 0 à 3 paris, uniquement parmi candidats (utilise leur id), avec e supérieur à 0,02 ; profil prudent : probabilité d’au moins 0,65 ; audacieux : tu peux viser des probabilités plus basses. Si rien ne vaut le coup, paris=[] et dis qu’il vaut mieux ne pas parier. Un pronostic n’est jamais garanti.
Réponds uniquement par ce JSON : {"resume":"3 phrases maximum","paris":[{"id":0,"raison":"1 phrase"}],"alerte":"rappel utile, 1 phrase"}`;
const st=(h,a)=>{const t=h+a,both=h>0&&a>0;return[['Victoire domicile',h>a?'gagne':'perd'],['Match nul',h==a?'gagne':'perd'],['Victoire extérieur',a>h?'gagne':'perd'],
['Les deux marquent : oui',both?'acquis':'perd'],['Les deux marquent : non',both?'perdu':'gagne'],
...[.5,1.5,2.5,3.5].flatMap(l=>[['Plus de '+l,t>l?'acquis':'perd'],['Moins de '+l,t>l?'perdu':'gagne']])]};
const out=(c,d)=>({statusCode:c,headers:{'content-type':'application/json'},body:JSON.stringify(d)});
exports.handler=async ev=>{try{
const b=JSON.parse(ev.body||'{}'),bk=await L.bookmaker();
const d=await L.get('/odds?eventId='+encodeURIComponent(b.eventId)+'&bookmakers='+encodeURIComponent(bk)),k=L.markets(d,bk);
if(!k.ml)throw new Error('Pas de cotes 1X2 1xBet pour ce match');
const sc=d.scores||{},gh=sc.home||0,ga=sc.away||0,min=L.minute(d),live=d.status==='live';
const[a,c]=L.solve(k,gh,ga,min),g=L.grid(a,c,gh,ga),C=[];
const add=(m,s,o,p,q=0,gs)=>C.push({id:C.length,m,s,o:o||null,p:+p.toFixed(4),q:+q.toFixed(4),g:gs,e:o?+(p*o+q-1).toFixed(3):null});
add('1X2','Victoire '+d.home,k.ml[0],g.H,0,['d',1,-.5]);add('1X2','Match nul',k.ml[1],g.D,0,['x']);add('1X2','Victoire '+d.away,k.ml[2],g.A,0,['d',-1,-.5]);
const dc=((k.all.find(x=>/double chance/i.test(x.name))||{}).odds||[])[0]||{};
add('Double chance',d.home+' ou nul',L.pr(dc,'1X'),g.H+g.D,0,['d',1,.5]);add('Double chance','Nul ou '+d.away,L.pr(dc,'X2'),g.D+g.A,0,['d',-1,.5]);add('Double chance',d.home+' ou '+d.away,L.pr(dc,'12'),g.H+g.A,0,['n']);
const fl=x=>(x>0?'+':'')+x;
// Totaux (lignes x,5, entières et en quart), totaux par équipe et handicaps : tout vient de la même grille de Poisson
const tl=(m,rows,dist,key)=>{const cur={t:gh+ga,h:gh,a:ga}[key];(rows||[]).filter(t=>t.l>=cur).slice(0,8).forEach(t=>{const a=L.line(dist,g.s,1,-t.l),b=L.line(dist,g.s,-1,t.l);add(m,'Plus de '+t.l,t.o,a.w,a.p,[key,1,-t.l]);add(m,'Moins de '+t.l,t.u,b.w,b.p,[key,-1,t.l])})};
tl('Total de buts',k.tot,g.tt,'t');tl('Total '+d.home,k.tth,g.th,'h');tl('Total '+d.away,k.tta,g.ta,'a');
(k.sp||[]).slice(0,10).forEach(t=>{const a=L.line(g.dd,g.s,1,t.l),b=L.line(g.dd,g.s,-1,-t.l);add('Handicap',d.home+' '+fl(t.l),t.h,a.w,a.p,['d',1,t.l]);add('Handicap',d.away+' '+fl(-t.l),t.a,b.w,b.p,['d',-1,-t.l])});
const bt=((k.all.find(x=>/both teams to score|btts/i.test(x.name))||{}).odds||[])[0]||{};
add('Les deux équipes marquent','Oui',L.pr(bt,'yes'),g.bt,0,['b',1]);add('Les deux équipes marquent','Non',L.pr(bt,'no'),1-g.bt,0,['b',0]);
const cand=C.filter(x=>x.o),rk=b.risk||'e',bn=+b.bankroll||0;
const stake=x=>Math.round(bn*(rk=='p'?.01:rk=='a'?.005:Math.min(.03,Math.max(.005,Math.max(0,(x.p*x.o-1)/(x.o-1))/4))));
const ctx={match:d.home+' – '+d.away,ligue:(d.league||{}).name,statut:live?'en direct':'avant-match',minute_estimee:min,score:gh+'-'+ga,profil:{p:'prudent',e:'équilibré',a:'audacieux'}[rk],marches_1xbet:k.names.slice(0,60),situation_actuelle:st(gh,ga),candidats:cand.map(({g:_g,...r})=>r),scores_probables:g.top};
let ai={resume:'',alerte:'',paris:[]};
try{const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+process.env.GROQ_API_KEY},
body:JSON.stringify({model:process.env.GROQ_MODEL||'llama-3.3-70b-versatile',temperature:.2,response_format:{type:'json_object'},messages:[{role:'system',content:SYS},{role:'user',content:JSON.stringify(ctx)}]})});
const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||r.status);
const o=JSON.parse(j.choices[0].message.content);ai.resume=String(o.resume||'');ai.alerte=String(o.alerte||'');
ai.paris=(o.paris||[]).slice(0,3).map(x=>{const q=C[x.id];return q&&q.o?{...q,stake:stake(q),raison:String(x.raison||'')}:null}).filter(Boolean)
}catch(e){ai.alerte='Analyse IA indisponible : '+e.message}
return out(200,{home:d.home,away:d.away,score:[gh,ga],min,live,league:(d.league||{}).name,probs:{H:g.H,D:g.D,A:g.A,bt:g.bt,top:g.top},cand,now:st(gh,ga),ai,bookmaker:bk,aff:AF.aff(ev,'m'+String(b.eventId).replace(/\W/g,''))});
}catch(e){return out(500,{error:e.message})}};
