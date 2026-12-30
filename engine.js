// Parameters: shadow lift, midtones, shoulder, saturation, warmth RGB,
// shadow RGB, contrast, corner falloff, grain, bloom, halation.
const looks = [
 ['Original',0,0,0,1,0,0,0,0,0,0,0,0,0,0,0],
 ['Olive Gold',24,6,14,.82,13*.62,5*.62,-20*.62,1,5,-5,0,17,27,24,0],
 ['Holiday CCD',16,-5,19,1.07,14*.68,7*.68,-30*.68,-3,5,4,11,27,53,20,0],
 ['Peach Lights',15,10,7,.93,23*.72,3*.72,-19*.72,6,-1,1,0,10,18,65,0],
 ['Kodak Gold 200',15,5,13,1.06,12,5,-15,0,3,4,8,12,31,17,23],
 ['Kodak Portra 400',21,9,10,.88,9,1,-5,4,2,2,-3,7,21,26,12],
 ['Fujifilm Superia',10,-2,9,1.12,-5,4,1,-4,5,9,13,14,35,8,8],
 ['Japanese Summer',24,16,4,.91,-6,5,9,-4,4,9,-7,3,15,39,6],
 ['Vintage Digicam',15,0,16,1.13,3,5,-7,0,4,6,16,29,46,14,9],
 ['Y2K Flash',6,12,1,1.09,3,-3,8,3,0,7,24,43,25,19,6],
 ['Korean Café',24,11,14,.71,8,4,-6,4,2,1,-6,7,12,23,4],
 ['Cinematic Seoul',9,-9,14,.88,5,-2,-7,-8,7,14,19,31,22,12,41],
 ['Paris Romance',20,6,16,.83,13,-3,2,8,-2,3,4,19,30,37,25],
 ['Disposable Camera',12,0,11,1.16,9,5,-9,-4,6,1,19,46,69,15,37],
 ['Pinterest Soft Glow',25,13,3,.86,7,0,2,4,1,6,-9,4,12,76,29],
 ['Classic Polaroid',34,-4,22,.77,9,5,-14,1,6,7,9,32,44,22,12],
 ['Red Romantic',5,-14,8,.94,48,-21,-40,17,-4,-2,26,33,12,38,56],
 ['Black Grain',16,-6,22,0,0,0,0,0,0,0,22,24,88,36,0],
 ['Shadow 1',18,-18,19,.78,12,3,-13,9,0,-3,21,39,49,51,12],
 ['Shadow 2',12,4,9,1.08,10,2,-11,8,-1,1,26,24,32,33,16]
];
const blank=()=>({id:0,strength:100,exposure:0,contrast:0,saturation:0,temperature:0,shadows:0,highlights:0,grain:0,bloom:0,halation:0,vignette:0,date:''});
const clamp=x=>Math.min(1,Math.max(0,x));
function radius(w,h){return Math.max(2,Math.round(Math.max(w,h)/175))}

// Two separable box passes. Overlap the export strips by twice the radius.
function diffuse(light,w,h,r){
 const tmp=new Float32Array(w*h);
 for(let pass=0;pass<2;pass++){
  for(let y=0;y<h;y++){
   let s=0,j=y*w;
   for(let x=-r;x<w;x++){
    if(x+r<w)s+=light[j+x+r];
    if(x>r)s-=light[j+x-r-1];
    if(x>=0)tmp[j+x]=s/(1+Math.min(r,x)+Math.min(r,w-1-x));
   }
  }
  for(let x=0;x<w;x++){
   let s=0;
   for(let y=-r;y<h;y++){
    if(y+r<h)s+=tmp[(y+r)*w+x];
    if(y>r)s-=tmp[(y-r-1)*w+x];
    if(y>=0)light[y*w+x]=s/(1+Math.min(r,y)+Math.min(r,h-1-y));
   }
  }
 }
}
function grade(src,y0,H,s){
 const {width:w,height:h,data:a}=src;
 const [,lift,midpoint,roll,sat,wr,wg,wb,sr,sg,sb,curve,fall,grain,bloom,halo]=looks[s.id];
 const mix=s.id?s.strength/100:0, exp=2**(s.exposure/100), contrast=2**(s.contrast/100);
 const noise=clamp((grain*mix+s.grain)/100), glow=clamp((bloom*mix+s.bloom)/100);
 const red=clamp((halo*mix+s.halation)/100), edge=100*clamp((fall*mix+s.vignette)/100);
 const r=radius(w,H),soft=Math.max(1,Math.round(r/8)),L=new Float32Array(w*h);
 const light=new Float32Array(w*h);
 for(let p=0;p<w*h;p++){
  const k=p*4,l=L[p]=.24*a[k]+.68*a[k+1]+.08*a[k+2];
  light[p]=Math.max(0,(l-174)/81)**2*a[k+3]/255;
 }
 if(glow||red)diffuse(light,w,h,r);
 for(let y=0;y<h;y++){
  let seed=Math.imul(y+y0+1,2654435761),dy=((y+y0+.5)/H-.5)**2;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let x=0;x<w;x++){
   const p=y*w+x,k=p*4,R=a[k],G=a[k+1],B=a[k+2],l=L[p],t=l/255,mid=4*t*(1-t),sh=(1-t)**4;
   if(!a[k+3]||(s.id>0&&s.id<=3&&Math.max(R,G,B)<3&&!s.shadows&&!s.exposure&&!s.contrast&&!s.temperature))continue;
   const d=(((x+.5)/w-.5)**2+dy)*2;
   const blur=x>=soft&&x<w-soft&&y>=soft&&y<h-soft?((L[p-soft]+L[p+soft]+L[p-soft*w]+L[p+soft*w])*.25-l)*.17:0;
   const grainValue=(rand()+rand()+rand()-1.5)*noise*(9+10*mid);
   const haze=glow*light[p]*(1-t)*(s.id===3?108:75), halation=red*light[p]*(1-t)*155;
   const v=l+mix*(lift*sh+midpoint*mid-roll*t**5+curve*mid*(2*t-1)+blur);
   const value=(v*exp-128)*contrast+128+s.shadows*.64*(1-t)**2+s.highlights*.64*t*t-edge*d*d*t+grainValue;
   // Neutral film grain and bloom, without the colour-specific corrections below.
   if(sat===0){
    const mono=value+haze, color=clamp(1-mix+s.saturation/100);
    const tint=s.temperature*.37*(.45+mid);
    a[k]=mono+color*(R-l)+tint+halation;
    a[k+1]=mono+color*(G-l)+halation*.19;
    a[k+2]=mono+color*(B-l)-tint;
    continue;
   }
   const green=clamp((G-Math.max(R,B))/40),skin=clamp((R-B)/100);
   const chroma=(1+mix*(sat-1-.09*green-.08*skin))*(1+s.saturation/100);
   const heat=mix*(1-.5*skin)*(mid+.85*t),temp=s.temperature*.37*(.45+mid);
   a[k]=value+chroma*(R-l)+wr*heat+mix*(green*9+sr*sh)+haze*1.22+temp+halation;
   a[k+1]=value+chroma*(G-l)+wg*heat+mix*sg*sh+haze+halation*.19;
   a[k+2]=value+chroma*(B-l)+wb*heat+mix*(sb*sh-green*4)+haze*.84-temp;
  }
 }
 return src;
}
if(typeof module!=='undefined')module.exports={looks,blank,grade,radius};
