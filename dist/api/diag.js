export default async function handler(req,res){
 const {get,put,head,del}=await import('@vercel/blob')
 const f='diag/etag-test.bin',o={access:'private',addRandomSuffix:false,contentType:'application/octet-stream',allowOverwrite:true},out={}
 const t=async(k,fn)=>{try{out[k]=await fn()}catch(e){out[k]='XATO '+e.constructor.name+' '+e.message.slice(0,200)}}
 await put(f,Buffer.alloc(1100,7),o)
 const g=(await get(f,{access:'private',useCache:false})).blob.etag,h=(await head(f)).etag
 out.getEtag=g;out.headEtag=h
 await t('putWithGet',async()=>{await put(f,Buffer.alloc(1100,8),{...o,ifMatch:g});return 'ok'})
 const h2=(await head(f)).etag
 await t('putWithHead',async()=>{await put(f,Buffer.alloc(1100,9),{...o,ifMatch:h2});return 'ok'})
 await t('stale',async()=>{await put(f,Buffer.alloc(1100,9),{...o,ifMatch:h2.replace(/[0-9a-f]/,'x')});return 'ok'})
 await del(f)
 res.status(200).json(out)
}
