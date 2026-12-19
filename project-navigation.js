// Project cards use normal navigation. A logo return keeps the same document
// so the browser never replaces the drawing surface under the white ripple.
(() => {
  'use strict';
  if (window.top !== window) return;
  const script=document.currentScript;
  const root=document.documentElement;
  const base=new URL('.',script.src);
  let project=script.dataset.project;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const key='low-horizon:flight';
  const heroSelector='.enlarge img, .case-intro > .guide-media img, #cito-intro .hero-art img';
  const getCard=id=>document.querySelector('.projects a[data-project="'+id+'"] figure');
  const read=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}};
  const save=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}};
  const box=el=>el.getBoundingClientRect().toJSON();
  const homeKey='low-horizon:work';
  const isHome=url=>url.origin===base.origin && [base.pathname,base.pathname+'index.html'].includes(url.pathname);
  let finish,cancelDeparture;
  // A Back/Forward traversal across a pushState boundary must restore the
  // corresponding document. In-page chapter links stay native.
  addEventListener('popstate',()=>{
    const showingHome=!project;
    if(isHome(location)!==showingHome)location.reload();
  });

  // This script runs in the head. Cover the first paint, even if pagereveal
  // fires after the browser has started drawing the incoming document.
  if(!project && read(key)?.home)arrive(null);

  function remember(link){
    if (project && link.matches('.sqk-home')){
      save(key,{home:true,project,to:link.href,opening:false,at:Date.now()});
    } else if (project){
      const hero=document.querySelector(heroSelector);
      if (!hero) return;
      const style=getComputedStyle(hero);
      save(key,{project,opening:false,to:link.href,rect:box(hero),src:hero.currentSrc||hero.src,
        mask:style.mask,radius:style.borderRadius,at:Date.now()});
    } else {
      const id=link.dataset.project;
      const rect=box(getCard(id));
      const url=new URL(location.href);
      url.hash='work';
      save(homeKey,{id,url:url.href,top:rect.top,width:innerWidth,height:innerHeight});
      save(key,{project:id,opening:true,to:link.href,rect,at:Date.now()});
    }
  }
  // A normal click is also a fallback for browsers without pageswap.
  document.addEventListener('click',event=>{
    if(event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    if(event.target.closest('a'))cancelDeparture?.();
    const link=event.target.closest(project?'.sqk-home,.top-bar a[href$="#work"]':'.projects a[data-project]');
    if(!link || link.target==='_blank')return;
    finish?.();
    if(project && link.matches('.sqk-home') && !reduced.matches && isHome(new URL(link.href))){
      leaveForHome(link);
      event.preventDefault();
      return;
    }
    remember(link);
  });
  function setHomeLinks(){
    const last=read(homeKey);
    if(!project || last?.id!==project || !isHome(new URL(last.url)))return;
    const url=new URL(last.url);
    document.querySelector('.top-bar a[href$="#work"]').href=url.href;
    url.hash='';
    document.querySelector('.sqk-home').href=url.href;
  }
  document.addEventListener('DOMContentLoaded',setHomeLinks);

  addEventListener('pageswap',event=>{
    finish?.();
    const vt=event.viewTransition;
    if(!vt)return;
    vt.ready.catch(()=>{});
    const next=event.activation?.entry?.url;
    if(!next || reduced.matches)return vt.skipTransition();
    const url=new URL(next);
    // Only a deliberate logo click returns to the introduction. Browser Back
    // and the Work link keep the visitor's place in the project grid.
    const pending=read(key);
    if(project && pending?.home && pending.to===next && Date.now()-pending.at<8000)return vt.skipTransition();
    if(project==='axle')return vt.skipTransition();
    const link=project?document.querySelector('.top-bar a[href$="#work"]'):
      [...document.querySelectorAll('.projects a[data-project]')].find(a=>a.href===next);
    if(!link || (project && (!isHome(url) || (url.hash && url.hash!=='#work'))))return vt.skipTransition();
    remember(link);
    const flight=read(key);
    if(!flight)return vt.skipTransition();
    flight.to=next;
    save(key,flight);
    const source=project?document.querySelector(heroSelector):getCard(flight.project);
    if(source){
      source.style.viewTransitionName='project-cover';
      vt.finished.finally(()=>source.style.removeProperty('view-transition-name'));
    }
  });

  function restoreCard(card){
    const last=read(homeKey);
    const same=last?.id===card.closest('a').dataset.project &&
      innerWidth===last.width && innerHeight===last.height;
    const rect=card.getBoundingClientRect();
    const top=same?last.top:(rect.top<80 || rect.bottom>innerHeight?(innerHeight-rect.height)/2:rect.top);
    // Browsers can apply #work again after pagereveal. Keep the card at
    // its original height until the page settles or the reader scrolls.
    function align(){
      const delta=card.getBoundingClientRect().top-top;
      if(Math.abs(delta)>1)scrollBy({top:delta,behavior:'instant'});
    }
    align();
    const stop=new AbortController();
    const options={passive:true,signal:stop.signal};
    for(const event of ['wheel','keydown','pointerdown','touchstart','pagehide']){
      addEventListener(event,()=>stop.abort(),options);
    }
    addEventListener('scroll',align,options);
    addEventListener('pageshow',align,options);
    // The glass navigation adds space above the grid once its styles load.
    addEventListener('resize',event=>event.isTrusted?stop.abort():align(),options);
    setTimeout(()=>stop.abort(),800);
  }
  function cardTransition(stage,flight){
    const opening=flight.opening;
    const card=opening?null:getCard(flight.project);
    if(card)restoreCard(card);
    if(reduced.matches || !window.createDitherZoom)return;
    const hero=opening?document.querySelector(heroSelector):new Image();
    if(!hero || (!opening && !card))return;
    if(!opening)hero.src=flight.src;
    const style=opening?getComputedStyle(hero):flight;
    const cardBox=opening?flight.rect:box(card);
    const heroBox=opening?box(hero):flight.rect;
    if(!cardBox.width || !heroBox.width || !heroBox.height)return;
    const zoom=createDitherZoom({stage,hero,mask:style.mask,radius:opening?style.borderRadius:flight.radius,
      project:flight.project,cardBox,heroBox});
    if(opening && zoom.visible)hero.style.visibility='hidden';
    root.classList.add(opening?'zoom-in':'zoom-out');
    function draw(t){
      const state=zoom.draw(opening?t:1-t);
      root.style.setProperty('--outgoing',opening?state.work:state.project);
      root.style.setProperty('--incoming',opening?state.project:state.work);
      root.style.setProperty('--cover',opening?state.cover:0);
      root.style.setProperty('--work-scale',state.scale);
      root.style.setProperty('--project-offset',state.offset+'px');
      if(card)card.style.filter='opacity('+state.cover+')';
    }
    return {draw,duration:690,clear(){
        if(opening)hero.style.removeProperty('visibility');
        if(card)card.style.removeProperty('filter');
    }};
  }

  // Measure the wave in screen pixels so it stays circular on tall phones.
  // Stagger neighbouring squares once. Each square then clears monotonically.
  function logoRipple(stage,origin){
    const width=stage.clientWidth,height=stage.clientHeight;
    const canvas=document.createElement('canvas');
    stage.append(canvas);
    const cell=Math.max(5,Math.round(width/185));
    const w=canvas.width=Math.ceil(width/cell);
    const h=canvas.height=Math.ceil(height/cell);
    const ctx=canvas.getContext('2d');
    const print=ctx.createImageData(w,h);
    const pixels=new Uint32Array(print.data.buffer);
    const onset=new Float32Array(w*h);
    const shade=new Uint8Array(w*h);
    const matrix=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    const noise=(x,y)=>{
      const a=Math.sin(x*41.7+y*93.1)*43758.5453;
      return a-Math.floor(a);
    };
    const reach=Math.hypot(Math.max(origin.x,width-origin.x),Math.max(origin.y,height-origin.y));
    const band=Math.min(136,reach*.095);
    for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
      const dx=(x+.5)*width/w-origin.x,dy=(y+.5)*height/h-origin.y;
      const radius=Math.hypot(dx,dy);
      const rank=matrix[(x&3)+4*(y&3)]/16;
      const random=noise(x,y);
      const grain=.48*rank+.32*random+.20*noise(x>>2,y>>2);
      onset[k]=radius+Math.min(band,radius*.4)*(grain-.5);
      shade[k]=Math.round(34+70*random);
    }
    return progress=>{
      // Ease out gradually at the far corner without pausing on the logo.
      const front=(reach+band*1.42)*(.58*progress+.42*smooth(0,1,progress));
      for(let i=0;i<pixels.length;i++){
        const age=(front-onset[i])/band;
        if(age<=0){pixels[i]=0;continue}
        if(age>=.9){pixels[i]=0xfffafafa;continue}
        // A graphite crest and a faint second ring dissolve into warm white.
        const crest=1-smooth(.13,.60,age);
        const echo=smooth(.52,.68,age)*(1-smooth(.68,.9,age));
        const tone=Math.round(250-shade[i]*(crest+.22*echo));
        const alpha=Math.round(255*smooth(0,.48,age));
        pixels[i]=(alpha<<24)|(tone*0x010101);
      }
      ctx.putImageData(print,0,0);
    };
  }

  function smooth(a,b,t){
    const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  }

  function leaveForHome(link){
    const url=link.href;
    const controller=new AbortController();
    const {signal}=controller;
    const prepared=import('./home-return.js')
      .then(({prepareHome})=>prepareHome(url,signal))
      .catch(error=>({error}));
    const rect=link.getBoundingClientRect();
    const stage=document.createElement('div');
    stage.id='home-wipe';
    stage.setAttribute('aria-hidden','true');
    root.append(stage);
    const ripple=logoRipple(stage,{x:rect.left+rect.width/2,y:rect.top+rect.height/2});
    const start=performance.now();
    let frame;
    // Resizing (including a phone's address bar moving) can stretch the
    // ripple but must not cancel the pending navigation.
    cancelDeparture=()=>{
      controller.abort();
      cancelAnimationFrame(frame);
      stage.remove();
      cancelDeparture=null;
    };
    async function revealHome(){
      const at=Date.now();
      let timeout;
      const deadline=new Promise((_,reject)=>{
        timeout=setTimeout(()=>reject(new Error('Home loading timed out')),5000);
      });
      try{
        const mount=await Promise.race([prepared,deadline]);
        if(signal.aborted)return;
        if(mount.error)throw mount.error;
        cancelDeparture=null;
        root.classList.add('home-arrival');
        await Promise.race([mount(),deadline]);
        project=null;
        stage.remove();
        arrive(null,{home:true,opening:false,to:url,at});
      }catch(error){
        if(signal.aborted)return;
        // Keep the link usable on file: previews or failed asset loads.
        console.warn('Falling back to ordinary home navigation',error);
        if(location.href===url){location.reload();return}
        addEventListener('pageshow',()=>stage.remove(),{once:true});
        remember(link);
        location.assign(url);
      }finally{
        clearTimeout(timeout);
      }
    }
    function tick(now){
      const t=Math.min(1,Math.max(0,(now-start)/1080));
      ripple(t);
      if(t<1)frame=requestAnimationFrame(tick);
      else {
        stage.style.background='#fafafa';
        frame=requestAnimationFrame(revealHome);
      }
    }
    frame=requestAnimationFrame(tick);
  }

  function homeTransition(flight){
    scrollTo({top:0,behavior:'instant'});
    // Time spent navigating already counts towards the brief paper pause.
    const revealAt=Math.max(0,150-(Date.now()-flight.at));
    const streamAt=revealAt+940;
    const duration=streamAt+1160;
    const stream=amount=>dispatchEvent(new CustomEvent('portfolio-home',{detail:amount}));
    function draw(t){
      const ms=t*duration;
      stream(smooth(streamAt,duration,ms));
      // Fade the cover, keeping the live page fully opaque throughout.
      root.style.setProperty('--paper-opacity',1-smooth(revealAt,streamAt,ms));
    }
    return {draw,duration,clear(){
      stream(1);
      root.classList.remove('home-arrival');
      root.style.removeProperty('--paper-opacity');
    }};
  }

  function arrive(vt,flight=read(key)){
    vt?.ready.catch(()=>{});
    if(!flight || Date.now()-flight.at>8000 || flight.to!==location.href ||
       (project?(!flight.opening || project!==flight.project):flight.opening))return vt?.skipTransition();
    save(key,null);
    if(flight.home){
      vt?.skipTransition();
      vt=null;
      if(reduced.matches){
        root.classList.remove('home-arrival');
        dispatchEvent(new CustomEvent('portfolio-home',{detail:1}));
        return;
      }
      root.classList.add('home-arrival');
    }
    const stage=document.createElement('div');
    if(!flight.home){
      stage.id='project-flight';
      stage.setAttribute('aria-hidden','true');
      root.append(stage);
    }
    const motion=flight.home?homeTransition(flight):cardTransition(stage,flight);
    if(!motion){
      stage.remove();
      return vt?.skipTransition();
    }
    if(!flight.home)root.classList.add(vt?'project-moving':'project-arrival');
    root.style.setProperty('--flight-duration',motion.duration+'ms');
    let frame,start;
    finish=()=>{
      cancelAnimationFrame(frame);
      motion.clear();
      stage.remove();
      root.classList.remove('project-moving','project-arrival','zoom-in','zoom-out');
      for(const name of ['--flight-duration','--outgoing','--incoming','--cover','--work-scale','--project-offset'])root.style.removeProperty(name);
      finish=null;
    };
    function tick(now){
      if(!finish)return;
      const t=Math.max(0,Math.min(1,(now-start)/motion.duration));
      motion.draw(t);
      if(t<1)frame=requestAnimationFrame(tick);
      else finish();
    }
    motion.draw(0);
    function begin(){
      if(!finish)return;
      start=performance.now();
      frame=requestAnimationFrame(tick);
    }
    if(vt){
      const cleanup=finish;
      vt.ready.then(begin,cleanup);
      vt.finished.then(()=>{if(finish===cleanup)cleanup()});
    }else if(flight.home){
      // The nav moves the name and changes the artwork bounds. Give the
      // scene a full paint at those final bounds before lifting the cover.
      const cleanup=finish;
      const startHome=async()=>{
        // A slow or missing stylesheet should never leave the page covered.
        await Promise.race([window.portfolioNavReady,new Promise(resolve=>setTimeout(resolve,1200))]);
        if(finish===cleanup)frame=requestAnimationFrame(begin);
      };
      if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startHome,{once:true});
      else startHome();
    }else begin();
  }
  addEventListener('pagereveal',event=>arrive(event.viewTransition));
  addEventListener('pagehide',()=>cancelDeparture?.());
  addEventListener('keydown',event=>{if(event.key==='Escape')cancelDeparture?.()});
  if(!('onpagereveal' in window))document.addEventListener('DOMContentLoaded',()=>arrive(null));
  // The grid and navigation dispatch synthetic resize events as their assets load.
  addEventListener('resize',event=>{if(event.isTrusted&&!root.classList.contains('home-arrival'))finish?.()});
  reduced.addEventListener('change',()=>finish?.());
  for(const event of ['pagehide','wheel','touchmove','keydown']){
    addEventListener(event,()=>finish?.(),{passive:true});
  }
})();
