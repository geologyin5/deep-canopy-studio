/* Static-site search, built from the current same-origin HTML on demand.
   No search provider, tracking, image downloads, API keys, or build workflow. */
(function () {
  'use strict';
  const searchLink=document.querySelector('.site-search-link');
  const page=document.querySelector('[data-site-search]');
  document.addEventListener('keydown',function(e){
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.key.toLowerCase()!=='k'||e.defaultPrevented)return;
    if(e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]') && !page)return;
    if(!searchLink)return;
    e.preventDefault();
    if(page){document.getElementById('studio-query').focus();document.getElementById('studio-query').select();}
    else location.assign(searchLink.href);
  });
  if(!page)return;
  const base=new URL('../',location.href);
  const catalog={
    '':['Home','About'],
    'research/':['Research','Research'],
    'expeditions/':['Expeditions','Expeditions'],
    'films/':['Films','Films'],
    'photography/':['Photography','Photography'],
    'wildlife-photography/':['Wildlife photography','Photography'],
    'landscapes-waterways/':['Landscapes & Waterways','Photography'],
    'beneath-the-canopy/':['Beneath the Canopy','Photography'],
    'life-along-the-river/':['Life Along the River','Photography'],
    'field-notes/':['The DeepCanopy Journal','Field Notes'],
    'returning-to-the-amazon/':['Returning to the Amazon: Rediscovering a Sense of Purpose','Field Notes'],
    'when-the-forest-becomes-a-river/':['When the Forest Becomes a River','Field Notes'],
    'books/':['Books','Books'],
    'timeline/':['Research & Expedition Timeline','Timeline'],
    'awards-recognition/':['About Sarah Delgado','About'],
    'contact/':['Contact & collaboration','About']
  };
  const form=page.querySelector('form'),input=page.querySelector('#studio-query'),clear=page.querySelector('.search-clear');
  const filters=page.querySelector('.search-filters'),buttons=Array.from(filters.querySelectorAll('[data-category]'));
  const status=page.querySelector('#search-status'),heading=page.querySelector('#search-results-heading');
  const results=page.querySelector('#site-search-results'),browse=page.querySelector('#search-browse'),empty=page.querySelector('#search-empty'),more=page.querySelector('#search-more');
  const entries=[],entryKeys=new Set();
  const ready=new Set();
  let category='All',loading=true,failed=0,limit=15,timer=0,truncated=false;
  const params=new URLSearchParams(location.search);
  input.value=(params.get('q')||'').slice(0,150);
  if(buttons.some(b=>b.dataset.category===params.get('category')))category=params.get('category');
  filters.hidden=false;

  const squash=s=>String(s||'').replace(/\s+/g,' ').trim();
  const norm=s=>squash(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const tokenize=s=>[...new Set(norm(s).match(/[\p{L}\p{N}]+/gu)||[])];
  const stopWords=new Set(['a','an','the','and','of','to','in','on','for','with','by','at','from']);
  const searchWords=s=>{const all=tokenize(s), meaningful=all.filter(w=>!stopWords.has(w));return meaningful.length?meaningful:all};
  const hasWord=(tokens,word)=>tokens.some(token=>token.startsWith(word));
  function read(el){
    if(!el)return '';
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const chunks=[];let node;
    while((node=walker.nextNode()))if(node.nodeValue.trim())chunks.push(node.nodeValue);
    return squash(chunks.join(' '));
  }
  function details(el){
    if(!el)return '';
    const alts=[...new Set(Array.from(el.querySelectorAll('img[alt]'),im=>im.getAttribute('alt')).filter(a=>a&& !/^Photograph by Sarah Delgado$|^DeepCanopy Studio$/i.test(a)))];
    const videoData=Array.from(el.querySelectorAll('[data-title][data-description]'),x=>x.dataset.title+' '+x.dataset.description);
    return squash([read(el),...alts,...videoData].join(' '));
  }
  function firstParagraph(el){
    return read(el.querySelector('p:not(.kicker):not(.page-kicker):not(.dc-caption)'));
  }
  function add(title,group,url,parent,body,description,kind){
    title=squash(title);body=squash(body);
    if(!title||!url||entryKeys.has(url+'|'+norm(title)))return;
    entryKeys.add(url+'|'+norm(title));
    entries.push({title,group,url,parent,body,description:squash(description),kind,titleText:norm(title),bodyText:norm(body),parentText:norm(parent+' '+group),titleTokens:tokenize(title),bodyTokens:tokenize(body),parentTokens:tokenize(parent+' '+group),descriptionTokens:tokenize(description),tokens:tokenize(title+' '+parent+' '+group+' '+body)});
  }
  function pageKey(href,from){
    try{
      const u=new URL(href,from);
      if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return null;
      let path=u.pathname.slice(base.pathname.length);
      if(path==='index.html')path='';
      else if(path.endsWith('/index.html'))path=path.slice(0,-10);
      if(path && !path.endsWith('/')){
        if(!/\.html?$/i.test(path))return null;
      }
      if(/^(?:assets|search|\.github)\//.test(path)||path.includes('..')||path==='search/')return null;
      return path;
    }catch(_){return null}
  }
  function classify(main,key){
    if(catalog[key])return catalog[key];
    const title=read(main.querySelector('h1'))||key.split('/').filter(Boolean).pop().replace(/[-_]/g,' ');
    const group=main.classList.contains('journal-page')?'Field Notes':main.classList.contains('gallery-page')?'Photography':main.classList.contains('timeline-page')?'Timeline':main.classList.contains('research-page')?'Research':'Other';
    return [title,group];
  }
  function indexPage(html,url,key){
    // A template is inert: fetched HTML is never inserted into the live page.
    const template=document.createElement('template');
    template.innerHTML=html;
    const doc=template.content;
    const main=doc.querySelector('main');
    if(!main||!main.querySelector('h1'))return [];
    const links=Array.from(doc.querySelectorAll('a[href]'),a=>pageKey(a.getAttribute('href'),url)).filter(k=>k!==null);
    const [pageTitle,group]=classify(main,key);
    main.querySelectorAll('.related,nav,script,style,dialog,.archive-tools,.archive-empty,.dc-carousel-controls,.dc-map-controls,.time-jump,.search-form,.search-filters,.gallery-back,.dc-scroll-progress').forEach(x=>x.remove());
    const desc=doc.querySelector('meta[name="description"]')?.getAttribute('content')||firstParagraph(main);
    add(pageTitle,group,url.href,'',details(main),desc,'page');
    const candidates=Array.from(main.querySelectorAll('article,section[id],section.journal-section,li.time-event'));
    candidates.forEach(block=>{
      if(block.classList.contains('journal-article')||block.classList.contains('time-year')||block.closest('.time-card')||block.matches('.dc-feature-story'))return;
      if(block.matches('article')&&block.closest('li.time-event'))return;
      const h=block.querySelector('h2,h3,h4');
      if(!h)return;
      const title=read(h);
      if(norm(title)===norm(pageTitle)||/^(?:No matching|Explore the site)/i.test(title))return;
      const section=block.closest('section[id]');
      const id=block.id||h.id||section?.id||'';
      if(!id)return;  // Do not promise a deep link without a real anchor.
      const target=new URL(url);target.hash=id;
      add(title,group,target.href,pageTitle,details(block),firstParagraph(block),'section');
    });
    return links;
  }

  // Search only pages linked from this site, starting with its existing sections.
  async function loadIndex(){
    const pending=Object.keys(catalog),queued=new Set(pending),maxPages=80;
    let offset=0;
    while(offset<pending.length&&offset<maxPages){
      const batch=pending.slice(offset,Math.min(offset+7,maxPages));offset+=batch.length;
      const discovered=await Promise.all(batch.map(async key=>{
        const url=new URL(key,base);
        try{
          const response=await fetch(url,{credentials:'same-origin',cache:'default'});
          if(!response.ok)throw Error('HTTP '+response.status);
          const resolved=new URL(response.url||url);
          if(resolved.origin!==base.origin||!resolved.pathname.startsWith(base.pathname))throw Error('Outside site');
          const html=await response.text();
          const canonical=pageKey(resolved.href,base);
          if(canonical!==null&&canonical!==key&&queued.has(canonical))return [];
          const pageLinks=indexPage(html,resolved,canonical??key);
          ready.add(key);
          return pageLinks;
        }catch(_){failed++;return []}
      }));
      discovered.flat().forEach(key=>{if(!queued.has(key)){queued.add(key);pending.push(key)}});
      render();
    }
    truncated=offset<pending.length;
    loading=false;render();
  }
  function matches(e,words){
    return words.every(w=>hasWord(e.tokens,w));
  }
  function score(e,words,query){
    let weight=e.kind==='page'?3:0;
    if(e.titleText===query)weight+=130;
    else if(e.titleText.includes(query))weight+=65;
    if(words.every(w=>hasWord(e.titleTokens,w)))weight+=30;
    for(const w of words){
      if(hasWord(e.titleTokens,w))weight+=16;
      if(hasWord(e.parentTokens,w))weight+=2;
      if(hasWord(e.descriptionTokens,w))weight+=5;
      if(hasWord(e.bodyTokens,w))weight+=1;
    }
    if(e.kind==='section'&&words.every(w=>hasWord(e.bodyTokens,w)))weight+=3;
    return weight;
  }
  function excerpt(e,words){
    if(!words.length)return e.description||e.body.slice(0,200);
    if(e.description&&words.some(w=>hasWord(e.descriptionTokens,w)))return e.description.length>250?e.description.slice(0,247)+'…':e.description;
    const positions=words.map(w=>e.bodyText.search(new RegExp('(?<![\\p{L}\\p{N}])'+w,'u'))).filter(i=>i>=0);
    if(!positions.length)return e.description||e.body.slice(0,200);
    const pos=Math.min(...positions),start=Math.max(0,pos-48),end=Math.min(e.body.length,start+230);
    let snippet=e.body.slice(start,end);
    if(start>0){const space=snippet.indexOf(' ');if(space>=0)snippet=snippet.slice(space+1);snippet='…'+snippet}
    if(end<e.body.length){const space=snippet.lastIndexOf(' ');if(space>0)snippet=snippet.slice(0,space);snippet+='…'}
    return snippet;
  }
  function highlight(el,value,words){
    if(!words.length){el.textContent=value;return}
    const regex=new RegExp('(?<![\\p{L}\\p{N}])('+words.join('|')+')','giu');
    const pieces=value.split(regex);
    pieces.forEach((piece,i)=>{
      if(i%2){const mark=document.createElement('mark');mark.textContent=piece;el.append(mark)}
      else el.append(document.createTextNode(piece));
    });
  }
  function makeResult(e,words){
    const row=document.createElement('article');row.className='search-result';
    const type=document.createElement('p');type.className='search-type';
    type.textContent=e.group+(e.parent&&e.parent!==e.title&&norm(e.parent)!==norm(e.group)?' · '+e.parent:'');
    const h=document.createElement('h3');const a=document.createElement('a');a.href=e.url;highlight(a,e.title,words);h.append(a);
    const sn=document.createElement('p');sn.className='search-snippet';highlight(sn,excerpt(e,words),words);
    const arrow=document.createElement('a');arrow.href=e.url;arrow.className='search-arrow';arrow.textContent='↗';arrow.setAttribute('aria-label','Open '+e.title);
    row.append(type,h,sn,arrow);return row;
  }
  function render(){
    const query=norm(input.value),words=searchWords(query),hasSearch=words.length>0||category!=='All';
    clear.hidden=!input.value;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
    browse.hidden=hasSearch;results.hidden=!hasSearch;more.hidden=true;empty.hidden=true;
    heading.textContent=hasSearch?'Search results':'Explore the site';
    if(!hasSearch){
      status.textContent=loading?'Preparing search…':failed?'Search ready · some pages unavailable':truncated?'Search ready · linked pages limit reached':'Search is ready';
      results.replaceChildren();return;
    }
    const found=entries.filter(e=>(category==='All'||e.group===category)&&matches(e,words))
      .sort((a,b)=>score(b,words,query)-score(a,words,query)||a.title.localeCompare(b.title));
    results.replaceChildren(...found.slice(0,limit).map(e=>makeResult(e,words)));
    empty.hidden=found.length>0||loading;
    more.hidden=found.length<=limit;
    const shown=Math.min(limit,found.length);
    status.textContent=(found.length>limit?shown+' of ':'')+found.length+' '+(found.length===1?'result':'results')+(loading?' · searching…':failed?' · some pages unavailable':truncated?' · linked pages limit reached':'');
  }
  function syncUrl(){
    const u=new URL(location.href),value=input.value.trim();
    if(value)u.searchParams.set('q',value);else u.searchParams.delete('q');
    if(category!=='All')u.searchParams.set('category',category);else u.searchParams.delete('category');
    history.replaceState(null,'',u);
  }
  function change(){limit=15;syncUrl();render()}
  input.addEventListener('input',()=>{window.clearTimeout(timer);clear.hidden=!input.value;timer=window.setTimeout(change,80)});
  form.addEventListener('submit',e=>{e.preventDefault();window.clearTimeout(timer);change()});
  buttons.forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;change()}));
  page.querySelectorAll('[data-suggest]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.suggest;category='All';change();input.focus()}));
  function reset(){input.value='';category='All';change();input.focus()}
  clear.addEventListener('click',()=>{input.value='';change();input.focus()});
  page.querySelector('[data-reset-search]').addEventListener('click',reset);
  more.addEventListener('click',()=>{limit+=15;render()});
  if(window.matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  render();
  loadIndex().catch(()=>{failed++;loading=false;render()});
})();
