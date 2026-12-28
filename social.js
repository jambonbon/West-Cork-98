'use strict';
let cash9=60,bank9=140,hp9=50,energy9=55,drink9=0,boost9=0;
const money9=n=>(year9===2002?'€':'IR£')+n.toFixed(2),room9=document.createElement('dialog');
document.querySelector('#atlas small').textContent='WEST CORK   /   '+year9;room9.id='room9';document.body.append(room9);
// Running uses stamina. Once out of breath you walk until some of it comes back.
let winded9=false,running9=false;
function canRun(forward,dt){
 const want=(keys.ShiftLeft||keys.ShiftRight)&&!!forward;
 if(energy9<=0&&!winded9){winded9=true;message('Out of breath   ·   Food at Julie’s helps',2.4)}
 if(energy9>22)winded9=false;
 running9=want&&!winded9;
 if(running9)energy9=max(0,energy9-dt*(boost9?1.5:3));
 return running9
}
function page9(title,line,choices){
 room9.innerHTML='<small>BANTRY  /  '+year9+'　 ·　 '+money9(cash9)+'</small><h2>'+title+'</h2><p>'+line+'</p><div id="actions9"></div><footer>Health '+hp9+'　 Stamina '+Math.round(energy9)+'　 '+['Sober','Tipsy','Drunk','Hammered'][Math.min(3,Math.floor(drink9*4))]+'</footer>';
 for(const [txt,fn] of [...choices,['Back outside',()=>room9.close()]]){
  let b=document.createElement('button');b.textContent=txt;b.onclick=fn;$('actions9').append(b)
 }
}
function enter9(fn){keys={};running=false;volume();room9.showModal();fn()}
room9.onclose=()=>{last=performance.now();lastFrame=last;running=!!mode;keys={};volume()};
addEventListener('keydown',e=>{if(room9.open)e.stopImmediatePropagation()},true);
const dishes9=[['Mini Box',3.5,40,.25],['Curry chips',2,35,.30],['Curry & cheese',2.5,35,.3],['Battered sausage & chips',2.6,30,.2],['Quarter pounder with cheese',3,50,0],['Club Orange',.75,0,0],['TK Red Lemonade',.75,0,0]];
function julie9(line){
 page9('Julie’s Diner',line||(drink9>.5?'Sit down there a minute. What’ll I put on for you?':'How’s things? What are you having?'),dishes9.map(([n,c,h,d])=>[n+' · '+money9(c),()=>page9(n,h?'+'+h+' health'+(h===50?' • faster stamina recovery':''):'+15 stamina',[['Pay '+money9(c),()=>{
 if(cash9<c)return julie9('You’re a little short. Try something smaller?');
 cash9-=c;hp9=min(100,hp9+h);drink9=max(0,drink9-d);if(!h)energy9=min(100,energy9+15);if(h===50)boost9=120;julie9('There you are now. Anything else?')
 }],['Change order',()=>julie9()]])]))
}
function anchor9(line){
 const level=min(3,Math.floor(drink9*4));
 page9('The Anchor Tavern',line||['What’ll it be? The table’s free out the back.','Taking on Mick? Mind the side pocket.','A glass of water with that now.','That’s plenty for tonight. I’ll get you water.'][level],
 [...['Murphy’s','Beamish','Guinness','Smithwick’s','Paddy','Jameson'].map((n,i)=>[n+' · '+money9(i<4?2.5:3),()=>{
 const c=i<4?2.5:3;if(level===3)return anchor9('No more tonight. Stay for the pool.');if(cash9<c)return anchor9('You’re short there.');cash9-=c;drink9=min(1,drink9+(i<4?.19:.27));anchor9()
 }]),['Chat with Mick',()=>anchor9(['A white Glanza’s out by the House gates.','They’re landing fish off Whiddy this evening.','I heard there’s a checkpoint. Leave the car.','I’ll walk up to the square with you.'][level])],...[0,2,5,10].map(n=>['Pool · 1 coin + '+money9(n),()=>pool9(n)])])
}
function atm9(name,msg='Select transaction'){
 page9(name,msg+' • Account '+money9(bank9),[10,20,50,-10,-20,-50].map(n=>[(n>0?'Withdraw ':'Deposit ')+money9(abs(n)),()=>{if(bank9<n||cash9< -n)return atm9(name,'Insufficient funds');cash9+=n;bank9-=n;atm9(name,'Transaction complete')}]))
}
function nearby9(){
 if(drive||heat>0||mode!=='free'||atlasOpen)return null;
 return [[-39,-12,'Julie’s',julie9],[149,66,'The Anchor',anchor9],...banks9.map(([x,z,n])=>[x,z,n,()=>atm9(n)])].find(([x,z])=>hypot(foot.x-x,foot.z-z)<17)
}
const door9=document.createElement('button');door9.id='door9';$('hud').append(door9);
door9.onclick=()=>{if(shift92.stage)return call92();const q=nearby9();if(q)enter9(q[3])};
function social9(){let q=nearby9();door9.hidden=!q;if(q)door9.textContent=prompt2('E  ·  ','')+q[2]}
function pool9(stake){
 if(cash9<stake+1)return anchor9('You need a coin and the stake.');
 cash9-=stake+1;
 let balls=[],holes=[],turn=0,moving=false,first=-1,foul=false,potted=false,end=false,aim=0,next=0,spin=0;
 function add(x,y,k){balls.push({x,y,k,u:0,v:0,on:true})}
 add(140,145,0);let n=0;
 for(let i=0;i<5;i++)for(let j=0;j<=i;j++)add(380+i*15,145+(j-i/2)*17,i===2&&j===1?3:1+(n++%2));
 for(let x of [12,280,548])for(let y of [12,278])holes.push([x,y]);
 let cue=balls[0],target=()=>balls.some(b=>b.on&&b.k===turn+1)?turn+1:3;
 room9.innerHTML='<small>ANCHOR　/　YOU • RED　　MICK • YELLOW</small><p id="call9"></p><canvas id="felt9" width="560" height="290"></canvas><p>Power <input type="range" min="2" max="14" value="10" id="pow9"> Spin <input type="range" min="-5" max="5" value="0" id="spin9"></p><div id="actions9"><button id="hit9">Shoot</button><button id="quit9">Concede</button></div>';
 const el=$('felt9'),c=el.getContext('2d');
 function over(win){end=true;if(win)cash9+=stake*2;anchor9(win?'You’ve beaten Mick! Fancy another?':'Mick takes the frame. Another go?')}
 $('quit9').onclick=()=>over(false);
 el.onpointerdown=el.onpointermove=e=>{if(!moving&&!turn&&(e.buttons||e.type==='pointerdown'))aim=atan2(e.offsetY*290/el.clientHeight-cue.y,e.offsetX*560/el.clientWidth-cue.x)};
 const angle=()=>aim+drink9*.037*sin(performance.now()*.003);
 function shoot(a,s){moving=true;first=-1;potted=foul=false;spin=turn?0:+$('spin9').value;cue.u=s*cos(a);cue.v=s*sin(a)}
 $('hit9').onclick=()=>{if(!moving&&!turn)shoot(angle(),+$('pow9').value)};
 function tick(){
 for(let b of balls)if(b.on){
 b.x+=b.u/3;b.y+=b.v/3;b.u*=.995;b.v*=.995;
 if(holes.some(([x,y])=>hypot(x-b.x,y-b.y)<16)){
 b.on=false;if(!b.k)foul=true;else if(b.k===3){end=true;continue}else if(b.k===turn+1)potted=true;else foul=true;continue}
 if(b.x<16||b.x>544){b.x=clamp(b.x,16,544);b.u*=-.85;if(!b.k)b.v+=spin*.18,spin=0}
 if(b.y<16||b.y>274){b.y=clamp(b.y,16,274);b.v*=-.85;if(!b.k)b.u+=spin*.18,spin=0}
 }
 for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
 const a=balls[i],b=balls[j];if(!a.on||!b.on)continue;
 let x=b.x-a.x,y=b.y-a.y,d=hypot(x,y);if(d>=16||!d)continue;x/=d;y/=d;
 let h=(16-d)/2;a.x-=x*h;a.y-=y*h;b.x+=x*h;b.y+=y*h;
 let v=((a.u-b.u)*x+(a.v-b.v)*y)*.97;if(v<=0)continue;
 if(!i&&first<0){first=b.k;if(first!==target())foul=true}
 a.u-=x*v;a.v-=y*v;b.u+=x*v;b.v+=y*v
 }
 }
 function render(){
 if(!room9.open||!el.isConnected)return;
 if(moving){
 for(let i=0;i<3;i++)tick();
 if(!balls.some(b=>b.on&&hypot(b.u,b.v)>.075)){
 moving=false;balls.forEach(b=>b.u=b.v=0);
 if(end)return over((!foul&&first===3)===(!turn));
 if(!cue.on){cue.x=130;cue.y=145;while(balls.some(b=>b.on&&hypot(cue.x-b.x,cue.y-b.y)<17))cue.x+=18;cue.on=true}
 if(foul||!potted||first<0)turn=1-turn;next=performance.now()+800
 }}
 if(turn&&!moving&&performance.now()>next){
 const b=balls.find(b=>b.on&&b.k===target());let [x,y]=holes.slice().sort(([x,y],[u,v])=>hypot(x-b.x,y-b.y)-hypot(u-b.x,v-b.y))[0],a=atan2(y-b.y,x-b.x);
 shoot(atan2(b.y-16*sin(a)-cue.y,b.x-16*cos(a)-cue.x)+(.5-Math.random())*.035,10)
 }
 $('call9').textContent=turn?'Mick’s turn':moving?'Rolling…':'Drag to aim • '+(target()===3?'Black to win':'Pot reds first');
 $('hit9').disabled=!!turn||moving;
 c.fillStyle='#135c46';c.fillRect(0,0,560,290);c.lineWidth=16;c.strokeStyle='#693b27';c.strokeRect(0,0,560,290);
 function disc(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 holes.forEach(([x,y])=>disc(x,y,14,'#071516'));
 if(!turn&&!moving){c.strokeStyle='#fff9';c.lineWidth=1;c.beginPath();c.moveTo(cue.x,cue.y);c.lineTo(cue.x+500*cos(angle()),cue.y+500*sin(angle()));c.stroke()}
 balls.filter(b=>b.on).forEach(b=>{disc(b.x,b.y,8,['white','#ef4236','#ffce33','#101116'][b.k]);disc(b.x-2,b.y-3,2,'#fff8')});
 el.style.transform='rotate('+drink9*.85*sin(performance.now()*.002)+'deg)';el.style.filter='drop-shadow('+drink9*5+'px 0 2px #ffc7)' ;
 requestAnimationFrame(render)
 }
 render()
}
const sprint9=[...driveLine.slice(driveLine.findIndex(p=>p[0]===-937.6),-3),...outerDrive];
const rival9=vehicle(0,-938,309,1.71,0xf5f2e7,true);
fitOut(rival9);rival9.name='Glanza V';rival9.root.scale.set(.94,.94,.87);
box(rival9.root,0x35373b,0,1.57,1.42,1.78,.09,.43);
box(rival9.root,0x45464a,0,1.03,-1.47,.62,.13,.5);
for(let s of [-1,1])box(rival9.root,0x262625,s*.64,1.45,1.42,.09,.25,.11);
patrol.name='Mondeo';
for(let s of [-1,1])box(patrol.root,0xffdb39,s*.893,.8,0,.026,.076,3.8);
let night9=false,s9=0,r9=0,clock9=0,flag9=false;
function start9(){
 begin('free',car,'night');choose(car);night9=true;nightFall(true);clock9=s9=r9=0;flag9=false;
 Object.assign(car,{x:-938,z:305.9,a:1.71,speed:0});camAngle=car.a;sync(car);rival9.root.visible=true;message('Airstrip sprint  •  Beat the Glanza  •  '+prompt2('W to launch','Hold ▲ to launch'),4)
}
function update9(dt){
 if(!night9)return;
 if(!drive){night9=false;rival9.root.visible=false;return}
 if(clock9||abs(car.speed)>.1)clock9+=dt;
 if(clock9)r9+=dt*min(19,clock9*4);
 const p=project8(sprint9,car.x,car.z);
 if(p.d<13&&p.at<s9+35)s9=max(s9,p.at);
 let rem=r9;
 for(let i=1;i<sprint9.length;i++){
  const [x,z]=sprint9[i-1],[u,v]=sprint9[i],L=hypot(u-x,v-z);if(!L)continue;
  if(rem>L){rem-=L;continue}
  let a=atan2(x-u,z-v);
  Object.assign(rival9,{x:x+(u-x)*rem/L+cos(a)*1.24,z:z+(v-z)*rem/L-sin(a)*1.24,a});sync(rival9);break
 }
 if(!flag9&&clock9>15){flag9=true;chase(car)}
 if(s9>p.len-12||r9>=p.len){
 let win=s9>p.len-12;if(win)cash9+=20;message((win?'Winner  +20':'Glanza wins')+'  •  '+clock9.toFixed(1)+' s',7);night9=false;rival9.root.visible=false
 }
}
$('night9').onclick=start9;
$('town9').onclick=()=>{begin('free',car,true);Object.assign(foot,{x:-39.8,z:-22.6,a:-3.04});message(prompt2('Press E for Julie’s • M for the Anchor','Tap the gold button for Julie’s'),4)};
