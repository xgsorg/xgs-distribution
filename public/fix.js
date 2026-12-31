(function(){
var q=function(s){return[].slice.call(document.querySelectorAll(s))};
q('.marquee').slice(1).forEach(function(e){e.remove()});
q('header').slice(1).forEach(function(e){e.remove()});
q('h1').slice(1).forEach(function(e){e.remove()});
var seen={};q('.card').forEach(function(c){var t=(c.querySelector('h3')||{}).textContent||'';t=t.trim().split(' ')[0];if(['Starter','Pro','Label'].indexOf(t)>-1){if(seen[t])c.remove();seen[t]=1}});
q('h2').forEach(function(h){if(/COMMANDER \/ ORDER/.test(h.textContent))h.remove()});
var P=[['🎵','Musique / Music','Single / EP — distribution mondiale','9,99 $'],['🎬','Vidéo / Video','Clip / film — streaming + téléchargement','14,99 $'],['💾','Digital','Beat pack / ebook / preset','19,99 $'],['👕','Physique / Physical','Merch XGS — livraison mondiale','29,99 $'],['🇭🇹','Ayiti / Haïti','Artistes haïtiens — Kreyòl, FR, EN','—'],['💎','Abonnement / Subscription','Starter / Pro / Label dès 9,99 $/mois','9,99 $/mois']];
function fill(){var g=document.getElementById('grid');if(!g){g=document.createElement('div');g.id='grid';g.className='grid';var h=q('h2')[0];h.parentNode.insertBefore(g,h.nextSibling)}if(g.children.length)return;g.innerHTML=P.map(function(p){return '<div class="card"><div style="font-size:44px">'+p[0]+'</div><h3>'+p[1]+'</h3><p>'+p[2]+'</p><div class="price">'+p[3]+'</div><button onclick="document.getElementById(\'orderForm\').scrollIntoView()">Commander / Order</button></div>'}).join('')}
setTimeout(fill,800);setTimeout(fill,2500);
window.subscribe=function(plan){fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan:plan})}).then(function(r){return r.json()}).then(function(d){if(d.url)location.href=d.url;else throw 0}).catch(function(){location.href='mailto:ligne15000@outlook.com?subject='+encodeURIComponent('Abonnement XGS '+plan)+'&body='+encodeURIComponent('Bonjour King, je veux l abonnement '+plan+' XGS DISTRIBUTION. Paiement Stripe/Interac a confirmer.')})};
q('form').forEach(function(f){f.onsubmit=function(ev){if(location.hostname.indexOf('github.io')<0)return true;ev.preventDefault();var d=new FormData(f),lines=[];d.forEach(function(v,k){lines.push(k+': '+v)});location.href='mailto:ligne15000@outlook.com?subject='+encodeURIComponent('XGS DISTRIBUTION — '+(f.id||'formulaire'))+'&body='+encodeURIComponent(lines.join('\n'))};});
})();
