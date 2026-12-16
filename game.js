(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id),W=480,H=640;
// Render at native device pixel density while keeping the game physics in 480×640 logical units.
const DPR=Math.min(3,Math.max(1,window.devicePixelRatio||1));
canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
let mode='menu',hero='rita',score=0,best=0,frame=0,player,pipes=[],presents=[],particles=[],soundOn=true,audio,nextPresentFrame=0;
try{best=Number(localStorage.getItem('premia-best')||0)}catch(e){}$('best').innerHTML=best+' <span>♛</span>';
const rand=(a,b)=>a+Math.random()*(b-a);
const monkeyTaunts=[
'Ха-ха! Банан прошёл дальше тебя! 🍌',
'Обезьяны уже поставили это в лучшие моменты!',
'Даже труба удивилась такому манёвру!',
'Эй, кто-нибудь, принесите ему карту прохода!',
'План был отличный. Жаль, что полёт — нет.',
'Обезьяний совет постановил: ещё одну попытку!',
'Кажется, премия сегодня спряталась получше.',
'Мы бы подсказали, но сами смеёмся!',
'Трубы: 1. Ты: ну… почти.',
'Так близко к победе. И так далеко от премии!',
'Банановая комиссия просит тебя потренироваться.',
'Это был смелый полёт. Недолгий, но смелый!',
'Обезьяна справа говорит: «Я бы пролетел!»',
'Кажется, автопилот ушёл на обед.',
'Не переживай: бананы тоже падают. Иногда.',
'Следующий заход — и трубы точно запаникуют!',
'Подарки собирать умеешь, а трубы облетать? 😏',
'Аплодисменты! Особенно громко смеются сзади.'
];
let lastMonkeyTaunt=-1;
function randomMonkeyTaunt(){if(monkeyTaunts.length<2)return monkeyTaunts[0];let i=Math.floor(Math.random()*monkeyTaunts.length);if(i===lastMonkeyTaunt)i=(i+1+Math.floor(Math.random()*(monkeyTaunts.length-1)))%monkeyTaunts.length;lastMonkeyTaunt=i;return monkeyTaunts[i]}
const characterSprites={rita:new Image(),alena:new Image()};
const winterBackground=new Image();winterBackground.src='assets/winter-background-hd.webp';
winterBackground.onerror=()=>{winterBackground.onerror=null;winterBackground.src='assets/winter-bg.svg'};
const pipeSprite=new Image();pipeSprite.src='assets/pipe.svg';
characterSprites.rita.src='assets/rita-hd.webp';characterSprites.alena.src='assets/alena-hd.webp';
characterSprites.rita.onerror=()=>{characterSprites.rita.onerror=null;characterSprites.rita.src='assets/rita.svg'};
characterSprites.alena.onerror=()=>{characterSprites.alena.onerror=null;characterSprites.alena.src='assets/alena.svg'};
const flakes=Array.from({length:75},()=>({x:rand(0,W),y:rand(0,H),r:rand(.7,2.1),v:rand(.45,1.35),d:rand(-.35,.35)}));
function unlockAudio(){try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;audio=audio||new AudioCtx();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch(e){}}
function beep(freq=520,duration=.07,type='sine'){if(!soundOn)return;try{unlockAudio();if(!audio||audio.state!=='running')return;let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.05,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch(e){}}
function selectHero(h){hero=h;document.querySelectorAll('.hero').forEach(b=>b.classList.toggle('selected',b.dataset.hero===h));$('avatar').innerHTML='<img src="assets/'+h+'-hd.webp" onerror="this.onerror=null;this.src=\'assets/'+h+'.svg\'" alt="'+(h==='rita'?'Рита':'Алёна')+'">'}
document.querySelectorAll('.hero').forEach(b=>b.addEventListener('click',()=>selectHero(b.dataset.hero)));
$('sound').onclick=()=>{soundOn=!soundOn;$('sound').textContent=soundOn?'♫':'♪';if(soundOn){unlockAudio();setTimeout(()=>beep(600),80)}};
document.addEventListener('pointerdown',unlockAudio,{passive:true});document.addEventListener('touchstart',unlockAudio,{passive:true});
function start(){score=0;frame=0;pipes=[];presents=[];particles=[];nextPresentFrame=Math.floor(rand(95,165));player={x:125,y:300,vy:0,rot:0,wing:0};mode='play';$('screen').classList.add('hidden');$('result').classList.add('hidden');$('paused').classList.add('hidden');$('score').textContent=0;beep(680,.13)}
function flap(){if(mode!=='play')return;player.vy=-6.1;player.wing=1;beep(430,.055)}
function pause(){if(mode==='play'){mode='paused';$('paused').classList.remove('hidden')}else if(mode==='paused'){mode='play';$('paused').classList.add('hidden')}}
function finish(){if(mode!=='play')return;mode='over';let record=score>best;if(record){best=score;try{localStorage.setItem('premia-best',best)}catch(e){}}$('best').innerHTML=best+' <span>♛</span>';$('final-score').textContent='СЧЁТ: '+score;const bossRare=Math.random()<.08;const art=$('gameover-art');art.src=bossRare?'assets/boss-gameover.webp':'assets/monkeys-gameover.webp';art.alt=bossRare?'Начальник ругает за проигрыш':'Обезьяны смеются над проигрышем';$('result').classList.toggle('boss-ending',bossRare);$('gameover-emoji').textContent=bossRare?'😠':'🐒';$('result-title').textContent=bossRare?'НАЧАЛЬНИК НЕ ДОВОЛЕН!':(record?'НОВЫЙ РЕКОРД!':'ПРОРЫВ!');$('result-text').textContent=bossRare?'Наигрался? Может, поработаешь?':(record?'Новый рекорд?! Ладно, сегодня ты молодец… 🐒':randomMonkeyTaunt());$('record-note').textContent=record?'🏆 РЕКОРД ОБНОВЛЁН':'Твой рекорд: '+best;$('result').classList.remove('hidden');beep(145,.3,'sawtooth')}
$('start').onclick=()=>{unlockAudio();start()};$('retry').onclick=()=>{unlockAudio();start()};$('change').onclick=()=>{mode='menu';$('result').classList.add('hidden');$('screen').classList.remove('hidden')};$('pause').onclick=pause;$('resume').onclick=pause;
canvas.addEventListener('pointerdown',e=>{if(mode==='play'){e.preventDefault();flap()}});
const jumpButton=$('jump');jumpButton.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();unlockAudio();flap()});jumpButton.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
window.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();if(mode==='play')flap();else if(mode==='menu'||mode==='over')start();else if(mode==='paused')pause()}if(e.code==='Escape'||e.code==='KeyP')pause()});
function pipe(){let gap=Math.max(150,178-score*.35),top=rand(108,Math.min(340,H-gap-100));const p={x:W+30,top,gap,passed:false};pipes.push(p)}
function spawnPresent(){const x=player.x+rand(175,235);let y=player.y+rand(-48,48);y=Math.max(95,Math.min(H-105,y));const nearby=pipes.find(p=>x>=p.x-55&&x<=p.x+85);if(nearby){const gapTop=nearby.top+nearby.gap*.28,gapBottom=nearby.top+nearby.gap*.72;y=Math.max(gapTop,Math.min(gapBottom,y));}presents.push({x,y,taken:false})}
function burst(x,y){for(let i=0;i<18;i++)particles.push({x,y,vx:rand(-2.8,2.8),vy:rand(-3.3,1),life:rand(18,34),color:['#ffda67','#ff6f9e','#72dfff','#fff'][i%4]})}
function background(){if(winterBackground.complete&&winterBackground.naturalWidth){const iw=winterBackground.naturalWidth,ih=winterBackground.naturalHeight,scale=Math.max(W/iw,H/ih),sw=W/scale,sh=H/scale,sx=(iw-sw)/2,sy=(ih-sh)*.47;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(winterBackground,sx,sy,sw,sh,0,0,W,H)}else{let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#061b59');g.addColorStop(1,'#a4d5ef');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 // Soft foreground snowfall; the harbor art itself stays crisp and undistorted.
 flakes.forEach(f=>{ctx.fillStyle='#f3fbff';ctx.globalAlpha=.48;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();f.x+=f.d;f.y+=f.v;if(f.y>H+4){f.y=-4;f.x=rand(0,W)}});ctx.globalAlpha=1}
function drawPipe(p,top){const x=p.x-13,w=100;const y=top?0:p.top+p.gap,h=top?p.top:H-y;if(pipeSprite.complete&&pipeSprite.naturalWidth){ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const scale=w/pipeSprite.naturalWidth,drawH=pipeSprite.naturalHeight*scale,flangeOffset=53*scale;ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();if(top){ctx.translate(0,p.top+flangeOffset);ctx.scale(1,-1);ctx.drawImage(pipeSprite,x,0,w,drawH)}else{ctx.drawImage(pipeSprite,x,y-flangeOffset,w,drawH)}ctx.restore();return}
 ctx.fillStyle='#0870d1';ctx.fillRect(x+12,y+25,w-24,h-25);ctx.fillStyle='#d9f5ff';ctx.fillRect(x+5,top?y+h-32:y,w-10,7);ctx.fillStyle='#0a3475';ctx.fillRect(x+5,top?y+h-26:y+7,w-10,25)}
function drawHero(){const p=player,sprite=characterSprites[hero];ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.rotate(p.rot*.72);const bob=Math.sin(frame*.45)*1.5;if(sprite&&sprite.complete&&sprite.naturalWidth){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.shadowColor='#69dfff';ctx.shadowBlur=12;ctx.drawImage(sprite,-64,-46+bob,128,92)}else{ctx.fillStyle='#fff';ctx.fillRect(-20,-20,40,44)}ctx.restore()}
function draw(){background();pipes.forEach(p=>{drawPipe(p,true);drawPipe(p,false)});presents.forEach(g=>{ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.sin(frame*.1)*.08);ctx.shadowBlur=15;ctx.shadowColor='#ffd75a';ctx.fillStyle='#e92c50';ctx.fillRect(-13,-12,26,25);ctx.fillStyle='#ffdc58';ctx.fillRect(-3,-12,6,25);ctx.fillRect(-13,-3,26,5);ctx.strokeStyle='#fff1a4';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(-5,-15,7,5,-.4,0,7);ctx.ellipse(5,-15,7,5,.4,0,7);ctx.stroke();ctx.restore()});particles.forEach(a=>{ctx.globalAlpha=a.life/34;ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,4,4)});ctx.globalAlpha=1;if(player)drawHero()}
function update(){if(mode==='play'){frame++;if(frame%104===1)pipe();if(frame>=nextPresentFrame){spawnPresent();nextPresentFrame=frame+Math.floor(rand(135,285));}player.vy+=.31;player.y+=player.vy;player.rot=Math.min(.85,Math.max(-.55,player.vy*.08));pipes.forEach(p=>{p.x-=2.75;if(!p.passed&&p.x+73<player.x){p.passed=true;score++;$('score').textContent=score;beep(720,.045)}if(player.x+17>p.x&&player.x-17<p.x+73&&(player.y-18<p.top||player.y+22>p.top+p.gap))finish()});pipes=pipes.filter(p=>p.x>-100);presents=presents.filter(g=>g.x>-40&&!g.taken);presents.forEach(g=>{g.x-=2.75;if(!g.taken&&Math.abs(g.x-player.x)<38&&Math.abs(g.y-player.y)<43){g.taken=true;score+=2;$('score').textContent=score;burst(g.x,g.y);beep(920,.12,'triangle')}});presents=presents.filter(g=>g.x>-40&&!g.taken);if(player.y<0||player.y>H-25)finish()}particles.forEach(a=>{a.x+=a.vx;a.y+=a.vy;a.vy+=.08;a.life--});particles=particles.filter(a=>a.life>0)}
function loop(){update();draw();requestAnimationFrame(loop)}selectHero('rita');loop();})();