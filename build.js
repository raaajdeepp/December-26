const fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
const html=read('index.html')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace(/<script src="([\w.]+)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>');
fs.mkdirSync('dist',{recursive:true});
if(process.argv.includes('--hosted')){
 const hosted=html
  .replace("connect-src 'none'","connect-src 'self'")
  .replace('</head>',`<script>
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>`);
 fs.writeFileSync('dist/index.html',hosted);
}else{
 fs.writeFileSync('dist/December.html',html);
}
