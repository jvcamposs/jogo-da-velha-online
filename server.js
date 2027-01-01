'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {games,META}=require('./games-plus');
const live=require('./live');
const rooms=new Map();
const ALPH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const BOTNAMES=['Bia','Caio','Duda','Edu','Fê','Gil','Hugo','Iara','Joca','Kika','Léo'];
const newCode=()=>{let c;do{c=Array.from({length:5},()=>ALPH[crypto.randomInt(ALPH.length)]).join('');}while(rooms.has(c));return c;};
const clean=n=>String(n||'').replace(/[<>&"']/g,'').trim().slice(0,20)||'Jogador';
const names=r=>r.seats.map(s=>s?s.name:null);
function maybeStart(r){const g=games[r.game];if(!r.state&&r.seats.every(Boolean)){r.state=g.create(r.n,names(r));if(g.setNames)g.setNames(r.state,names(r));r.version++;}}
function getRoom(code){const r=rooms.get(String(code||'').toUpperCase());if(!r)throw Error('Sala não encontrada (pode ter expirado)');r.touched=Date.now();const g=games[r.game];if(r.state&&g.tick&&g.tick(r.state))r.version++;return r;}
function seatOf(r,token){const i=r.seats.findIndex(s=>s&&s.token&&s.token===token);if(i<0||!token)throw Error('Credencial inválida: entre novamente na sala');return i;}
function create({game,players,bots,name}){const g=games[game];if(!g)throw Error('Jogo indisponível');if(rooms.size>=400)throw Error('Servidor cheio: tente novamente em instantes');const n=g.min===g.max?g.min:Number(players);if(!Number.isInteger(n)||n<g.min||n>g.max)throw Error(`${g.title}: de ${g.min} a ${g.max} jogadores`);const sizes=META[game]&&META[game].sizes;if(sizes&&!sizes.includes(n))throw Error(`${g.title}: use ${sizes.join(' ou ')} jogadores`);
 const nb=Math.max(0,Number(bots)||0);if(nb>0&&typeof g.bot!=='function')throw Error(`${g.title} ainda não tem jogadores virtuais`);if(nb>n-1)throw Error('Deixe ao menos o seu lugar para humanos');
 const code=newCode(),token=crypto.randomBytes(18).toString('hex');const r={code,game,n,seats:Array(n).fill(null),state:null,version:0,touched:Date.now()};r.seats[0]={name:clean(name),token};for(let i=1;i<=nb;i++)r.seats[i]={name:BOTNAMES[(i-1)%BOTNAMES.length],bot:true};rooms.set(code,r);maybeStart(r);return {code,token,player:0};}
function join({code,name}){const r=getRoom(code),i=r.seats.findIndex(s=>!s);if(i<0)throw Error(r.state?(r.n===1?'Esta é uma sala individual (1 jogador). Peça ao anfitrião para criar uma sala multiplayer.':'A partida já começou. Peça uma nova sala ao anfitrião.'):'Sala cheia');const token=crypto.randomBytes(18).toString('hex');r.seats[i]={name:clean(name),token};r.version++;maybeStart(r);return {code:r.code,token,player:i};}
function fillBots({code,token}){const r=getRoom(code),p=seatOf(r,token),g=games[r.game];if(p!==0)throw Error('Apenas o anfitrião adiciona jogadores virtuais');if(typeof g.bot!=='function')throw Error(`${g.title} ainda não tem jogadores virtuais`);if(r.state)throw Error('A partida já começou');let k=0;for(let i=0;i<r.n;i++)if(!r.seats[i]){r.seats[i]={name:BOTNAMES[k++%BOTNAMES.length],bot:true};}r.version++;maybeStart(r);return {ok:true};}
function startNow({code,token}){const r=getRoom(code),p=seatOf(r,token),g=games[r.game];if(p!==0)throw Error('Apenas o anfitrião inicia a partida');if(r.state)throw Error('A partida já começou');if(!g.flexStart)throw Error('Este jogo só começa quando todas as vagas estiverem ocupadas');const filled=r.seats.filter(Boolean);if(filled.length<2)throw Error('Convide pelo menos mais 1 jogador (ou adicione virtuais) para começar');r.seats=filled;r.n=filled.length;maybeStart(r);return {ok:true};}
function view({code,token,since,epoch}){const r=getRoom(code),p=seatOf(r,token),g=games[r.game];const base={code:r.code,game:r.game,title:g.title,you:p,n:r.n,players:r.seats.map(s=>s?{name:s.name,bot:!!s.bot}:null),ready:!!r.state,version:r.version,canBots:p===0&&!r.state&&typeof g.bot==='function',host:p===0,flexStart:!!g.flexStart,canStart:p===0&&!r.state&&!!g.flexStart&&r.seats.filter(Boolean).length>=2};if(!r.state)return base;return {...base,turn:g.turn(r.state),state:g.view(r.state,p,{since:Number(since),epoch:Number(epoch)})};}
function act({code,token,action,args}){const r=getRoom(code),p=seatOf(r,token),g=games[r.game];if(!r.state)throw Error('Aguardando todos os jogadores entrarem');const fn=Object.prototype.hasOwnProperty.call(g.actions,action)&&g.actions[action];if(!fn)throw Error('Ação inválida');if(args!==undefined&&(!Array.isArray(args)||args.length>5))throw Error('Parâmetros inválidos');const draft=structuredClone(r.state);const result=fn(draft,p,args||[]);r.state=draft;r.version++;return {result:result===undefined?null:result};}
function botStep(r){const g=games[r.game];if(!r.state||typeof g.bot!=='function')return;for(let p=0;p<r.n;p++){if(!r.seats[p]||!r.seats[p].bot)continue;let cands;try{cands=g.bot(r.state,p);}catch(e){continue;}if(!cands||!cands.length)continue;for(const [a,args] of cands){try{const d=structuredClone(r.state);g.actions[a](d,p,(args||[]).map(x=>x===undefined?null:x));r.state=d;r.version++;return;}catch(e){}}}}
const busyUntil=new Map();
setInterval(()=>{const now=Date.now();for(const [c,r] of rooms){if(now-r.touched>6*3600e3){rooms.delete(c);busyUntil.delete(c);continue;}try{const g=games[r.game];if(r.state&&g.tick&&g.tick(r.state))r.version++;
 if(r.game==='sinuca'&&r.state){const ls=r.state.lastShot;if(ls&&ls.id!==(busyUntil.get(c)||{}).id){busyUntil.set(c,{id:ls.id,t:now+Math.min(8000,(ls.frames||[]).length*34)+700});}const b=busyUntil.get(c);if(b&&now<b.t)continue;}
 botStep(r);}catch(e){console.error('tick',c,e.message);}}},Number(process.env.MAISON_BOT_MS)||650).unref();
const json=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
const routes={'/api/create':create,'/api/join':join,'/api/state':view,'/api/action':act,'/api/bots':fillBots,'/api/start':startNow,'/api/version':b=>{const r=getRoom(b.code);seatOf(r,b.token);return {version:r.version,ready:!!r.state};}};
const STATIC=/^\/(index\.html|bruxas\.html|style\.css|core\.js|g-[a-z]+\.js)$/,ASTATIC=/^\/a\/([a-z0-9-]+\.(html|js|css))$/;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
// Ajuste para celular do Noite das Bruxas, injetado sem alterar o arquivo original
const BRUXAS_FIX='<link rel="stylesheet" href="/a/kit-music.css"><script src="/a/bruxas-fix.js"></script><script src="/a/kit.js"></script><script>window.MaisonKit&&MaisonKit.musicBar({left:true})</script>';
function serve(res,url){let full;const f=url==='/'?'/index.html':url;const a=ASTATIC.exec(f);if(a)full=path.join(__dirname,'a',a[1]);else if(STATIC.test(f))full=path.join(__dirname,f.slice(1));
 if(!full||!fs.existsSync(full)){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Não encontrado');}
 let body=fs.readFileSync(full);if(f==='/bruxas.html')body=Buffer.from(body.toString('utf8').replace('</body>',BRUXAS_FIX+'</body>'));
 res.writeHead(200,{'Content-Type':MIME[path.extname(full)],'Cache-Control':'no-cache'});res.end(body);}
function server(){const srv=http.createServer(async(req,res)=>{const url=new URL(req.url,'http://x');try{
 if(req.method==='GET'&&url.pathname==='/favicon.ico'){res.writeHead(204);return res.end();}
 if(req.method==='GET'&&url.pathname==='/health')return json(res,200,{ok:true,rooms:rooms.size,live:live.rooms.size,games:Object.keys(META).length});
 if(req.method==='GET'&&url.pathname==='/api/games')return json(res,200,Object.values(META));
 if(req.method==='GET')return serve(res,url.pathname);
 const fn=routes[url.pathname];if(req.method!=='POST'||!fn)return json(res,404,{error:'Rota inexistente'});
 let raw='';for await(const part of req){raw+=part;if(raw.length>32768)throw Error('Requisição muito grande');}
 let body;try{body=JSON.parse(raw||'{}');}catch{throw Error('JSON inválido');}return json(res,200,fn(body));
 }catch(e){if(res.headersSent)return res.end();return json(res,400,{error:e.message||'Erro'});}});live.attach(srv);require('./corrida').attach(srv);require('./paulista').attach(srv);require('./novos').attach(srv);require('./sniper').attach(srv);return srv;}
if(require.main===module){const port=Number(process.env.PORT)||3000;server().listen(port,'0.0.0.0',()=>console.log('MAISON na porta '+port));}
module.exports={server,rooms,botStep};
