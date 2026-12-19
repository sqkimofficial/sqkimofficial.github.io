'use strict';
// Grid pop uses the live project rectangles as targets, including after reflow.
function makeReveal(overlay,scene,figures,surface,streamCanvas){
const {sin,round,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t,frac=x=>x-Math.floor(x);
const ink='#171717';
const options={left:52};
const mask=new Image();
mask.onload=()=>window.dispatchEvent(new Event('resize'));
mask.src='assets/edge-still.png?v=3';
const ctx=overlay.getContext('2d');
const stream=streamCanvas.getContext('2d');
let actionY,streamVisible=false;
let W,H,p,scale,cloudTop,cloudHeight,cards=[];
let seed=57761;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const dots=Array.from({length:6000},(_,i)=>({t:random(),a:random(),b:random(),z:random(),m:random(),f:random(),r:random(),id:i%4}));
dots.forEach((d,j)=>d.cell=(Math.floor(j/4)*449+round(d.z*31))%1567);
// Particle destinations and cover patches share the same grid.
function buildPatches(b){
  const unit=11;
  b.tiles=[];
  for(let x=0;x<b.w;x+=unit)for(let y=0;y<b.h;y+=unit){
    const i=x/unit,j=y/unit;
    const n=hash(i,j,b.i),group=hash(i>>2,j>>2,b.i+7);
    const start=.16+.30*group+.205*n+.15*(b.i%2===0?1-x/b.w:x/b.w);
    b.tiles.push({x,y,n,start});
  }
  if(b.img.naturalWidth&&mask.naturalWidth){
    const c=surface(Math.round(2*b.w),Math.round(2*b.h)),g=c.getContext('2d');
    // Map the visible image box into the reveal texture, including the E-Pit
    // crop that extends past the frame. The single-column photo aligns right.
    const brand=b.fig.querySelector('.brand');
    const photo=b.img.getBoundingClientRect();
    const boxW=photo.width*c.width/b.w,boxX=(photo.left-b.x)*c.width/b.w;
    const boxH=photo.height*c.height/b.h,boxY=(photo.top-b.y)*c.height/b.h;
    const align=parseFloat(getComputedStyle(b.img).objectPosition)/100;
    const ratio=Math.max(boxW/b.img.naturalWidth,boxH/b.img.naturalHeight);
    const w=b.img.naturalWidth*ratio,h=b.img.naturalHeight*ratio;
    g.drawImage(b.img,boxX+(boxW-w)*align,boxY+(boxH-h)/2,w,h);
    if(brand&&brand.naturalWidth){
      g.fillStyle='rgba(128,128,128,.65)';
      g.fillRect(0,0,c.width,c.height);
      const logoW=c.width*.6,logoH=logoW*brand.naturalHeight/brand.naturalWidth;
      g.drawImage(brand,(c.width-logoW)/2,(c.height-logoH)/2,logoW,logoH);
    }
    g.globalCompositeOperation='destination-in';
    g.drawImage(mask,0,0,c.width,c.height);
    b.print=c;
  }
}
function layer(op,fn){
  if(op<=0)return;
  ctx.save();ctx.globalAlpha*=clamp(op);fn();ctx.restore()
}
function hash(i,j,k){
  let h=Math.imul(i+1,73856093)^Math.imul(j+2,19349663)^Math.imul(k+7,83492791);
  h=Math.imul(h^(h>>>13),0x5bd1e995);return ((h^(h>>>16))>>>0)/4294967296
}
function streams(ctx,time,targets,inkAmount,entrance){
  if(p>.575||!targets.length)return;
  const travel=Math.min(p,.28),released=ease(.033,.268,travel);
  const opened=ease(.025,.24,travel);
  const off=options.left/100,neck=scene.cfg.x/100;
  // Interpolate once per frame from the sidebar red (#AF6969) to ink.
  const r=round(mix(175,23,inkAmount)),gb=round(mix(105,23,inkAmount));
  const streamOpacity=(.64+.36*opened)*mix(1.2,1,inkAmount);
  ctx.save();ctx.fillStyle=`rgb(${r},${gb},${gb})`;
  for(const d of dots){
    const q=frac(d.t+time*(d.b<.16?2:1)/24+travel*(.39+.22*d.m)+.235*released);
    const flat=1440*q-120;
    const x=mix(scene.streamX(q),flat,released),k=Math.max(0,Math.min(1199,x|0));
    const lane=2*d.a-1,depth=.6+.4*d.z;
    const n=x/1200,into=ease(neck-.49,neck-.135,n);
    // A feathered leading edge lets the live red stream enter from the left.
    const head=1.22*entrance-.16*d.m;
    if(entrance<1 && n>=head)continue;
    const curved=scene.mids[k]+scene.gaps[k]*.69*lane*depth;
    const ribbon=502+34*sin(n*10.4-travel*8+lane*.75)+lane*(49+68*d.z)+9*sin(n*23-12*travel+d.m*2);
    const startY=mix(ribbon,curved,into);
    // Spread across the viewport height when released, including on tall screens.
    const flow=H*(.542+.043*sin(n*8.85-10*travel+lane*.62)+lane*(.119+.148*d.z));
    // Fan a few of the existing trajectories up across the action row.
    // They rejoin the same stream before the constriction.
    const spread=(1-ease(.12,neck-.19,n))*(1-ease(.28,.44,d.f));
    const highY=actionY+H*(.022+.036*sin(10*n-8*travel+lane*.7)+lane*(.055+.061*d.z));
    const oldY=mix(cloudTop+startY*cloudHeight/720,highY,spread);
    let X=x*W/1200,Y=mix(oldY,flow,released);
    const alpha=mix(off,1,ease(.19,neck-.115,n));
    const nearText=(1-ease(.22,.57,n))*(1-ease(actionY-.1*H,actionY+.06*H,Y));
    const strength=mix(alpha,.98,opened)*(1-.88*nearText*(1-ease(.175,.274,travel)));
    const weight=(.35+.64*d.r)*mix(.63,.98,d.f);
    let size=d.b<.017?5.4:d.b<.143?3.25:d.b<.61?2.22:1.55;
    let opacity=weight*strength*streamOpacity;
    if(entrance<1)opacity*=ease(0,.13,head-n);
    if(p>.28){
      const idx=(lane>0?2:0)+(n+(.5-d.r)*.16>.5?1:0);
      const b=targets[idx%targets.length],node=b.tiles[d.cell%b.tiles.length];
      const t=ease(.28+.056*d.f,.488+.013*b.i+.041*d.z,p);
      const arch=sin(PI*t);
      X=mix(X,b.x+node.x+5,t)+arch*(d.m-.5)*W*.045;
      Y=mix(Y,b.y+node.y+5,t)+arch*(b.i<2?-1:1)*H*.05;
      opacity*=1-ease(.1,.94,t);
      size*=1-.42*t
    }
    size*=scale;
    if(X<0||X>W||Y<0||Y>H||opacity<.005)continue;
    // Use the last painted silhouette, including on idle frames between prints.
    // The mobile canvas starts lower and scales differently on each axis.
    if(p<.28){
      const half=size/2+1.5;
      const gap=scene.clearance(X*1200/W,(Y-cloudTop)*720/cloudHeight,half*1200/W,half*720/cloudHeight);
      if(gap<=0)continue;
      opacity*=ease(0,6,gap);
    }
    ctx.globalAlpha=clamp(opacity);ctx.fillRect(X-size/2,Y-size/2,size,size)
  }
  ctx.restore()
}
function paintPatches(b,t){
  ctx.save();
  ctx.translate(b.x,b.y);
  ctx.globalAlpha=.16*(1-ease(.35,.81,t));
  ctx.strokeStyle='#8f7b7b';ctx.lineWidth=.65;ctx.beginPath();
  const d=b.offset;
  for(let x=-d;x<b.w+d;x+=16){ctx.moveTo(x,-d);ctx.lineTo(x,b.h+d)}
  for(let y=-d;y<b.h+d;y+=16){ctx.moveTo(-d,y);ctx.lineTo(b.w+d,y)}
  ctx.stroke();
  for(const {x,y,n,start} of b.tiles){
    const delta=t-start;
    if(delta<-.24)continue;
    const val=ease(0,.21,delta);
    if(val>0&&b.print){
      ctx.globalAlpha=val;
      ctx.drawImage(b.print,x*2,y*2,22,22,x,y,11.4,11.4);
    }
    if(val<1){
      ctx.fillStyle=n<.3?'#bb8686':ink;
      ctx.globalAlpha=(.15+.46*n)*(1-val)*ease(-.24,-.04,delta);
      const side=delta>-.1?2.5:1.5;
      for(let j=0;j<3;j++)for(let i=0;i<3;i++)ctx.fillRect(x+i*3.5+1,y+j*3.5+1,side,side);
    }
  }
  ctx.restore();
}

function resize(cloud,buttonCenter,scrollPast){
  W=overlay.clientWidth;H=overlay.clientHeight;
  const dpr=Math.min(devicePixelRatio||1,2);
  // Assigning even the same dimensions erases a canvas. A late thumbnail
  // load only needs updated targets, so keep the current frame on screen.
  const width=round(W*dpr),height=round(H*dpr);
  for(const layer of [overlay,streamCanvas]){
    if(layer.width!==width)layer.width=width;
    if(layer.height!==height)layer.height=height;
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  actionY=buttonCenter;
  stream.setTransform(dpr,0,0,dpr,0,0);
  cloudHeight=cloud.clientHeight;cloudTop=hero.clientHeight-cloudHeight;
  scale=Math.max(.72,Math.min(1.4,W/1200));
  cards=figures.map((fig,i)=>{
    // All resting covers share one footprint, including E-Pit.
    const rect=(fig.querySelector('.cover')||fig).getBoundingClientRect();
    const guide=fig.querySelector('.guides');
    const img=fig.querySelector('img');
    const b={fig,i,img,x:rect.x,y:rect.y,w:rect.width,h:rect.height,
      offset:guide?rect.left-guide.getBoundingClientRect().left:0,
      caption:fig.nextElementSibling,
      primary:rect.y+scrollPast<.91*H&&i<4};
    // Crop from the live photo and cover in the same coordinate system,
    // then normalize the target. paint() applies the current scroll once.
    if(i<4)buildPatches(b);
    b.y+=scrollPast;
    return b
  });
}
function paint(progress,time,scrollPast,instant,inkAmount,entrance=1){
  p=progress;
  ctx.clearRect(0,0,W,H);
  const targets=cards.filter(b=>b.primary);
  if(streamVisible)stream.clearRect(0,0,W,H);
  streamVisible=!instant&&p<=.575;
  if(streamVisible && entrance>0)streams(stream,time,targets,inkAmount,entrance);
  ctx.save();
  ctx.translate(0,-scrollPast);
  ctx.imageSmoothingEnabled=true;
  for(const b of cards){
    const immediate=instant||b.fig.parentElement===document.activeElement;
    // The last pair finishes on the same clock, even below the fold.
    if(b.i>=4){
      const opacity=immediate?1:ease(.8,1.04,p);
      if(b.previous!==opacity){
        b.previous=opacity;
        b.fig.style.opacity=b.caption.style.opacity=opacity;
        if(b.fig.parentElement.tagName==='A')b.fig.parentElement.style.pointerEvents=opacity>.74?'':'none';
      }
      continue;
    }
    const phase=(p-.33-.019*b.i)/.65;
    const t=immediate?1:clamp(phase);
    if(b.previous!==t||b.fig.parentElement.classList.contains("loading")!==(p<1.04&&!immediate)){
      b.previous=t;
      // Only one image is visible at the handoff. The DOM uses the same alpha mask.
      b.fig.style.opacity=t>=.92?1:0;
      b.caption.style.opacity=ease(.61,.95,t);
      b.caption.style.transform='translateY('+8*(1-ease(.61,.95,t))+'px)';
      b.fig.parentElement.style.pointerEvents=p<1.04&&!immediate?'none':'';
      b.fig.parentElement.classList.toggle('loading',p<1.04&&!immediate);
    }
    if(instant||t===1||b.y-scrollPast>H+35||b.y+b.h<scrollPast-35||p<=.28)continue;
    const a=ease(-.075,.12,phase)*(1-ease(.73,.99,t));
    if(a>0)layer(a,()=>construction(b));
    if(t>0&&t<.92)paintPatches(b,t)
  }
  ctx.restore()
}
function construction(b){
  const d=b.offset,x=b.x-d,y=b.y-d,w=b.w+d*2,h=b.h+d*2;
  ctx.strokeStyle='#bb8686';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.strokeRect(x,y,w,h);
  ctx.fillStyle='#926565';
  for(let i=1;i<8;i++)ctx.fillRect(x+i*w/8,y-7,1,4);
  ctx.fillStyle='#773f3f';
  for(const u of [x,x+w])for(const v of [y,y+h]){
    ctx.fillRect(u-6,v-.5,12,1);ctx.fillRect(u-.5,v-6,1,12);
  }
}
return {resize,paint}
}
