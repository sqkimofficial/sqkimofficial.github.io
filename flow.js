function makeFlow(newSurface){
 const {floor,abs,cos,sin,exp,PI,min,max}=Math;
 const sat=x=>min(1,max(0,x));
 const smooth=x=>x*x*(3-2*x);
 const step=(a,b,x)=>smooth(sat((x-a)/(b-a)));
 const mix=(a,b,t)=>a+(b-a)*t;
 const sq=x=>x*x;
 function rand(i,j){
   let h=Math.imul(i,0x9e3779b1)^Math.imul(j,0x51e57ac7);
   h=Math.imul(h^h>>>16,0x7feb352d);
   h=Math.imul(h^h>>>15,0x846ca68b);
   return ((h^h>>>16)>>>0)/4294967296;
 }
 const lattice=Float32Array.from({length:65536},(_,i)=>rand(i&255,1+(i>>8))*2-1);
 function noise(x,y){
   const ix=floor(x),iy=floor(y),dx=smooth(x-ix),dy=smooth(y-iy);
   const i=ix&255,j=(ix+1)&255,u=(iy&255)<<8,v=((iy+1)&255)<<8;
   return mix(mix(lattice[u+i],lattice[u+j],dx),mix(lattice[v+i],lattice[v+j],dx),dy);
 }
 function fbm(x,y,n=5,decay=.51){
   let sum=0,amp=.63;
   for(let i=0;i<n;i++){
     sum+=amp*noise(x,y);amp*=decay;
     const xx=x*1.71-y*1.19+2.75;
     y=x*1.19+y*1.71+17;x=xx;
   }
   return sum;
 }
 const TAU=2*PI,frac=x=>x-floor(x);
 const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 const W=1200,H=720,N=W*H,paper=250;
 // The silhouette, grain, and particle density share a single throat position.
 const cfg={x:54,y:64,angle:4,cloud:67};
 // Keep both crosses at their original drawing coordinates, independent of the throat.
 const guides={left:648,right:1080};
 const center=cfg.x/100,shift=center-.8;
 const scratch=newSurface(W,H),sc=scratch.getContext('2d');
 const erosion=new Float32Array(N),crest=new Float32Array(W*H*.5);
 const bitmap=sc.createImageData(W,H),pixels=new Uint32Array(bitmap.data.buffer);
 const grain=new Float32Array(N),screen=new Float32Array(N),patch=new Float32Array(N);
 // Map the existing halftone levels to paper, midtone and shadow. The
 // threshold pattern stays the same when switching pigments.
 const ramp=new Uint32Array(256);
 function setTone(hex,original=false){
   const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
   // Keep the Rose editor preset's shadows visibly red.
   const shadow=hex.toLowerCase()==="#bb8686" ? .49 : .21;
   for(let k=0;k<256;k++){
     const level=k/255;
     let pixel=0xff000000;
     for(let ch=0;ch<3;ch++){
       const mid=rgb[ch];
       const shade=level<.5?mix(paper,mid,2*level):mix(mid,mid*shadow,2*level-1);
       pixel|=Math.round(original?mix(paper,18,level):shade)<<(8*ch);
     }
     ramp[k]=pixel;
   }
 }
 setTone('#535353');
 // Keep study 01's noise field with its wispy, variable-resolution edges.
 for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
   const a=floor(i/36),b=floor(j/36),r=rand(a+3,b+413);
   const group=rand(a>>1,b>>1)<.1||r<.097;
   const d=group?(r<.055?5:3):2;
   const cx=floor(i/d),cy=floor(j/d);
   screen[k]=(bayer[(cx&3)+4*(cy&3)]+.5)/16;
   const u=(cx+.5)*d/W,v=(cy+.5)*d/H;
   const p=(u-shift-.74)*6.38+2.21,q=(1-v)*3.05+1.49;
   if(i%d&&i!==0)grain[k]=grain[k-1];
   else if(j%d&&j!==0)grain[k]=grain[k-W];
   else{
     const nx=fbm(p*.7-8,q,4),ny=fbm(p*.9,q*.65+17,4);
     grain[k]=fbm(p+nx,q+ny,7,.6)+.29*fbm(3*p-1,3*q+5,5,.57);
   }
   // A broken diagonal ridge recedes above the title.
   // Sample in the same cells as the rest of the boulder so it dissolves with it.
   if(u>.23&&u<.76&&j<H*.5){
     const w=fbm(14*u+7,9*v-3,4);
     const x=u+.036*w-.019*grain[k],y=v+.043*grain[k]-.04*w;
     const lobe=(cx,cy,rx,ry)=>exp(-sq((x-cx)/rx)-sq((y-cy)/ry));
     const density=.48*lobe(.403,.126,.044,.041)+.52*lobe(.461,.17,.049,.046)
                  +.55*lobe(.538,.166,.051,.07)+.66*lobe(.554,.264,.077,.093)
                  +.30*lobe(.621,.210,.063,.082);
     // Taper the lower-left side of the crest before the text clearance
     // mask, so it ends in a slope instead of a horizontal shelf.
     const slope=u-.332-.76*v+.023*w+.015*grain[k];
     const ridge=density*step(-.025,.042,slope)*max(0,.8+.64*w+.43*grain[k]);
     // Connect the upper ridge to the body just right of the crosshair.
     // This fill has its own falloff so the diagonal cut cannot hollow it out.
     const dx=(u-.588-.16*(v-.25)+.014*w)/.068;
     const dy=(v-.251+.016*grain[k]-.017*w)/.122;
     const fill=step(1.75,.08,dx*dx+dy*dy)*(.7+.16*w+.17*grain[k]);
     // Start with a shallow taper above the headline, then thicken
     // the same band as it joins the diagonal ridge near the guide.
     const rise=step(.318,.536,u);
     const height=.092+.032*rise+(.005+.009*rise)*w+.005*grain[k];
     const radius=.012+.023*step(.26,.426,u)+.024*rise;
     const extent=step(.236,.464,u)*(1-step(.552,.658,u+.012*w));
     const band=extent*step(1.18,.09,abs(v-height)/radius)*(.70+.13*grain[k]+.15*w);
     const body=ridge+fill*(1-.6*ridge);
     let shape=body+band*(1-sat(body));
     // Thin the horizontal shelf without weakening the bridge below it.
     const shelf=step(.36,.419,u)*(1-step(.575,.652,u));
     shape*=1-.31*shelf*step(.063,.014,abs(v-.098+.009*w));
     // Unequal, chipped facets on the underside of the slope. Use the
     // existing dither cells so they erode together with the main rock.
     if(u>.34&&u<.55&&v>.07&&v<.25){
       const chip=fbm(65*u,38*v,3);
       function outcrop(cx,cy,rx,ry,tilt){
         const a=(u-cx+.006*chip)/rx,b=(v-cy+.009*chip)/ry;
         const face=max(abs(a+.19*b),abs(b+tilt*a),.64*abs(a)+.7*abs(b));
         return step(1.27,.49,face+.14*chip);
       }
       const rock=max(.54*outcrop(.381,.116,.022,.035,-.32),
                      .74*outcrop(.428,.143,.029,.054,.24),
                      .62*outcrop(.489,.174,.021,.045,-.42));
       shape=max(shape,rock*(1+.27*grain[k]+.19*chip));
     }
     // Let the upper ridge break into uneven wisps. Sample the noise in
     // artwork cells, keeping the pockets in place during the idle sway.
     if(u>.389&&u<.673&&v<.205){
       const region=step(.389,.46,u)*(1-step(.592,.673,u));
       const pockets=fbm(u*31+3,v*16-2,3);
       const flecks=rand(cx+203,cy+73)-.5;
       const depth=v+.059*pockets+.024*flecks;
       const thin=(1-step(.047,.174,depth))*(1-step(.16,.205,v));
       shape*=1-.82*region*thin;
     }
     crest[k]=shape;
   }
   patch[k]=group ? .25*(r-.41) : 0;
   erosion[k]=.19*rand(a,b)+.34*rand(cx>>2,cy>>2)+.29*screen[k]+.18*rand(cx,cy);
 }
 const trajectory=[];
 for(let i=0,sum=0;i<=1440;i++){
   const x=i-120-center*W;
   sum+=1+2.75*exp(-sq((x+97)/103))-.43*step(-10,78,x);
   trajectory[i]=sum;
 }
 function streamX(q){
   let a=0,b=1440;
   q*=trajectory[b];
   while(b-a>1){let mid=(a+b)>>1;if(trajectory[mid]<q)a=mid;else b=mid}
   return a+(q-trajectory[a])/(trajectory[b]-trajectory[a])-120;
 }
 const mids=new Float32Array(W),gaps=new Float32Array(W);
 // Nearest painted cell on either side of the channel, in artwork pixels.
 // Sample the entire particle square, with a guard for scaled canvas filtering.
 const ceiling=new Int16Array(W),floorY=new Int16Array(W);
 let clearChannel=true;
 function clearance(x,y,rx,ry){
   if(clearChannel)return Infinity;
   const left=max(0,floor(x-rx-1)),right=min(W-1,floor(x+rx+1));
   let top=-H,bottom=2*H;
   for(let i=left;i<=right;i++){
     top=max(top,ceiling[i]);bottom=min(bottom,floorY[i]);
   }
   return min(y-top,bottom-y)-ry-1;
 }
 const edge=new Float32Array(W),scales=new Float32Array(W);
 function draw(canvas,t,progress,refresh,textRight=.425){
   const c=canvas.getContext('2d'),phase=t*TAU/24;
   const erode=sat(progress);
   const release=step(.168,1.114,progress);
   const a=sin(phase),b=cos(phase),drift=sin(phase*2);
   const x0=center*W,y0=cfg.y*7.2;

   const intensity=cfg.cloud/100;

   const tilt=Math.tan(cfg.angle*PI/180);
   const fadeIn=.33+shift*.5,fadeOut=.61+shift*.5;
   for(let i=0;i<W;i++){
     const x=i-x0,r=abs(x);
     mids[i]=y0+x*tilt+24*sin(x*.011+.42*a)+7*cos(x*.017+.45*b)+4*a;
     gaps[i]=32+5*b+H*.35*(1-exp(-sq(x/(x<0?228:265))));
     edge[i]=step(fadeIn,fadeOut,i/W);
     scales[i]=.13+.91*step(20,258,r);
   }
   clearChannel=erode>=1;
   if(refresh && !clearChannel){
     // Both banks open at the same point the stream passes through.
     // Follow the idle vertical sway rather than using a fixed screen point.
     const neckY=mids[Math.round(x0)];
     ceiling.fill(-H);floorY.fill(2*H);
     pixels.fill(0);
     for(let j=0;j<H;j++){
       const y=j/H,dy2=sq(j-neckY);
       const under=step(.61,.96,y);

       // Feather the upper edge around the headline, leaving the throat fixed.
       const clear=max(.059,textRight-.33)*(1-step(.33,.53,y));
       const safeTop=1-step(.183,.257,y);
       const start=max(0,floor((fadeIn-.28*under)*W));
       for(let i=start,k=start+j*W;i<W;i++,k++){
         const x=i/W;
         const v=(j-mids[i])/H;
         const z=grain[k],f=scales[i],m=abs(v)-gaps[i]/H;
         const sway=.022*(a*(x*2-1)+b*(y*2-1)+drift*z);
         let inner=m+.032+z*(.038+.25*f)+sway*.66;
         let gate=edge[i];
         {
           inner+=under*(.19+.07*z);
           gate=max(gate,under*step(.005,.57,x));
           if(v<0){
             gate*=step(.60,.78,x-shift+.038*z-clear)*step(.05,.31,y);
           }
         }
         const rim=y<.5&&crest[k]>.006 ? crest[k]*max(safeTop,step(textRight+.012,textRight+.115,x+.02*z)) : 0;
         if((inner<-.05||gate<.002)&&!rim)continue;
         let value=step(-.033,.095,inner)*(.83-.68*m+.65*z+.09*a*v+.17*(x-.65));
         value*=step(-.04,.052,m+under*.27);
         if(v>0)value*=step(.42,.64,x-shift)+.58*(1-step(.42,.64,x-shift));
         value=sat(max(value*gate,rim*(1+sway*5)));
         if(value<.002)continue;
         value=sat(value+patch[k]*step(0,.25,value));
         // Distance controls the order. Grain only breaks up the moving
         // front, so isolated dots cannot vanish early at the outer edges.
         if(erode>0){
           const distance=Math.sqrt(sq(i-x0)+dy2);
           const spread=.015+.23*step(65,265,distance);
           const texture=erosion[k]-.5+.24*max(-1,min(1,z));
           const onset=max(0,min(.89,(distance-27)/705+texture*spread));
           if(erode>=onset+.11)continue;
           if(erode>onset)value*=1-step(onset,onset+.11,erode);
         }
         const l=sat(value*intensity);
         const u=.18*l+.82*floor(2*l+screen[k])*.5;
         const level=floor(255*u);
         pixels[k]=ramp[level];
         if(level){
           if(v<0)ceiling[i]=j+1;
           else if(j<floorY[i])floorY[i]=j;
         }
       }
     }
     sc.putImageData(bitmap,0,0);
   }
   c.save();c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
   c.fillStyle='rgb(250,250,250)';c.fillRect(0,0,W,H);
   if(erode<1){
     c.globalAlpha=.30;
     c.drawImage(scratch,0,0);
   }
   c.fillStyle='rgb(22,22,22)';
   // Incomplete construction lines and small square registration marks.
   c.globalAlpha=.22*(1-release);c.setLineDash([2,5]);c.lineWidth=.8;c.strokeStyle='rgb(21,21,21)';
   const x1=guides.left,x2=guides.right,y1=216,y2=612;
   c.beginPath();
   c.moveTo(x1,0);c.lineTo(x1,H);c.moveTo(x2,46);c.lineTo(x2,673);
   for(const y of [y1,y2]){c.moveTo(x1-72,y);c.lineTo(W,y)}
   c.stroke();c.setLineDash([]);c.globalAlpha=.70*(1-release);
   for(const x of [x1,x2])for(const y of [y1,y2]){
     c.fillRect(x-6,y-.72,12,1.44);c.fillRect(x-.72,y-6,1.44,12)
   }
   c.restore()
 }
 return {draw,streamX,mids,gaps,cfg,guides,setTone,clearance};
}
