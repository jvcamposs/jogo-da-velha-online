const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const GAMES=require('./games');
const PORT=process.env.PORT||3000,PUB=path.join(__dirname,'public');
const rooms=new Map();
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.ico':'image/x-icon','.webp':'image/webp'};
const BOTS=['Ana','Beto','Caio','Duda','Enzo','Fê','Gabi','Hugo','Iara','Juca'];
function newCode(){let c;do{c=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('')}while(rooms.has(c));return c}
const newId=()=>crypto.randomBytes(9).toString('hex');
const clean=(s,n=16)=>String(s||'').replace(/[<>&"']/g,'').trim().slice(0,n)||'Jogador';
function json(res,code,o){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(o))}
function readBody(req){return new Promise(r=>{let d='';req.on('data',c=>{d+=c;if(d.length>2e5)req.destroy()});req.on('end',()=>{try{r(JSON.parse(d||'{}'))}catch{r({})}})})}
function info(room,pid){
  const G=GAMES[room.game],idx=room.players.findIndex(p=>p.id===pid);
  let view=null;if(room.state){try{view=G.view(room.state,idx)}catch(e){console.error(e);view={error:String(e)}}}
  return{code:room.code,game:room.game,gameName:G.name,min:G.min,max:G.max,counts:G.counts||null,v:room.v,you:idx,host:room.host===pid,started:!!room.state,
    players:room.players.map(p=>({name:p.name,bot:!!p.bot,online:!!p.bot||Date.now()-p.seen<9000})),view};
}
function startGame(room){const G=GAMES[room.game];room.state=G.init(room.players.length,room.opts||{},room.players.map(p=>p.name));room.v++}
async function api(req,res,url){
  const route=url.pathname.slice(5);
  if(req.method==='GET'&&route==='games')return json(res,200,Object.values(GAMES).map(g=>({id:g.id,name:g.name,min:g.min,max:g.max,cat:g.cat,icon:g.icon,desc:g.desc,counts:g.counts||null})));
  if(req.method==='GET'&&route==='state'){
    const room=rooms.get(String(url.searchParams.get('code')||'').toUpperCase());if(!room)return json(res,404,{error:'Sala não encontrada'});
    const pid=url.searchParams.get('pid');const p=room.players.find(x=>x.id===pid);if(p)p.seen=Date.now();room.touched=Date.now();
    return json(res,200,info(room,pid));
  }
  if(req.method!=='POST')return json(res,405,{error:'Método inválido'});
  const b=await readBody(req);
  if(route==='create'){
    const G=GAMES[b.game];if(!G)return json(res,400,{error:'Jogo inválido'});
    const code=newCode(),pid=newId();
    rooms.set(code,{code,game:b.game,host:pid,players:[{id:pid,name:clean(b.name),seen:Date.now()}],state:null,v:1,opts:b.opts||{},touched:Date.now()});
    return json(res,200,{code,pid});
  }
  const room=rooms.get(String(b.code||'').toUpperCase());if(!room)return json(res,404,{error:'Sala não encontrada. Confira o código.'});
  room.touched=Date.now();const G=GAMES[room.game];
  const me=room.players.findIndex(p=>p.id===b.pid),isHost=room.host===b.pid;
  if(route==='join'){
    if(me>=0)return json(res,200,{code:room.code,pid:b.pid});
    if(room.state)return json(res,400,{error:'A partida já começou. Peça ao anfitrião para voltar à sala.'});
    if(room.players.length>=G.max)return json(res,400,{error:'Sala cheia'});
    const pid=newId();room.players.push({id:pid,name:clean(b.name),seen:Date.now()});room.v++;return json(res,200,{code:room.code,pid});
  }
  if(route==='bot'){
    if(!isHost)return json(res,403,{error:'Só o anfitrião adiciona bots'});if(room.state)return json(res,400,{error:'Partida em andamento'});
    if(room.players.length>=G.max)return json(res,400,{error:'Sala cheia'});
    const used=new Set(room.players.map(p=>p.name));const nm=BOTS.find(n=>!used.has('🤖 '+n))||'Bot';
    room.players.push({id:newId(),name:'🤖 '+nm,bot:true});room.v++;return json(res,200,{ok:1});
  }
  if(route==='kick'){
    if(!isHost)return json(res,403,{error:'Só o anfitrião'});if(room.state)return json(res,400,{error:'Partida em andamento'});
    const k=b.idx|0;if(k<=0||k>=room.players.length)return json(res,400,{error:'Jogador inválido'});room.players.splice(k,1);room.v++;return json(res,200,{ok:1});
  }
  if(route==='leave'){if(me>0&&!room.state){room.players.splice(me,1);room.v++}return json(res,200,{ok:1})}
  if(route==='start'||route==='rematch'){
    if(!isHost)return json(res,403,{error:'Só o anfitrião inicia'});
    const n=room.players.length;if(n<G.min)return json(res,400,{error:`Mínimo de ${G.min} jogadores (adicione bots)`});
    if(G.counts&&!G.counts.includes(n))return json(res,400,{error:`Este jogo aceita ${G.counts.join(' ou ')} jogadores`});
    startGame(room);return json(res,200,{ok:1});
  }
  if(route==='lobby'){if(!isHost)return json(res,403,{error:'Só o anfitrião'});room.state=null;room.v++;return json(res,200,{ok:1})}
  if(route==='act'){
    if(me<0)return json(res,403,{error:'Você não está nesta sala'});if(!room.state)return json(res,400,{error:'A partida não começou'});
    if(room.state.busyUntil&&Date.now()<room.state.busyUntil)return json(res,400,{error:'Aguarde a jogada terminar'});
    let err;try{err=G.act(room.state,me,b.a||{})}catch(e){console.error(e);err='Erro interno: '+e.message}
    if(err)return json(res,400,{error:err});room.v++;return json(res,200,{ok:1});
  }
  json(res,404,{error:'Rota inválida'});
}
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://x');
    if(url.pathname.startsWith('/api/'))return await api(req,res,url);
    if(url.pathname==='/favicon.ico'){res.writeHead(204);return res.end()}
    if(url.pathname==='/health')return json(res,200,{ok:true,rooms:rooms.size});
    let p=decodeURIComponent(url.pathname);if(p==='/')p='/index.html';
    const f=path.normalize(path.join(PUB,p));if(!f.startsWith(PUB))return json(res,403,{error:'Proibido'});
    fs.readFile(f,(e,d)=>{if(e){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Não encontrado')}
      res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(d)});
  }catch(e){console.error(e);json(res,500,{error:'Erro interno'})}
});
// motor de bots e temporizadores
setInterval(()=>{const now=Date.now();
  for(const r of rooms.values()){
    if(now-r.touched>4*3600e3){rooms.delete(r.code);continue}
    if(!r.state)continue;const G=GAMES[r.game],s=r.state;
    if(G.tick){try{if(G.tick(s))r.v++}catch(e){console.error(e)}}
    if(s.over||(s.busyUntil&&now<s.busyUntil))continue;
    r.bw=(r.bw||0)+1;if(r.bw<2)continue;
    for(let i=0;i<r.players.length;i++){if(!r.players[i].bot)continue;
      let a=null;try{a=G.bot(s,i)}catch(e){console.error(e)}
      if(a){let err;try{err=G.act(s,i,a)}catch(e){err=e.message}
        if(!err){r.v++;r.bw=0;break}else console.warn('bot',r.game,err)}}
  }},500);
if(require.main===module)server.listen(PORT,()=>console.log('MAISON rodando na porta '+PORT));
module.exports={server,rooms};
