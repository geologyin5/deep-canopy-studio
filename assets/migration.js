const d=document.querySelector('#lightbox');if(d){const i=d.querySelector('img');document.querySelectorAll('button.zoom').forEach(b=>b.addEventListener('click',()=>{const p=b.querySelector('img');if(p){i.src=p.src;i.alt=p.alt;d.showModal()}}));d.querySelector('button').addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d)d.close()})}

// Native scroll-snap carousels: no library, no autoplay, original links retained.
document.querySelectorAll('.related').forEach((section,index)=>{
  const track=section.querySelector('.cover-grid');
  const title=section.querySelector(':scope > .kicker');
  if(!track||!title||!track.children.length)return;
  track.id=track.id||'related-track-'+(index+1);
  title.id=title.id||'related-title-'+(index+1);
  section.setAttribute('aria-labelledby',title.id);
  track.tabIndex=0;
  track.setAttribute('role','group');
  track.setAttribute('aria-label','Related pages, scroll horizontally');
  const heading=document.createElement('div');
  heading.className='carousel-heading';
  title.before(heading);heading.append(title);
  const controls=document.createElement('div');
  controls.className='carousel-controls';
  const makeArrow=(direction,label)=>{
    const button=document.createElement('button');
    button.type='button';button.className='carousel-arrow';
    button.setAttribute('aria-label',label);
    button.setAttribute('aria-controls',track.id);
    button.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(direction<0?'m14 6-6 6 6 6':'m10 6 6 6-6 6')+'"/></svg>';
    button.addEventListener('click',()=>move(direction));
    return button;
  };
  const prev=makeArrow(-1,'Previous related pages');
  const next=makeArrow(1,'Next related pages');
  controls.append(prev,next);heading.append(controls);
  const update=()=>{
    const max=Math.max(0,track.scrollWidth-track.clientWidth);
    controls.hidden=max<=2;
    prev.disabled=track.scrollLeft<=2;
    next.disabled=track.scrollLeft>=max-2;
    track.classList.toggle('carousel-ready',max>2);
  };
  function move(direction){
    const first=track.children[0],second=track.children[1];
    const step=second?second.offsetLeft-first.offsetLeft:first.getBoundingClientRect().width;
    const visible=Math.max(1,Math.floor((track.clientWidth+2)/Math.max(step,1)));
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({left:direction*step*visible,behavior:reduced?'auto':'smooth'});
  }
  track.addEventListener('scroll',update,{passive:true});
  track.addEventListener('keydown',event=>{
    if(event.target!==track)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();move(event.key==='ArrowLeft'?-1:1);
    }
  });
  if('ResizeObserver' in window)new ResizeObserver(update).observe(track);
  else window.addEventListener('resize',update,{passive:true});
  update();
});


// Season switcher: original images, user-controlled, and no autoplay.
document.querySelectorAll('.field-season-view').forEach(view=>{
  const controls=view.querySelector('.field-season-controls');
  const buttons=Array.from(view.querySelectorAll('[data-season]'));
  const panels=Array.from(view.querySelectorAll('[data-season-panel]'));
  if(!controls||buttons.length<2||buttons.length!==panels.length)return;
  function showSeason(season){
    const next=panels.find(panel=>panel.dataset.seasonPanel===season);
    if(!next||!next.hidden)return;
    buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.season===season)));
    panels.forEach(panel=>{
      const selected=panel===next;
      panel.hidden=!selected;
      panel.classList.remove('season-enter');
      if(selected)panel.classList.add('season-enter');
    });
  }
  buttons.forEach(button=>button.addEventListener('click',()=>showSeason(button.dataset.season)));
  controls.hidden=false;
});

// A reading progress indicator and small, one-time entrance animations on every page.
(function(){
  const main=document.querySelector('main');
  if(!main)return;
  const bar=document.createElement('div');
  bar.className='dc-scroll-progress';
  bar.setAttribute('aria-hidden','true');
  document.body.prepend(bar);
  let frame=0;
  function update(){
    frame=0;
    const root=document.documentElement;
    const max=root.scrollHeight-window.innerHeight;
    bar.style.setProperty('--dc-read',max>0?String(Math.max(0,Math.min(1,window.scrollY/max))):'1');
    bar.hidden=max<=0;
  }
  function requestUpdate(){
    if(!frame)frame=requestAnimationFrame(update);
  }
  window.addEventListener('scroll',requestUpdate,{passive:true});
  window.addEventListener('resize',requestUpdate,{passive:true});
  window.addEventListener('load',requestUpdate,{once:true});
  if('ResizeObserver' in window)new ResizeObserver(requestUpdate).observe(main);
  update();
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  const selectors='.studio-wrap > section, main:not(.home-page) .modules > *, main:not(.home-page) .featured, main:not(.home-page) > .related';
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      entry.target.classList.add('dc-revealed');
      observer.unobserve(entry.target);
    });
  },{threshold:0,rootMargin:'0px 0px -12px 0px'});
  document.querySelectorAll(selectors).forEach(el=>{
    // Content already on screen stays immediately readable.
    if(el.getBoundingClientRect().top>=window.innerHeight)observer.observe(el);
  });
})();
