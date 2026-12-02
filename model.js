(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Dawnline=api})(globalThis,function(){
'use strict';
const COLS=9,ROWS=6,WAVES=5,START=28;
const PATH=[[0,2],[1,2],[2,2],[3,2],[3,3],[4,3],[5,3],[6,3],[6,2],[7,2],[8,2]];
const route=new Set(PATH.map(([x,y])=>y*COLS+x));
const TYPES={beam:{name:'BEAM',cost:8,range:2.3,damage:1.8,rate:.55,color:'#efad68'},pulse:{name:'PULSE',cost:12,range:1.75,damage:1.05,rate:1.35,color:'#8bdbde'},arc:{name:'ARC',cost:15,range:2.7,damage:2.8,rate:1.1,color:'#b9a5ed'}};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function create(){return {credits:START,integrity:12,wave:0,phase:'build',selected:'beam',towers:[],enemies:[],shots:[],spawned:0,spawnClock:0,elapsed:0,kills:0,serial:0,log:'The sky is quiet. Build your first light.'}}
function validCell(index){return Number.isInteger(index)&&index>=0&&index<COLS*ROWS&&!route.has(index)}
function place(state,index,type=state.selected){if(state.phase!=='build'&&state.phase!=='combat')return 'The watch is over.';if(!validCell(index))return 'Build on an empty rooftop, not the flight path.';if(state.towers.some(t=>t.index===index))return 'A light is already mounted there.';const kit=TYPES[type];if(!kit)return 'Select a light first.';if(state.credits<kit.cost)return 'Not enough charge. Defeat drones to earn more.';state.credits-=kit.cost;state.towers.push({index,type,level:1,cooldown:0});state.log=kit.name+' light deployed.';return null}
function upgrade(state,index){if(state.phase!=='build'&&state.phase!=='combat')return 'The watch is over.';const tower=state.towers.find(t=>t.index===index);if(!tower)return 'Choose a built light to upgrade.';if(tower.level>=3)return 'Maximum light level reached.';const cost=7+tower.level*5;if(state.credits<cost)return 'Need '+cost+' charge to upgrade.';state.credits-=cost;tower.level++;state.log=tower.type.toUpperCase()+' light upgraded to '+tower.level+'.';return null}
function begin(state){if(state.phase!=='build'||state.wave>=WAVES)return false;state.phase='combat';state.wave++;state.spawned=0;state.spawnClock=0;state.elapsed=0;state.enemies=[];state.shots=[];state.log='WAVE '+state.wave+' INBOUND — hold the dawnline.';return true}
function waveSize(n){return 4+n*2}
function spawn(state){const n=state.spawned,fast=n%4===3,heavy=n%5===4,health=(heavy?8:fast?3.8:4.8)+state.wave*.85;state.enemies.push({id:++state.serial,progress:0,hp:health,maxHp:health,speed:(fast?1.28:heavy?.55:.82)+state.wave*.035,kind:heavy?'heavy':fast?'fast':'normal',reward:heavy?5:fast?3:2});state.spawned++}
function enemyPosition(e){const segment=Math.min(Math.floor(e.progress),PATH.length-2),fraction=clamp(e.progress-segment,0,1),a=PATH[segment],b=PATH[segment+1];return {x:a[0]+(b[0]-a[0])*fraction,y:a[1]+(b[1]-a[1])*fraction}}
function tick(state,dt){if(state.phase!=='combat')return;dt=clamp(dt,0,.08);state.elapsed+=dt;state.spawnClock+=dt;const total=waveSize(state.wave);if(state.spawned<total&&(state.spawned===0||state.spawnClock>=.85)){spawn(state);state.spawnClock=0}
  state.shots=[];
  for(const e of state.enemies)e.progress+=e.speed*dt;
  for(const e of state.enemies.filter(e=>e.progress>=PATH.length-1))state.integrity-=e.kind==='heavy'?2:1;
  state.enemies=state.enemies.filter(e=>e.progress<PATH.length-1);
  for(const t of state.towers){t.cooldown=Math.max(0,t.cooldown-dt);if(t.cooldown>0)continue;const kit=TYPES[t.type],x=t.index%COLS,y=Math.floor(t.index/COLS);let targets=state.enemies.filter(e=>{const p=enemyPosition(e);return Math.hypot(x-p.x,y-p.y)<=kit.range+.16*(t.level-1)}).sort((a,b)=>b.progress-a.progress);if(!targets.length)continue;const count=t.type==='pulse'?Math.min(3,targets.length):1;for(const e of targets.slice(0,count)){e.hp-=kit.damage*(1+.7*(t.level-1));state.shots.push({x,y,target:e.id,color:kit.color})}t.cooldown=kit.rate/(1+.14*(t.level-1))}
  for(const e of state.enemies.filter(e=>e.hp<=0)){state.kills++;state.credits+=e.reward}state.enemies=state.enemies.filter(e=>e.hp>0);
  if(state.integrity<=0){state.integrity=0;state.phase='lost';state.log='THE CITY FELL — rebuild the watch.'}
  else if(state.spawned===total&&state.enemies.length===0){if(state.wave===WAVES){state.phase='won';state.log='DAWN BREAKS — the city is still here.'}else{state.phase='build';state.credits+=7;state.log='WAVE '+state.wave+' HELD. +7 charge. Reinforce before the next strike.'}}
}
return {COLS,ROWS,WAVES,START,PATH,route,TYPES,create,validCell,place,upgrade,begin,waveSize,enemyPosition,tick};
});
