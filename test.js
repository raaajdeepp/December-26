const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {grade,blank,looks,radius}=require('./engine');
const {archive,formatStamp}=require('./export');
assert.equal(formatStamp('2026-01-18'),"18th Jan '26");
for(const day of ['1st','2nd','3rd','11th','12th','13th','21st','22nd','23rd','31st']){
 assert.equal(formatStamp('2005-12-'+parseInt(day,10).toString().padStart(2,'0')),day+" Dec '05");
}
function sample(width,height){
 return {width,height,data:Uint8ClampedArray.from({length:width*height*4},(_,i)=>i%4===3?255:(i*31+(i>>5))%256)};
}
const hash=src=>createHash('sha256').update(src.data).digest('hex');
const render=id=>grade(sample(193,231),0,231,{...blank(),id});
assert.equal(hash(render(0)),hash(sample(193,231)));
assert.equal(hash(render(2)),'9c2714412e1f5dcccbb2711720e3fb32b385d1aaf36e8740c72750ba43ddcf15');
assert.equal(new Set(looks.map((_,id)=>hash(render(id)))).size,20);
const additions=['Black Grain','Shadow 1','Shadow 2'];
assert.deepEqual(looks.slice(-3).map(row=>row[0]),additions);
const [black,soft,bright]=additions.map(name=>looks.findIndex(row=>row[0]===name));
for(const id of [black,soft,bright]){
 assert.equal(hash(grade(sample(193,231),0,231,{...blank(),id,strength:0})),hash(render(0)));
}
const gray=render(black).data;
for(let i=0;i<gray.length;i+=4){
 assert.equal(gray[i],gray[i+1]);
 assert.equal(gray[i],gray[i+2]);
}
function midtone(id){
 return grade({width:1,height:1,data:new Uint8ClampedArray([128,128,128,255])},0,1,{...blank(),id,grain:-100}).data;
}
const dim=midtone(soft),lit=midtone(bright);
for(const rgb of [dim,lit])assert.ok(rgb[0]>rgb[1] && rgb[1]>rgb[2]);
assert.ok(lit[1]>dim[1]+15);
const romantic=looks.findIndex(([name])=>name==="Red Romantic");
assert.ok(romantic>0);
const neutral={width:1,height:1,data:new Uint8ClampedArray([128,128,128,255])};
const [r,g,b]=grade(neutral,0,1,{...blank(),id:romantic}).data;
assert.ok(r>g+80 && g>b+15);
assert.equal(hash(grade(sample(193,231),0,231,{...blank(),id:romantic,strength:0})),hash(render(0)));
const w=237,h=1050,src=sample(w,h),pad=2*radius(w,h)+1;
for(let id=0;id<looks.length;id++){
 const config={...blank(),id,bloom:20,halation:40,contrast:-9,grain:12,temperature:13};
 const reference=grade(sample(w,h),0,h,config);
 for(let y=0;y<h;y+=512){
  const start=Math.max(0,y-pad),end=Math.min(h,y+512+pad),length=Math.min(512,h-y);
  const strip={width:w,height:end-start,data:src.data.slice(start*w*4,end*w*4)};
  grade(strip,start,h,config);
  assert.deepEqual(strip.data.slice((y-start)*w*4,(y-start+length)*w*4),reference.data.slice(y*w*4,(y+length)*w*4));
 }
}
archive([['one.png',new Blob(['one'])],['two.png',new Blob(['two'])]]).then(async blob=>{
 const bytes=Buffer.from(await blob.arrayBuffer());
 assert.equal(bytes.readUInt32LE(),0x04034b50);
 assert.equal(bytes.readUInt16LE(bytes.length-12),2);
 assert.equal(bytes.readUInt32LE(bytes.readUInt32LE(bytes.length-6)),0x02014b50);
 console.log('Passed: identity, Holiday CCD, 20 unique outputs, Red Romantic tone and intensity, strip consistency, ZIP structure.');
});
