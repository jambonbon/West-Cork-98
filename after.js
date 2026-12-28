'use strict';
// lateNight remembers After Hours for the Reset button, and wetShift keeps it raining.
let lateNight=false,wetShift=false;
const updateNight=buildNight();
$('after').onclick=()=>{
 begin('free',car,true);nightFall(lateNight=wetShift=true);rain=1;choose(car);
 message('After Hours  •  '+prompt2('G high beams  •  L daylight  •  M map','Tap Beams for more light'),7)
};
