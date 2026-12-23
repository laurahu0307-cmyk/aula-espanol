import {createReadStream} from 'node:fs';
import {mkdir,open,rename} from 'node:fs/promises';
for (const [id,count] of [['A2-002',2],['B2-002',18]]) {
 const dir=new URL('./assets/'+id+'/',import.meta.url);
 await mkdir(dir,{recursive:true});
 const tmp=new URL('video.mp4.tmp',dir);
 const out=await open(tmp,'w');
 try {
  for(let i=0;i<count;i++){
   const part=new URL('./'+id+'-video-'+String(i).padStart(2,'0')+'.bin',import.meta.url);
   for await(const chunk of createReadStream(part)) await out.writeFile(chunk);
  }
 } finally {await out.close()}
 await rename(tmp,new URL('video.mp4',dir));
 console.log('Prepared '+id);
}
