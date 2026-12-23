const assert=require('node:assert/strict');const {createTrucoBets,requestRaise,answerRaise,decideEleven}=require('./truco-rules');
let s=createTrucoBets();requestRaise(s,0);assert.equal(s.request.to,3);answerRaise(s,1,'accept');assert.equal(s.value,3);requestRaise(s,1);assert.equal(s.request.to,6);answerRaise(s,0,'accept');requestRaise(s,0);assert.equal(s.request.to,9);answerRaise(s,1,'accept');requestRaise(s,1);assert.equal(s.request.to,12);answerRaise(s,0,'run');assert.equal(s.scores[1],9);
s=createTrucoBets([11,7]);decideEleven(s,0,false);assert.deepEqual(s.scores,[11,8]);
s=createTrucoBets([11,7]);decideEleven(s,0,true);assert.equal(s.value,3);assert.throws(()=>requestRaise(s,1));
s=createTrucoBets();requestRaise(s,0);answerRaise(s,1,'run');assert.deepEqual(s.scores,[1,0]);
console.log('Truco: 4 cenarios aprovados');
