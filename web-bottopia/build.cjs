'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');

// Publish only web assets. The release directory also versions relative module imports.
const files = fs.readdirSync(__dirname,{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile())
  .map(f=>path.relative(__dirname,path.join(f.parentPath,f.name)).split(path.sep).join('/'))
  .filter(name=>name==='index.html'||/^[\w-]+\.(?:css|js|webp|jpg|mp4|woff2|txt|svg)$/.test(name)||/^downloads\/[\w.-]+\.webloc$/.test(name))
  .sort();
const digest = createHash('sha256');
for(const file of [...files,'build.cjs'])digest.update(file).update(fs.readFileSync(path.join(__dirname,file)));
const release=digest.digest('hex').slice(0,14);
const base='/boto/'+release+'/';
const out=path.join(__dirname,'../public/boto',release);
const included=new Set(files);
function rewrite(source){
 return source.replace(/(["'`(])\/((?:downloads\/)?[\w-]+\.(?:css|js|webp|jpg|mp4|woff2|txt|svg|webloc))(?=["'`)?#])/g,(_,prefix,name)=>{
  if(!included.has(name))throw Error('Missing public resource '+name);
  return prefix+base+name;
 });
}
for(const file of files){
 const src=path.join(__dirname,file);
 const dest=file==='index.html'?path.join(__dirname,'index.generated.html'):path.join(out,file);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 if(/\.(?:css|js|html)$/.test(file))fs.writeFileSync(dest,rewrite(fs.readFileSync(src,'utf8')));
 else fs.copyFileSync(src,dest);
}
console.log('Bottopia',release,files.length,'files');
