const clamp=x=>Math.max(0,Math.min(x,1));
export function smooth(a,b,n){let k=clamp((n-a)/(b-a));return k*k*(3-2*k)}
function hash(i,j){
 let h=Math.imul(i,374761393)+Math.imul(j,668265263);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
const matrix=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
// Extend the print past the opening. Its density reaches zero before
// the canvas boundary, including while the opening is only a few pixels.
const padX=21,padY=9;

export function prepareDither(grain,width,height,palette=['#a46565','#302727']){
 const ctx=grain.getContext('2d');
 grain.width=(width+2*padX)*2;grain.height=(height+2*padY)*2;
 Object.assign(grain.style,{width:grain.width/2+'px',height:grain.height/2+'px',right:-padX+'px',top:-padY+'px'});
 ctx.setTransform(2,0,0,2,2*padX,2*padY);
 return (t,opening=width)=>{
   ctx.clearRect(-padX,-padY,width+2*padX,height+2*padY);
   if(t===0||t===1)return;
   const strength=smooth(0,.17,t)*(1-smooth(.55,.97,t));
   // Keep the dots anchored to Contact as the bar grows to the left.
   for(let i=0;i<(opening+2*padX)/3;i++)for(let j=0;j<(height+2*padY)/3;j++){
     const x=width+padX-3*(i+1),y=j*3-padY;
     const r=hash(i,j),block=hash(i>>2,j>>2);
     const u=width-x-1.5,v=y+1.5;
     const left=opening-u+6*Math.sin(v*.19+t*6)+4*Math.sin(v*.41-t*3);
     const right=u+5*Math.sin(v*.22-t*4);
     const vertical=Math.min(v,height-v)+3*Math.sin(u*.11+v*.17+t*5);
     const fade=smooth(-10,26,left)*smooth(-10,24,right)*smooth(-5,15,vertical);
     if(!fade)continue;
     const edge=1-smooth(.06,.48,Math.abs(u/width-t));
     const den=(.38+.17*block+.12*Math.sin(x*.047+y*.09+t*4)+.36*edge)*Math.sqrt(fade);
     if(den<.54*matrix[(i%4)+4*(j%4)]/16+.46*r)continue;
     ctx.fillStyle=block<.55?palette[0]:palette[1];
     ctx.globalAlpha=strength*(.22+.61*den)*Math.sqrt(fade);
     const size=r<.1?3:r<.72?2:1;ctx.fillRect(x,y,size,size);
   }
 };
}
