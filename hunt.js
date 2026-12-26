import {products} from './visuals.js?v=40';

const zones=[
 {name:'IT & Gadget',pool:[0,1,2,3,4,5,6,7,8,9,10,13,15,17,23,24]},
 {name:'Home Appliances',pool:[1,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25]},
 {name:'Smart Lifestyle',pool:[0,2,3,4,5,6,7,9,10,16,18,19,22,23,24,26,27,28]}
];
export const HUNT_KEYS=['1','2','3','4','5','6','7','8','9','0','q','w'];
export const HUNT_DURATION=40;
export const HUNT_MIN_CYCLE=1.45;
export function huntPoints(mode,elapsed,streak,fast){return (mode.points+(fast?50:0)+(streak%3===0?100:0))*(elapsed>=30?2:1)}
const shuffled=xs=>{const r=xs.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r};

export function mountHunt({board,session,mode,add,loop,finish,updateTimer}){
 const $=s=>document.querySelector(s);
 const scene=$('#hunt-scene'),targetImg=$('#hunt-target-img'),targetName=$('#hunt-target-name'),zoneName=$('#hunt-zone'),streakText=$('#hunt-streak'),message=$('#hunt-message'),mascot=$('#hunt-mascot'),rush=$('#hunt-rush'),foundText=$('#hunt-found');
 const cols=mode.slots/3;
 let zoneIndex=Math.floor(Math.random()*zones.length),positions=[],target=-1,questionAt=0,nextAt=0,lockUntil=0,found=0,streak=0,lastTarget=-1,phase='ready',disposed=false;
 board.classList.add('hunt-active');
 const drawBoard=()=>{
  const zone=zones[zoneIndex];positions=shuffled(zone.pool).slice(0,mode.slots);zoneName.textContent=zone.name;
  scene.innerHTML=Array.from({length:3},(_,row)=>'<div class="hunt-row" style="--columns:'+cols+'">'+positions.slice(row*cols,(row+1)*cols).map((id,ix)=>{const index=row*cols+ix,p=products[id];return '<button class="hunt-product" data-slot="'+index+'" aria-label="'+p.name+'" type="button"><img src="'+p.src+'" alt="" draggable="false"><kbd>'+HUNT_KEYS[index].toUpperCase()+'</kbd></button>'}).join('')+'</div>').join('');
  scene.querySelectorAll('.hunt-product').forEach(btn=>btn.addEventListener('click',()=>select(Number(btn.dataset.slot),btn)));
  scene.classList.remove('restock');void scene.offsetWidth;scene.classList.add('restock');
 };
 const setTarget=()=>{
  if(disposed||!session.active)return;
  if(found>0&&found%4===0){zoneIndex=(zoneIndex+1)%zones.length;drawBoard();}
  const pool=positions.filter(id=>id!==lastTarget);
  target=pool[Math.floor(Math.random()*pool.length)];lastTarget=target;questionAt=session.time;phase='ready';
  targetImg.src=products[target].src;targetName.textContent=products[target].name;
  scene.querySelectorAll('.hunt-product').forEach(b=>{b.classList.remove('correct','incorrect');b.disabled=false});
  message.textContent='หาให้เจอ!';targetImg.parentElement.classList.remove('answered');board.classList.remove('hunt-found');
 };
 const select=(index,btn)=>{
  if(disposed||!session.active||session.paused||phase!=='ready'||session.time<lockUntil||session.time>=HUNT_DURATION||!positions[index]&&positions[index]!==0)return;
  const correct=positions[index]===target;
  if(correct){
   phase='feedback';found++;streak++;const fast=session.time-questionAt<=1.8;
   const points=huntPoints(mode,session.time,streak,fast);add(points);
   btn.classList.add('correct');targetImg.parentElement.classList.add('answered');foundText.textContent=found;streakText.textContent=streak;
   message.textContent=(streak%3===0?'COMBO! ':fast?'ไวมาก! ':'เจอแล้ว! ')+'+'+points.toLocaleString('th-TH');
   board.classList.add('hunt-found');mascot.classList.remove('celebrate');void mascot.offsetWidth;mascot.classList.add('celebrate');
   scene.querySelectorAll('.hunt-product').forEach(b=>b.disabled=true);
   nextAt=Math.max(session.time+.36,questionAt+HUNT_MIN_CYCLE);
  }else{
   lockUntil=session.time+.32;streak=0;streakText.textContent='0';add(-50);btn.classList.add('incorrect');message.textContent='ลองใหม่อีกครั้ง −50';
   setTimeout(()=>{if(btn.isConnected)btn.classList.remove('incorrect')},320);
  }
 };
 const keydown=e=>{if(e.repeat||session.paused||!session.active||e.ctrlKey||e.metaKey||e.altKey)return;const i=HUNT_KEYS.indexOf(e.key.toLowerCase());if(i>=0&&i<positions.length){e.preventDefault();scene.querySelector('[data-slot="'+i+'"]')?.click()}};
 document.addEventListener('keydown',keydown);
 drawBoard();setTarget();
 const stop=loop(dt=>{
   session.time=Math.min(HUNT_DURATION,session.time+dt);
   const isRush=session.time>=30;rush.hidden=!isRush;board.classList.toggle('hunt-rush',isRush);updateTimer(isRush);
   if(session.time>=HUNT_DURATION){finish();return}
   if(phase==='feedback'&&session.time>=nextAt)setTarget();
 });
 return ()=>{disposed=true;stop();document.removeEventListener('keydown',keydown)};
}
