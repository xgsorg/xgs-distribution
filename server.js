'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {createAdminDb}=require('./admin-db');
const PORT=process.env.PORT||3000, PUB=path.join(__dirname,'public');
const OWNER_EMAIL=process.env.OWNER_EMAIL||'ligne15000@outlook.com';
const adminDb=createAdminDb({site:'XGS DISTRIBUTION',dbUrl:process.env.DATABASE_URL||''});
const PRODUCTS=[
 {id:'mus-single',cat:'media',price:1999,fr:'Distribution single musique — Exemple',en:'Music single distribution — Example',dfr:'Exemple de service : mise en ligne Spotify, Apple Music, YouTube, TikTok.',den:'Example service: release to Spotify, Apple Music, YouTube, TikTok.'},
 {id:'mus-album',cat:'media',price:4999,fr:'Distribution album / EP — Exemple',en:'Album / EP distribution — Example',dfr:'Exemple : album complet distribué sur les plateformes, liens de pré-sauvegarde.',den:'Example: full album on platforms, pre-save links.'},
 {id:'vid-clip',cat:'media',price:3999,fr:'Distribution vidéo / clip — Exemple',en:'Video / clip distribution — Example',dfr:'Exemple : clip publié YouTube, TikTok, Instagram, Facebook.',den:'Example: clip published to YouTube, TikTok, Instagram, Facebook.'},
 {id:'dig-ebook',cat:'digital',price:2999,fr:'eBook à vendre — Exemple',en:'eBook for sale — Example',dfr:'Exemple de produit digital livré par courriel après paiement.',den:'Example digital product delivered by email after payment.'},
 {id:'dig-beat',cat:'digital',price:7999,fr:'Beat / licence instrumentale — Exemple',en:'Beat / instrumental licence — Example',dfr:'Exemple : beat MP3/WAV avec licence d\u2019utilisation.',den:'Example: MP3/WAV beat with usage licence.'},
 {id:'dig-template',cat:'digital',price:2499,fr:'Template / fichier digital — Exemple',en:'Template / digital file — Example',dfr:'Exemple : template Excel, preset, pack de fichiers.',den:'Example: Excel template, preset, file pack.'},
 {id:'phy-tee',cat:'physical',price:3499,fr:'T-shirt — Exemple',en:'T-shirt — Example',dfr:'Exemple de produit physique, expédition confirmée par courriel.',den:'Example physical product, shipping confirmed by email.'},
 {id:'phy-cap',cat:'physical',price:2999,fr:'Casquette — Exemple',en:'Cap — Example',dfr:'Exemple de produit physique, expédition confirmée par courriel.',den:'Example physical product, shipping confirmed by email.'},
 {id:'phy-accessoire',cat:'physical',price:1999,fr:'Accessoire — Exemple',en:'Accessory — Example',dfr:'Exemple de produit physique, expédition confirmée par courriel.',den:'Example physical product, shipping confirmed by email.'},
];
const byId=Object.fromEntries(PRODUCTS.map(p=>[p.id,p]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=c=>(c/100).toFixed(2).replace('.',',')+' $ CAD';
function sec(){return{'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'"}}
function json(res,code,obj){res.writeHead(code,{...sec(),'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
const hits=new Map();
function rate(req,key,max,ms){const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0];const k=key+ip,now=Date.now();const a=(hits.get(k)||[]).filter(t=>now-t<ms);a.push(now);hits.set(k,a);return a.length>max}
function body(req,res,cb){let d='';req.on('data',c=>{d+=c;if(d.length>65536)req.destroy()});req.on('end',()=>{try{cb(JSON.parse(d||'{}'))}catch{json(res,400,{ok:false,error:'JSON invalide'})}})}
const stripeOk=()=>/^(sk|rk)_(live|test)_[A-Za-z0-9]+$/.test(String(process.env.STRIPE_SECRET_KEY||'').trim());
const emailOk=()=>!!(process.env.EMAILJS_PUBLIC_KEY&&process.env.EMAILJS_SERVICE_ID&&process.env.EMAILJS_TEMPLATE_ID);
async function sendEmail(subject,text,replyTo){
 if(!emailOk())return false;
 const payload={service_id:process.env.EMAILJS_SERVICE_ID,template_id:process.env.EMAILJS_TEMPLATE_ID,user_id:process.env.EMAILJS_PUBLIC_KEY,
  template_params:{to_email:OWNER_EMAIL,from_name:'XGS DISTRIBUTION',reply_to:replyTo||OWNER_EMAIL,subject,message:text,order_details:text}};
 if(process.env.EMAILJS_PRIVATE_KEY)payload.accessToken=process.env.EMAILJS_PRIVATE_KEY;
 const r=await fetch(process.env.EMAILJS_API_URL||'https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
 if(!r.ok)throw new Error('EmailJS '+r.status);return true;
}
async function stripeCheckout(req,items,email,ref){
 const origin='https://'+(req.headers['x-forwarded-host']||req.headers.host||'localhost');
 const p=new URLSearchParams({mode:'payment',success_url:origin+'/?paiement=succes&ref='+ref,cancel_url:origin+'/?paiement=annule',customer_email:email,'metadata[reference]':ref,'metadata[site]':'XGS DISTRIBUTION','payment_intent_data[description]':'XGS DISTRIBUTION '+ref});
 items.forEach((it,i)=>{p.set(`line_items[${i}][quantity]`,String(it.qty));p.set(`line_items[${i}][price_data][currency]`,'cad');p.set(`line_items[${i}][price_data][unit_amount]`,String(it.p.price));p.set(`line_items[${i}][price_data][product_data][name]`,'XGS DISTRIBUTION — '+it.p.fr)});
 const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+String(process.env.STRIPE_SECRET_KEY).trim(),'Content-Type':'application/x-www-form-urlencoded','Stripe-Version':process.env.STRIPE_API_VERSION||'2025-09-30.clover'},body:p});
 const d=await r.json().catch(()=>({}));if(!r.ok||!d.url)throw new Error((d.error&&d.error.message)||'Stripe erreur');return d.url;
}
function parseItems(raw){if(!Array.isArray(raw)||!raw.length||raw.length>20)throw new Error('Panier vide');return raw.map(x=>{const p=byId[x.id];const qty=Math.min(10,Math.max(1,parseInt(x.qty)||1));if(!p)throw new Error('Produit inconnu');return{p,qty}})}
const server=http.createServer(async(req,res)=>{
 let url;try{url=new URL(req.url,'http://x')}catch{res.writeHead(400);return res.end()}
 const pn=url.pathname;
 if(req.method==='GET'&&pn==='/')adminDb.incVisit(req.headers['x-forwarded-for']||req.socket.remoteAddress,pn);
 if(pn==='/health')return json(res,200,{ok:true,site:'XGS DISTRIBUTION',storage:'email_only',orders_stored:false,email_configured:emailOk(),stripe_configured:stripeOk(),stripe_business_name:process.env.STRIPE_BUSINESS_NAME||'XGS DISTRIBUTION',admin_db:adminDb.mode,products:PRODUCTS.length,categories:['media','digital','physical']});
 if(pn==='/api/products')return json(res,200,{ok:true,currency:'CAD',taxesIncluded:true,products:PRODUCTS.map(p=>({...p,priceFormatted:money(p.price)}))});
 if(pn==='/admin'||pn==='/admin-stats')return serve(res,'/admin-stats.html');
 if(pn==='/api/admin/stats'&&req.method==='POST'){if(rate(req,'admin',20,900000))return json(res,429,{ok:false,error:'Trop de requêtes'});return body(req,res,async b=>{if(!process.env.ADMIN_PASSWORD)return json(res,503,{ok:false,error:'ADMIN_PASSWORD non configuré'});if(!adminDb.checkPassword(b.password))return json(res,401,{ok:false,error:'Mot de passe admin invalide'});json(res,200,await adminDb.stats())})}
 if(pn==='/api/subscribe'&&req.method==='POST'){return body(req,res,async b=>{try{const amt={starter:999,pro:1999,label:4999}[b.plan];if(!amt)return json(res,400,{ok:false,error:'Plan invalide'});if(!stripeOk())return json(res,503,{ok:false,error:'Stripe non configure'});const o='https://'+(req.headers.host||'localhost');const p=new URLSearchParams({mode:'subscription',success_url:o+'/?abonnement=succes',cancel_url:o+'/?abonnement=annule'});p.set('line_items[0][quantity]','1');p.set('line_items[0][price_data][currency]','cad');p.set('line_items[0][price_data][unit_amount]',String(amt));p.set('line_items[0][price_data][recurring][interval]','month');p.set('line_items[0][price_data][product_data][name]','XGS '+b.plan);const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+String(process.env.STRIPE_SECRET_KEY).trim(),'Content-Type':'application/x-www-form-urlencoded'},body:p});const d=await r.json().catch(()=>({}));if(!r.ok||!d.url)throw new Error('Stripe');return json(res,200,{ok:true,url:d.url});}catch(e){return json(res,502,{ok:false,error:e.message})}})}if(pn==='/api/order'&&req.method==='POST'){
  if(pn==='/api/order'&&req.method==='POST'){if(rate(req,'order',10,900000))return json(res,429,{ok:false,error:'Trop de requêtes'});
  return body(req,res,async b=>{try{
   const name=String(b.name||'').trim().slice(0,120),email=String(b.email||'').trim().slice(0,200);
   if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return json(res,400,{ok:false,error:'Nom et courriel valides requis'});
   const items=parseItems(b.items),total=items.reduce((s,i)=>s+i.p.price*i.qty,0);
   const ref='XGSDIST-'+crypto.randomBytes(3).toString('hex').toUpperCase();
   const lines=items.map(i=>`- ${i.p.fr} x${i.qty} = ${money(i.p.price*i.qty)}`).join('\n');
   const text=`XGS DISTRIBUTION — Nouvelle commande ${ref}\nClient: ${name} <${email}>\n${lines}\nTotal taxes incluses: ${money(total)}\nPaiement choisi: ${b.payment==='stripe'?'Stripe':'Interac'}\nNote: ${String(b.note||'').slice(0,500)}\nAdresse (physique): ${String(b.address||'').slice(0,300)}`;
   let emailed=false;try{emailed=await sendEmail('XGS DISTRIBUTION commande '+ref,text,email)}catch(e){console.error(e.message)}
   await adminDb.recordPayment({reference:ref,email,name,items:items.map(i=>i.p.fr+' x'+i.qty).join(', '),totalCents:total,currency:'CAD',status:'pending'});
   let checkoutUrl=null,stripeError=null;
   if(b.payment==='stripe'){if(stripeOk()){try{checkoutUrl=await stripeCheckout(req,items,email,ref)}catch(e){stripeError=e.message}}else stripeError='Stripe non configuré'}
   json(res,200,{ok:true,reference:ref,total:money(total),emailed,checkoutUrl,stripeError,interacEmail:OWNER_EMAIL});
  }catch(e){json(res,400,{ok:false,error:e.message})}});
 }
 if(pn==='/api/submit'&&req.method==='POST'){
  if(rate(req,'submit',10,900000))return json(res,429,{ok:false,error:'Trop de requêtes'});
  return body(req,res,async b=>{try{
   const name=String(b.name||'').trim().slice(0,120),email=String(b.email||'').trim().slice(0,200),cat=['media','digital','physical'].includes(b.category)?b.category:'';
   if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||!cat||!String(b.title||'').trim())return json(res,400,{ok:false,error:'Nom, courriel, catégorie et titre requis'});
   const ref='XGSSUB-'+crypto.randomBytes(3).toString('hex').toUpperCase();
   const text=`XGS DISTRIBUTION — Soumission vendeur/artiste ${ref}\nNom: ${name} <${email}>\nCatégorie: ${cat}\nTitre: ${String(b.title).slice(0,200)}\nLien fichier/produit: ${String(b.link||'').slice(0,500)}\nPrix voulu: ${String(b.price||'').slice(0,50)}\nDescription: ${String(b.description||'').slice(0,1000)}`;
   let emailed=false;try{emailed=await sendEmail('XGS DISTRIBUTION soumission '+ref,text,email)}catch(e){console.error(e.message)}
   json(res,200,{ok:true,reference:ref,emailed});
  }catch(e){json(res,400,{ok:false,error:e.message})}});
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{ok:false,error:'Méthode non permise'});
 serve(res,pn==='/'?'/index.html':pn);
});
function serve(res,pn){
 const file=path.normalize(path.join(PUB,pn));
 if(!file.startsWith(PUB)){res.writeHead(403,sec());return res.end('Forbidden')}
 fs.readFile(file,(e,d)=>{if(e){res.writeHead(404,sec());return res.end('Introuvable')}
  const ext=path.extname(file),ct={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'}[ext]||'application/octet-stream';
  res.writeHead(200,{...sec(),'Content-Type':ct,'Cache-Control':'no-cache'});res.end(d)});
}
module.exports=server;if(require.main===module)server.listen(PORT,()=>console.log('XGS DISTRIBUTION on '+PORT));
