import {createTutorialContext,mountTutorial} from './tutorial.mjs';
const tourContext=createTutorialContext('zero-forest');
const gameStorage=tourContext.storage;
import {bindSoundControls} from './sound.mjs';
const effects=bindSoundControls('zero-forest:effects:v1');
import {levels} from './levels.mjs';
import {gardens,cleanWins,collection,finished,firstUnfinished,nextRound} from './campaign.mjs';
import {select,sum,valid,collapse,result} from './engine.mjs';
import {stepDrag} from './stone-drag.mjs';
const $=s=>document.querySelector(s),KEY='zero-forest:targets-v3',fmt=n=>n>0?'+'+n:String(n).replace('-','−');
let saved={};try{saved=JSON.parse(gameStorage.getItem(KEY))||{};}catch{}
let index=Number.isInteger(saved.index)&&saved.index>=0&&saved.index<levels.length?saved.index:0,board=[...levels[index].board],remaining=levels[index].targets.length,history=[],path=[],wins=cleanWins(saved.wins),events=Array.isArray(saved.events)?saved.events:[],gesture=null,swallowClick=false,busy=false,message=levels[index].note,motion=null,endingSeen=Boolean(saved.endingSeen);
const validBoard=b=>Array.isArray(b)&&b.length===levels[index].board.length&&b.every(v=>v===null||Number.isInteger(v)&&v!==0&&Math.abs(v)<=20);
if(validBoard(saved.board)&&Number.isInteger(saved.remaining)&&saved.remaining>=0&&saved.remaining<=levels[index].targets.length&&Array.isArray(saved.history)&&saved.history.every(h=>validBoard(h.board)&&Number.isInteger(h.remaining))){board=saved.board;remaining=saved.remaining;history=saved.history;}
const cols=()=>levels[index].cols;
const pending=()=>levels[index].targets.slice(levels[index].targets.length-remaining);
const target=()=>pending()[0];
if(history.length)message=remaining?`이어서 해볼까요? 지금 목표: ${fmt(target())}`:'목표를 모두 완성했어요!';
function save(){try{gameStorage.setItem(KEY,JSON.stringify({version:3,index,board,remaining,history,wins,endingSeen,events:events.slice(-250)}));}catch{$('#save-warning').hidden=false;}}
function log(type,detail={}){events.push({at:new Date().toISOString(),level:index+1,type,...detail});}
function tone(n=0,good=true){void effects.play(good?(n>4?'success':'select'):'error');}
function choose(i){if(busy||result(board,pending(),cols())!=='playing')return;const old=path;path=select(path,i,board,cols());if(path===old&&path.length===4)message='한 번에 네 개까지 이을 수 있어요.';else if(path===old)message='가로·세로로 바로 옆에 있는 돌을 골라 주세요.';else{message='';tone(path.length*2);}renderSelection();}
function renderSelection(){for(const b of $('#board').children){const i=Number(b.dataset.index),order=path.indexOf(i);b.setAttribute('aria-pressed',order>=0);b.classList.toggle('order',order>=0);b.dataset.order=order>=0?order+1:'';}$('#thread polyline').setAttribute('points',path.map(i=>`${(i%cols())*100+50},${Math.floor(i/cols())*100+50}`).join(' '));$('#equation').textContent=path.length?path.map(i=>`(${fmt(board[i])})`).join(' + ')+' = ?':'이웃한 돌을 누른 채 쓸어 보세요';$('#clear').textContent=remaining?`${fmt(target())} 만들기`:'목표 완료';$('#clear').disabled=busy||path.length<2||result(board,pending(),cols())!=='playing';$('#cancel').disabled=!path.length;$('#message').textContent=message;}
function renderTargets(){const done=levels[index].targets.length-remaining;$('#targets').replaceChildren();levels[index].targets.forEach((value,i)=>{if(i){const arrow=document.createElement('span');arrow.textContent='→';arrow.className='target-arrow';arrow.setAttribute('aria-hidden','true');$('#targets').append(arrow);}const item=document.createElement('span');item.className='target'+(i<done?' done':i===done?' current':'');item.setAttribute('aria-label',(i<done?'완료':i===done?'지금 목표':'다음 목표')+' '+fmt(value));if(i===done)item.setAttribute('aria-current','step');const label=document.createElement('small');label.textContent=i<done?'완료':i===done?'지금':i===done+1?'다음':'그다음';const number=document.createElement('strong');number.textContent=fmt(value);item.append(label,number);$('#targets').append(item);});}
function render(){const stage=levels[index],state=result(board,pending(),cols());$('.tray').style.setProperty('--cols',stage.cols);$('.tray').style.setProperty('--rows',stage.rows);$('#thread').setAttribute('viewBox',`0 0 ${stage.cols*100} ${stage.rows*100}`);$('#board-size').textContent=`${stage.cols} × ${stage.rows} · 돌 ${stage.board.filter(v=>v!==null).length}개`;$('#board').setAttribute('aria-busy',String(busy));$('#chapter').textContent=`${gardens[Math.floor(index/6)].name} · ${index+1} / 18`;$('#level-title').textContent=stage.name;$('#moves').textContent=remaining?fmt(target()):'완료';renderTargets();$('#board').replaceChildren();board.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.dataset.index=i;b.className='tile'+(n===null?' empty':n<0?' negative':'');b.textContent=n===null?'':fmt(n);b.setAttribute('aria-label',`${Math.floor(i/cols())+1}행 ${i%cols()+1}열 ${n===null?'빈칸':fmt(n)}`);b.disabled=n===null||state!=='playing';b.tabIndex=n===null?-1:0;b.addEventListener('click',e=>{if(swallowClick&&e.detail>0){swallowClick=false;return;}choose(i);});$('#board').append(b);});renderJourney();$('#undo').disabled=busy||!history.length;$('#outcome').hidden=state==='playing';if(state!=='playing')renderOutcome(state,stage);renderSelection();save();}

function flowerMarkup(i,earned){return '<span class="flower-sprite '+(earned?'earned':'unearned')+'" style="--flower:'+i+'" aria-hidden="true"></span>';}
function renderJourney(){
 const group=Math.floor(index/6),flowers=collection(wins),g=gardens[group];
 $('#garden-tabs').replaceChildren();gardens.forEach((garden,j)=>{const b=document.createElement('button');b.type='button';b.dataset.garden=j;b.textContent=(j+1)+'. '+garden.name;b.setAttribute('aria-pressed',j===group);b.onclick=()=>load(firstUnfinished(wins,j));$('#garden-tabs').append(b);});
 $('#garden-title').textContent=g.name;$('#garden-lesson').textContent=g.lesson;$('#journey-count').textContent=flowers[group].count+' / 6 라운드 완료';
 $('#chapters').replaceChildren();for(let i=g.start;i<g.end;i++){const l=levels[i],b=document.createElement('button');b.dataset.level=i;b.innerHTML='<span class="route-icon"><img src="assets/round-lantern-v1.png" alt=""><span class="round-number">'+(i+1)+'</span><span class="round-status">'+(wins[i]?'✓':'')+'</span></span><span class="round-label">'+l.name+'</span>';b.setAttribute('aria-label',(i+1)+'라운드 '+l.name);if(i===index)b.setAttribute('aria-current','step');if(wins[i])b.className='done';b.onclick=()=>load(i);$('#chapters').append(b);}
 const total=flowers.reduce((s,f)=>s+f.count,0),earned=flowers.filter(f=>f.earned).length;
 $('#collection').textContent='완료 '+total+' / 18';$('#flower-open').setAttribute('aria-label','모은 꽃 '+earned+' / 3, 꽃 모음 열기');$('#flower-open').innerHTML=flowers.map((f,j)=>flowerMarkup(j,f.earned)).join('')+'<span>모은 꽃 '+earned+' / 3</span>';
 $('#flower-cards').innerHTML=flowers.map((f,j)=>'<figure class="flower-card '+(f.earned?'earned':'')+'">'+flowerMarkup(j,f.earned)+'<figcaption><strong>'+f.flower+'</strong><span>'+f.name+'</span><p>'+(f.earned?'수집 완료':f.count+' / 6 라운드 · 모두 끝내면 피어나요')+'</p></figcaption></figure>').join('');
 $('#bloom-open').disabled=!finished(wins);$('#bloom-open').textContent=finished(wins)?(endingSeen?'만개한 숲 다시 보기':'숲 피우기'):'꽃 세 송이를 모아 주세요';
}
function renderOutcome(state,stage){
 const won=state==='won',group=Math.floor(index/6),g=collection(wins)[group],all=finished(wins),boundary=g.earned;
 $('#outcome img').hidden=!won||boundary;$('#reward-flower').hidden=!won||!boundary;$('#reward-flower').innerHTML=flowerMarkup(group,true);
 $('#outcome-title').textContent=won?(all?'세 송이를 모두 모았어요!':boundary?g.flower+'이 피었어요!':'한 걸음 더 피어났어요!'):'다른 순서로 해볼까요?';
 $('#outcome-text').textContent=won?(all?'18라운드 완성! 모은 꽃으로 숲을 깨워 볼까요?':boundary?g.name+'의 여섯 라운드 완료. 꽃 모음에 '+g.flower+'을 담았어요.':'목표 '+stage.targets.length+'개 완성! 이 정원에서 '+g.count+' / 6 라운드를 마쳤어요.'):'지금 남은 돌에는 목표 '+fmt(target())+'에 맞는 연결이 없어요. 한 수 전으로 돌아가 다른 돌을 남겨 보세요.';
 $('#next').textContent=won?(all?'숲 피우기':boundary?'다음 정원으로':'다음 라운드로'):'한 수 전으로';
 $('#next').onclick=won?(all?openEnding:()=>load(nextRound(wins,index))):undo;
}
function openEnding(){if(!finished(wins))return;$('#flowers-dialog').close();endingSeen=true;save();renderJourney();const d=$('#ending-dialog');d.showModal();d.classList.remove('blooming');void d.offsetWidth;d.classList.add('blooming');void effects.play('win');$('#ending-close').focus();}
function closeEnding(){ $('#ending-dialog').close();load(index);(matchMedia('(max-width:1100px)').matches?$('#flowers-mobile'):$('#flower-open')).focus();}
$('#flowers-mobile').onclick=()=>$('#flowers-dialog').showModal();
$('#flower-open').onclick=()=>$('#flowers-dialog').showModal();$('#flowers-close').onclick=()=>$('#flowers-dialog').close();$('#bloom-open').onclick=openEnding;$('#ending-close').onclick=closeEnding;$('#ending-return').onclick=closeEnding;$('#ending-dialog').addEventListener('cancel',e=>{e.preventDefault();closeEnding();});
function load(i){if(motion)clearTimeout(motion);busy=false;index=i;board=[...levels[i].board];remaining=levels[i].targets.length;history=[];path=[];message=levels[i].note;log('start');render();}
function undo(){if(busy||!history.length)return;const prev=history.pop();board=prev.board;remaining=prev.remaining;path=[];message='돌아왔어요. 다른 순서로 이어 보세요.';log('undo');render();}
function submitPath(){if(busy||path.length<2)return;const total=sum(board,path);log('submit',{values:path.map(i=>board[i]),path:[...path],sum:total,target:target(),targetIndex:levels[index].targets.length-remaining,correct:valid(board,path,target(),cols())});if(!valid(board,path,target(),cols())){message=`합은 ${fmt(total)}이에요. 지금 목표 ${fmt(target())}에 맞춰 다시 이어 보세요.`;$('#board').classList.remove('shake');void $('#board').offsetWidth;$('#board').classList.add('shake');tone(0,false);renderSelection();save();return;}const count=path.length,completedTarget=target();history.push({board:[...board],remaining});board=collapse(board,path,target(),cols());remaining--;path=[];busy=true;message=remaining?`${fmt(completedTarget)} 완성! 다음 목표: ${fmt(target())}`:'목표를 모두 완성했어요!';tone(count*2);$('#burst').textContent=`${fmt(completedTarget)}, 완성!`;$('#burst').classList.remove('pop');void $('#burst').offsetWidth;$('#burst').classList.add('pop');if(result(board,pending(),cols())==='won'){wins[index]=Math.min(wins[index]??99,history.length);log('win',{moves:history.length});void effects.play('win');}render();for(const b of $('#board').children)if(!b.classList.contains('empty'))b.classList.add('just-fell');motion=setTimeout(()=>{busy=false;render();},400);}
$('#clear').onclick=submitPath;
$('#cancel').onclick=()=>{path=[];message='';renderSelection();};$('#undo').onclick=undo;$('#restart').onclick=()=>load(index);$('#help').onclick=()=>$('#help-dialog').showModal();document.querySelectorAll('.close,.close-help').forEach(b=>b.onclick=()=>$('#help-dialog').close());
const dragBoard=$('#board');
function permittedTile(tile){
 if(!tile||tile.disabled||!dragBoard.contains(tile))return null;
 const i=Number(tile.dataset.index);
 if(tourContext.practice){
  const step=$('#tutorial-root')?.dataset.step;
  const allowed=step==='1'?[8,9]:step==='3'?[10,11]:[];
  if(!allowed.includes(i))return null;
 }
 return i;
}
const hovered=e=>permittedTile(document.elementFromPoint(e.clientX,e.clientY)?.closest('.tile'));
function track(e){
 if(!gesture||gesture.id!==e.pointerId||busy)return;
 const i=hovered(e);
 if(!gesture.moved){
  if(i===null||i===gesture.start)return;
  gesture.moved=true;
  swallowClick=true;
  path=[gesture.start];
  try{dragBoard.setPointerCapture(e.pointerId);}catch{}
 }
 const next=stepDrag(path,i,board,cols());
 if(next!==path){path=next;tone(path.length*2);}
 message='';
 renderSelection();
}
dragBoard.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||busy||gesture)return;
 const i=permittedTile(e.target.closest('.tile'));
 if(i===null)return;
 swallowClick=false;
 gesture={id:e.pointerId,start:i,moved:false,original:path,message};
});
window.addEventListener('pointermove',track);
window.addEventListener('pointerup',e=>{
 if(!gesture||gesture.id!==e.pointerId)return;
 track(e);
 const g=gesture;gesture=null;
 if(!g.moved)return;
 if(hovered(e)===path.at(-1)&&path.length>=2)submitPath();
 else{path=g.original;message=g.message;renderSelection();}
});
window.addEventListener('pointercancel',e=>{
 if(!gesture||gesture.id!==e.pointerId)return;
 const g=gesture;gesture=null;path=g.original;message=g.message;renderSelection();
});
$('#board').addEventListener('keydown',e=>{const tile=e.target.closest('.tile');if(!tile)return;const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:-cols(),ArrowDown:cols()}[e.key];if(delta){e.preventDefault();const i=Number(tile.dataset.index)+delta;if(i>=0&&i<board.length&&(Math.abs(delta)!==1||Math.floor(i/cols())===Math.floor(Number(tile.dataset.index)/cols()))&&!$('#board').children[i].disabled)$('#board').children[i].focus();}if(e.key==='Escape'){path=[];renderSelection();}});
render();

mountTutorial(tourContext,{title:'넘버 블룸',begin:()=>load(0),steps:[
{target:'#targets',title:'목표는 왼쪽부터',body:'지금은 0, 다음은 +3이에요. 이웃한 돌 2~4개를 더해 목표를 차례로 만들어요.'},
{target:['#board','#clear'],allow:['[data-index="8"]','[data-index="9"]','#clear'],title:'+2에서 −2로 쓸어요',body:'+2를 누른 채 −2까지 쓸고 놓으면 바로 더해요. 돌을 하나씩 누른 뒤 ‘0 만들기’를 눌러도 돼요.',ready:()=>remaining===1&&!busy},
{target:'#targets',title:'다음 목표는 +3',body:'이번엔 남은 +1과 +2를 이어요.'},
{target:['#board','#clear'],allow:['[data-index="10"]','[data-index="11"]','#clear'],title:'+1에서 +2로 쓸어요',body:'이웃한 두 돌을 누른 채 이어 놓으세요. 차례로 누른 뒤 ‘+3 만들기’를 눌러도 돼요.',ready:()=>remaining===0&&!busy},
{target:'#outcome',title:'이제 혼자 해볼 차례!',body:'목표를 모두 만들면 돌이 남아도 성공이에요. 막히면 ‘한 수 전’을 눌러요.'}
]});
