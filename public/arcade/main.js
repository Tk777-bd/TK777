import { Renderer } from './engine/gfx.js';
import { createInput } from './engine/input.js';
import { createAudio } from './engine/audio.js';
import { createSceneManager } from './engine/scene.js';
import { createSlots } from './scenes/slots.js';
import { createBlackjack } from './scenes/blackjack.js';
import { createRoulette } from './scenes/roulette.js';
import { createPlinko } from './scenes/plinko.js';

const W=320,H=180,canvas=document.getElementById('screen');
canvas.width=W;canvas.height=H;
const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
const g=new Renderer(ctx,W,H),input=createInput(canvas,W,H),audio=createAudio();
const economy={
  credits:0,
  set(v){this.credits=Math.max(0,Math.floor(Number(v)||0));},
  canBet(v){return this.credits>=v;},
  bet(){return false;},
  add(){return this.credits;},
  topUp(){return this.credits;}
};
const token=localStorage.getItem('tk777_token')||'';
function send(type,data={}){if(window.parent!==window)window.parent.postMessage({type,...data},location.origin);}
function notify(message){send('tk777-arcade-notify',{message:String(message||'')});}
function exit(){send('tk777-arcade-back');}
async function playRound(gameId,betAmount,extra={}){
  const response=await fetch('/api/arcade-play',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({gameId,betAmount,...extra})});
  const raw=await response.text();let data;try{data=JSON.parse(raw);}catch{throw new Error('সার্ভারের উত্তর বোঝা যায়নি');}
  if(!response.ok||data.error)throw new Error(data.error||'গেম রাউন্ড সম্পন্ন হয়নি');
  economy.set(data.balance);send('tk777-arcade-balance-update',{balance:data.balance});
  return data;
}
const scenes=createSceneManager();
const game={W,H,input,audio,economy,scenes,playRound,notify,exit};
scenes.register('slots',createSlots(game));
scenes.register('blackjack',createBlackjack(game));
scenes.register('roulette',createRoulette(game));
scenes.register('plinko',createPlinko(game));

const ready=new Promise(resolve=>{
  const handler=e=>{if(e.origin!==location.origin||e.source!==window.parent||e.data?.type!=='tk777-arcade-init')return;window.removeEventListener('message',handler);resolve(Number(e.data.balance)||0);};
  window.addEventListener('message',handler);
  send('tk777-arcade-ready');
  setTimeout(()=>{window.removeEventListener('message',handler);resolve(0);},2500);
});
const initialBalance=await ready;
economy.set(initialBalance);
const gameId=new URLSearchParams(location.search).get('gameId');
const sceneName={'arcade-slots':'slots','arcade-blackjack':'blackjack','arcade-roulette':'roulette','arcade-plinko':'plinko'}[gameId];
if(sceneName)scenes.go(sceneName);else{notify('গেম পাওয়া যায়নি');exit();}

function resize(){
  const scale=Math.min(window.innerWidth/W,window.innerHeight/H);
  canvas.style.width=Math.floor(W*scale)+'px';
  canvas.style.height=Math.floor(H*scale)+'px';
}
window.addEventListener('resize',resize);resize();
function unlock(){audio.ensure();audio.resume();}
window.addEventListener('mousedown',unlock);window.addEventListener('keydown',unlock);window.addEventListener('touchstart',unlock);
let last=performance.now();
function frame(now){let dt=(now-last)/1000;last=now;if(dt>0.05)dt=0.05;scenes.update(dt);scenes.render(g);input.lateUpdate();requestAnimationFrame(frame);}
requestAnimationFrame(frame);
