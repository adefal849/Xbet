// Lien d'affiliation : pays autorisés, sub-ID et code promo, tous réglés par variables Netlify.
exports.aff=(ev,sub)=>{const al=(process.env.ALLOWED_COUNTRIES||'').split(',').map(x=>x.trim().toUpperCase()).filter(Boolean);let c='';
try{c=JSON.parse(Buffer.from((ev.headers||{})['x-nf-geo']||'','base64').toString()).country.code||''}catch(e){}
const ok=!al.length||al.includes(c.toUpperCase());let u=process.env.AFF_LINK||'https://1xbet.com';
if(sub&&process.env.AFF_LINK)u+=(u.includes('?')?'&':'?')+(process.env.AFF_SUBID_PARAM||'sub_id')+'='+encodeURIComponent(sub);
return{ok,country:c,link:u,promo:process.env.PROMO_CODE||''}};
