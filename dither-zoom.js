// The study and portfolio use the same trajectory, silhouettes and dither.
(() => {
  'use strict';
  const silhouettes={
    cito:[2751,1505,[[273,48,2312,1390],[77,766,386,322]]],
    melange:[688,376,[[27,17,566,333],[303,99,356,290]]],
    microsoft:[688,376,[[9,6,584,332],[351,137,309,216]]]
  };
  const clamp = t => Math.max(0, Math.min(1,t));
  const ease = t => {t = clamp(t); return t*t*(3-2*t)};
  const segment = (t,begin,end) => ease((t-begin)/(end-begin));
  const mix = (a,b,t) => a + (b-a)*t;
  // D — Anchor a grid to the artwork so its pixels travel smoothly with it.
  // Cut away cells in the screenshot itself and let the outer ones disperse.
  function ditherEdges(art,image,width,height,hero,project){
    const shot=document.createElement('canvas'), grain=document.createElement('canvas');
    const step=Math.max(3.5,width/138);
    const pad=step*18;
    const ratio=Math.min(devicePixelRatio,2,1600/width);
    for(const layer of [shot,grain]){
      const margin=layer===shot?0:pad;
      const w=width+2*margin, h=height+2*margin;
      layer.width=Math.round(w*ratio);
      layer.height=Math.round(h*ratio);
      Object.assign(layer.style,{inset:-margin+'px',width:w+'px',height:h+'px'});
      layer.getContext('2d').setTransform(layer.width/w,0,0,layer.height/h,
        margin*layer.width/w,margin*layer.height/h);
    }
    shot.style.mask=image.style.mask;
    shot.style.borderRadius=image.style.borderRadius;
    art.append(shot,grain);
    const base=shot.getContext('2d'), ink=grain.getContext('2d');
    const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    // Use the same window bounds as the individual project SVG masks.
    // E-Pit is one continuous photograph.
    const [vw,vh,windows]=silhouettes[project] || [1,1,[[0,0,1,1]]];
    const boxes=windows.map(([x,y,w,h])=>[x/vw*width,y/vh*height,
      Math.min(1,(x+w)/vw)*width,Math.min(1,(y+h)/vh)*height]);
    const cells=[];
    const noise=n=>{const s=Math.sin(n)*43758.5453;return s-Math.floor(s)};
    for(let i=-16;i*step<width+pad;i++)for(let j=-16;j*step<height+pad;j++){
      const x=(i+.5)*step, y=(j+.5)*step;
      const u=x/width,v=y/height;
      let edge=Infinity;
      for(const [left,top,right,bottom] of boxes){
        edge=Math.min(edge,Math.max(left-x,x-right,top-y,y-bottom)/step);
      }
      if(edge < -9 || edge > 15)continue;
      const n=noise(i*43.13+j*97.7), tone=noise(i*17.53-j*4.71);
      const threshold=.58*bayer[(i&3)+4*(j&3)]/16+.42*n;
      const delay=.22*clamp(u)+.05*Math.sin(9*v+u*5)+.04*tone;
      const density=clamp(1-Math.abs(edge)/(edge<0?9:15));
      if(threshold>density)continue;
      cells.push({x,y,n,edge,delay,density,threshold,
        color:tone<.23?'#332c2b':tone<.72?'#AF6969':'#d4acaa'});
    }
    return progress=>{
      // Use the original, full-resolution image for the settled ends.
      const active=progress>.035 && progress<.91 && hero.naturalWidth>0;
      shot.hidden=grain.hidden=!active;
      image.hidden=active;
      if(!active)return;
      base.clearRect(0,0,width,height);
      base.drawImage(hero,0,0,width,height);
      base.globalCompositeOperation='destination-out';
      ink.clearRect(-pad,-pad,width+2*pad,height+2*pad);
      for(const cell of cells){
        const {x,y,n,edge,delay,density,threshold,color}=cell;
        const t=progress-delay;
        const pulse=segment(t,.085,.31)*(1-segment(t,.33,.6));
        const amount=clamp((pulse*density-threshold)*5);
        if(!amount)continue;
        if(edge<1){
          base.globalAlpha=amount;
          base.fillRect(x-step/2,y-step/2,step+.35,step+.35);
        }
        const size=step*(.35+.58*n)*amount;
        ink.globalAlpha=amount*(.4+.55*density);
        ink.fillStyle=color;
        ink.fillRect(x-size/2,y-size/2,size,size);
      }
      base.globalAlpha=1;
      base.globalCompositeOperation='source-over';
    };
  }


  window.createDitherZoom=function({stage,hero,mask,radius,project,cardBox:a,heroBox:b,dithered=true}){
    const w=stage.clientWidth,h=stage.clientHeight;
    const art=document.createElement('div');
    const image=new Image();
    image.src=hero.currentSrc||hero.src;
    image.alt='';
    image.style.mask=mask;
    image.style.borderRadius=radius;
    art.className='flying-art';
    art.setAttribute('aria-hidden','true');
    Object.assign(art.style,{width:b.width+'px',height:b.height+'px'});
    art.append(image);
    stage.append(art);
    const dither=dithered?ditherEdges(art,image,b.width,b.height,hero,project):null;
    const visible=b.bottom>0 && b.top<h && a.bottom>0 && a.top<h;
    const scale=Math.min(a.width/b.width,a.height/b.height);
    const startX=a.left+(a.width-b.width*scale)/2;
    const startY=a.top+(a.height-b.height*scale)/2;
    // When deep in the project, return to the card from the current viewport.
    const endX=visible?b.left:w*.05, endY=visible?b.top:(h-b.height*.9)/2;
    const endScale=visible?1:Math.min(.9,w*.9/b.width);
    return {
      visible,
      remove:()=>art.remove(),
      draw(u){
        dither?.(u);
        const position=segment(u,.04,.95);
        const x=mix(startX,endX,position), y=mix(startY,endY,position);
        art.style.transform='translate('+x+'px,'+y+'px) scale('+mix(scale,endScale,position)+')';
        art.style.opacity=segment(u,0,.18)*(visible?1:1-segment(u,.55,.95));
        return {
          cover:1-segment(u,.01,.18),
          work:1-segment(u,.06,dithered ? .43 : .52),
          project:segment(u,dithered ? .45 : .29,.93),
          scale:1-.034*segment(u,0,.56),
          offset:18*(1-segment(u,.28,1))
        };
      }
    };
  };
})();
