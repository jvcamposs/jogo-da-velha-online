const list=['truco','poker','uno','blackjack','xadrez','damas','naval','domino','ludo','magnata','reversi','velha','sinuca','stop','bingo','memoria','lig4','forca','general'];
module.exports=Object.fromEntries(list.map(id=>[id,require('./'+id)]));
