'use strict';
// Production distribution of the Studio source. Preserve script scopes/order and
// IndexedDB keys from the reviewed local edition while serving media on demand.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {Script} = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const out = path.join(__dirname,'../public/boto');
fs.mkdirSync(out,{recursive:true});
const publish = (file,content)=>{
 const version = createHash('sha256').update(content).digest('hex').slice(0,12);
 const name = path.basename(file).replace(/(\.[^.]+)$/, '-'+version+'$1');
 fs.writeFileSync(path.join(out,name),content);
 return '/boto/'+name;
};
const asset = file => publish(file, fs.readFileSync(path.join(__dirname,file)));
const media = Object.fromEntries(Object.entries(require('./media.json')).map(([key,val])=>[key,asset(val.file)]));
const fonts=[['type','Pretendard','100 900','normal'],['dm','DM',800,'normal'],['bodoni','Bodoni',600,'italic'],['barlow','Barlow',800,'italic']];
const fontCss = fonts.map(([file,name,weight,style])=>'@font-face{font-family:'+name+';font-weight:'+weight+';font-style:'+style+';font-display:swap;src:url('+asset('assets/'+file+'.woff2')+') format("woff2")}').join('\n');
const licenses = ['dmsans','barlowcondensed','bodonimoda','pretendard-license','lucide-license'].map(x=>read('assets/'+x+'.txt')).join('\n');
const palette={d6ff63:'80b1ff',def996:'acd0ff',a9da3a:'6ba7ff',718847:'496eaa','364127':'233858','151b09':'0c1c33',e3fa41:'80b1ff','282f1e':'16243d'};
const theme = str => str.replace(/#(d6ff63|def996|a9da3a|718847|364127|151b09|e3fa41|282f1e)/gi,(_,key)=>'#'+palette[key.toLowerCase()]);
const sources = (order,ext) => order.split(' ').map(x=>read(x+'.'+ext)).join('\n');
const css = publish('studio.css',fontCss+'\n'+theme(sources('ui graph direct batch edition create seven polish8 ads8 editor8 prompt9 sales9 campaign9 creative9 home9 front10 profile studio10 ads10 canvas10 home11 lab11 works11 models11 final11 ads12 handoff12 layout14 studio14 adfilm14 flight14 local production','css')));
const application = sources('app ads direct batch results sales9 edition intent create library boto agent home9 profile front10 ads10 home11 lab11 works11 models11 ads12 studio14 adfilm14 flight14 local handoff','js');
const js = theme([
 'const catalog7='+read('models.json')+',icons='+read('icons.json')+',raw='+JSON.stringify(media),
 read('renderer.js'),read('prompt9.js'),read('graph.js').replaceAll('bot7.graph.', 'bot8.graph.'),application,'init()'
].join('\n;\n')).replace(/bot(8|9|11|14)\./g,'bot15.').replaceAll('BottopiaV9LocalRequests','BottopiaV15LocalRequests').replaceAll('bottopia.batch.v6','bottopia.batch.v15').replaceAll('bottopiaStudioPrototypeV8','bottopiaStudioPrototypeV15');
new Script(js);
const bundle = publish('studio.js',js);
const html = read('index.html').replace('STUDIO_CSS',css).replace('STUDIO_JS',bundle).replace('STUDIO_COVER',media.look4).replace('STUDIO_LICENSES',publish('licenses.txt',licenses));
fs.writeFileSync(path.join(__dirname,'index.generated.html'),html);
console.log('Studio assets',css,bundle,Object.keys(media).length,'media files');
