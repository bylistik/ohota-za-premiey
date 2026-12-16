(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id),W=480,H=640;
let mode='menu',hero='rita',score=0,best=0,frame=0,player,pipes=[],presents=[],particles=[],soundOn=true,audio;
try{best=Number(localStorage.getItem('premia-best')||0)}catch(e){}$('best').innerHTML=best+' <span>♛</span>';
const rand=(a,b)=>a+Math.random()*(b-a);
const characterSprites={rita:new Image(),alena:new Image()};
characterSprites.rita.src='assets/rita.svg';characterSprites.alena.src='assets/alena.svg';
const stars=Array.from({length:95},()=>({x:rand(0,W),y:rand(0,H),r:rand(1,2.4),v:rand(.3,1.3)}));
const skyline=Array.from({length:15},(_,i)=>({h:58+(i*31%65),w:28+(i*7%12)}));
const peaks=Array.from({length:14},(_,i)=>({x:i*40,y:300+(i*37%70)}));
const flakes=Array.from({length:65},()=>({x:rand(0,W),y:rand(0,H),r:rand(1,3),v:rand(.5,1.7),d:rand(-.5,.5)}));
function beep(freq=520,duration=.07,type='sine'){if(!soundOn)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch(e){}}
function selectHero(h){hero=h;document.querySelectorAll('.hero').forEach(b=>b.classList.toggle('selected',b.dataset.hero===h));$('avatar').innerHTML='<img src="assets/'+h+'.svg" alt="'+(h==='rita'?'Рита':'Алёна')+'">'}
document.querySelectorAll('.hero').forEach(b=>b.addEventListener('click',()=>selectHero(b.dataset.hero)));
$('sound').onclick=()=>{soundOn=!soundOn;$('sound').textContent=soundOn?'♫':'♪';beep(600)};
function start(){score=0;frame=0;pipes=[];presents=[];particles=[];player={x:125,y:300,vy:0,rot:0,wing:0};mode='play';$('screen').classList.add('hidden');$('result').classList.add('hidden');$('paused').classList.add('hidden');$('score').textContent=0;beep(680,.13)}
function flap(){if(mode!=='play')return;player.vy=-6.1;player.wing=1;beep(430,.055)}
function pause(){if(mode==='play'){mode='paused';$('paused').classList.remove('hidden')}else if(mode==='paused'){mode='play';$('paused').classList.add('hidden')}}
function finish(){if(mode!=='play')return;mode='over';let record=score>best;if(record){best=score;try{localStorage.setItem('premia-best',best)}catch(e){}}$('best').innerHTML=best+' <span>♛</span>';$('final-score').textContent='СЧЁТ: '+score;$('result-title').textContent=record?'НОВЫЙ РЕКОРД!':'ПРОРЫВ!';$('result-text').textContent=record?'Премию в студию! Так держать!':'До премии было совсем близко...';$('record-note').textContent=record?'🏆 РЕКОРД ОБНОВЛЁН':'Твой рекорд: '+best;$('result').classList.remove('hidden');beep(145,.3,'sawtooth')}
$('start').onclick=start;$('retry').onclick=start;$('change').onclick=()=>{mode='menu';$('result').classList.add('hidden');$('screen').classList.remove('hidden')};$('pause').onclick=pause;$('resume').onclick=pause;
canvas.addEventListener('pointerdown',e=>{if(mode==='play'){e.preventDefault();flap()}});
window.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();if(mode==='play')flap();else if(mode==='menu'||mode==='over')start();else if(mode==='paused')pause()}if(e.code==='Escape'||e.code==='KeyP')pause()});
function pipe(){let gap=Math.max(143,174-score*.55),top=rand(110,355);pipes.push({x:W+30,top,gap,passed:false});}
function burst(x,y){for(let i=0;i<18;i++)particles.push({x,y,vx:rand(-2.8,2.8),vy:rand(-3.3,1),life:rand(18,34),color:['#ffda67','#ff6f9e','#72dfff','#fff'][i%4]})}
function drawAurora(){ctx.save();ctx.globalAlpha=.5;for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(-50,150+k*29);for(let x=0;x<=W+50;x+=12){let y=110+k*25+Math.sin((x+frame*.6+k*45)/65)*37+Math.sin(x/27+k)*9;ctx.lineTo(x,y)}ctx.strokeStyle=['#29ffbb','#26c7dd','#54a3ff','#6bffca'][k];ctx.lineWidth=17;ctx.shadowBlur=22;ctx.shadowColor=ctx.strokeStyle;ctx.stroke()}ctx.restore()}
function background(){let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#061b59');g.addColorStop(.55,'#14519b');g.addColorStop(1,'#a4d5ef');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);drawAurora();
ctx.fillStyle='#fff';stars.forEach(s=>{ctx.globalAlpha=.45+Math.sin(frame*.035+s.x)*.35;ctx.fillRect(s.x,s.y,s.r,s.r);s.y+=s.v*.12;if(s.y>H)s.y=0});ctx.globalAlpha=1;
 // far mountains
 ctx.fillStyle='#173e82';ctx.beginPath();ctx.moveTo(0,395);peaks.forEach(p=>ctx.lineTo(p.x,p.y));ctx.lineTo(W,395);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
 ctx.fillStyle='#e2f5ff';ctx.beginPath();ctx.moveTo(0,373);peaks.forEach(p=>ctx.lineTo(p.x,p.y+18));ctx.lineTo(W,390);ctx.lineTo(0,390);ctx.fill();
 // town silhouette
 for(let i=0;i<13;i++){let x=i*42-(frame*.25%42),h=58+(i*31%65);ctx.fillStyle='#102e68';ctx.fillRect(x,425-h,33,h);ctx.fillStyle='#ffdc83';for(let j=0;j<3;j++)ctx.fillRect(x+6+j*9,435-h+(j*19%h),5,7)}
 // factory
 ctx.fillStyle='#739cc3';ctx.fillRect(247,345,183,181);ctx.fillStyle='#c9e6f4';ctx.fillRect(255,353,167,166);ctx.fillStyle='#5e8cb9';ctx.fillRect(279,328,35,25);ctx.fillRect(353,303,25,50);ctx.fillStyle='#183f80';ctx.fillRect(360,270,11,34);ctx.fillStyle='#ee6c85';ctx.fillRect(360,263,11,7);
 ctx.fillStyle='#164c98';ctx.font='bold 14px monospace';ctx.textAlign='center';ctx.fillText('МУРМАНСК',337,418);ctx.fillText('ВОДОКАНАЛ',337,438);ctx.fillStyle='#1685d0';ctx.beginPath();ctx.moveTo(316,390);ctx.lineTo(337,365);ctx.lineTo(358,390);ctx.lineTo(337,407);ctx.fill();
 // trees
 for(let i=0;i<7;i++){let x=i*86-(frame*.4%86);ctx.fillStyle='#092f55';ctx.beginPath();ctx.moveTo(x,515);ctx.lineTo(x+21,440);ctx.lineTo(x+42,515);ctx.fill();ctx.fillStyle='#e4f6ff';ctx.beginPath();ctx.moveTo(x+8,488);ctx.lineTo(x+21,449);ctx.lineTo(x+34,488);ctx.fill()}
 flakes.forEach(f=>{ctx.fillStyle='#fff';ctx.globalAlpha=.65;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,7);ctx.fill();f.x+=f.d;f.y+=f.v;if(f.y>H){f.y=-5;f.x=rand(0,W)}});ctx.globalAlpha=1;
 // icy ground
 ctx.fillStyle='#d5efff';ctx.fillRect(0,H-22,W,22);ctx.fillStyle='#fff';ctx.fillRect(0,H-22,W,5)
}
function drawPipe(p,top){let x=p.x,y=top?0:p.top+p.gap,h=top?p.top:H-y,w=73;if(h<=0)return;ctx.fillStyle='#07459f';ctx.fillRect(x,y,w,h);ctx.fillStyle='#126bd0';ctx.fillRect(x+9,y,13,h);ctx.fillStyle='#082b69';ctx.fillRect(x+w-13,y,13,h);ctx.fillStyle='#53b7f4';ctx.fillRect(x-9,top?h-29: y,w+18,29);ctx.fillStyle='#c4eeff';ctx.fillRect(x-9,top?h-29:y,w+18,6);ctx.strokeStyle='#06265b';ctx.lineWidth=4;ctx.strokeRect(x,y,w,h);ctx.fillStyle='#d9f6ff';ctx.font='bold 23px sans-serif';ctx.textAlign='center';ctx.fillText('◆',x+w/2,y+Math.min(h-8,58));ctx.strokeStyle='#78d9ff';ctx.lineWidth=2;for(let yy=y+40;yy<y+h-10;yy+=60){ctx.beginPath();ctx.moveTo(x+5,yy);ctx.lineTo(x+w-5,yy);ctx.stroke()}}
function drawHero(){
 const p=player,sprite=characterSprites[hero];ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.rotate(p.rot*.72);
 const bob=Math.sin(frame*.45)*2;
 if(sprite&&sprite.complete&&sprite.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.shadowColor='#69dfff';ctx.shadowBlur=10;ctx.drawImage(sprite,-42,-43+bob,84,86)}
 else{ctx.fillStyle='#fff';ctx.fillRect(-20,-20,40,44);ctx.fillStyle=hero==='rita'?'#75432f':'#a8754d';ctx.fillRect(-22,-38,44,25);ctx.fillStyle='#f0bd9e';ctx.fillRect(-13,-20,28,25);ctx.fillStyle='#17213d';ctx.fillRect(-8,-10,4,4);ctx.fillRect(7,-10,4,4)}
 ctx.restore();
}
function draw(){background();pipes.forEach(p=>{drawPipe(p,true);drawPipe(p,false)});presents.forEach(g=>{ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.sin(frame*.1)*.08);ctx.shadowBlur=15;ctx.shadowColor='#ffd75a';ctx.fillStyle='#e92c50';ctx.fillRect(-13,-12,26,25);ctx.fillStyle='#ffdc58';ctx.fillRect(-3,-12,6,25);ctx.fillRect(-13,-3,26,5);ctx.strokeStyle='#fff1a4';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(-5,-15,7,5,-.4,0,7);ctx.ellipse(5,-15,7,5,.4,0,7);ctx.stroke();ctx.restore()});particles.forEach(a=>{ctx.globalAlpha=a.life/34;ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,4,4)});ctx.globalAlpha=1;if(player)drawHero()}
function update(){if(mode==='play'){frame++;if(frame%104===1)pipe();player.vy+=.31;player.y+=player.vy;player.rot=Math.min(.85,Math.max(-.55,player.vy*.08));pipes.forEach(p=>{p.x-=2.75;if(!p.passed&&p.x+73<player.x){p.passed=true;score++;$('score').textContent=score;beep(720,.045)}if(player.x+17>p.x&&player.x-17<p.x+73&&(player.y-18<p.top||player.y+22>p.top+p.gap))finish()});pipes=pipes.filter(p=>p.x>-100);
 if(frame%155===80)presents.push({x:W+20,y:rand(180,460),taken:false});presents.forEach(g=>{g.x-=2.75;if(!g.taken&&Math.abs(g.x-player.x)<28&&Math.abs(g.y-player.y)<34){g.taken=true;score+=2;$('score').textContent=score;burst(g.x,g.y);beep(920,.12,'triangle')}});presents=presents.filter(g=>g.x>-40&&!g.taken);
 if(player.y<0||player.y>H-25)finish()}
 particles.forEach(a=>{a.x+=a.vx;a.y+=a.vy;a.vy+=.08;a.life--});particles=particles.filter(a=>a.life>0)}
function loop(){update();draw();requestAnimationFrame(loop)}selectHero('rita');loop();
})();