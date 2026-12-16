(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id),W=480,H=640;
let mode='menu',hero='rita',score=0,best=0,frame=0,player,pipes=[],presents=[],particles=[],soundOn=true,audio;
try{best=Number(localStorage.getItem('premia-best')||0)}catch(e){}$('best').innerHTML=best+' <span>♛</span>';
const rand=(a,b)=>a+Math.random()*(b-a);
const characterSprites={rita:new Image(),alena:new Image()};
const winterBackground=new Image();winterBackground.src='assets/winter-bg.svg';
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
function pipe(){
 let gap=Math.max(150,178-score*.35),top=rand(108,Math.min(340,H-gap-100));
 const p={x:W+30,top,gap,passed:false};pipes.push(p);
 // The gift is attached to this pipe and centered safely inside its opening.
 // It cannot spawn above, below, or beyond the reachable passage.
 presents.push({x:p.x+36,y:top+gap/2,taken:false,pipe:p});
}
function burst(x,y){for(let i=0;i<18;i++)particles.push({x,y,vx:rand(-2.8,2.8),vy:rand(-3.3,1),life:rand(18,34),color:['#ffda67','#ff6f9e','#72dfff','#fff'][i%4]})}
function drawAurora(){ctx.save();ctx.globalAlpha=.5;for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(-50,150+k*29);for(let x=0;x<=W+50;x+=12){let y=110+k*25+Math.sin((x+frame*.6+k*45)/65)*37+Math.sin(x/27+k)*9;ctx.lineTo(x,y)}ctx.strokeStyle=['#29ffbb','#26c7dd','#54a3ff','#6bffca'][k];ctx.lineWidth=17;ctx.shadowBlur=22;ctx.shadowColor=ctx.strokeStyle;ctx.stroke()}ctx.restore()}
function background(){
 if(winterBackground.complete&&winterBackground.naturalWidth){ctx.drawImage(winterBackground,0,0,W,H)}
 else{let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#061b59');g.addColorStop(1,'#a4d5ef');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 // drifting snow and subtle parallax glints
 flakes.forEach(f=>{ctx.fillStyle='#fff';ctx.globalAlpha=.55;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,7);ctx.fill();f.x+=f.d;f.y+=f.v;if(f.y>H){f.y=-5;f.x=rand(0,W)}});ctx.globalAlpha=1;
 ctx.fillStyle='#d9f5ff';ctx.fillRect(0,H-8,W,8);ctx.fillStyle='#fff';ctx.fillRect(0,H-8,W,2);
}
function drawPipe(p,top){
 const x=p.x,y=top?0:p.top+p.gap,h=top?p.top:H-y,w=73,capY=top?y+h-27:y;
 if(h<=0)return;
 ctx.save();
 // steel pipe body with dimensional blue enamel
 let metal=ctx.createLinearGradient(x,0,x+w,0);metal.addColorStop(0,'#06377f');metal.addColorStop(.13,'#1472d4');metal.addColorStop(.34,'#53b9f4');metal.addColorStop(.48,'#1680dc');metal.addColorStop(.78,'#0751a9');metal.addColorStop(1,'#052b70');
 ctx.fillStyle=metal;ctx.fillRect(x,y,w,h);
 ctx.fillStyle='#a5e5ff';ctx.globalAlpha=.7;ctx.fillRect(x+10,y,5,h);ctx.fillRect(x+21,y,2,h);ctx.globalAlpha=1;
 ctx.fillStyle='#05275f';ctx.fillRect(x+w-9,y,7,h);
 // reinforced coupling bands and bolts
 for(let yy=y+75;yy<y+h-34;yy+=104){
  ctx.fillStyle='#0a3475';ctx.fillRect(x-3,yy,w+6,11);
  ctx.fillStyle='#65caff';ctx.fillRect(x-3,yy,w+6,3);
  ctx.fillStyle='#08275a';for(let bx=x+7;bx<x+w-4;bx+=14){ctx.beginPath();ctx.arc(bx,yy+6,2.1,0,7);ctx.fill()}
 }
 // thick flanged pipe mouth
 let flange=ctx.createLinearGradient(x-10,0,x+w+10,0);flange.addColorStop(0,'#06316f');flange.addColorStop(.18,'#3b9be3');flange.addColorStop(.5,'#b4eaff');flange.addColorStop(.8,'#2584d3');flange.addColorStop(1,'#05285f');
 ctx.fillStyle=flange;ctx.fillRect(x-10,capY,w+20,27);ctx.fillStyle='#dff7ff';ctx.fillRect(x-10,capY,w+20,5);ctx.fillStyle='#07316e';ctx.fillRect(x-10,capY+23,w+20,5);
 // snow resting on exposed rim
 ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(x-11,capY+1);ctx.quadraticCurveTo(x+7,capY-9,x+22,capY-4);ctx.quadraticCurveTo(x+43,capY-12,x+61,capY-3);ctx.lineTo(x+w+11,capY+2);ctx.lineTo(x+w+11,capY+7);ctx.lineTo(x-11,capY+7);ctx.fill();
 ctx.fillStyle='#b9e8ff';ctx.fillRect(x-8,capY+6,w+16,3);
 // water-drop emblem
 const logoY=top?Math.min(y+h-56,capY-48):Math.max(y+36,capY+37);
 ctx.fillStyle='#b8f1ff';ctx.beginPath();ctx.moveTo(x+36,logoY-17);ctx.bezierCurveTo(x+27,logoY-4,x+23,logoY+2,x+23,logoY+8);ctx.arc(x+36,logoY+8,13,Math.PI,0);ctx.bezierCurveTo(x+49,logoY+2,x+45,logoY-4,x+36,logoY-17);ctx.fill();
 ctx.strokeStyle='#0871c9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+25,logoY+7);ctx.quadraticCurveTo(x+36,logoY+15,x+47,logoY+7);ctx.stroke();
 ctx.strokeStyle='#06275d';ctx.lineWidth=3;ctx.strokeRect(x,y,w,h);
 ctx.restore();
}
function drawHero(){
 const p=player,sprite=characterSprites[hero];ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.rotate(p.rot*.72);
 const bob=Math.sin(frame*.45)*2;
 if(sprite&&sprite.complete&&sprite.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.shadowColor='#69dfff';ctx.shadowBlur=10;ctx.drawImage(sprite,-61,-45+bob,122,90)}
 else{ctx.fillStyle='#fff';ctx.fillRect(-20,-20,40,44);ctx.fillStyle=hero==='rita'?'#75432f':'#a8754d';ctx.fillRect(-22,-38,44,25);ctx.fillStyle='#f0bd9e';ctx.fillRect(-13,-20,28,25);ctx.fillStyle='#17213d';ctx.fillRect(-8,-10,4,4);ctx.fillRect(7,-10,4,4)}
 ctx.restore();
}
function draw(){background();pipes.forEach(p=>{drawPipe(p,true);drawPipe(p,false)});presents.forEach(g=>{ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.sin(frame*.1)*.08);ctx.shadowBlur=15;ctx.shadowColor='#ffd75a';ctx.fillStyle='#e92c50';ctx.fillRect(-13,-12,26,25);ctx.fillStyle='#ffdc58';ctx.fillRect(-3,-12,6,25);ctx.fillRect(-13,-3,26,5);ctx.strokeStyle='#fff1a4';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(-5,-15,7,5,-.4,0,7);ctx.ellipse(5,-15,7,5,.4,0,7);ctx.stroke();ctx.restore()});particles.forEach(a=>{ctx.globalAlpha=a.life/34;ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,4,4)});ctx.globalAlpha=1;if(player)drawHero()}
function update(){if(mode==='play'){frame++;if(frame%104===1)pipe();player.vy+=.31;player.y+=player.vy;player.rot=Math.min(.85,Math.max(-.55,player.vy*.08));pipes.forEach(p=>{p.x-=2.75;if(!p.passed&&p.x+73<player.x){p.passed=true;score++;$('score').textContent=score;beep(720,.045)}if(player.x+17>p.x&&player.x-17<p.x+73&&(player.y-18<p.top||player.y+22>p.top+p.gap))finish()});pipes=pipes.filter(p=>p.x>-100);presents=presents.filter(g=>g.x>-40&&!g.taken);
 presents.forEach(g=>{g.x-=2.75;if(!g.taken&&Math.abs(g.x-player.x)<25&&Math.abs(g.y-player.y)<29){g.taken=true;score+=2;$('score').textContent=score;burst(g.x,g.y);beep(920,.12,'triangle')}});presents=presents.filter(g=>g.x>-40&&!g.taken);
 if(player.y<0||player.y>H-25)finish()}
 particles.forEach(a=>{a.x+=a.vx;a.y+=a.vy;a.vy+=.08;a.life--});particles=particles.filter(a=>a.life>0)}
function loop(){update();draw();requestAnimationFrame(loop)}selectHero('rita');loop();
})();