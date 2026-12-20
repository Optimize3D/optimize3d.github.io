(() => {
 const q=s=>document.querySelector(s);
 const all=s=>[...document.querySelectorAll(s)];
 const slider=q('.compare input');
 const update=()=>q('.compare').style.setProperty('--split',slider.value+'%');
 slider.addEventListener('input',update);
 window.addEventListener('pageshow',update);
 update();
 const lang=q('#lang'), base=lang.getAttribute('href');
 const sw=all('.sw'), toggles=all('.product-switch button');
 const industries=all('.tabs button'), shots=all('.shots figure');
 const gallery=q('.gallery-nav');
 const aliases={services:'applications',business:'applications','industry-use':'applications','services-title':'applications',solutions:'software','data-flow':'optree',platform:'software','optree-title':'optree'};
 const research={about:'lab-title','about-title':'lab-title','ai-research':'publications'};
 function address(id) {
   history.replaceState(null,'','#'+id);
   lang.href=base+'#'+id;
 }
 function switchTo(buttons,i){
   buttons.forEach((b,k)=>{
     const item=document.getElementById(b.getAttribute('aria-controls'));
     b.setAttribute('aria-pressed',String(i===k));
     item.hidden=k!==i;
     if(item.tagName==='DETAILS')item.open=k===i;
     if(item.hidden)item.querySelectorAll('video').forEach(v=>v.pause());
   });
 }
 function choose(i) {
   q('.gta').hidden=i>1;
   q('.simulation').hidden=i<=1;
   shots.forEach((el,k)=>{
     el.hidden=i!==k;
     if(el.hidden)el.querySelector('video')?.pause();
   });
   gallery.querySelector('output').textContent=(i+1)+' / '+shots.length;
 }
 function openHash(){
   const hash=location.hash.slice(1);
   if(Object.hasOwn(research,hash)){
     location.replace('research.html'+location.search+'#'+research[hash]);return;
   }
   lang.href=base+location.hash;
   const item=document.getElementById(Object.hasOwn(aliases,hash)?aliases[hash]:hash);
   if(!item)return;
   const product=sw.findIndex(el=>el.contains(item));
   if(product>=0)switchTo(toggles,product);
   const tab=industries.findIndex(btn=>document.getElementById(btn.getAttribute('aria-controls')).contains(item));
   if(tab>=0||['cases','cases-title','applications'].includes(item.id))switchTo(industries,Math.max(0,tab));
   if(item.tagName==='DETAILS')item.open=true;
   if(item.id!=='inquiry-form')(product>=0&&item.id!=='suite-more'?q('#software'):item).scrollIntoView();
 }
 function bind(btns){
  btns.forEach((btn,i)=>btn.addEventListener('click',()=>{
   const top=btn.getBoundingClientRect().top;
   switchTo(btns,i);
   address(btn.getAttribute('aria-controls'));
   if(top<70||btn.getBoundingClientRect().top<70)btn.closest('section').scrollIntoView({block:'start'});
  }));
  btns[0].parentElement.hidden=false;
  switchTo(btns,0);
 }
 bind(toggles);bind(industries);
 q('#software').classList.add('switching');
 gallery.hidden=false;
 gallery.querySelectorAll('button').forEach((btn,k)=>btn.addEventListener('click',()=>{
   choose((shots.findIndex(el=>!el.hidden)+shots.length+(k?1:-1))%shots.length);
 }));
 choose(0);
 all('.ship-cases details').forEach(item=>item.addEventListener('toggle',()=>{
   if(item.open&&item.matches(':focus-within'))address(item.id);
 }));
 openHash();
 window.addEventListener('hashchange',openHash);
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link&&link.hash===location.hash&&link.hash!=='#point'&&link.hash!=='#inquiry-form'){
    e.preventDefault();openHash();
  }
 });
})();
