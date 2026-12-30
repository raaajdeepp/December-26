const $=id=>document.getElementById(id);
const canvas=$('edit'),ctx=canvas.getContext('2d'),before=$('before');
const statusText=text=>$('status').textContent=text;
let state={...blank(),id:2},past=[],future=[],files=[],photo,source,busy=false,paint;
const controls={};
function invalidate(){
 const a=$('download');
 if(a.href)URL.revokeObjectURL(a.href);
 a.removeAttribute('href');a.hidden=true;
}
function record(){
 past.push({...state});if(past.length>75)past.shift();
 future=[];
}
function apply(change){record();Object.assign(state,change);sync()}
function sync(){
 invalidate();
 for(const [key,input] of Object.entries(controls)){
  input.value=state[key];readout(input);
 }
 $('date').value=state.date;
 $('look').textContent=looks[state.id][0];
 $('strengthPanel').hidden=!state.id;
 $('undo').disabled=!past.length;$('redo').disabled=!future.length;
 Array.from($('strip').children).forEach((b,i)=>b.setAttribute('aria-pressed',presetOrder[i]===state.id));
 requestPaint();
}
function requestPaint(){
 cancelAnimationFrame(paint);
 paint=requestAnimationFrame(()=>{
  if(!source)return;
  const copy=new ImageData(new Uint8ClampedArray(source.data),source.width,source.height);
  ctx.putImageData(grade(copy,0,copy.height,state),0,0);
  stamp(ctx,state.date);
 });
}
function readout(input,typing=false){
 input.style.setProperty('--fill',100*(input.valueAsNumber-Number(input.min))/(input.max-input.min)+'%');
 if(!typing)$(input.id+'-value').value=input.id==='exposure'?(input.value/100).toFixed(2):input.value;
}
function slider(key,label,min=-100,max=100){
 const parent=key==='strength'?$('strengthPanel'):$('sliders');
 const scale=key==='exposure'?100:1;
 const unit=key==='exposure'?'EV':key==='strength'?'%':'';
 parent.insertAdjacentHTML('beforeend',`
  <div class="row"><label for="${key}">${label}</label>
   <label class="numeric"><input type="number" id="${key}-value" aria-label="${label} value ${unit}"
    min="${min/scale}" max="${max/scale}" step="${1/scale}">${unit}</label>
  </div><input type="range" min="${min}" max="${max}" id="${key}">`);
 const input=controls[key]=$(key);
 const field=$(key+'-value');
 let editing=false,lastWheel=-Infinity,wheelRecord;
 function update(typing=false,wheel=false){
  if(state[key]!==input.valueAsNumber){
   if(!editing&&(!wheel||wheelRecord!==past.at(-1)||future.length||performance.now()-lastWheel>400))record();
   wheelRecord=wheel?past.at(-1):null;
   editing=!wheel;
   state[key]=input.valueAsNumber;
   invalidate();requestPaint();
   $('undo').disabled=false;$('redo').disabled=true;
  }
  lastWheel=wheel?performance.now():-Infinity;
  readout(input,typing);
 }
 input.oninput=()=>update();
 field.onfocus=()=>field.select();
 field.oninput=()=>{
  if(!Number.isFinite(field.valueAsNumber))return;
  input.value=Math.round(field.valueAsNumber*scale);
  update(true);
 };
 field.onblur=()=>{editing=false;readout(input)};
 field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
 function scrollValue(e){
  if(e.ctrlKey||!e.deltaY)return;
  e.preventDefault();
  input.value=input.valueAsNumber-Math.sign(e.deltaY);
  update(false,true);
 }
 for(const target of [field.parentElement,input]){
  target.addEventListener('wheel',scrollValue,{passive:false});
 }
 input.onchange=input.onblur=()=>editing=false;
 input.ondblclick=()=>apply({[key]:blank()[key]});
}
slider('strength','Intensity',0);
$('sliders').insertAdjacentHTML('beforeend','<h4>Light & colour</h4>');
slider('exposure','Exposure',-200,200);
for(const key of ['contrast','highlights','shadows','saturation','temperature'])slider(key,key[0].toUpperCase()+key.slice(1));
$('sliders').insertAdjacentHTML('beforeend','<h4>Texture & lens</h4>');
for(const key of ['grain','bloom','halation','vignette'])slider(key,key[0].toUpperCase()+key.slice(1));
$('undo').onclick=()=>{if(past.length){future.push(state);state=past.pop();sync()}};
$('redo').onclick=()=>{if(future.length){past.push(state);state=future.pop();sync()}};
$('reset').onclick=()=>apply(blank());
$('date').onchange=e=>apply({date:e.target.value});
$('clear').onclick=()=>apply({date:''});
function fit(){
 const k=Math.min(($('stage').clientWidth-24)/canvas.width,($('stage').clientHeight-24)/canvas.height);
 $('frame').style.width=canvas.width*k+'px';$('frame').style.height=canvas.height*k+'px';
}
const header=document.querySelector('header');
new ResizeObserver(()=>document.documentElement.style.setProperty('--header-height',header.offsetHeight+'px')).observe(header);
new ResizeObserver(fit).observe($('stage'));
$('position').oninput=()=>{
 const x=$('position').value;
 before.style.clipPath='inset(0 '+(100-x)+'% 0 0)';$('split').style.setProperty('--x',x+'%');
};
$('compare').onclick=()=>{
 before.hidden=$('split').hidden=!before.hidden;
 $('compare').setAttribute('aria-pressed',!before.hidden);
 $('position').oninput();
};
// Keep recipe IDs independent of display order.
const featured=[0,1,2,8,15,16,17,18,19];
const presetOrder=[...featured,...looks.map((_,id)=>id).filter(id=>!featured.includes(id))];
function thumbnails(){
 const strip=$('strip'),scroll=strip.scrollLeft;
 strip.replaceChildren();
 const w=168,h=122,k=Math.max(w/canvas.width,h/canvas.height);
 presetOrder.forEach(id=>{
  const [name]=looks[id];
  const button=document.createElement('button'),tile=document.createElement('canvas');
  tile.width=w;tile.height=h;
  const g=tile.getContext('2d');
  g.drawImage(before,(w-k*canvas.width)/2,(h-k*canvas.height)/2,k*canvas.width,k*canvas.height);
  g.putImageData(grade(g.getImageData(0,0,w,h),0,h,{...blank(),id}),0,0);
  button.append(tile,document.createTextNode(name));button.onclick=()=>apply({id});
  strip.append(button);
 });
 strip.scrollLeft=scroll;
}
$('back').onclick=()=>$('strip').scrollBy({left:-$('strip').clientWidth*.82,behavior:'smooth'});
$('next').onclick=()=>$('strip').scrollBy({left:$('strip').clientWidth*.82,behavior:'smooth'});
function display(image){
 photo=image;invalidate();
 const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height,k=Math.min(1,(matchMedia('(max-width: 900px) and (pointer: coarse)').matches?960:1200)/Math.max(w,h));
 before.width=canvas.width=Math.max(1,Math.round(w*k));before.height=canvas.height=Math.max(1,Math.round(h*k));
 const g=before.getContext('2d',{willReadFrequently:true});
 g.drawImage(image,0,0,canvas.width,canvas.height);
 source=g.getImageData(0,0,canvas.width,canvas.height);
 $('info').textContent=w+' × '+h;
 fit();thumbnails();sync();
}
async function decode(f){
 const img=new Image(),url=URL.createObjectURL(f);
 try{img.src=url;await img.decode();return img}
 catch{throw Error('Cannot open '+f.name+'. Try JPEG, PNG or WebP.')}
 finally{URL.revokeObjectURL(url)}
}
function lock(value){if(value)closeFormats();busy=value;$('open').disabled=$('queue').disabled=$('export').disabled=$('batch').disabled=value;$('files').disabled=value;document.querySelector('aside').inert=document.querySelector('article').inert=value}
let index=0;
async function openPhotos(list,i=0){
 if(busy||!list.length)return;lock(true);
 try{
  const image=await decode(list[i]);display(image);
  files=list;index=i;
  $('queue').replaceChildren(...files.map((f,j)=>new Option((j+1)+' · '+f.name,j)));
  $('queue').value=i;
  $('batch').hidden=$('queue').hidden=files.length<2;
  $('batch').textContent='Export all '+files.length+' photos as ZIP';
  statusText(files.length>1?'Shared settings for '+files.length+' photos':files[0].name);
 }catch(e){$('queue').value=index;statusText(e.message)}
 finally{lock(false)}
}
$('open').onclick=()=>$('files').click();
$('files').onchange=e=>{openPhotos(Array.from(e.target.files));e.target.value=''};
$('queue').onchange=e=>openPhotos(files,Number(e.target.value));
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();openPhotos(Array.from(e.dataTransfer.files))};
async function download(all,format){
 if(busy)return;lock(true);invalidate();
 const options={...state},entries=[],count=all?files.length:1;
 try{
  for(let i=0;i<count;i++){
   const j=all?i:index,img=j===index?photo:await decode(files[j]);
   const name=(files[j]?.name||'December-demo').replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'_');
   const blob=await renderFull(img,options,n=>statusText('Rendering '+(i+1)+' / '+count+' · '+n+'%'),format);
   entries.push([(all?(i+1)+'-':'')+name+'-December.'+format,blob]);
  }
  statusText('Preparing download…');
  const a=$('download');a.href=URL.createObjectURL(all?await archive(entries):entries[0][1]);
  a.download=all?'December.zip':entries[0][0];a.hidden=false;a.click();
  statusText(all?'ZIP ready · '+count+' photos':'Full-size '+format.toUpperCase()+' ready');
 }catch(e){statusText(e.message||'Export failed. Try fewer photos.')}
 finally{lock(false)}
}
function closeFormats() {
  for (const picker of document.querySelectorAll(".export-picker")) {
    picker.querySelector(".formats").hidden = true;
    picker.firstElementChild.setAttribute("aria-expanded", "false");
  }
}
for (const id of ["export", "batch"]) {
  const trigger = $(id), picker = trigger.parentElement;
  const menu = $("format-options").content.firstElementChild.cloneNode(true);
  menu.id = id + "-formats";
  picker.append(menu);
  trigger.setAttribute("aria-controls", menu.id);
  trigger.setAttribute("aria-expanded", "false");
  trigger.onclick = () => {
    const opening = menu.hidden;
    closeFormats();
    if (opening) {
      menu.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
    }
  };
  for (const option of menu.querySelectorAll("button")) {
    option.onclick = () => download(id === "batch", option.dataset.format);
  }
  picker.onkeydown = (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      closeFormats();
      trigger.focus();
    }
  };
}
for (const event of ["pointerdown", "focusin"]) {
  document.addEventListener(event, (e) => {
    if (!e.target.closest(".export-picker")) closeFormats();
  });
}

// A generated illustration keeps the demo offline and free of personal photos.
function landscape(){
 const c=document.createElement('canvas');c.width=1600;c.height=1000;
 const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,1000);
 let seed=17;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 ['#486478','#aab6b1','#f7ce9d','#ff9f72','#567782','#244957'].forEach((col,i)=>sky.addColorStop([0,.29,.48,.59,.61,1][i],col));
 g.fillStyle=sky;g.fillRect(0,0,1600,1000);
 const sun=g.createRadialGradient(1060,405,80,1060,405,470);
 sun.addColorStop(0,'#ffcf84b0');sun.addColorStop(1,'#ffb27100');g.fillStyle=sun;g.fillRect(0,0,1600,600);
 g.fillStyle='#fff1c3';g.beginPath();g.arc(1060,405,86,0,7);g.fill();
 for(let i=0;i<3600;i++){
  const y=600+rng()*400,x=rng()*1600;
  g.fillStyle=Math.abs(x-1060)<rng()*(y-380)*.46?'#ffd6968c':'#bcd8d229';
  g.fillRect(x,y,rng()*46+2,rng()*3);
 }
 ['#ab8073','#78666a','#415461','#213943'].forEach((col,j)=>{
  g.fillStyle=col;g.beginPath();g.moveTo(0,610+30*j);
  let drift=0;
  for(let x=0;x<=1600;x+=3){
   drift=.94*drift+(rng()-.5)*10;
   g.lineTo(x,Math.min(609+30*j,430+j*93+Math.sin(x/230+j)*68-Math.abs(x-950)*.18+Math.cos(x/84+j)*28+drift));
  }
  g.lineTo(1600,610+30*j);g.fill();
 });
 function pine(x,y,h){
  g.fillStyle='#122925';g.fillRect(x-h*.012,y-h,h*.024,h);
  for(let i=0;i<90;i++){
   const t=i/90,a=y-h+t*h,b=h*(.02+.16*t)*(.5+rng()*.5);
   g.beginPath();g.moveTo(x,a);g.lineTo(x-b,a+b*.54);g.lineTo(x,a+b*.38);g.lineTo(x+b*(.65+rng()*.35),a+b*.62);g.lineTo(x,a);g.fill();
  }
 }
 for(let i=0;i<170;i++){const x=rng()*1600;pine(x,1030,Math.max(0,710-x*.9, (x-1250)*1.25)*(.45+rng()*.58))}
 return c;
}
display(landscape());
