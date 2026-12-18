/* Progressive enhancement: magazine search and timeline category filters. */
(function () {
  'use strict';
  document.querySelectorAll('[data-archive]').forEach(root => {
    const controls=root.querySelector('[data-filter-tools]');
    if(!controls)return;
    const entries=Array.from(root.querySelectorAll('[data-entry]'));
    const groups=Array.from(root.querySelectorAll('[data-group]'));
    const tabs=Array.from(controls.querySelectorAll('[data-topic]'));
    const input=controls.querySelector('[data-search]');
    const status=controls.querySelector('[data-results]');
    const empty=root.querySelector('[data-empty]');
    const clear=controls.querySelector('[data-clear]');
    const yearLinks=Array.from(root.querySelectorAll('[data-year-link]'));
    const noun=root.classList.contains('timeline-content')?'milestone':'story';
    let topic='all';
    const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const index=entries.map(el=>({el,topics:el.dataset.topics.split(/\s+/),text:normalize(el.textContent+' '+(el.dataset.keywords||''))}));
    function update(){
      const query=normalize(input?input.value.trim():'');
      const words=query.split(/\s+/).filter(Boolean);
      let count=0;
      index.forEach(item=>{
        const match=(topic==='all'||item.topics.includes(topic))&&words.every(word=>item.text.includes(word));
        item.el.hidden=!match;if(match)count++;
      });
      groups.forEach(group=>group.hidden=!group.querySelector('[data-entry]:not([hidden])'));
      yearLinks.forEach(link=>{const target=document.getElementById('year-'+link.dataset.yearLink);link.hidden=!!target&&target.hidden});
      tabs.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.topic===topic)));
      empty.hidden=count!==0;
      clear.hidden=topic==='all'&&!query;
      status.textContent=count+' '+(count===1?noun:noun==='story'?'stories':'milestones')+(count<entries.length?' of '+entries.length:'');
    }
    function reset(){topic='all';if(input)input.value='';update()}
    tabs.forEach(button=>button.addEventListener('click',()=>{topic=button.dataset.topic;update()}));
    if(input)input.addEventListener('input',update);
    root.querySelectorAll('[data-reset],[data-clear]').forEach(button=>button.addEventListener('click',()=>{reset();tabs[0].focus()}));
    update();controls.hidden=false;
  });
})();
