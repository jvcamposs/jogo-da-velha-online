'use strict';
// WebSocket mínimo (RFC 6455) sem dependências: texto, ping/pong, close.
const crypto=require('crypto');const GUID='258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
function frame(str,op=1){const p=Buffer.from(str);const n=p.length;let h;if(n<126){h=Buffer.alloc(2);h[1]=n;}else if(n<65536){h=Buffer.alloc(4);h[1]=126;h.writeUInt16BE(n,2);}else{h=Buffer.alloc(10);h[1]=127;h.writeBigUInt64BE(BigInt(n),2);}h[0]=0x80|op;return Buffer.concat([h,p]);}
function attach(server,path,onConn){server.on('upgrade',(req,sock)=>{const url=new URL(req.url,'http://x');const key=req.headers['sec-websocket-key'];
 if(url.pathname!==path||!key||String(req.headers.upgrade).toLowerCase()!=='websocket'){sock.destroy();return;}
 const acc=crypto.createHash('sha1').update(key+GUID).digest('base64');sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');sock.setNoDelay(true);
 const ws={open:true,send(o){if(!this.open)return;try{sock.write(frame(typeof o==='string'?o:JSON.stringify(o)));}catch(e){}},close(){if(!this.open)return;this.open=false;try{sock.end(frame('',8));}catch(e){}},onmessage:null,onclose:null,buffered:()=>sock.writableLength};
 let buf=Buffer.alloc(0),frag=[];
 sock.on('data',d=>{buf=Buffer.concat([buf,d]);if(buf.length>1<<20){ws.close();sock.destroy();return;}
  for(;;){if(buf.length<2)return;const fin=buf[0]&0x80,op=buf[0]&15,masked=buf[1]&0x80;let len=buf[1]&127,off=2;
   if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);off=4;}else if(len===127){if(buf.length<10)return;len=Number(buf.readBigUInt64BE(2));off=10;}
   if(len>1<<19){ws.close();sock.destroy();return;}const mo=off;if(masked)off+=4;if(buf.length<off+len)return;let pl=buf.subarray(off,off+len);
   if(masked){const m=buf.subarray(mo,mo+4);pl=Buffer.from(pl);for(let i=0;i<pl.length;i++)pl[i]^=m[i&3];}buf=buf.subarray(off+len);
   if(op===8){ws.close();sock.destroy();return;}if(op===9){try{sock.write(Buffer.concat([Buffer.from([0x8a,pl.length]),pl.subarray(0,125)]));}catch(e){}continue;}if(op===10)continue;
   if(op===1||op===0){frag.push(pl);if(fin){const txt=Buffer.concat(frag).toString('utf8');frag=[];let msg;try{msg=JSON.parse(txt);}catch(e){continue;}if(ws.onmessage)try{ws.onmessage(msg);}catch(e){console.error('ws msg',e.message);}}}}});
 const end=()=>{if(ws._closed)return;ws._closed=true;ws.open=false;if(ws.onclose)ws.onclose();};sock.on('close',end);sock.on('error',end);sock.setTimeout(120000,()=>sock.destroy());onConn(ws,req);});}
module.exports={attach};
