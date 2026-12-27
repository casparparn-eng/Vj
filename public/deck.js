(function(){
'use strict';
var $=function(id){return document.getElementById(id)}, all=function(q){return Array.prototype.slice.call(document.querySelectorAll(q))};
var paths={
 tv:'M2 4H22V18H2ZM8 21H16',cast:'M2 8V4H22V20H14M2 12a8 8 0 0 1 8 8M2 16a4 4 0 0 1 4 4M2 20h.3',
 star:'m12 2 3.1 6.4 7.1 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7.1-1z',
 full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 prev:'M5 5v14M19 5 8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',pause:'M6 4H9V20H6ZM15 4H18V20H15Z',play:'M6 4 20 12 6 20Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1V3M12 21V23M1 12H3M21 12H23M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4',
 speed:'M3 18a10 10 0 1 1 18 0H3ZM12 14l5-6',palette:'M12 2a10 10 0 1 0 0 20q4-1 2-4t3-3q6 0 5-5a10 10 0 0 0-10-8M6 13h.5M8 8h.5M13 6.5h.5M17 9h.5',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',power:'M12 2v10M6 5a9 9 0 1 0 12 0',x:'M5 5 19 19M5 19 19 5'};
function icon(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'}
all('[data-i]').forEach(function(e){e.innerHTML=icon(e.dataset.i)});

var names=['Warp Tunnel','Cyber Grid','Laser Sweep','Plasma Core','Starfield','Neon Waves','Hyper Rings','Pulse Matrix','Vortex','Scanner','Equalizer','Supernova'];
var group=[1,1,1,2,3,3,1,2,1,1,2,2];
var colors=['transparent','#ff4559','#ff9d30','#50edac','#39baff','#815aff','#ff63ce','linear-gradient(115deg,#5170ff 25%,#ff66c4 75%)','linear-gradient(115deg,#3b33ff 15%,#00ffda 50%,#f6ff54 85%)'];
var strobes=['#ffffff','#ffbf6a','#5affbd','#5acaff','#707bff','#c18bff','#fc79ce','linear-gradient(115deg,#7088ff 22%,#ff87d8 50%,#76ffdb 78%)'];

var state={clip:0,light:100,speed:100,tint:0,bpm:174,black:false,paused:false,hit:0,chroma:false,firing:false,flash:0};
var filter=0,favourites=[],auto=false,autoTimer,tv=false,paired=false,token='',rev=0,epoch=0,pc=null,channel=null,offer='',lastBeat=0,toastTimer,watchTimer,sendTimer,seen=0;

function notice(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(function(){$('toast').hidden=true},3000)}
function click(id,fn){$(id).onclick=fn}
function pressed(el,v,c){el.setAttribute('aria-pressed',String(v));el.classList.toggle(c||'on',!!v)}
function modal(id,title){['pairForm','manage'].forEach(function(k){$(k).hidden=k!==id});$('modalTitle').textContent=title;$('shade').hidden=false}
function hide(){$('shade').hidden=true}
click('close',hide);click('shade',function(e){if(e.target===$('shade'))hide()});

try{favourites=JSON.parse(localStorage.cbVjStars||'[]');if(!Array.isArray(favourites))favourites=[]}catch(e){}
function visible(i){return filter===0||(filter===4?favourites.indexOf(i)>=0:group[i]===filter)}
function updateGrid(){
 all('.tile').forEach(function(t,i){t.hidden=!visible(i);t.classList.toggle('active',state.clip===i);pressed(t.lastChild,favourites.indexOf(i)>=0,'yes')});
 $('empty').hidden=names.some(function(n,i){return visible(i)});
 all('[data-g]').forEach(function(b){pressed(b,+b.dataset.g===filter,'selected')});
}
names.forEach(function(n,i){
 var t=document.createElement('div');t.className='tile';
 t.innerHTML='<button class="pick"><span class="num">'+('0'+(i+1)).slice(-2)+'</span><span class="name">'+n+'</span></button><button class="fav">'+icon('star')+'</button>';
 t.firstChild.onclick=function(){select(i)};
 t.lastChild.onclick=function(){var j=favourites.indexOf(i);if(j<0)favourites.push(i);else favourites.splice(j,1);try{localStorage.cbVjStars=JSON.stringify(favourites)}catch(e){}updateGrid()};
 $('clips').appendChild(t);
});
colors.forEach(function(c,i){var b=document.createElement('button');b.innerHTML='<span style="--c:'+c+'"></span>';b.onclick=function(){state.tint=i;change()};$('colors').appendChild(b)});
strobes.forEach(function(c,i){var b=document.createElement('button');b.innerHTML='<span style="--c:'+c+'"></span>';b.onclick=function(){state.flash=i;change()};$('flashes').appendChild(b)});
all('[data-g]').forEach(function(b){b.onclick=function(){filter=+b.dataset.g;updateGrid()}});

function go(d){var i=state.clip;for(var n=0;n<names.length;n++){i=(i+d+names.length)%names.length;if(visible(i))return select(i)}}
function select(i){state.clip=i;state.paused=false;change();schedule()}
click('prev',function(){go(-1)});click('next',function(){go(1)});click('pause',function(){state.paused=!state.paused;change();schedule()});
function schedule(){clearTimeout(autoTimer);pressed($('auto'),auto);if(auto&&!state.paused)autoTimer=setTimeout(function(){go(1)},16*60000/state.bpm)}
click('auto',function(){auto=!auto;schedule();if(auto)notice('Automaatne klippide vahetus')});
function bpm(n){state.bpm=Math.max(60,Math.min(200,Math.round(n)||174));$('bpm').value=state.bpm;change();schedule()}
click('more',function(){bpm(state.bpm+1)});click('less',function(){bpm(state.bpm-1)});$('bpm').onchange=function(){bpm(+$('bpm').value)};
['light','speed'].forEach(function(id){$(id).oninput=function(){state[id]=+this.value;change()}});

// --- DÜNAAMILINE 10-20 HZ STROBO MOOTOR ---
var strobeRaf=0,strobePhase=0,lastStrobeTime=0,cycleCount=0;
function pulseControls(){
 pressed($('classic'),!state.chroma);pressed($('chroma'),!!state.chroma);
 if(!state.firing)$('remaining').textContent=state.chroma?'20 Hz · Turbo':'10–20 Hz · Lainetus';
}
click('classic',function(){state.chroma=false;pulseControls();change()});
click('chroma',function(){state.chroma=true;pulseControls();change()});

function stopHit(){
 cancelAnimationFrame(strobeRaf);strobeRaf=0;
 var layer=$('flash');layer.style.opacity='0';layer.style.background='transparent';
 $('strobe').classList.remove('on');pulseControls();
}
function burst(){
 if(state.black||!state.firing)return;
 cancelAnimationFrame(strobeRaf);
 $('strobe').classList.add('on');
 lastStrobeTime=performance.now();strobePhase=0;cycleCount=0;
 function loop(now){
  if(state.black||!state.firing){stopHit();return}
  var dt=(now-lastStrobeTime)/1000;lastStrobeTime=now;
  // Muudab sagedust sujuvalt 10 Hz ja 20 Hz vahel (~3.5s tsükliga) voi hoiab 20 Hz Turbo peal
  var currentHz=state.chroma?20:(15+5*Math.sin(now*0.0018));
  strobePhase+=dt*currentHz;
  if(strobePhase>=1){
   strobePhase%=1;cycleCount++;
   var choice=state.flash||0;
   $('flash').style.background=strobes[choice===7?[4,6,2,5,3][cycleCount%5]:choice]||strobes[0];
  }
  var isOn=strobePhase<0.35;
  $('flash').style.opacity=isOn?((tv||!token)?'1':'0.4'):'0';
  if(!tv&&cycleCount%4===0)$('remaining').textContent='AKTIIVNE · '+Math.round(currentHz)+' Hz';
  strobeRaf=requestAnimationFrame(loop);
 }
 strobeRaf=requestAnimationFrame(loop);
}
click('strobe',function(){
 if(state.firing){state.firing=false;stopHit();change();return}
 if(state.black)return notice('Lülita Blackout välja.');
 state.hit++;state.firing=true;burst();change();
});
click('black',function(){state.black=!state.black;if(state.black){state.firing=false;stopHit()}change()});

// --- 60 FPS REAALAJAS HD VISUAALIDE GENERAATOR ---
var canvas=$('vjCanvas'),ctx=canvas.getContext('2d'),vTime=0,lastFrame=0;
function resizeCanvas(){
 var r=canvas.parentElement.getBoundingClientRect();
 var w=Math.max(640,Math.floor(r.width*(tv?1:0.75))),h=Math.max(360,Math.floor(r.height*(tv?1:0.75)));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
}
function drawVisuals(now){
 resizeCanvas();
 var dt=lastFrame?Math.min(0.1,(now-lastFrame)/1000):0.016;lastFrame=now;
 if(!state.paused)vTime+=dt*(state.speed/100)*(state.bpm/128);
 var w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,beat=Math.pow(1-(vTime*2%1),2);
 ctx.fillStyle='rgba(5,5,12,0.28)';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.lineWidth=Math.max(2,w/320);
 var c=state.clip;
 if(c===0){ // Warp Tunnel
  for(var i=0;i<14;i++){
   var p=((vTime*0.8+i/14)%1),sz=Math.pow(p,2.2)*Math.max(w,h);
   ctx.strokeStyle='hsla('+(260+p*90)+',90%,65%,'+(1-p)+')';
   ctx.strokeRect(cx-sz/2,cy-sz*0.28,sz,sz*0.56);
  }
 }else if(c===1){ // Cyber Grid
  ctx.strokeStyle='#9d7bff';var horizon=cy*0.85;
  for(var x=-10;x<=10;x++){ctx.beginPath();ctx.moveTo(cx+x*(w*0.04),horizon);ctx.lineTo(cx+x*(w*0.22),h);ctx.stroke()}
  for(var y=0;y<10;y++){var py=horizon+Math.pow((y+(vTime*2%1))/10,2)*(h-horizon);ctx.beginPath();ctx.moveTo(0,py);ctx.lineTo(w,py);ctx.stroke()}
 }else if(c===2){ // Laser Sweep
  for(var l=0;l<8;l++){
   var ang=Math.sin(vTime*1.7+l*0.8)*1.1+Math.PI/2;
   ctx.strokeStyle='hsla('+(180+l*25)+',100%,60%,0.85)';
   ctx.beginPath();ctx.moveTo(cx,0);ctx.lineTo(cx+Math.cos(ang)*w,Math.sin(ang)*h*1.4);ctx.stroke();
  }
 }else if(c===3){ // Plasma Core
  for(var k=0;k<6;k++){
   var rad=(40+k*35)*(1+beat*0.35);
   ctx.strokeStyle='hsla('+(310+k*20+vTime*40)+',95%,60%,0.7)';
   ctx.beginPath();ctx.arc(cx+Math.sin(vTime+k)*40,cy+Math.cos(vTime*1.3+k)*30,rad,0,Math.PI*2);ctx.stroke();
  }
 }else if(c===4){ // Starfield
  for(var s=0;s<90;s++){
   var z=((s*17+vTime*35)%100)/100,sx=cx+Math.cos(s*2.4)*(w*0.6)*(1-z),sy=cy+Math.sin(s*2.4)*(h*0.6)*(1-z);
   ctx.fillStyle='#ffffff';ctx.fillRect(sx,sy,(1-z)*5,(1-z)*5);
  }
 }else if(c===5){ // Neon Waves
  for(var wv=0;wv<5;wv++){
   ctx.strokeStyle='hsla('+(160+wv*35)+',90%,60%,0.8)';ctx.beginPath();
   for(var px=0;px<=w;px+=20){var py=cy+Math.sin(px*0.012+vTime*3+wv)*h*0.22*(0.5+beat*0.6);if(px===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
   ctx.stroke();
  }
 }else if(c===6){ // Hyper Rings
  for(var r=1;r<=10;r++){
   var rr=((r+vTime*3)%10)*(w*0.06);
   ctx.strokeStyle='hsla('+(200+r*15)+',100%,65%,'+(1-rr/(w*0.6))+')';
   ctx.beginPath();ctx.arc(cx,cy,rr,0,Math.PI*2);ctx.stroke();
  }
 }else if(c===7){ // Pulse Matrix
  var cols=12,rows=7,cw=w/cols,ch=h/rows;
  for(var gx=0;gx<cols;gx++)for(var gy=0;gy<rows;gy++){
   if(Math.sin(gx*1.3+gy*0.9+vTime*5)>0.2){ctx.fillStyle='hsla('+(250+gx*10)+',85%,60%,0.75)';ctx.fillRect(gx*cw+4,gy*ch+4,cw-8,ch-8)}
  }
 }else if(c===8){ // Vortex
  for(var v=0;v<18;v++){
