/* Local interaction helpers. No framework, no autoplay except explicit slideshow. */
(function(){
  'use strict';
  document.documentElement.classList.add('dc-interactive');
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.dc-carousel').forEach(carousel=>{
    const track=carousel.querySelector('.dc-carousel-track'),controls=carousel.querySelector('.dc-carousel-controls');
    const slides=Array.from(track.children),count=controls.querySelector('.dc-carousel-count');
    controls.hidden=slides.length<2;
    let index=0,frame=0;
    function update(){
      frame=0;
      index=slides.reduce((best,el,i)=>Math.abs(el.offsetLeft-slides[0].offsetLeft-track.scrollLeft)<Math.abs(slides[best].offsetLeft-slides[0].offsetLeft-track.scrollLeft)?i:best,0);
      count.textContent=(index+1)+' / '+slides.length;
      controls.querySelector('[data-prev]').disabled=index===0;
      controls.querySelector('[data-next]').disabled=index===slides.length-1;
    }
    function move(step){const dest=Math.max(0,Math.min(slides.length-1,index+step));track.scrollTo({left:slides[dest].offsetLeft-slides[0].offsetLeft,behavior:reduced()?'auto':'smooth'});}
    controls.querySelector('[data-prev]').addEventListener('click',()=>move(-1));
    controls.querySelector('[data-next]').addEventListener('click',()=>move(1));
    track.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});
    track.addEventListener('keydown',e=>{if(e.target!==track)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}});
    window.addEventListener('resize',update,{passive:true});update();
  });
  document.querySelectorAll('[data-player]').forEach(player=>{
    const buttons=Array.from(player.querySelectorAll('[data-video]')),iframe=player.querySelector('iframe'),coming=player.querySelector('.dc-coming'),title=player.querySelector('[data-screen-title]'),episode=player.querySelector('[data-screen-episode]'),description=player.querySelector('[data-screen-desc]'),link=player.querySelector('[data-screen-link]');
    buttons.forEach(button=>button.addEventListener('click',()=>{
      if(button.getAttribute('aria-pressed')==='true')return;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      const video=button.dataset.video;
      iframe.hidden=!video;
      if(coming)coming.hidden=Boolean(video);
      iframe.src=video?'https://www.youtube.com/embed/'+video:'about:blank';
      iframe.title=button.dataset.title;
      title.textContent=button.dataset.title;episode.textContent=button.dataset.episode;description.textContent=button.dataset.description;
      link.hidden=!video;
      if(video)link.href=video.startsWith('videoseries?list=')?'https://www.youtube.com/playlist?list='+video.split('list=')[1]:'https://www.youtube.com/watch?v='+video;
    }));
  });
  const filters=document.querySelector('[data-filter-controls]'),filterGrid=document.querySelector('[data-filter-grid]');
  if(filters&&filterGrid){
    filters.hidden=false;
    const buttons=Array.from(filters.querySelectorAll('[data-filter]')),items=Array.from(filterGrid.querySelectorAll('[data-category]'));
    buttons.forEach(b=>b.addEventListener('click',()=>{
      buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      items.forEach(item=>item.hidden=b.dataset.filter!=='all'&&b.dataset.filter!==item.dataset.category);
    }));
  }
  const topics=Array.from(document.querySelectorAll('[data-inquiry]')),message=document.querySelector('#dc-inquiry-message'),status=document.querySelector('[data-copy-status]');
  if(message&&topics.length){
    topics.forEach(b=>b.addEventListener('click',()=>{
      topics.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      message.value="Hello Sarah, I'd like to get in touch about "+b.dataset.inquiry.toLowerCase()+". ";
      if(status)status.textContent='';
    }));
    const copy=document.querySelector('[data-copy-message]');
    if(copy)copy.addEventListener('click',async()=>{
      try{await navigator.clipboard.writeText(message.value);status.textContent='Message copied. Open LinkedIn to paste it.'}
      catch(e){message.focus();message.select();status.textContent='Select and copy the message using your keyboard.'}
    });
  }
  document.querySelectorAll('[data-study-map]').forEach(map=>{
    const viewport=map.querySelector('.dc-map-viewport'),controls=map.querySelector('.dc-map-controls'),out=map.querySelector('[data-map-out]'),plus=map.querySelector('[data-map-in]'),reset=map.querySelector('[data-map-reset]'),status=map.querySelector('[data-map-status]');
    let scale=1,x=0,y=0,drag=null;
    function render(){
      const bx=viewport.clientWidth*(scale-1)/2,by=viewport.clientHeight*(scale-1)/2;
      x=Math.min(bx,Math.max(-bx,x));y=Math.min(by,Math.max(-by,y));
      viewport.style.setProperty('--map-scale',String(scale));viewport.style.setProperty('--map-x',x+'px');viewport.style.setProperty('--map-y',y+'px');
      viewport.classList.toggle('map-zoomed',scale>1);status.textContent=Math.round(scale*100)+'%';out.disabled=scale===1;plus.disabled=scale===3;
    }
    function zoom(delta){scale=Math.min(3,Math.max(1,scale+delta));render()}
    out.addEventListener('click',()=>zoom(-.5));plus.addEventListener('click',()=>zoom(.5));
    reset.addEventListener('click',()=>{scale=1;x=0;y=0;render()});
    viewport.addEventListener('pointerdown',e=>{if(scale===1)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:x,oy:y};viewport.setPointerCapture(e.pointerId);viewport.classList.add('map-dragging')});
    viewport.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;x=drag.ox+e.clientX-drag.x;y=drag.oy+e.clientY-drag.y;render()});
    function end(e){if(drag&&drag.id===e.pointerId){drag=null;viewport.classList.remove('map-dragging')}}
    viewport.addEventListener('pointerup',end);viewport.addEventListener('pointercancel',end);viewport.addEventListener('lostpointercapture',end);
    viewport.addEventListener('keydown',e=>{
      if(e.key==='+'||e.key==='='){e.preventDefault();zoom(.5);return}
      if(e.key==='-'){e.preventDefault();zoom(-.5);return}
      if(scale===1)return;
      const shifts={ArrowLeft:[24,0],ArrowRight:[-24,0],ArrowUp:[0,24],ArrowDown:[0,-24]},shift=shifts[e.key];
      if(shift){e.preventDefault();x+=shift[0];y+=shift[1];render()}
    });
    window.addEventListener('resize',render,{passive:true});controls.hidden=false;render();
  });
  const dialog=document.querySelector('#lightbox');
  if(!dialog)return;
  const photo=dialog.querySelector('img');
  const allGallery=Array.from(document.querySelectorAll('.gallery-page .photo-grid .zoom'));
  const groups=Array.from(document.querySelectorAll('.dc-carousel-track')).map(g=>Array.from(g.querySelectorAll('.zoom')));
  if(allGallery.length)groups.push(allGallery);
  if(!groups.some(g=>g.length>1))return;
  const toolbar=document.createElement('div');toolbar.className='dc-light-toolbar';toolbar.hidden=true;
  toolbar.innerHTML='<button type="button" data-light-prev aria-label="Previous photograph">←</button><span class="dc-light-count" aria-live="polite"></span><button type="button" data-light-next aria-label="Next photograph">→</button><button type="button" data-light-play>Play slideshow</button>';
  dialog.append(toolbar);dialog.classList.add('dc-lightbox');
  let current=[],position=0,timer=0,origin=null;
  const indicator=toolbar.querySelector('.dc-light-count'),play=toolbar.querySelector('[data-light-play]');
  function stop(){if(timer)clearInterval(timer);timer=0;play.textContent='Play slideshow';}
  function show(index){
    if(!current.length)return;
    position=(index+current.length)%current.length;
    const item=current[position].querySelector('img');
    photo.src=item.currentSrc||item.src;photo.alt=item.alt;
    indicator.textContent=(position+1)+' / '+current.length;
    toolbar.hidden=current.length<2;
  }
  function open(items,index,trigger){
    stop();current=items;origin=trigger;show(index);
    if(!dialog.open)dialog.showModal();
  }
  groups.forEach(group=>group.forEach((btn,index)=>btn.addEventListener('click',()=>open(group,index,btn))));
  document.querySelectorAll('[data-play-gallery]').forEach(button=>{
    button.hidden=allGallery.length<2;
    button.addEventListener('click',()=>open(allGallery,0,button));
  });
  toolbar.querySelector('[data-light-prev]').addEventListener('click',()=>{stop();show(position-1)});
  toolbar.querySelector('[data-light-next]').addEventListener('click',()=>{stop();show(position+1)});
  play.addEventListener('click',()=>{if(timer){stop();return}play.textContent='Pause slideshow';timer=setInterval(()=>show(position+1),4200)});
  dialog.addEventListener('keydown',event=>{
    if(toolbar.hidden)return;
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();stop();show(position+(event.key==='ArrowRight'?1:-1))}
  });
  // A non-gallery lightbox image, such as the regional map, has no slide controls.
  document.querySelectorAll('button.zoom').forEach(button=>{
    if(!groups.some(group=>group.includes(button)))button.addEventListener('click',()=>{stop();current=[];toolbar.hidden=true;origin=button;});
  });
  dialog.addEventListener('close',()=>{stop();toolbar.hidden=true;current=[];if(origin&&origin.isConnected)origin.focus({preventScroll:true});origin=null;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
