'use strict';// Teste isolado: node demo-server.js -> http://localhost:3300
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const srv=http.createServer((req,res)=>{let u=new URL(req.url,'http://x').pathname;if(u==='/')u='/a/corrida.html';const m=/^\/a\/([a-z0-9-]+\.(html|js|css))$/.exec(u);const f=m&&path.join(__dirname,'a',m[1]);
 if(!f||!fs.existsSync(f)){res.writeHead(404);return res.end('404');}res.writeHead(200,{'Content-Type':{html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css'}[m[2]]});fs.createReadStream(f).pipe(res);});
require('./corrida').attach(srv);srv.listen(process.env.PORT||3300,()=>console.log('http://localhost:'+(process.env.PORT||3300)));
