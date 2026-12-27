'use strict';
// Instala o Midnight Rush no MAISON. Rode UMA vez na raiz do repositório:  node instalar-corrida.js
// O que faz (e pode rodar de novo sem duplicar nada):
//  1) server.js     -> liga o módulo corrida.js no servidor HTTP (WebSocket em /corrida-ws)
//  2) games-plus.js -> coloca "Midnight Rush" no menu (categoria Ao vivo, página /a/corrida.html)
//  3) test.js       -> ajusta a contagem do catálogo, se houver
//  4) LEIA-ME.md    -> acrescenta a seção do jogo
const fs=require('fs'),path=require('path');const root=process.cwd();const f=n=>path.join(root,n);let warn=0;
const need=['corrida.js','a/corrida.html'];for(const n of need)if(!fs.existsSync(f(n))){console.error('Faltando '+n+' — copie os arquivos do ZIP para a raiz do repositório antes.');process.exit(1);}
// 1) servidor
{const p=f('server.js');if(!fs.existsSync(p)){console.error('server.js não encontrado (rode na raiz do MAISON).');process.exit(1);}let s=fs.readFileSync(p,'utf8');
 if(s.includes("require('./corrida')"))console.log('• server.js já tinha a corrida');
 else{const pats=[/live\.attach\((\w+)\);/,/return\s+(srv)\s*;\s*\}/];let done=false;
  for(const re of pats){const m=s.match(re);if(m){const v=m[1];s=re===pats[0]?s.replace(re,m[0]+`require('./corrida').attach(${v});`):s.replace(re,`require('./corrida').attach(${v});`+m[0]);done=true;break;}}
  if(done){fs.writeFileSync(p,s);console.log('✔ server.js: corrida ligada em /corrida-ws');}else{warn++;console.log("⚠ Não achei onde ligar no server.js. Adicione manualmente, logo após criar o servidor HTTP:  require('./corrida').attach(srv);");}}}
// 2) catálogo
{const p=f('games-plus.js');if(!fs.existsSync(p)){warn++;console.log('⚠ games-plus.js não encontrado: o jogo não aparecerá no menu.');}else{let s=fs.readFileSync(p,'utf8');
 if(s.includes("'pg-corrida'"))console.log('• games-plus.js já tinha a corrida');
 else{const entry=` 'pg-corrida':page('corrida','Ao vivo','🏁','Midnight Rush','Racha de rua online estilo Midnight Club: até 10 pilotos (humanos + virtuais), 6 carros, checkpoints pela cidade noturna com chuva e neon.','online · até 10'),\n`;
  if(/\s'pg-slither':page\(/.test(s)){s=s.replace(/(\s)('pg-slither':page\()/,`$1${entry.trim()}\n $2`);}
  else if(s.includes('module.exports')){s=s.replace('module.exports',`META['pg-corrida']={id:'pg-corrida',cat:'Ao vivo',ic:'🏁',title:'Midnight Rush',desc:'Racha de rua online estilo Midnight Club: até 10 pilotos, 6 carros, checkpoints pela cidade.',solo:true,href:'/a/corrida.html',tag:'online · até 10',min:1,max:1,bots:false,sizes:null};\nmodule.exports`);}
  else{warn++;console.log('⚠ Não consegui inserir no games-plus.js.');}
  fs.writeFileSync(p,s);if(s.includes("'pg-corrida'"))console.log('✔ games-plus.js: "Midnight Rush" no menu (Ao vivo)');}}}
// 3) testes existentes
{const p=f('test.js');if(fs.existsSync(p)){let s=fs.readFileSync(p,'utf8');const m=s.match(/meta\.length,\s*(\d+)\)/);if(m&&!s.includes('/*corrida*/')){s=s.replace(m[0],`meta.length,${+m[1]+1}/*corrida*/)`);fs.writeFileSync(p,s);console.log('✔ test.js: contagem do catálogo '+m[1]+' → '+(+m[1]+1));}
 if(!s.includes("'/a/corrida.html'")&&s.includes("'/a/forca.html'")){s=s.replace("'/a/forca.html'","'/a/forca.html','/a/corrida.html'");fs.writeFileSync(p,s);console.log('✔ test.js: página /a/corrida.html incluída na checagem de arquivos');}}}
// 4) LEIA-ME
{const p=f('LEIA-ME.md'),sec=fs.readFileSync(f('LEIA-ME-MIDNIGHT-RUSH.md'),'utf8');if(fs.existsSync(p)){let s=fs.readFileSync(p,'utf8');if(!s.includes('MIDNIGHT RUSH')){fs.writeFileSync(p,s+'\n\n---\n\n'+sec);console.log('✔ LEIA-ME.md: seção do Midnight Rush acrescentada');}}else{fs.writeFileSync(p,sec);console.log('✔ LEIA-ME.md criado');}}
console.log(warn?`\nConcluído com ${warn} aviso(s) acima.`:'\nPronto! Rode  npm test  e  node test-corrida.js  e depois faça o commit/push.');
