(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id),W=480,H=640;
// Render at native device pixel density while keeping the game physics in 480×640 logical units.
const DPR=Math.min(3,Math.max(1,window.devicePixelRatio||1));
canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
let mode='menu',hero='rita',score=0,best=0,frame=0,player,pipes=[],presents=[],particles=[],soundOn=true,audio,currentRunMode='free',activeLevel=0,levelProgress={pipes:0,samples:0,gold:0},nextPresentFrame=0,magnetUntil=0,slowUntil=0,ritaBonusUntil=0,abilityPulseUntil=0,shieldReady=false,shieldFlash=0,invulnerableUntil=0,powerMessage='',powerMessageUntil=0,ritaCooldownUntil=0,magnetCooldownUntil=0,alenaCooldownUntil=0,shieldUntil=0,envelope=null,nextEnvelopeCheck=0,certificateFrames=0,combo=0,comboUntil=0,runStats=null;
try{best=Number(localStorage.getItem('premia-best')||0)}catch(e){}$('best').innerHTML=best+' <span>♛</span>';
const dayKey=new Date().toISOString().slice(0,10),dailyGoal=10;let daily={date:dayKey,pipes:0,gifts:0,done:false},career={pipes:0,gifts:0,runs:0,heroes:[]};
try{const d=JSON.parse(localStorage.getItem('premia-daily')||'null');if(d&&d.date===dayKey)daily=d;career=JSON.parse(localStorage.getItem('premia-career')||'null')||career}catch(e){}
function saveProgress(){try{localStorage.setItem('premia-daily',JSON.stringify(daily));localStorage.setItem('premia-career',JSON.stringify(career))}catch(e){}}
const careerLevels=[
{name:'Первый анализ',place:'Учебная лаборатория',pipes:12,samples:6,brief:'Пройди первую длинную дистанцию и собери все контрольные образцы.',theme:0},
{name:'Чистая вода',place:'Станция фильтрации',pipes:20,samples:10,gold:1,brief:'Увеличенная дистанция и первая обязательная золотая проба.',theme:1},
{name:'Ледяной контроль',place:'Северный резервуар',pipes:30,samples:15,gold:2,brief:'Держи точную траекторию и найди две золотые пробы.',theme:2},
{name:'Смена на заводе',place:'Водоочистный комплекс',pipes:42,samples:21,gold:2,brief:'Долгая смена: больше препятствий, образцов и две редкие находки.',theme:3},
{name:'Золотой стандарт',place:'Контроль качества',pipes:56,samples:28,gold:3,brief:'Серьёзное испытание на выносливость и три золотые пробы.',theme:4},
{name:'Операция «Премия»',place:'Главная лаборатория',pipes:72,samples:36,gold:4,brief:'Финальный марафон: максимальная дистанция и четыре золотые пробы.',theme:5}
];
let careerSave={unlocked:0,completed:[]};
try{const savedCareer=JSON.parse(localStorage.getItem('premia-career-levels')||'null');if(savedCareer){careerSave.unlocked=Math.max(0,Math.min(careerLevels.length-1,Number(savedCareer.unlocked)||0));careerSave.completed=Array.isArray(savedCareer.completed)?savedCareer.completed:[]}}catch(e){}
function saveCareer(){try{localStorage.setItem('premia-career-levels',JSON.stringify(careerSave))}catch(e){}}
function refreshCareerMenu(){const list=$('career-levels');if(!list)return;list.innerHTML=careerLevels.map((lv,i)=>{const done=careerSave.completed.includes(i),open=i<=careerSave.unlocked;return '<button class="career-level '+(done?'done':'')+'" data-level="'+i+'" '+(!open?'disabled':'')+'><span class="career-level-num">'+(done?'✓':String(i+1).padStart(2,'0'))+'</span><span class="career-level-copy"><b>'+lv.name+'</b><small>'+lv.place+' · 🚧 '+lv.pipes+' труб · 🧪 '+lv.samples+' проб'+(lv.gold?' · ✨ '+lv.gold+' золотых':'')+'</small></span><span class="career-level-state">'+(done?'ПРОЙДЕН':open?'ИГРАТЬ':'🔒')+'</span></button>'}).join('');list.querySelectorAll('[data-level]').forEach(btn=>btn.addEventListener('click',()=>{if(!btn.disabled)start('career',Number(btn.dataset.level))}));const progress=$('career-overview');if(progress)progress.textContent=careerSave.completed.length+' / '+careerLevels.length+' уровней пройдено';}
function refreshCareerHud(){const hud=$('career-hud');if(!hud)return;if(currentRunMode!=='career'||!player||mode!=='play'){hud.classList.add('hidden');return}const lv=careerLevels[activeLevel];hud.classList.remove('hidden');$('career-hud-title').textContent='УРОВЕНЬ '+(activeLevel+1)+' · '+lv.name;$('career-hud-location').textContent=lv.place;$('career-hud-pipes').textContent='🚧 '+levelProgress.pipes+' / '+lv.pipes;$('career-hud-samples').textContent='🧪 '+levelProgress.samples+' / '+lv.samples;$('career-hud-gold').textContent=lv.gold?'✨ '+levelProgress.gold+' / '+lv.gold:'';}
function checkCareerLevel(){if(currentRunMode!=='career'||mode!=='play')return;const lv=careerLevels[activeLevel];if(levelProgress.pipes>=lv.pipes&&levelProgress.samples>=lv.samples&&(!lv.gold||levelProgress.gold>=lv.gold)){document.body.classList.remove('game-active');mode='levelcomplete';$('career-hud').classList.add('hidden');$('career-win-title').textContent='УРОВЕНЬ ПРОЙДЕН!';$('career-win-name').textContent=lv.name;$('career-win-copy').textContent='Все задачи выполнены. Отличная работа!';const reward=12+activeLevel*4;wallet+=reward;runStats.coins+=reward;saveShop();refreshShop();if(!careerSave.completed.includes(activeLevel))careerSave.completed.push(activeLevel);careerSave.unlocked=Math.max(careerSave.unlocked,Math.min(careerLevels.length-1,activeLevel+1));saveCareer();$('career-win-reward').textContent='НАГРАДА: +'+reward+' 🪙';$('career-next').textContent=activeLevel===careerLevels.length-1?'ВЕРНУТЬСЯ К УРОВНЯМ':'СЛЕДУЮЩИЙ УРОВЕНЬ ➜';$('career-next').onclick=()=>{$('career-win').classList.add('hidden');if(activeLevel===careerLevels.length-1){mode='menu';$('career-select').classList.remove('hidden');refreshCareerMenu()}else start('career',activeLevel+1)};$('career-win').classList.remove('hidden');beep(980,.2,'triangle')}}
function refreshProgress(){const done=daily.done,bar=$('daily-bar'),dailyText=$('daily-progress'),careerText=$('career-progress'),achievementText=$('achievement-list');if(dailyText)dailyText.textContent=done?'ВЫПОЛНЕНО! 🎉':Math.min(daily.pipes,dailyGoal)+' / '+dailyGoal+' труб';if(bar)bar.style.width=Math.min(100,daily.pipes/dailyGoal*100)+'%';if(careerText)careerText.textContent='🧪 '+career.gifts+' проб воды · 🚧 '+career.pipes+' труб · 🎮 '+career.runs+' забегов';const badges=[];if(career.gifts>=25)badges.push('🧪 Золотая рамка');if(career.pipes>=50)badges.push('❄ Снежный след');if(career.heroes.length===3)badges.push('🌌 Северное сияние');if(achievementText)achievementText.textContent=badges.length?'ОТКРЫТО: '+badges.join(' · '):'Награды: 25 проб воды / 50 труб / все герои';const coinText=$('coin-count');if(coinText)coinText.textContent='🪙 '+wallet;}
const shopItems=[{id:'rose',name:'Розовое сияние',desc:'Мягкая розовая аура',price:25,icon:'🌸'},{id:'star',name:'Звёздные искры',desc:'Искры вокруг героя',price:40,icon:'✨'},{id:'frost',name:'Ледяной контур',desc:'Морозная голубая рамка',price:35,icon:'❄️'}];let wallet=0,owned=['default'],equipped='default';try{const saved=JSON.parse(localStorage.getItem('premia-shop')||'null');if(saved){wallet=Math.max(0,Number(saved.wallet)||0);owned=Array.isArray(saved.owned)?saved.owned:['default'];equipped=typeof saved.equipped==='string'?saved.equipped:'default'}}catch(e){}if(!owned.includes('default'))owned.push('default');if(!owned.includes(equipped))equipped='default';
function saveShop(){try{localStorage.setItem('premia-shop',JSON.stringify({wallet,owned,equipped}))}catch(e){}}
function refreshShop(){const balance=$('shop-balance');if(balance)balance.textContent='🪙 '+wallet+' МОНЕТ';const list=$('shop-items');if(!list)return;list.innerHTML=shopItems.map(item=>{const has=owned.includes(item.id),active=equipped===item.id;return '<div class="shop-item"><div class="shop-icon">'+item.icon+'</div><div class="shop-info"><b>'+item.name+'</b><small>'+item.desc+'</small><em>'+item.price+' 🪙</em></div><button class="shop-action" data-item="'+item.id+'" '+(!has&&wallet<item.price?'disabled':'')+'>'+(active?'СНЯТЬ':has?'НАДЕТЬ':'КУПИТЬ')+'</button></div>'}).join('');list.querySelectorAll('.shop-action').forEach(button=>button.addEventListener('click',()=>{const item=shopItems.find(x=>x.id===button.dataset.item);if(!item)return;if(owned.includes(item.id)){equipped=equipped===item.id?'default':item.id}else if(wallet>=item.price){wallet-=item.price;owned.push(item.id);equipped=item.id}else return;saveShop();refreshShop();refreshProgress()}))}
refreshProgress();refreshShop();
const rand=(a,b)=>a+Math.random()*(b-a);
// Portable rounded rectangle path for mobile browsers.
function roundedRectPath(x,y,w,h,r){r=Math.max(0,Math.min(r,Math.abs(w)/2,Math.abs(h)/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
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
const characterSprites={rita:new Image(),alena:new Image(),dasha:new Image()};
const winterBackground=new Image();winterBackground.src='assets/winter-background-hd.webp';
const careerBackgrounds=Array.from({length:6},(_,i)=>{const img=new Image();img.src='assets/career/career-'+String(i+1).padStart(2,'0')+'-'+['lab','filtration','ice-reservoir','factory','quality','main-lab'][i]+'.webp';return img});
winterBackground.onerror=()=>{winterBackground.onerror=null;winterBackground.src='assets/winter-bg.svg'};
const pipeSprite=new Image();pipeSprite.src='assets/pipe.svg';
characterSprites.rita.src='assets/rita-hd.webp';characterSprites.alena.src='assets/alena-hd.webp';characterSprites.dasha.src='assets/dasha-game.webp';
characterSprites.rita.onerror=()=>{characterSprites.rita.onerror=null;characterSprites.rita.src='assets/rita.svg'};
characterSprites.alena.onerror=()=>{characterSprites.alena.onerror=null;characterSprites.alena.src='assets/alena.svg'};
const flakes=Array.from({length:75},()=>({x:rand(0,W),y:rand(0,H),r:rand(.7,2.1),v:rand(.45,1.35),d:rand(-.35,.35)}));
function unlockAudio(){try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;audio=audio||new AudioCtx();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch(e){}}
function beep(freq=520,duration=.07,type='sine'){if(!soundOn)return;try{unlockAudio();if(!audio||audio.state!=='running')return;let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.05,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch(e){}}
function selectHero(h){hero=h;document.querySelectorAll('.hero').forEach(b=>b.classList.toggle('selected',b.dataset.hero===h));const names={rita:'Рита',alena:'Алёна',dasha:'Даша'},avatarFiles={rita:'rita-hd.webp',alena:'alena-hd.webp',dasha:'dasha-avatar.webp'};$('avatar').innerHTML='<img src="assets/'+avatarFiles[h]+'" alt="'+names[h]+'">'}

document.querySelectorAll('.hero').forEach(b=>b.addEventListener('click',()=>selectHero(b.dataset.hero)));
$('open-shop').onclick=()=>{$('shop').classList.remove('hidden');refreshShop()};$('close-shop').onclick=()=>$('shop').classList.add('hidden');
$('sound').onclick=()=>{soundOn=!soundOn;$('sound').textContent=soundOn?'♫':'♪';if(soundOn){unlockAudio();setTimeout(()=>beep(600),80)}};
document.addEventListener('pointerdown',unlockAudio,{passive:true});document.addEventListener('touchstart',unlockAudio,{passive:true});
function showPower(text){powerMessage=text;powerMessageUntil=frame+100;}
function abilityLabel(){if(hero==='rita')return frame<ritaCooldownUntil?'Х2 · КД '+Math.ceil((ritaCooldownUntil-frame)/60)+'с':'⚡ Х2 · АКТИВИРОВАТЬ';if(hero==='alena')return frame<alenaCooldownUntil?'ЩИТ · КД '+Math.ceil((alenaCooldownUntil-frame)/60)+'с':'🛡 ЩИТ · АКТИВИРОВАТЬ';return frame<magnetCooldownUntil?'МАГНИТ · КД '+Math.ceil((magnetCooldownUntil-frame)/60)+'с':'🧲 МАГНИТ · АКТИВИРОВАТЬ'}
function refreshAbility(){const b=$('ability');if(!b)return;b.textContent=abilityLabel();b.disabled=mode!=='play'||(hero==='rita'&&frame<ritaCooldownUntil)||(hero==='alena'&&frame<alenaCooldownUntil)||(hero==='dasha'&&frame<magnetCooldownUntil)}
function activateAbility(){if(mode!=='play')return;if(hero==='rita'){if(frame<ritaCooldownUntil)return;ritaBonusUntil=frame+900;ritaCooldownUntil=frame+3600;abilityPulseUntil=frame+900;showPower('Х2! ДВОЙНЫЕ ОЧКИ · 15 СЕКУНД!');burst(player.x,player.y);beep(640,.16,'sawtooth')}else if(hero==='alena'){if(frame<alenaCooldownUntil)return;shieldReady=false;shieldUntil=frame+300;alenaCooldownUntil=frame+3600;invulnerableUntil=shieldUntil;player.vy=-4.5;abilityPulseUntil=frame+300;showPower('ЩИТ АКТИВИРОВАН · 5 СЕКУНД!');burst(player.x,player.y);beep(300,.2,'triangle')}else{if(frame<magnetCooldownUntil)return;magnetUntil=frame+480;magnetCooldownUntil=frame+3600;abilityPulseUntil=frame+480;showPower('МАГНИТ ПРОБ ВОДЫ · 8 СЕКУНД!');beep(780,.15,'triangle')}refreshAbility()}
function start(runMode='free',levelIndex=0){document.body.classList.add('game-active');currentRunMode=runMode;activeLevel=levelIndex;levelProgress={pipes:0,samples:0,gold:0};runStats={pipes:0,samples:0,normal:0,ice:0,gold:0,coins:0,maxCombo:0,completed:0};combo=0;comboUntil=0;career.runs++;if(!career.heroes.includes(hero))career.heroes.push(hero);saveProgress();refreshProgress();score=0;frame=0;pipes=[];presents=[];particles=[];envelope=null;nextEnvelopeCheck=480;certificateFrames=0;nextPresentFrame=Math.floor(rand(95,165));magnetUntil=0;slowUntil=0;ritaBonusUntil=0;abilityPulseUntil=0;shieldReady=hero==='alena';shieldFlash=0;invulnerableUntil=0;shieldUntil=0;ritaCooldownUntil=0;magnetCooldownUntil=0;alenaCooldownUntil=0;powerMessage='';powerMessageUntil=0;player={x:125,y:300,vy:0,rot:0,wing:0};mode='play';$('screen').classList.add('hidden');$('result').classList.add('hidden');$('paused').classList.add('hidden');$('career-select').classList.add('hidden');$('career-win').classList.add('hidden');$('career-hud').classList.toggle('hidden',currentRunMode!=='career');refreshCareerHud();$('score').textContent=0;showPower('СПОСОБНОСТЬ ГОТОВА — НАЖМИ КНОПКУ!');refreshAbility();beep(680,.13)}
function flap(){if(mode!=='play')return;player.vy=-6.1;player.wing=1;beep(430,.055)}
function pause(){if(mode==='play'){mode='paused';$('paused').classList.remove('hidden')}else if(mode==='paused'){mode='play';$('paused').classList.add('hidden')}refreshAbility()}
function finish(){if(mode!=='play')return;document.body.classList.remove('game-active');mode='over';$('career-hud').classList.add('hidden');refreshAbility();const goals=[{label:'Пройти 8 труб',done:runStats.pipes>=8,reward:5},{label:'Собрать 5 проб',done:runStats.samples>=5,reward:5},{label:'Найти золотую пробу',done:runStats.gold>=1,reward:8}];runStats.completed=goals.filter(g=>g.done).length;const reward=goals.filter(g=>g.done).reduce((n,g)=>n+g.reward,0);if(reward){wallet+=reward;runStats.coins+=reward;saveShop();refreshShop()}$('result-stats').textContent='🚧 Трубы: '+runStats.pipes+' · 🧪 Пробы: '+runStats.samples+' · 🪙 Монеты: '+runStats.coins+' · 🔥 Лучшее комбо: ×'+runStats.maxCombo;$('result-missions').textContent='ЗАДАНИЯ: '+goals.map(g=>(g.done?'✓ ':'○ ')+g.label+(g.done?' (+'+g.reward+' 🪙)':'')).join('  ·  ');let record=score>best;if(record){best=score;try{localStorage.setItem('premia-best',best)}catch(e){}}$('best').innerHTML=best+' <span>♛</span>';$('final-score').textContent='СЧЁТ: '+score;$('gameover-emoji').textContent=record?'🏆':'💥';$('result-title').textContent=record?'РЕКОРД ВЗЯТ!':'ПРЕМИЯ УЛЕТЕЛА!';$('result-text').textContent=currentRunMode==='career'?'Испытание не завершено. Попробуй ещё раз!':record?'Вот это полёт! Бухгалтерия уже нервничает.':randomMonkeyTaunt();$('record-note').textContent=currentRunMode==='career'?'Уровень '+(activeLevel+1)+' · '+careerLevels[activeLevel].name:record?'🏆 РЕКОРД ОБНОВЛЁН':'Твой рекорд: '+best;$('result').classList.remove('hidden');beep(145,.3,'sawtooth')}
$('start').onclick=()=>{unlockAudio();start('free')};$('open-career').onclick=()=>{$('career-select').classList.remove('hidden');refreshCareerMenu()};$('close-career').onclick=()=>{document.body.classList.remove('game-active');mode='menu';$('career-select').classList.add('hidden');$('career-win').classList.add('hidden');$('screen').classList.remove('hidden');$('career-hud').classList.add('hidden')};$('career-menu-back').onclick=()=>{document.body.classList.remove('game-active');mode='menu';$('career-win').classList.add('hidden');$('screen').classList.remove('hidden');$('career-select').classList.remove('hidden');$('career-hud').classList.add('hidden');refreshCareerMenu()};$('retry').onclick=()=>{unlockAudio();start(currentRunMode,activeLevel)};$('change').onclick=()=>{document.body.classList.remove('game-active');mode='menu';$('result').classList.add('hidden');$('screen').classList.remove('hidden');$('career-hud').classList.add('hidden')};$('pause').onclick=pause;$('resume').onclick=pause;$('ability').onclick=activateAbility;
canvas.addEventListener('pointerdown',e=>{if(mode==='play'){e.preventDefault();flap()}},{passive:false});
// Keep mobile browsers from scrolling or rubber-banding the page while a run is active.
document.addEventListener('touchmove',e=>{if(document.body.classList.contains('game-active'))e.preventDefault()},{passive:false});
document.addEventListener('wheel',e=>{if(document.body.classList.contains('game-active'))e.preventDefault()},{passive:false});
document.addEventListener('gesturestart',e=>{if(document.body.classList.contains('game-active'))e.preventDefault()},{passive:false});
// Dedicated jump button removed; taps on the canvas trigger flap().
window.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();if(mode==='play')flap();else if(mode==='menu'||mode==='over')start();else if(mode==='paused')pause()}if(e.code==='Escape'||e.code==='KeyP')pause()});
function currentPipeSpeed(){return currentRunMode==='career'?2.9+activeLevel*.22:2.75}
function currentPipeGap(){return currentRunMode==='career'?Math.max(138,174-activeLevel*6-score*.20):Math.max(150,178-score*.35)}
function currentPipeInterval(){return currentRunMode==='career'?Math.max(88,112-activeLevel*4):116}
function pipe(){let gap=currentPipeGap(),top=rand(108,Math.min(340,H-gap-100));const p={x:W+30,top,gap,passed:false,variant:Math.floor(Math.random()*3)};pipes.push(p)}
function spawnPresent(){const x=player.x+rand(175,235);let y=player.y+rand(-48,48);y=Math.max(95,Math.min(H-105,y));const nearby=pipes.find(p=>x>=p.x-55&&x<=p.x+85);if(nearby){const gapTop=nearby.top+nearby.gap*.28,gapBottom=nearby.top+nearby.gap*.72;y=Math.max(gapTop,Math.min(gapBottom,y));}const roll=Math.random(),type=roll<.13?'gold':roll<.16?'ice':'normal';presents.push({x,y,taken:false,type})}
function burst(x,y){for(let i=0;i<18;i++)particles.push({x,y,vx:rand(-2.8,2.8),vy:rand(-3.3,1),life:rand(18,34),color:['#ffda67','#ff6f9e','#72dfff','#fff'][i%4]})}
function catchEnvelope(){envelope=null;mode='award';certificateFrames=210;for(let i=0;i<95;i++)particles.push({x:rand(35,W-35),y:rand(40,H-40),vx:rand(-3.8,3.8),vy:rand(-5,-.5),life:rand(55,115),color:['#ffdf72','#ff6f9e','#72dfff','#ffffff','#9cffc7'][i%5]});beep(880,.18,'triangle');setTimeout(()=>beep(1180,.22,'triangle'),140);setTimeout(()=>beep(1480,.28,'triangle'),290)}
function drawEnvelope(){if(!envelope)return;const bob=Math.sin(frame*.13)*5;ctx.save();ctx.translate(envelope.x,envelope.y+bob);ctx.rotate(Math.sin(frame*.09)*.08);ctx.shadowColor='#ffe27a';ctx.shadowBlur=22;ctx.fillStyle='#fff4d1';ctx.strokeStyle='#b97825';ctx.lineWidth=3;roundedRectPath(-27,-19,54,38,7);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#e7a63d';ctx.beginPath();ctx.moveTo(-25,-16);ctx.lineTo(0,4);ctx.lineTo(25,-16);ctx.stroke();ctx.beginPath();ctx.moveTo(-25,16);ctx.lineTo(-5,-2);ctx.moveTo(25,16);ctx.lineTo(5,-2);ctx.stroke();ctx.fillStyle='#2c9b57';ctx.font='bold 17px Rubik';ctx.textAlign='center';ctx.fillText('₽',0,7);ctx.restore()}
function drawCertificate(){const t=certificateFrames;ctx.save();ctx.fillStyle='rgba(4,17,53,.72)';ctx.fillRect(0,0,W,H);const pop=Math.min(1,(210-t)/12+.15);ctx.translate(W/2,H/2);ctx.scale(Math.max(.1,pop),Math.max(.1,pop));ctx.rotate(Math.sin((210-t)*.09)*.015);ctx.shadowColor='#ffe17a';ctx.shadowBlur=28;ctx.fillStyle='#fff7d9';ctx.strokeStyle='#e9b94e';ctx.lineWidth=7;roundedRectPath(-164,-180,328,360,18);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#b77a2b';ctx.lineWidth=2;ctx.strokeRect(-146,-162,292,324);ctx.textAlign='center';ctx.fillStyle='#b87928';ctx.font='bold 17px Rubik';ctx.fillText('ПОЧЁТНАЯ ГРАМОТА',0,-119);ctx.fillStyle='#244b85';ctx.font='bold 35px Rubik';ctx.fillText('Ты молодец!',0,-43);ctx.fillStyle='#c48b35';ctx.font='48px serif';ctx.fillText('🏅',0,22);ctx.fillStyle='#4b5570';ctx.font='italic 17px Rubik';ctx.fillText('может в следующий раз',0,79);ctx.fillText('повезёт?',0,104);ctx.fillStyle='#b87928';ctx.font='bold 12px Rubik';ctx.fillText('ЗА УПОРСТВО И ОТЛИЧНЫЙ ПОЛЁТ',0,139);ctx.restore();ctx.save();ctx.textAlign='center';ctx.font='bold 18px Rubik';ctx.fillStyle='#fff';ctx.shadowColor='#000';ctx.shadowBlur=8;ctx.fillText('ПОЗДРАВЛЯЕМ!',W/2,80);ctx.restore()}
function background(){const careerBg=currentRunMode==='career'?careerBackgrounds[activeLevel]:null;const bg=careerBg&&careerBg.complete&&careerBg.naturalWidth?careerBg:winterBackground;if(bg.complete&&bg.naturalWidth){const iw=bg.naturalWidth,ih=bg.naturalHeight,scale=Math.max(W/iw,H/ih),sw=W/scale,sh=H/scale,sx=(iw-sw)/2,sy=(ih-sh)*.47;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(bg,sx,sy,sw,sh,0,0,W,H)}else{let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#061b59');g.addColorStop(1,'#a4d5ef');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 flakes.forEach(f=>{ctx.fillStyle='#f3fbff';ctx.globalAlpha=.48;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();f.x+=f.d;f.y+=f.v;if(f.y>H+4){f.y=-4;f.x=rand(0,W)}});ctx.globalAlpha=1}
function drawPipe(p,top){const x=p.x-13,w=100;const y=top?0:p.top+p.gap,h=top?p.top:H-y;if(pipeSprite.complete&&pipeSprite.naturalWidth){ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const scale=w/pipeSprite.naturalWidth,flangeOffset=53*scale;ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();if(top){ctx.translate(0,p.top+flangeOffset);ctx.scale(1,-1);ctx.drawImage(pipeSprite,x,0,w,Math.max(pipeSprite.naturalHeight*scale,p.top+flangeOffset))}else{ctx.drawImage(pipeSprite,x,y-flangeOffset,w,Math.max(pipeSprite.naturalHeight*scale,h+flangeOffset))}ctx.restore();ctx.save();ctx.globalAlpha=.72;ctx.strokeStyle=['#7eeaff','#ffe08a','#c5a5ff'][p.variant];ctx.lineWidth=3;const bandY=top?p.top-18:p.top+p.gap+18;ctx.beginPath();ctx.moveTo(x+10,bandY);ctx.lineTo(x+w-10,bandY);ctx.stroke();ctx.fillStyle=['#8deaff','#ffe08a','#c5a5ff'][p.variant];for(let k=0;k<3;k++){const bx=x+25+k*25;ctx.beginPath();ctx.arc(bx,bandY+(top?-8:8),3,0,Math.PI*2);ctx.fill()}ctx.restore();return}
 ctx.fillStyle='#0870d1';ctx.fillRect(x+12,y+25,w-24,h-25);ctx.fillStyle='#d9f5ff';ctx.fillRect(x+5,top?y+h-32:y,w-10,7);ctx.fillStyle='#0a3475';ctx.fillRect(x+5,top?y+h-26:y+7,w-10,25)}
function drawHero(){
 const p=player,sprite=characterSprites[hero];
 ctx.save();
 ctx.translate(Math.round(p.x),Math.round(p.y));
 ctx.rotate(p.rot*.72);
 const bob=Math.sin(frame*.45)*1.5;
 if(sprite&&sprite.complete&&sprite.naturalWidth){
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.shadowColor='#69dfff';ctx.shadowBlur=8;
  if(hero==='dasha')ctx.drawImage(sprite,-58,-51+bob,116,102);
  else ctx.drawImage(sprite,-64,-46+bob,128,92);
 }else{ctx.fillStyle='#fff';ctx.fillRect(-20,-20,40,44)}
 ctx.restore();
}

function drawShopEffect(){
 if(!player||mode!=='play'||equipped==='default')return;
 const t=frame,x=player.x,y=player.y;
 ctx.save();ctx.translate(x,y);
 if(equipped==='rose'){
  // Floating rose petals and tiny blossoms; deliberately no enclosing aura.
  for(let i=0;i<8;i++){const a=t*.025+i*Math.PI/4;const r=38+Math.sin(t*.07+i)*9;const px=Math.cos(a)*r,py=Math.sin(a)*r;
   ctx.save();ctx.translate(px,py);ctx.rotate(a+t*.012);ctx.globalAlpha=.72+.22*Math.sin(t*.1+i);ctx.fillStyle=i%2?'#ff8fc8':'#ffd1e7';ctx.shadowColor='#ff5cae';ctx.shadowBlur=10;
   ctx.beginPath();ctx.ellipse(0,0,3.2,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.globalAlpha=.9;ctx.fillStyle='#ffb8d8';for(let i=0;i<3;i++){const px=Math.sin(t*.035+i*2.1)*49,py=Math.cos(t*.045+i*2.1)*34;ctx.beginPath();ctx.arc(px,py,2.1,0,Math.PI*2);ctx.fill()}
 }else if(equipped==='star'){
  // Twinkling star motes at staggered positions around the hero.
  for(let i=0;i<9;i++){const a=t*.018+i*2.399,r=34+(i%3)*12+Math.sin(t*.09+i)*5,px=Math.cos(a)*r,py=Math.sin(a)*r,sz=2+((Math.sin(t*.13+i)+1)*1.5);
   ctx.save();ctx.translate(px,py);ctx.rotate(t*.025+i);ctx.globalAlpha=.45+.5*(.5+.5*Math.sin(t*.12+i));ctx.fillStyle=i%3?'#fff1a8':'#8deaff';ctx.shadowColor=i%3?'#ffd45e':'#8deaff';ctx.shadowBlur=12;
   ctx.beginPath();ctx.moveTo(0,-sz*2.2);ctx.lineTo(sz*.55,-sz*.55);ctx.lineTo(sz*2.1,0);ctx.lineTo(sz*.55,sz*.55);ctx.lineTo(0,sz*2.2);ctx.lineTo(-sz*.55,sz*.55);ctx.lineTo(-sz*2.1,0);ctx.lineTo(-sz*.55,-sz*.55);ctx.closePath();ctx.fill();ctx.restore();
  }
 }else if(equipped==='frost'){
  // Independent icy crystal shards and snow motes, never a closed outline.
  for(let i=0;i<7;i++){const a=-t*.022+i*2.399,r=39+(i%2)*15+Math.sin(t*.06+i)*4,px=Math.cos(a)*r,py=Math.sin(a)*r;
   ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.globalAlpha=.68+.25*Math.sin(t*.08+i);ctx.strokeStyle='#a9f4ff';ctx.fillStyle='rgba(119,224,255,.25)';ctx.lineWidth=1.5;ctx.shadowColor='#55dfff';ctx.shadowBlur=11;
   ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(4,0);ctx.lineTo(0,8);ctx.lineTo(-4,0);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(7,0);ctx.moveTo(0,-7);ctx.lineTo(0,7);ctx.stroke();ctx.restore();
  }
 }
 ctx.restore();
}
function drawAbilityEffect(){
 if(!player||mode!=='play')return;
 const active=hero==='rita'?frame<ritaBonusUntil:hero==='alena'?frame<shieldUntil:frame<magnetUntil;
 if(!active)return;
 const x=player.x,y=player.y,t=frame;
 ctx.save();ctx.translate(x,y);
 if(hero==='rita'){
  // Lightning streaks and sparks only — no enclosing rings or oval outlines.
  ctx.globalAlpha=.9;ctx.strokeStyle='#ffe66d';ctx.lineWidth=3;ctx.shadowColor='#ffcf42';ctx.shadowBlur=18;
  for(let i=0;i<5;i++){const a=t*.11+i*Math.PI*2/5;const r=39+Math.sin(t*.2+i)*5;
   ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
   ctx.lineTo(Math.cos(a+.12)*(r+9),Math.sin(a+.12)*(r+9));
   ctx.lineTo(Math.cos(a+.03)*(r+17),Math.sin(a+.03)*(r+17));ctx.stroke();
  }
  ctx.fillStyle='#fff3a0';for(let i=0;i<9;i++){const a=t*.08+i*Math.PI*2/9;const r=43+Math.sin(t*.16+i)*8;ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,2+Math.sin(t*.2+i),0,Math.PI*2);ctx.fill()}
 }else if(hero==='alena'){
  // Separate floating shield facets, not a bubble or oval around the hero.
  ctx.globalAlpha=.9;ctx.shadowColor='#65eaff';ctx.shadowBlur=17;ctx.strokeStyle='#8ff3ff';ctx.fillStyle='rgba(75,205,255,.2)';ctx.lineWidth=2.5;
  for(let i=0;i<6;i++){const a=t*.035+i*Math.PI/3;const px=Math.cos(a)*48,py=Math.sin(a)*49;
   ctx.save();ctx.translate(px,py);ctx.rotate(a);
   ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(8,-3);ctx.lineTo(6,7);ctx.lineTo(0,11);ctx.lineTo(-6,7);ctx.lineTo(-8,-3);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  ctx.globalAlpha=.8;ctx.fillStyle='#e6fcff';for(let i=0;i<5;i++){const a=-t*.06+i*Math.PI*2/5;ctx.beginPath();ctx.arc(Math.cos(a)*58,Math.sin(a)*56,2.2,0,Math.PI*2);ctx.fill()}
 }else{
  // Magnetic attraction sparks and short curved dashes, with open space around the character.
  ctx.globalAlpha=.85;ctx.strokeStyle='#ff5bd6';ctx.shadowColor='#bd65ff';ctx.shadowBlur=18;ctx.lineWidth=3;
  for(let i=0;i<5;i++){const a=t*.07+i*Math.PI*2/5;const r=51+Math.sin(t*.14+i)*6;
   ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,7,a-.9,a+.9);ctx.stroke();
  }
  ctx.strokeStyle='#8beaff';ctx.lineWidth=2;
  for(let i=0;i<7;i++){const a=-t*.08+i*Math.PI*2/7;const r=58+Math.sin(t*.12+i)*5;ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(Math.cos(a)* (r+7),Math.sin(a)*(r+7));ctx.stroke()}
  ctx.fillStyle='#fff';ctx.font='bold 11px Rubik';ctx.textAlign='center';ctx.fillText('✦',Math.cos(t*.08)*58,Math.sin(t*.08)*50-5);
 }
 ctx.restore();
}
function draw(){background();pipes.forEach(p=>{drawPipe(p,true);drawPipe(p,false)});presents.forEach(g=>{
 ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.sin(frame*.1)*.055);
 const glow=g.type==='gold'?'#ffd66b':g.type==='ice'?'#8cecff':'#65dfff';
 const liquid=g.type==='gold'?'#e9ad35':g.type==='ice'?'#8beeff':'#36a9d6';
 ctx.shadowColor=glow;ctx.shadowBlur=16;
 // Small laboratory sample vial with a narrow neck, rounded glass body and visible water.
 ctx.fillStyle='rgba(225,248,255,.22)';ctx.strokeStyle='#e7fbff';ctx.lineWidth=2.2;
 ctx.beginPath();ctx.moveTo(-5,-19);ctx.lineTo(-5,-9);ctx.bezierCurveTo(-5,-5,-13,-2,-13,7);ctx.lineTo(-13,13);ctx.quadraticCurveTo(-13,19,-7,19);ctx.lineTo(7,19);ctx.quadraticCurveTo(13,19,13,13);ctx.lineTo(13,7);ctx.bezierCurveTo(13,-2,5,-5,5,-9);ctx.lineTo(5,-19);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.shadowBlur=0;ctx.fillStyle=liquid;ctx.globalAlpha=.9;
 ctx.beginPath();ctx.moveTo(-10,6);ctx.quadraticCurveTo(0,3,10,6);ctx.lineTo(10,13);ctx.quadraticCurveTo(10,16,6,16);ctx.lineTo(-6,16);ctx.quadraticCurveTo(-10,16,-10,13);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
 ctx.fillStyle=g.type==='gold'?'#ffe29a':'#dffaff';ctx.fillRect(-6,-23,12,5);ctx.fillStyle='#9ac7d9';ctx.fillRect(-4,-18,8,2);
 ctx.fillStyle='#17466c';ctx.font='bold 6px Rubik';ctx.textAlign='center';ctx.fillText(g.type==='gold'?'LAB+':g.type==='ice'?'ICE':'H₂O',0,1);ctx.fillStyle='rgba(255,255,255,.8)';for(let b=0;b<2;b++){const by=8+Math.sin(frame*.13+b*2.7)*5;ctx.beginPath();ctx.arc(-4+b*8,by,1.4,0,Math.PI*2);ctx.fill()}
 if(g.type==='ice'){ctx.strokeStyle='#efffff';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-17,-10);ctx.lineTo(-13,-6);ctx.moveTo(16,0);ctx.lineTo(20,4);ctx.stroke()}
 if(g.type==='gold'){ctx.fillStyle='#fff0b2';ctx.beginPath();ctx.arc(13,-14,2,0,Math.PI*2);ctx.fill()}
 ctx.restore();
});drawEnvelope();particles.forEach(a=>{ctx.globalAlpha=Math.min(1,a.life/34);ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,4,4)});ctx.globalAlpha=1;if(player){drawHero();drawShopEffect();drawAbilityEffect()}if(mode==='play'&&frame<powerMessageUntil){ctx.save();ctx.globalAlpha=Math.min(1,(powerMessageUntil-frame)/18);ctx.fillStyle='#06265b';ctx.strokeStyle='#8de8ff';ctx.lineWidth=2;roundedRectPath(120,68,240,34,10);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font="bold 13px Rubik, sans-serif";ctx.textAlign='center';ctx.fillText(powerMessage,240,90);ctx.restore()}if(mode==='award')drawCertificate();}
function update(){if(mode==='award'){certificateFrames--;if(certificateFrames<=0){mode='play';invulnerableUntil=frame+180;showPower('ЗАЩИТА ПОСЛЕ ГРАМОТЫ · 3 СЕК');refreshAbility()}}else if(mode==='play'){frame++;if(combo>0&&frame>comboUntil)combo=0;refreshAbility();if(score>100&&frame>=nextEnvelopeCheck&&!envelope){if(Math.random()<.38){envelope={x:W+40,y:rand(130,H-130)};showPower('ПОЧТОВАЯ ПРЕМИЯ! ЛОВИ КОНВЕРТ!')}nextEnvelopeCheck=frame+Math.floor(rand(420,720))}if(envelope){envelope.x-=2.2;if(Math.abs(envelope.x-player.x)<39&&Math.abs(envelope.y-player.y)<43)catchEnvelope();else if(envelope.x<-40)envelope=null}if(frame%currentPipeInterval()===1)pipe();if(frame>=nextPresentFrame){spawnPresent();const sampleMin=currentRunMode==='career'?Math.max(105,135-activeLevel*5):135,sampleMax=currentRunMode==='career'?Math.max(175,285-activeLevel*12):285;nextPresentFrame=frame+Math.floor(rand(sampleMin,sampleMax));}player.vy+=.31;player.y+=player.vy;player.rot=Math.min(.85,Math.max(-.55,player.vy*.08));pipes.forEach(p=>{p.x-=frame<slowUntil?1.35:currentPipeSpeed();if(!p.passed&&p.x+73<player.x){p.passed=true;runStats.pipes++;if(currentRunMode==='career')levelProgress.pipes++;score+=hero==='rita'&&frame<ritaBonusUntil?2:1;career.pipes++;daily.pipes++;if(daily.pipes>=dailyGoal)daily.done=true;saveProgress();refreshProgress();$('score').textContent=score;refreshCareerHud();checkCareerLevel();beep(720,.045)}if(frame>=invulnerableUntil&&player.x+17>p.x&&player.x-17<p.x+73&&(player.y-18<p.top||player.y+22>p.top+p.gap)){finish()}});pipes=pipes.filter(p=>p.x>-100);presents=presents.filter(g=>g.x>-40&&!g.taken);presents.forEach(g=>{if(hero==='dasha'&&frame<magnetUntil){g.x+=(player.x-g.x)*.055;g.y+=(player.y-g.y)*.055}else g.x-=frame<slowUntil?1.35:currentPipeSpeed();if(!g.taken&&Math.abs(g.x-player.x)<38&&Math.abs(g.y-player.y)<43){g.taken=true;runStats.samples++;runStats[g.type]++;if(currentRunMode==='career'){levelProgress.samples++;if(g.type==='gold')levelProgress.gold++;}runStats.coins+=g.type==='gold'?3:g.type==='ice'?2:1;combo=frame<=comboUntil?combo+1:1;comboUntil=frame+180;runStats.maxCombo=Math.max(runStats.maxCombo,combo);career.gifts++;daily.gifts++;wallet+=g.type==='gold'?3:g.type==='ice'?2:1;saveShop();refreshShop();saveProgress();refreshProgress();const basePoints=g.type==='gold'?5:2,bonus=combo>=3?Math.min(6,combo-2):0,points=basePoints+bonus;score+=points;if(g.type==='ice'){slowUntil=frame+180;showPower('🧊 ЛЕДЯНАЯ ПРОБА · ЗАМЕДЛЕНИЕ!')}else if(g.type==='gold')showPower('✨ ЗОЛОТАЯ ПРОБА! +'+points);else if(combo>=3)showPower('КОМБО x'+combo+' · +'+points+' ОЧКОВ!');$('score').textContent=score;burst(g.x,g.y);refreshCareerHud();checkCareerLevel();beep(g.type==='gold'?1240:g.type==='ice'?760:960,.12,g.type==='gold'?'triangle':'sine')}});presents=presents.filter(g=>g.x>-40&&!g.taken);if(player.y<0||player.y>H-25)finish()}particles.forEach(a=>{a.x+=a.vx;a.y+=a.vy;a.vy+=.08;a.life--});particles=particles.filter(a=>a.life>0)}
function loop(){update();draw();requestAnimationFrame(loop)}refreshCareerMenu();selectHero('rita');loop();})();