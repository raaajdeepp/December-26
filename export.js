function formatStamp(date){
 const [year,month,day]=date.split('-');
 const d=Number(day);
 const suffix=d>=11&&d<=13?'th':(['th','st','nd','rd'][d%10]||'th');
 const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 return d+suffix+' '+months[Number(month)-1]+" '"+year.slice(-2);
}
function stamp(g,date){
 if(!date)return;
 const {width:w,height:h}=g.canvas,u=Math.min(w,h);
 g.save();
 g.font='bold '+u*.038+'px monospace';
 g.textAlign='right';g.fillStyle='#ffad4d';g.shadowColor='#a32e08';g.shadowBlur=u*.006;
 g.fillText(formatStamp(date),w-u*.05,h-u*.05);
 g.restore();
}
async function renderFull(image,state,progress,format="png"){
 const canvas=document.createElement('canvas');
 const w=canvas.width=image.naturalWidth||image.width,h=canvas.height=image.naturalHeight||image.height;
 const pad=2*radius(w,h)+1,g=canvas.getContext('2d',{willReadFrequently:true});
 try{
  g.drawImage(image,0,0);
  let carry=null;
  for(let y=0;y<h;y+=512){
   const start=Math.max(0,y-pad),end=Math.min(h,y+512+pad),len=Math.min(512,h-y);
   const src=g.getImageData(0,start,w,end-start);
   // Restore original pixels above this strip before running the blur.
   if(carry)src.data.set(carry);
   carry=src.data.slice(Math.max(0,y+len-pad-start)*w*4,(y+len-start)*w*4);
   g.putImageData(grade(src,start,h,state),0,start,0,y-start,w,len);
   progress(Math.round((y+len)/h*100));
   await new Promise(resolve=>setTimeout(resolve,0));
  }
  stamp(g,state.date);
    const jpeg = format === "jpg";
    if (jpeg) {
      // Composite behind the graded image so transparent areas export as white.
      g.globalCompositeOperation = "destination-over";
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
    }
    const blob = await new Promise((resolve) =>
      jpeg ? canvas.toBlob(resolve, "image/jpeg", 0.95) : canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) throw Error("Image exceeds browser export limits.");
    if (jpeg && blob.type !== "image/jpeg") throw Error("JPG unavailable. Try PNG.");
  return blob;
 }finally{canvas.width=0}
}

// Store image bytes without recompressing. Standard ZIP32, UTF-8 entry names.
const crcTable=Uint32Array.from({length:256},(_,v)=>{
 for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);
 return v;
});
async function archive(entries){
 const parts=[],directory=[];
 let offset=0,total=0;
 function record(size,fields){
  const view=new DataView(new ArrayBuffer(size));
  for(const [index,value,bytes] of fields)bytes===4?view.setUint32(index,value,true):view.setUint16(index,value,true);
  return view.buffer;
 }
 for(const [name,blob] of entries){
  const filename=new TextEncoder().encode(name),size=blob.size;
  let crc=-1;
  for(const b of new Uint8Array(await blob.arrayBuffer()))crc=crcTable[(crc^b)&255]^(crc>>>8);
  crc=~crc;
  const shared=[[4,20],[6,2048],[12,33],[14,crc,4],[18,size,4],[22,size,4],[26,filename.length]];
  parts.push(record(30,[[0,0x04034b50,4],...shared]),filename,blob);
  directory.push(record(46,[[0,0x02014b50,4],[4,20],...shared.map(([i,v,n])=>[i+2,v,n]),[42,offset,4]]),filename);
  total+=46+filename.length;offset+=30+filename.length+size;
  if(offset+total+22>0xffffffff||entries.length>65535)throw Error('ZIP limit exceeded. Select a smaller batch.');
 }
 const tail=record(22,[[0,0x06054b50,4],[8,entries.length],[10,entries.length],[12,total,4],[16,offset,4]]);
 return new Blob([...parts,...directory,tail],{type:'application/zip'});
}
if(typeof module!=='undefined')module.exports={archive,renderFull,formatStamp};
