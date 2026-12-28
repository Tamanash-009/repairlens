import {mkdir,cp} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const name of ['index.html','styles.css','src','icons','manifest.webmanifest','sw.js'])await cp(name,'dist/'+name,{recursive:true});
console.log('Static production files copied to dist/');
