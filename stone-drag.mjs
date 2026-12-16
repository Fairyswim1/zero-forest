import {adjacent,MAX_CHAIN} from './engine.mjs';

export function stepDrag(path,i,board,cols){
 if(i===null||!Number.isInteger(i)||i<0||i>=board.length||board[i]===null||path.at(-1)===i||!adjacent(path.at(-1),i,cols))return path;
 const previous=path.indexOf(i);
 if(previous!==-1)return path.slice(0,previous+1);
 return path.length<MAX_CHAIN?[...path,i]:path;
}
