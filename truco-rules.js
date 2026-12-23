'use strict';
// MAISON: motor de apostas do Truco Paulista. Estado isolado, sem acesso a rede.
const LEVELS=[1,3,6,9,12];
function createTrucoBets(scores=[0,0],handTeam=0){
 if(scores.length!==2||scores.some(s=>!Number.isInteger(s)||s<0||s>12))throw Error('Placar invalido');
 const eleven=scores[0]===11||scores[1]===11;
 return {scores:[...scores],value:eleven?3:1,request:null,eleven,elevenTeam:scores[0]===11&&scores[1]===11?-1:scores.indexOf(11),elevenDecision:eleven?'pending':'none',handTeam,finished:false,winner:null,events:[]};
}
function assertTeam(t){if(t!==0&&t!==1)throw Error('Equipe invalida')}
function resolveHand(s,winner){assertTeam(winner);if(s.finished)throw Error('Mao encerrada');s.scores[winner]+=s.value;s.finished=true;s.winner=winner;s.events.push({type:'handWon',winner,points:s.value});return s}
function decideEleven(s,team,accept){assertTeam(team);if(!s.eleven||s.elevenDecision!=='pending')throw Error('Sem decisao de mao de 11');if(s.elevenTeam===-1)throw Error('Mao de ferro: decisao indisponivel');if(team!==s.elevenTeam)throw Error('Somente equipe com 11 decide');s.elevenDecision=accept?'accepted':'declined';if(!accept){s.value=1;resolveHand(s,1-team)}return s}
function requestRaise(s,team){assertTeam(team);if(s.finished||s.request)throw Error('Pedido indisponivel');if(s.eleven)throw Error('Nao se pede truco na mao de 11');if(s.value===12)throw Error('Ja vale doze');if(s.lastRaiser===team)throw Error('A equipe adversaria deve pedir o proximo aumento');const next=LEVELS[LEVELS.indexOf(s.value)+1];s.request={by:team,to:next,previous:s.value};s.events.push({type:'raiseRequested',team,to:next});return s}
function answerRaise(s,team,answer){assertTeam(team);const r=s.request;if(!r||team===r.by)throw Error('Aguardando equipe adversaria');if(!['accept','run','raise'].includes(answer))throw Error('Resposta invalida');if(answer==='run'){s.request=null;resolveHand(s,r.by);return s}if(answer==='accept'){s.value=r.to;s.lastRaiser=r.by;s.request=null;return s}if(r.to===12)throw Error('Nao e possivel aumentar alem de doze');s.value=r.to;s.lastRaiser=r.by;s.request=null;return requestRaise(s,team)}
module.exports={createTrucoBets,requestRaise,answerRaise,decideEleven,resolveHand};
