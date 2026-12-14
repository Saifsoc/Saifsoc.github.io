'use strict';
(() => {
 const $=(s,el=document)=>el.querySelector(s), all=(s,el=document)=>Array.from(el.querySelectorAll(s));
 const press=(el,state)=>el.setAttribute('aria-pressed',String(state));
 const root=document.documentElement, theme=$('#theme'), menu=$('#menu'), nav=$('nav');
 const embeddedMaps=null;
 function applyTheme(value){
  const light=value==='light';
  root.dataset.theme=light?'light':'dark';
  press(theme,light);
  theme.title=light?'Switch to dark theme':'Switch to light theme';
  theme.setAttribute('aria-label',theme.title);
 }
 try{applyTheme(localStorage.getItem('saif-v2-theme'))}catch{applyTheme('dark')}
 theme.onclick=()=>{
  applyTheme(root.dataset.theme==='dark'?'light':'dark');
  try{localStorage.setItem('saif-v2-theme',root.dataset.theme)}catch{}
 };
 function toggleNav(value){
  nav.classList.toggle('open',value);
  menu.setAttribute('aria-expanded',String(value));
  menu.setAttribute('aria-label',value?'Close navigation':'Open navigation');
 }
 menu.onclick=()=>toggleNav(!nav.classList.contains('open'));
 document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleNav(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggleNav(false);menu.focus()}});
 document.addEventListener('focusin',e=>{if(!e.target.closest('header'))toggleNav(false)});
 const locations=all('nav a').map(a=>[a,$(a.hash)]);
 function updateNav(){
  const margin=window.innerHeight*.33;
  $('#reading').value=Math.min(100,100*window.scrollY/Math.max(1,root.scrollHeight-window.innerHeight));
  locations.forEach(([a,s])=>{const r=s.getBoundingClientRect();if(r.top<=margin&&r.bottom>margin)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
 }
 window.addEventListener('scroll',updateNav,{passive:true});updateNav();
 try{
  const local=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Karachi',hour:'numeric',minute:'2-digit',hour12:true});
  const tick=()=>{$('#clock').textContent=local.format(new Date())+' PKT'};
  tick();setInterval(tick,15000);
 }catch{}
 const cards=all('.project'),filters=all('.filters button'), show=$('#show');
 let expanded=false,category='All';
 function display(){
  let total=0;
  for(const [i,c] of cards.entries()){
   c.hidden=category==='All'?(!expanded&&i>=6):c.dataset.category!==category;
   if(!c.hidden){total++;pop(c)}
  }
  filters.forEach(b=>press(b,b.textContent===category));
  show.hidden=category!=='All';
  show.firstChild.nodeValue=expanded?'Show fewer projects ':'View all '+cards.length+' projects ';
  $('use',show).setAttribute('href',expanded?'#i-up':'#i-plus');
  $('#count').textContent=total+' case studies visible';
 }
 filters.forEach(b=>b.onclick=()=>{category=b.textContent;expanded=false;display()});
 show.onclick=()=>{
  expanded=!expanded;display();
  if(expanded){$('a',cards[6]).focus({preventScroll:true});cards[6].scrollIntoView({block:'nearest'})}
  else{$('#work').scrollIntoView();filters[0].focus({preventScroll:true})}
 };
 const reader=$('#reader'),story=$('#story'),viewer=$('#viewer'), publicURL='https://saifsoc.github.io/';
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const motion=$('#motion'), play=$('#auto'),tour=$('.tour'),hero=$('.intro');
 const scenarios=all('.scenario'),choices=all('[data-route]'),phases=all('.phase');
 const roles=['Security Engineer','Wazuh Ambassador','Detection Engineering','SOC Automation'],role=$('#role');
 const notes=['Pull endpoint, network and cloud events into Wazuh.','Match decoded activity against custom detection rules.','Check indicators and pass the evidence to the analyst.','Open an IRIS case or verify a firewall change before notifying the SOC.'];
 let paused=reduced.matches, manual=false, route=0, index=0, stage=0, roleIndex=0;
 let runs=0,escalations=0,skips=0,tourTimer,heroTimer,roleTimer,completed=false;
 const visible=el=>{const r=el.getBoundingClientRect();return r.top<window.innerHeight-35&&r.bottom>35};
 const canMove=()=>!document.hidden&&!reader.open&&!viewer.open&&!paused;
 const pop=el=>{if(paused)return;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')};
 function labelButton(b,str,state){
  b.setAttribute('aria-label',str);b.title=str;press(b,state);
 }
 function selectStage(v){
  stage=v%phases.length;phases.forEach((p,i)=>press(p,i===stage));
  $('#flow-note').textContent=notes[stage];pop($('#flow-note'));
 }
 phases.forEach((b,i)=>b.onclick=()=>{selectStage(i);sync()});
 const two=n=>String(n).padStart(2,'0');
 function step(pos){
  const panel=scenarios[route],steps=all('.step',panel);
  index=(pos+steps.length)%steps.length;
  steps.forEach((b,i)=>{press(b,index===i);b.classList.toggle('done',i<index)});
  all('.brief',panel).forEach((b,i)=>b.hidden=index!==i);
  all('.terminal li',panel).forEach((b,i)=>{b.hidden=i>index;b.classList.toggle('new',i===index)});
  const result=$('[data-result]',panel);
  result.textContent=index===4?result.dataset.result:'Processing';
  $('#play-step').textContent=two(index+1)+' of '+two(steps.length);
  if(index===4&&!completed){
   completed=true;runs++;
   if([0,3,4].includes(route))escalations++;
   if(route===5)skips++;
   for(const [id,value] of [['runs',runs],['cases',escalations],['skips',skips]])$('#'+id).textContent=value;
  }
 }
 function start(i){
  route=i%choices.length;completed=false;
  scenarios.forEach((s,k)=>{s.hidden=k!==route;press(choices[k],k===route)});
  $('#trace').href='#project/'+choices[route].dataset.target;step(0);
 }
 function runTour(){
  if(!canMove()||manual||!visible(tour))return;
  if(index===4)start(route+1);else step(index+1);
  tourTimer=setTimeout(runTour,index===4?5800:3700);
 }
 function runHero(){
  if(!canMove()||!visible(hero))return;
  selectStage(stage+1);heroTimer=setTimeout(runHero,2850);
 }
 function rotateRole(){
  if(!canMove()||!visible(hero))return;
  roleIndex=(roleIndex+1)%roles.length;role.textContent=roles[roleIndex];pop(role);
  roleTimer=setTimeout(rotateRole,3900);
 }
 function sync(){
  clearTimeout(tourTimer);clearTimeout(heroTimer);clearTimeout(roleTimer);
  root.classList.toggle('stopped',paused);
  labelButton(motion,paused?'Play animations':'Pause all animations',paused);
  labelButton(play,paused||manual?'Play replay':'Pause replay',paused||manual);
  tour.classList.toggle('still',paused||manual);
  $('#play-status').textContent=paused||manual?'Paused':'Playing';
  if(!canMove())return;
  if(visible(tour)&&!manual)tourTimer=setTimeout(runTour,index===4?5800:3700);
  if(visible(hero)){heroTimer=setTimeout(runHero,2850);roleTimer=setTimeout(rotateRole,3900)}
 }
 function setMotion(value){
  paused=value;sync();
  try{localStorage.setItem('saif-paused',String(paused))}catch{}
 }
 try{if(localStorage.getItem('saif-paused')==='true')paused=true}catch{}
 motion.onclick=()=>{if(paused)manual=false;setMotion(!paused)};
 play.onclick=()=>{if(paused){manual=false;setMotion(false)}else{manual=!manual;sync()}};
 choices.forEach((b,j)=>b.onclick=()=>{start(j);sync()});
 all('.step').forEach(b=>b.onclick=()=>{manual=true;step(Number(b.dataset.step));sync()});
 $('#restart').onclick=()=>{start(route);manual=false;sync()};
 $('#next').onclick=()=>{manual=true;step(index+1);sync()};
 $('#prev').onclick=()=>{manual=true;step(index-1);sync()};
 if(reduced.addEventListener)reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
 document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(sync,{rootMargin:'-35px 0px'});
  observer.observe(tour);observer.observe(hero);
  const reveal=new IntersectionObserver(entries=>{
   for(const it of entries)if(it.isIntersecting){
    it.target.classList.add('entered');reveal.unobserve(it.target);
   }
  },{threshold:.04});
  for(const s of ['.project','.job','.post','.disciplines > div','.titlebar','.tour','aside','.contact']){
   all(s).forEach(a=>reveal.observe(a))
  }
 }else{window.addEventListener('scroll',sync,{passive:true})}
 start(0);sync();
 const countEls=all('[data-count]');
 function countFrame(t0,stamp){
  const p=paused?1:Math.min(1,Math.max(0,(stamp-t0)/1150));
  countEls.forEach(b=>b.textContent=Math.round(Number(b.dataset.count)*(1-Math.pow(1-p,3))));
  if(p<1)requestAnimationFrame(t=>countFrame(t0,t))
 }
 if(!paused)requestAnimationFrame(t=>countFrame(t,t));
 const feeds=all('[data-feed]');
 feeds.forEach(b=>b.onclick=()=>{
  feeds.forEach(f=>{press(f,f===b);document.getElementById(f.dataset.feed).hidden=f!==b});
 });
 const magnify=$('#magnify'),pan=$('#pan'),zoom=$('#zoom');
 function scaleImage(native){
  pan.classList.toggle('native',native);
  magnify.textContent=native?'Fit diagram':'Actual size';
  pan.scrollTop=0;pan.scrollLeft=0;
 }
 zoom.onclick=magnify.onclick=()=>scaleImage(!pan.classList.contains('native'));
 $('#done').onclick=()=>viewer.close();
 function diagram(fig,style){
  const key=fig.dataset.num+'-'+style,src=embeddedMaps?.[key] || 'assets/maps/'+key+'.webp';
  const img=$('.diagram',fig);
  img.src=src;pop(img);
  const enlarge=()=>{
   zoom.src=img.src;zoom.alt=img.alt+' / '+style;
   scaleImage(false);viewer.showModal();
  };
  $('.open-map',fig).onclick=enlarge;$('.map-link',fig).onclick=enlarge;
  all('[data-format]',fig).forEach(b=>{press(b,b.dataset.format===style);b.onclick=()=>diagram(fig,b.dataset.format)});
 }
 let opener=null,previous=null,displayed='',toastTimer;
 function notice(text){
  const el=reader.open?$('.toast',reader):$('body > .toast');
  clearTimeout(toastTimer);all('.toast').forEach(t=>t.textContent='');
  el.textContent=text;toastTimer=setTimeout(()=>el.textContent='',2600);
 }
 async function copy(kind){
  const url=kind==='url', text=url?publicURL+location.hash:$('a[href^="mailto:"]').textContent;
  try{await navigator.clipboard.writeText(text);notice(url?'Case study link copied':'Email address copied')}
  catch{window.prompt(url?'Copy this case study link':'Copy my email address',text)}
 }
 document.addEventListener('click',e=>{
  const c=e.target.closest('[data-copy]');if(c)copy(c.dataset.copy);
  const t=e.target.closest('[data-total]');
  if(t){
   all('[data-total]',story).forEach(b=>press(b,b===t));
   $('.test-result',story).textContent=t.dataset.total==='15'?'Count verified. The 4 new and 11 repeat findings match the reported total.':'Review required. The two groups add up to 15, one more than the reported total.';
  }
 });
 function render(){
  const oldLinks={'#top':'#home','#architecture':'#stack','#credentials':'#experience','#profiles':'#contact'};
  if(Object.hasOwn(oldLinks,location.hash))location.replace(oldLinks[location.hash]);
  const hit=location.hash.length<80&&location.hash.match(/^#project\/([a-z0-9-]+)$/),tpl=hit&&document.getElementById('detail-'+hit[1]);
  if(!tpl){
   if(reader.open){
    if(viewer.open)viewer.close();reader.close();sync();displayed='';story.replaceChildren();
    if(opener&&opener.isConnected)opener.focus({preventScroll:true});
    opener=null;previous=null;
   }
   return;
  }
  if(displayed===hit[1]&&reader.open)return;
  if(viewer.open)viewer.close();
  displayed=hit[1];story.replaceChildren(tpl.content.cloneNode(true));
  const fig=$('.maps',story);if(fig)diagram(fig,'3D');
  if(!reader.open)reader.showModal();sync();
  reader.scrollTop=0;$('#close').focus({preventScroll:true});
 }
 function closeStory(){
  if(previous!==null){history.back()}
  else {location.replace('#work');render()}
 }
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#project/"]');
  if(!a||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey||e.defaultPrevented)return;
  if(!reader.open){opener=a;previous=location.hash;return}
  e.preventDefault();location.replace(a.hash);render();
 });
 window.addEventListener('hashchange',render);
 $('#close').onclick=closeStory;
 reader.addEventListener('cancel',e=>{e.preventDefault();closeStory()});
 reader.addEventListener('click',e=>{
  if(e.target!==reader)return;
  const r=reader.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeStory();
 });
 render();
})();
