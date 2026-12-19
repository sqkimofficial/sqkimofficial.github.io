import {prepareDither,smooth} from './nav-dither.js?v=2';
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');

class ContactLinks extends HTMLElement {
  connectedCallback(){
    if(this.events)return;
    this.events=new AbortController();
    const options={signal:this.events.signal};
    const mail=this.querySelector('a[href^="mailto:"]').getAttribute('href');
    this.innerHTML=`
      <button type="button" class="email" aria-expanded="false" aria-label="Contact">
        <span>Contact</span>
        <svg width="13" height="13" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.5" aria-hidden="true"><path d="M2 14 14 2M3 2h11v11"/></svg>
      </button>
      <span class="contact-actions" role="group" aria-label="Contact options" inert>
        <a href="https://www.linkedin.com/in/sunqkim/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
          <svg viewBox="4 4 16 16" fill="currentColor" aria-hidden="true"><path d="M6.9 5a1.65 1.65 0 1 1 0 3.3 1.65 1.65 0 0 1 0-3.3zM5.5 9.7h2.8v8.9H5.5zm4.6 0h2.7v1.2c.5-.9 1.5-1.45 2.8-1.45 2.85 0 3.45 1.75 3.45 4.3v4.85h-2.8v-4.3c0-1.1 0-2.43-1.54-2.43-1.55 0-1.8 1.17-1.8 2.35v4.38H10.1z"/></svg>
        </a>
        <a class="contact-mail" aria-label="Email Sun-Q Kim" title="Email Sun-Q Kim">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3 7 7.8 5.3a2.2 2.2 0 0 0 2.4 0L21 7"/></svg>
        </a>
      </span>
      <canvas aria-hidden="true"></canvas>`;
    const trigger=this.querySelector('.email');
    const actions=this.querySelector('.contact-actions');
    this.querySelector('.contact-mail').href=mail;
    let amount=0,open=false;
    const grain=this.querySelector('canvas');
    let drawDither;
    const paint=()=>{
      trigger.style.opacity=1-smooth(0,.43,amount);
      // Let the marks emerge through the pixel field as the pill clears.
      actions.style.opacity=smooth(.36,.9,amount);
      drawDither?.(amount);
    };
    this.observer=new ResizeObserver(()=>{
      drawDither=prepareDither(grain,this.offsetWidth,this.offsetHeight,['#000','#fff']);
      paint();
    });
    this.observer.observe(this);
    const setOpen=next=>{
      if(open===next)return;
      open=next;
      trigger.setAttribute('aria-expanded',String(open));
      actions.inert=!open;
      cancelAnimationFrame(this.animation);
      const start=performance.now(),from=amount,to=Number(open);
      const duration=reduceMotion.matches?0:Math.abs(to-from)*(open?480:330);
      const tick=now=>{
        const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1;
        amount=from+(to-from)*t;
        paint();
        if(t<1)this.animation=requestAnimationFrame(tick);
      };
      tick(start);
    };
    paint();
    this.addEventListener('pointerenter',e=>{
      if(e.pointerType==='mouse')setOpen(true);
    },options);
    this.addEventListener('pointerleave',e=>{
      if(e.pointerType==='mouse'&&!actions.querySelector(':focus-visible'))setOpen(false);
    },options);
    trigger.addEventListener('click',e=>{
      setOpen(true);
      if(!e.detail)actions.querySelector('a').focus({preventScroll:true});
    });
    this.addEventListener('keydown',e=>{
      if(e.key==='Escape'){
        setOpen(false);
        trigger.focus({preventScroll:true});
      }
    },options);
    this.addEventListener('focusout',e=>{
      if(!this.contains(e.relatedTarget))setOpen(false);
    },options);
    document.addEventListener('pointerdown',e=>{
      if(!this.contains(e.target))setOpen(false);
    },options);
  }
  disconnectedCallback(){
    this.observer.disconnect();
    this.events.abort();
    this.events=null;
    cancelAnimationFrame(this.animation);
  }
}
customElements.define('sq-contact',ContactLinks);
