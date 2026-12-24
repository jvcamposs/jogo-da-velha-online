exports.shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
exports.rnd=n=>Math.random()*n|0;
exports.pick=a=>a[Math.random()*a.length|0];
exports.clone=o=>JSON.parse(JSON.stringify(o));
exports.in8=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
