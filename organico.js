'use strict';
// Two adjoining shop bays. Coordinates in the artwork are centimetres.
function organicoFront(g,w,left){
  const W=Math.round(w*100),cream='#fffdf2',lime='#82ad3e',olive='#567f25';
  const face=painted(W*2,1320,c=>{
    c.scale(2,2);
    function rect(col,x,y,b,h){c.fillStyle=col;c.fillRect(x,y,b,h)}
    function wheat(x,y,k,col){
      c.save();c.translate(x,y);c.rotate(-.38);c.scale(k,k);c.fillStyle=col;
      rect(col,-46,-.8,84,1.6);
      for(let j=0;j<5;j++)for(let d of [-1,1]){
        c.beginPath();c.ellipse(-28+j*14,6*d,9,4,d*.54,0,Math.PI*2);c.fill()
      }
      c.beginPath();c.ellipse(41,0,10,4,0,0,Math.PI*2);c.fill();c.restore()
    }
    function title(t,x,y,size,color,limit){
      c.save();c.font=size+'px "Trebuchet MS",Arial,sans-serif';c.fillStyle=color;
      c.textAlign='center';c.scale(1,1.09);c.fillText(t,x,y/1.09,limit);c.restore()
    }
    rect('#79a443',0,0,W,660);rect(cream,0,132,W,46);
    rect(cream,0,278,W,345);rect(olive,0,623,W,37);
    title(left?'Organico':'Shop & Bakery',W/2,348,left?73:62,olive,W-39);
    if(!left){wheat(W/2,29,.92,cream);title('Organico',W/2,101,63,cream,W-42)}
    function pane(x,y,b,h,display){
      rect('#344039',x-6,y-6,b+12,h+12);
      const grad=c.createLinearGradient(x,y,x+b*.4,y+h);
      grad.addColorStop(0,display?'#252a24':'#78909a');grad.addColorStop(1,display?'#99623d':'#2e464e');
      rect(grad,x,y,b,h);
      if(display){
        for(let i=0;i<4;i++){
          let Y=y+h-7-31*i;
          for(let j=0;j<b-10;j+=12){
            let t=12+(j*13+i*5)%14;
            rect(['#bf6227','#b2aa5f','#69553a','#9d3e2e','#ecd496'][(i+j)%5],x+j+2,Y-t,9,t);
            rect('#fff6c9aa',x+j+2,Y-t+5,9,5);
          }
          rect('#422b1f',x,Y,b,5);
        }
        for(let j=19;j<b;j+=45)rect('#ffe7a7',x+j,y+12,12,4)
      }
      c.save();c.beginPath();c.rect(x,y,b,h);c.clip();
      for(let j=-h;j<b;j+=83)fill2(c,[[x+j,y],[x+j+60,y],[x+j+60+h*.46,y+h],[x+j+h*.46,y+h]],'#c5e1ed32');
      rect('#8ab4c02a',x,y,b,h);c.restore();
    }
    const upper=left?[W*.16,W*.5,W*.84]:[W*.29];
    for(let x of upper){
      const b=left?109:154,y=left?47:129;
      rect(cream,x-b/2-9,y-9,b+18,252-y);pane(x-b/2,y,b,235-y,false);
      rect(cream,x-b/2-6,y+(235-y)*.51,b+12,6);
    }
    const openings=left?[[28,305],[W/2-65,130],[W-333,305]]:[[23,W-266],[W-187,165]];
    for(let [i,[x,b]] of openings.entries()){
      const door=i===1,frame=left?cream:lime;
      rect(frame,x-10,383,b+20,door?277:240);pane(x,394,b,door?252:215,!door);
      rect(frame,x-4,430,b+8,8);
      for(let j=1;j<(door?2:3);j++)rect(frame,x+b*j/(door?2:3)-3,390,6,door?265:219);
      if(door){
        rect(frame,x-5,573,b+10,80);rect('#fcf3dc',x+11,489,35,46);
        wheat(x+28,512,.30,olive);rect('#e3d3aa',x+b/2+7,521,4,33);
      }
    }
    for(let x of left?[W*.303+78,W*.697-78]:[W-215]){
      for(let y of [439,498,557]){
        c.strokeStyle='#9a9888';c.lineWidth=2;c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.stroke();wheat(x,y,.29,'#948d78');
      }
    }
  });
  flat(g,face,0,3.3,.065,w,6.6).userData.facade=true;
  for(let y of [2.91,3.81])box(g,cream,0,y,.145,w,.096,.23);
  for(let x of left?[-.34*w,0,.34*w]:[-.21*w])box(g,cream,x,4.14,.135,left?1.39:1.84,.09,.24);
  for(let x of [-.47*w,.47*w]){
    line3(g,0x35312a,x,3.72,.17,x,3.92,.56,.035);
    cyl(g,0x303636,x,3.83,.56,.123,.09);cyl(g,0xffedb2,x,3.77,.56,.094,.035)
  }
  if(left)for(let x of [-2.86,2.86]){
    const t=group(g,x,0,.76);
    prop('tumble','table',t,0,0,{h:.9,r:.6,mass:.05});
    box(t,0xb47b4d,0,.83,0,.93,.068,.62);
    for(let d of [-1,1]){
      box(t,0x303e38,d*.35,.43,0,.06,.8,.44);
      box(t,0x359a91,d*.72,.49,0,.43,.042,.43);
      box(t,0x369991,d*.922,.82,0,.046,.23,.43);
      for(let j of [-1,1])line3(t,0x205753,d*.55,.04,j*.17,d*.93,.9,j*.17,.023);
      for(let j of [-1,1])line3(t,0x205753,d*.91,.04,j*.17,d*.56,.49,j*.17,.023);
    }
    let p=t.localToWorld(new T.Vector3());block(p.x,p.z,1.65,.85);endProp()
  }
}
