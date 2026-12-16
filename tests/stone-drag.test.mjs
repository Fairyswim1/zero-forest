import test from 'node:test';
import assert from 'node:assert/strict';
import {stepDrag} from '../stone-drag.mjs';
import {valid,collapse} from '../engine.mjs';
test('drag adds the first two stones and collapses the correct chain',()=>{
 const board=[null,null,null,null,null,null,null,null,2,-2,1,2];
 const path=stepDrag([8],9,board,4);
 assert.deepEqual(path,[8,9]);
 assert.ok(valid(board,path,0,4));
 assert.deepEqual(collapse(board,path,0,4),[null,null,null,null,null,null,null,null,null,null,1,2]);
});
test('drag preserves geometry, gaps, chain length, and the stone on backtrack',()=>{
 const board=Array(12).fill(1);
 board[7]=null;
 assert.deepEqual(stepDrag([0],5,board,4),[0]);
 assert.deepEqual(stepDrag([6],7,board,4),[6]);
 assert.deepEqual(stepDrag([0,1,2,3],7,board,4),[0,1,2,3]);
 const full=Array(12).fill(1);
 assert.deepEqual(stepDrag([0,1,2,3],7,full,4),[0,1,2,3]);
 assert.deepEqual(stepDrag([0,1,2],1,board,4),[0,1]);
});
