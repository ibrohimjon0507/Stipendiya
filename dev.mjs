// Local server that mimics Vercel for dist/. Needs a Postgres DATABASE_URL and a PORTAL_SECRET.
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import control from './dist/api/control.js'
import portal from './dist/api/portal.js'
const root=path.resolve(import.meta.dirname,'dist')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'}
export const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost')
 if(url.pathname.startsWith('/api/')){
  const v1=url.pathname.match(/^\/api\/v1\/([^/]+)$/)
  const chunks=[];for await(const c of req)chunks.push(c)
  const raw=Buffer.concat(chunks),type=req.headers['content-type']||''
  req.query=Object.fromEntries(url.searchParams);if(v1)req.query.path=v1[1]
  req.cookies=Object.fromEntries((req.headers.cookie||'').split('; ').filter(Boolean).map(c=>c.split(/=(.*)/s).slice(0,2)))
  res.status=c=>{res.statusCode=c;return res}
  res.json=x=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(x))}
  res.send=x=>res.end(x)
  try{req.body=type.includes('json')?JSON.parse(raw):type.includes('octet-stream')?raw:undefined}catch{return res.status(400).json({error:'JSON xato'})}
  if(v1)return portal(req,res)
  if(url.pathname==='/api/control')return control(req,res)
  return res.status(404).json({error:'Topilmadi'})
 }
 let p=decodeURIComponent(url.pathname)
 if(/^\/(admin|super-admin)$/.test(p))p='/control.html'
 else if(!path.extname(p))p='/index.html'
 const file=path.join(root,p)
 try{if(!file.startsWith(root))throw 0;const b=await readFile(file);res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(b)}
 catch{res.statusCode=404;res.end()}
})
if(process.argv[1]===import.meta.filename)server.listen(process.env.PORT||8000,'127.0.0.1',()=>console.log('http://localhost:'+(process.env.PORT||8000)))
