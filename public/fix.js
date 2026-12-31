(function(){
var q=function(s){return[].slice.call(document.querySelectorAll(s))};
q('.marquee').slice(1).forEach(function(e){e.remove()});
q('header').slice(1).forEach(function(e){e.remove()});
q('h1').slice(1).forEach(function(e){e.remove()});
var seen={};q('.card').forEach(function(c){var t=((c.querySelector('h3')||{}).textContent||'').trim().split(' ')[0];if(['Starter','Pro','Label'].indexOf(t)>-1){if(seen[t])c.remove();seen[t]=1}});
q('h2').forEach(function(h){if(h.textContent.indexOf('COMMANDER / ORDER')>-1)h.remove()});
var P=[['🎵','Musique / Music','Single / EP — distribution mondiale','9,99 $'],['🎬','Vidéo / Video','Clip / film — streaming + téléchargement','14,99 $'],['💾','Digital','Beat pack / ebook / preset','19,99 $'],['👕','Physique / Physical','Merch XGS — livraison mondiale','29,99 $'],['🇭🇹','Ayiti / Haïti','Artistes haïtiens — Kreyòl, FR, EN','—'],['💎','Abonnement / Subscription','Starter / Pro / Label dès 9,99 $/mois','9,99 $/mois']];
function fill(){var g=document.getElementById('grid');if(!g){g=document.createElement('div');g.id='grid';g.className='grid';var h=q('h2')[0];h.parentNode.insertBefore(g,h.nextSibling)}if(g.children.length)return;g.innerHTML=P.map(function(p){return '<div class="card"><div style="font-size:44px">'+p[0]+'</div><h3>'+p[1]+'</h3><p>'+p[2]+'</p><div class="price">'+p[3]+'</div><button onclick="document.getElementById(\'orderForm\').scrollIntoView()">Commander / Order</button></div>'}).join('')}
setTimeout(fill,800);setTimeout(fill,2500);
var LINKS={starter:'https://buy.stripe.com/dRmaEX1J4do64TPbOlgjC00',pro:'https://buy.stripe.com/00w8wPcnI97Q3PL5pXgjC01',label:'https://buy.stripe.com/00wdR973o5VEfyt2dLgjC02'};
window.subscribe=function(plan){if(LINKS[plan])location.href=LINKS[plan]};
q('form').forEach(function(f){f.onsubmit=function(ev){if(location.hostname.indexOf('github.io')<0)return true;ev.preventDefault();var d=new FormData(f),o={_subject:'XGS DISTRIBUTION — '+(f.id||'formulaire'),_template:'table'};d.forEach(function(v,k){o[k]=v});var btn=f.querySelector('button');if(btn)btn.textContent='Envoi… / Sending…';fetch('https://formsubmit.co/ajax/ligne15000@outlook.com',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(o)}).then(function(r){return r.json()}).then(function(){alert('✅ Merci! Message envoyé à XGS DISTRIBUTION. / Thank you! Message sent.');f.reset()}).catch(function(){location.href='mailto:ligne15000@outlook.com?subject='+encodeURIComponent(o._subject)+'&body='+encodeURIComponent(JSON.stringify(o,null,2))});return false}});
})();
