/* Reality — one playable introduction. All coordinates are in the original 1280 × 720 scene. */
'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage');
const game = $('game');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer:coarse), (max-width:850px)');
const places = {
  desk:    {box:[118,81,230,183],   stand:[293,318], marker:[224,91],   face:'back', say:"I'll leave it on."},
  window:  {box:[427,8,421,160],    stand:[640,266], marker:[615,49],   face:'back', say:'My eyes hurt.'},
  closet:  {box:[987,72,176,303],   stand:[920,318], marker:[1039,165], face:'right',say:'Nothing I can use.'},
  bed:     {box:[97,376,360,251],   stand:[499,490], marker:[292,364],  face:'left', say:'My head hurts.'},
  chest:   {box:[932,428,223,182],  stand:[893,551], marker:[1019,409], face:'right'},
  door:    {box:[491,595,296,119],  stand:[641,618], marker:[617,616],  face:'front'}
};
const dirs = {a:[-1,0], d:[1,0], w:[0,-1], s:[0,1]};
const keys = new Set();
const itemNames = {tool:'Screwdriver',book:'Book'};
const storageKey = 'reality.intro.checkpoint.v1';
let state, now = 0, previousTime = 0, drag = null, voice = null;
const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
const inside = (x,y,[l,t,w,h]) => x>=l && x<=l+w && y>=t && y<=t+h;
const announce = text => { $('status').textContent = text; };
function resize() { stage.style.transform = 'scale(' + game.clientWidth / 1280 + ')'; }
new ResizeObserver(resize).observe(game);
resize();
function coords(event) {
  const r = stage.getBoundingClientRect();
  return [(event.clientX-r.left)*1280/r.width, (event.clientY-r.top)*720/r.height];
}
function contains(el,x,y) {
  const r = el.getBoundingClientRect(), b = stage.getBoundingClientRect();
  return inside(x,y,[(r.left-b.left)*1280/b.width,(r.top-b.top)*720/b.height,r.width*1280/b.width,r.height*720/b.height]);
}
function start(){
  keys.clear();
  now = 0;
  state = {
    scene:'room', asleep:true, x:499, y:491, face:'front', near:null, path:[],
    inventory:[], bag:false, selected:null, unlocked:false, paused:false,
    hints:true, unread:false, failures:0, nextTip:10, clue:'', teach:false,
    picked:null, flashUntil:0, returnUntil:0, kitchenAt:0, dialogue:false,
    turnUntil:0, walking:0
  };
  clearVoice();
  $('loading').hidden = true;
  $('drag').hidden = true;
  resetAttempts();
  $('hints').textContent = 'Hints: on';
  display();
  game.focus({preventScroll:true});
  think('Where am I?',358,341,true);
}
function scene(name) {
  cancelDrag();
  clearVoice();
  state.scene = name;
  state.path = [];
  state.selected = null;
  state.teach = false;
  state.bag = name === 'chest';
  keys.clear();
  game.focus({preventScroll:true});
  for (const el of document.querySelectorAll('.scene')) el.classList.toggle('enter', el.id===name);
  display();
}
function wake(){
  if (!state.asleep) return;
  state.asleep = false;
  clearVoice();
  state.near = 'bed';
  display();
  announce(touch.matches?'Bedroom. Tap an object to move, then tap again to inspect it.':'Bedroom. Move with WASD or tap an object. E inspects it.');
}
// A thought is part of the story, independent of the optional hints.
function clearVoice(){
  voice = null;
  $('thought').replaceChildren();
}
function think(text,x=640,y=477,question=false){
  const root = $('thought');
  clearVoice();
  const chars = [];
  for (const c of text.toUpperCase()) {
    if (c==='\n') {root.append(document.createElement('br'));continue;}
    const el = document.createElement('span');
    el.textContent = c;
    root.append(el);
    chars.push(el);
  }
  const marks = [];
  if(question && !reduceMotion.matches) {
    for (const [px,py] of [[-108,8],[-78,-33],[-23,11],[19,-31],[61,0],[102,-25],[28,14]]) {
      const mark = document.createElement('span');
      mark.className = 'marks';mark.textContent = '?';
      mark.style.transform = 'translate('+px+'px,'+py+'px)';
      root.append(mark);marks.push(mark);
    }
  }
  root.style.left = clamp(x,root.offsetWidth/2+20,1260-root.offsetWidth/2)+'px';
  root.style.top = y+'px';
  voice = {start:now,chars,marks,question,wide:chars.length>23};
  if(text.startsWith('The book')) {
    const first = new Image(716,112);first.src='thought.svg';first.alt='';
    Object.assign(first.style,{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)'});
    root.append(first);voice.first=first;
  }
  animateVoice();announce(text);
}
function animateVoice(){
  if(!voice)return;
  const {start,chars,marks,wide,question,first}=voice;
  const t = now - start;
  if(first) first.hidden=t>120 || reduceMotion.matches;
  const linger=wide?4070:2540;
  const duration = question?5300:linger+chars.length*54+380;
  if(t>duration){clearVoice();return;}
  if(reduceMotion.matches)return;
  chars.forEach((el,i)=>{
    const delay=i*54;
    const rise=clamp((t-delay-110)/150,0,1);
    const fade=clamp((t-linger-delay)/280,0,1);
    el.style.opacity=rise*(1-fade);
    const wiggle=(Math.floor(t/145)+i*3)%7;
    el.style.transform='translateY('+Math.round(5*(1-rise)-6*fade+(wiggle===0?-1:wiggle===1?1:0))+'px)';
  });
  marks.forEach((el,i)=>{
    const show=(Math.floor(t/255)+i*3)%7 < 5;
    el.style.opacity = show?clamp((t-2730)/580,0,.9)*clamp((5000-t)/530,0,1):0;
  });
}

// The feet determine which part of the floor is reachable. A clear aisle connects both sides.
function limits(y){
  let left = y<294 ? 395 : y<373 ? 230 : 491;
  let right = y<400 ? 947 : 897;
  if(y>595) {left=553;right=727;}
  return [left,right];
}
function walk(dx,dy) {
  const y = clamp(state.y+dy,244,622);
  const [a,b] = limits(y);
  if(state.x>=a && state.x<=b) state.y=y;
  const [l,r] = limits(state.y);
  state.x=clamp(state.x+dx,l,r);
  if(dx||dy) state.face = Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'back':'front');
}
function nearby(){
  const {x,y}=state;
  if(y>=564 && x>=505 && x<=777)return 'door';
  if(x>=801 && y>=415)return 'chest';
  if(x>=837 && y<408)return 'closet';
  if(x<410 && y<374)return 'desk';
  if(y<313 && x>=420 && x<=835)return 'window';
  if(x<=557 && y>=367)return 'bed';
  return null;
}
function approach(x,y,name){
  state.teach = false;
  if(state.bag)closeBag();
  if(name && name===state.near){inspect();return;}
  if(name)[x,y]=places[name].stand;
  y=clamp(y,244,622);
  const [l,r]=limits(y); x=clamp(x,l,r);
  // A tap on the scenery walks around the bed and chest instead of teleporting.
  const path=[];
  const fromY = Math.min(595,state.y);
  const [fl,fr]=limits(fromY), [tl,tr]=limits(Math.min(595,y));
  if(state.y>595 && (x<553 || x>727))path.push([state.x,562]);
  if(x<fl||x>fr||state.x<tl||state.x>tr)path.push([state.x,330],[x,330]);
  if(y>595 && (state.x<553 || state.x>727))path.push([x,562]);
  path.push([x,y,name]);
  state.path=path;
}
function pose(){
  const src = (state.face==='left'?'right':state.face)+'.png';
  if($('sprite').getAttribute('src')!==src)$('sprite').src=src;
  $('player').style.transform='translate('+Math.round(state.x)+'px,'+Math.round(state.y)+'px)';
  $('sprite').style.setProperty('--direction',state.face==='left'?-1:1);
  $('sprite').style.setProperty('--bob',reduceMotion.matches?'0px':-([0,2,4,2][Math.floor(state.walking/70)%4])+'px');
}
function movement(dt){
  const step=dt*.36;
  let dx=Number(keys.has('d'))-Number(keys.has('a'));
  let dy=Number(keys.has('s'))-Number(keys.has('w'));
  if(dx||dy){
    state.path=[];
    const length=Math.hypot(dx,dy);
    walk(dx*step/length,dy*step/length);
  } else if(state.path.length){
    const [x,y,name]=state.path[0];
    dx=x-state.x;dy=y-state.y;
    const length=Math.hypot(dx,dy);
    if(length<=step){
      state.x=x;state.y=y;state.path.shift();
      if(name)state.face=places[name].face;
    }else walk(dx*step/length,dy*step/length);
  }else if(!state.walking)return;
  state.walking=(dx||dy)?state.walking+dt:0;
  pose();
  const next=nearby();
  if(next!==state.near){state.near=next;controls();if(next)announce((touch.matches?'Tap to inspect ':'E · Inspect ')+next);}
}
function inspect(){
  if(state.asleep)return wake();
  if(state.scene!=='room')return;
  const key=state.near;
  if(!key){think('I need a closer look.',state.x,state.y-194);return;}
  state.path=[];
  state.face=places[key].face;pose();
  if(key==='door'){
    scene('door');
    if(!state.unlocked&&!state.inventory.includes('tool')){
      think("It's locked.",640,431);
      fail();
    }
  }else if(key==='chest')scene('chest');
  else think(places[key].say,state.x,state.y<316?state.y+40:state.y-198);
}
function goBack(){
  const collected=state.scene==='chest'&&state.teach;
  scene('room');
  state.teach=collected;
  if(collected)controls();
}
function closeBag(){
  cancelDrag();
  state.bag=false;state.selected=null;
  if(state.scene==='door')clearVoice();
  display();
}
function toggleBag(){
  if(state.scene==='chest')return goBack();
  if(state.asleep||state.unlocked||state.turnUntil)return;
  if(state.bag)return closeBag();
  if(state.scene==='room'&&state.near==='door')scene('door');
  if(!['room','door'].includes(state.scene))return;
  state.path=[];keys.clear();state.bag=true;state.teach=false;
  clearVoice();display();announce('Inventory. '+(state.inventory.map(i=>itemNames[i]).join(', ')||'Empty.'));
}
function resetAttempts(){
  state.failures=0;state.nextTip=10;
  state.unread=false;state.clue='';
  $('pause').classList.remove('unread','pulse');
  $('pause').setAttribute('aria-label','Pause');
}
function fail(){
  // Count only an attempt at the current obstacle. Looking around is never a mistake.
  if(!state.hints || state.unread || ++state.failures < state.nextTip)return;
  state.clue=state.inventory.includes('tool')?
    'Try the screwdriver on the brass lock. Release it when the outline lights up.':
    'Look inside the chest. Something near the comb might fit the lock.';
  state.unread=true;
  $('pause').classList.add('unread','pulse');
  $('pause').setAttribute('aria-label','Pause. New assistance tip.');
  announce('A tip is waiting in Pause.');
}
function pause(){
  if(['end','kitchen'].includes(state.scene)||state.turnUntil)return;
  cancelDrag();keys.clear();state.paused=!state.paused;
  $('shade').hidden=!state.paused;
  game.inert=state.paused;
  if(state.paused){
    const show=state.unread;
    $('tip').hidden=!show;
    $('controls').hidden=show;
    $('clue').textContent=state.clue;
    $('resume').textContent=show?'Keep going':'Resume';
    if(show){
      $('pause').classList.remove('unread','pulse');
      $('pause').setAttribute('aria-label','Pause');
      state.unread=false;state.nextTip=state.failures+4;
    }
    $('resume').focus({preventScroll:true});
  }else game.focus({preventScroll:true});
  mobile();
}
$('hints').onclick=()=>{
  state.hints=!state.hints;
  resetAttempts();
  $('hints').textContent='Hints: '+(state.hints?'on':'off');
  $('tip').hidden=true;
  $('controls').hidden=false;
  $('resume').textContent='Resume';
};

// Both drag and tap-to-use go through the same inventory and lock rules.
const slots=[];
for(let i=0;i<8;i++){
  const b=document.createElement('button');
  b.className='slot';b.tabIndex=-1;
  $('slots').append(b);slots.push(b);
}
function inventory(){
  $('inventory').hidden=!state.bag;
  $('empty').hidden=!state.bag || state.inventory.length!==0 || state.scene==='chest';
  slots.forEach((slot,i)=>{
    const item=state.inventory[i];
    slot.replaceChildren();
    slot.className='slot';
    slot.setAttribute('aria-label','Slot '+(i+1)+': '+(itemNames[item]||'empty'));
    if(!item){delete slot.dataset.item;return;}
    slot.dataset.item=item;
    const pic=new Image(57,item==='tool'?60:53);pic.alt='';pic.src=item+'.png';slot.append(pic);
    if(state.selected===item)slot.classList.add('selected');
    if(state.flashUntil>now && state.picked===item)slot.classList.add('added');
    if(state.returnUntil>now && item==='book')slot.classList.add('failed');
  });
}
function collect(item){
  if(state.scene!=='chest'||state.inventory.includes(item))return;
  state.inventory.push(item);
  state.picked=item;state.flashUntil=now+1700;
  state.teach=true;
  if(item==='tool')resetAttempts();
  display();
  think(item==='tool'?'I might need this.':'Do I know this book?',640,488,item==='book');
}
function attempt(item){
  if(state.scene!=='door'||!state.inventory.includes(item)||state.turnUntil||state.unlocked)return;
  state.selected=null;
  if(item==='book'){
    state.returnUntil=now+1700;
    fail();inventory();
    $('lock').classList.remove('compatible');
    think("The book won't work.\nWhat else do I have?",640,498,true);
    if(!reduceMotion.matches){
      const pic=slots[state.inventory.indexOf('book')].firstChild;
      const rect=pic.getBoundingClientRect(), frame=stage.getBoundingClientRect();
      const dx=983-(rect.left+rect.width/2-frame.left)*1280/frame.width;
      pic.animate([{transform:'translate('+dx+'px,-340px) scale(1.65)'},{transform:'translate(0,0)'}],{duration:280,easing:'ease-out'});
    }
    mobile();return;
  }
  clearVoice();resetAttempts();
  state.turnUntil=now+(reduceMotion.matches?40:570);
  $('lock').classList.add('compatible');
  const ghost=$('drag');ghost.src='tool.png';ghost.hidden=false;
  Object.assign(ghost.style,{width:'122px',height:'129px',left:'870px',top:'336px'});
  if(!reduceMotion.matches)ghost.animate([{transform:'rotate(-6deg)'},{transform:'rotate(23deg)'},{transform:'rotate(0)'}],{duration:540,easing:'ease-in-out'});
  inventory();slots[state.inventory.indexOf('tool')].classList.add('lifted');
}
function enterKitchen(){
  if(!state.unlocked||state.scene!=='door')return;
  scene('kitchen');
  state.kitchenAt=now;
  // A single local checkpoint. It is not an account and never leaves this browser.
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({reached:'kitchen',items:state.inventory}));
    $('saved').hidden=false;
  } catch { $('saved').hidden=true; }
  announce('The door opens into a kitchen.');
}
function restoreKitchen(){
  let checkpoint;
  try { checkpoint = JSON.parse(sessionStorage.getItem(storageKey)); } catch { return; }
  if(checkpoint?.reached!=='kitchen'||!Array.isArray(checkpoint.items)||!checkpoint.items.includes('tool'))return;
  state.inventory=[...new Set(checkpoint.items.filter(item=>item==='tool'||item==='book'))];
  state.asleep=false;
  state.unlocked=true;
  state.scene='door';
  enterKitchen();
}
function speak(){
  if(!state.dialogue){
    state.dialogue=true;$('saved').hidden=true;
    $('dialogue').hidden=false;announce('Careful. It’s still hot.');mobile();
  }else{
    try { sessionStorage.removeItem(storageKey); } catch { /* Storage is optional. */ }
    scene('end');
    $('replay').focus({preventScroll:true});
    announce('End of introduction.');
  }
}
function cancelDrag(){
  if(!drag)return;
  drag=null;$('drag').hidden=true;
  $('lock').classList.toggle('compatible',state.selected==='tool'&&state.scene==='door');
  for(const s of slots)s.classList.remove('hover','lifted');
  $('fabric').hidden=!state.inventory.includes('tool');
}
function pointerStart(e){
  if(!state||state.paused||state.turnUntil||!e.isPrimary||e.button!==0)return;
  const el=e.target.closest('[data-item]');
  if(!el)return;
  const item=el.dataset.item;
  if(!item)return;
  const source=el.classList.contains('pick')?'chest':'inventory';
  if(source==='inventory'&&state.scene!=='door'){
    think(item==='tool'?'A screwdriver.':'A book.',640,484);return;
  }
  e.preventDefault();
  const [x,y]=coords(e);
  drag={item,source,id:e.pointerId,el,x,y,moved:false};
  el.setPointerCapture(e.pointerId);
}
function pointerMove(e){
  if(!drag||drag.id!==e.pointerId)return;
  const [x,y]=coords(e);
  if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<8)return;
  if(!drag.moved){
    clearVoice();state.selected=null;drag.moved=true;
    drag.el.classList.add('lifted');
    if(drag.item==='tool'&&drag.source==='chest')$('fabric').hidden=false;
    $('drag').src=drag.item+'.png';$('drag').hidden=false;
  }
  const tool=drag.item==='tool';
  const onLock=drag.source==='inventory'&&contains($('lock'),x,y);
  $('lock').classList.toggle('compatible',tool&&onLock);
  for(const slot of slots)slot.classList.toggle('hover',drag.source==='chest'&&!slot.dataset.item&&contains(slot,x,y));
  const w=tool?135:114, h=tool?143:107;
  Object.assign($('drag').style,{width:w+'px',height:h+'px',left:(x-w*(tool ? .88 : .5))+'px',top:(y-h*(tool ? .16 : .5))+'px'});
}
function pointerEnd(e){
  if(!drag||e.pointerId!==drag.id)return;
  const [x,y]=coords(e),{item,source,moved}=drag;
  const atLock=contains($('lock'),x,y);
  const intoBag=contains($('slots'),x,y);
  cancelDrag();
  if(source==='chest'){
    if(!moved||intoBag)collect(item);
    else think('I should put it away.',640,477);
  }else if(!moved)select(item);
  else if(atLock)attempt(item);
  else{
    inventory();
    if(inside(x,y,[0,62,1280,520])){fail();think('Not there.',640,473);}
  }
}
function select(item){
  if(state.scene!=='door'||!state.bag||!state.inventory.includes(item))return;
  state.selected=state.selected===item?null:item;
  $('lock').classList.toggle('compatible',state.selected==='tool');
  inventory();mobile();
  if(state.selected)announce(itemNames[item]+(touch.matches?' selected. Tap the lock to try it.':' selected. Click the lock or press E to try it.'));
}
function tryLock(){
  if(state.unlocked)return enterKitchen();
  if(!state.bag)return toggleBag();
  if(state.selected)return attempt(state.selected);
  if(!state.inventory.length){fail();think("It's locked.",640,372);return;}
  think('What would fit?',640,477,true);
}

const desktopGetUp=$('getup').innerHTML;
let touchUI=false;
function controls(){
  const {near,scene,asleep,bag,teach,unlocked}=state;
  const room=scene==='room',door=scene==='door',chest=scene==='chest';
  $('bagkey').hidden=!room||asleep||teach||bag;
  $('interact').hidden=!room||asleep||bag||teach||!near;
  $('tabhelp').hidden=!room||!teach||bag;
  $('back').hidden=!(chest || (door&&!unlocked&&!bag));
  $('doorbag').hidden=!door||unlocked||bag;
  $('gesture').hidden=!door||!bag;
  $('open').hidden=!door||!unlocked;
  $('lock').hidden=unlocked;
  $('pause').hidden=scene==='end'||scene==='kitchen';
  if(near){
    const [l,t]=places[near].marker;
    $('interact').style.left=l+'px';$('interact').style.top=t+'px';
    $('interact').setAttribute('aria-label','Inspect '+near);
  }
  $('getup').hidden=!asleep||now<3300;
  if(touch.matches!==touchUI){
    touchUI=touch.matches;
    if(!touchUI){
      $('getup').innerHTML=desktopGetUp;
      $('bagkey').textContent='Tab';
      $('collectHelp').textContent='Drag to move / Drop into a slot to collect';
      $('toggle').textContent='Inventory · Tab';
      $('gesture').querySelector('span').textContent='1 · Click + hold';
      for(const k of ['tabhelp','doorbag'])$(k).querySelector('kbd').textContent='Tab';
      $('empty').querySelector('p').textContent='Close with Tab. Look for items in the room.';
    }else{
      $('empty').querySelector('p').textContent='Close the bag and look around the room.';
      $('getup').innerHTML='<span class="caption">Tap to get up</span>';
      $('bagkey').textContent='Bag';
      $('collectHelp').textContent='Tap or drag an item to your inventory';
      $('toggle').textContent='Inventory · Close';
      $('gesture').querySelector('span').textContent='1 · Hold item';
      for(const k of ['tabhelp','doorbag'])$(k).querySelector('kbd').textContent='Bag';
    }
  }
  mobile();
}
function mobile(){
  const {scene,asleep,paused,near,unlocked,selected,bag}=state;
  $('mobile').hidden=scene==='end'||paused;
  const button=$('actionTouch');
  $('bagTouch').hidden=paused||asleep||unlocked||scene==='kitchen'||scene==='chest';
  $('bagTouch').textContent=bag?'Close bag':'Inventory';
  const label=asleep?'Get up':scene==='chest'?'Back':scene==='door'?(unlocked?'Open door':selected?'Use item':'Back'):scene==='kitchen'?(state.dialogue?'End':'Listen'):near?'Inspect':'Move';
  button.hidden=paused||(bag&&scene==='room');
  button.textContent=label;
  $('guide').hidden=scene==='kitchen'&&state.dialogue;
  $('guide').textContent=paused?'Game paused.':asleep?'Tap to get up. Turn your phone sideways for a larger view.':
    scene==='chest'?(state.inventory.length===2?'Both items are in your bag.':'Tap an item or drag it to a slot.'):
    scene==='door'?(unlocked?'The lock clicks.':selected?'Tap the lock to try the '+itemNames[selected].toLowerCase()+'.':bag?(state.inventory.length?'Choose an item, then tap the lock.':'Your bag is empty. Go back to the room.'):'Open your inventory and try an item.'):
    scene==='kitchen'?'Someone is cooking.':bag?(state.inventory.length?'Your inventory':'Your inventory is empty.'):
    near?'Tap the '+near+' to inspect it.':'Tap the room to move.';
}
function display(){
  const {scene,asleep,inventory:items}=state;
  for(const k of ['room','door','chest','kitchen','end'])$(k).hidden=scene!==k;
  $('sleep').hidden=!asleep;$('player').hidden=asleep;
  $('fabric').hidden=!items.includes('tool');
  $('findTool').hidden=items.includes('tool');
  $('findBook').hidden=items.includes('book');
  $('bookTaken').hidden=!items.includes('book');
  $('collectHelp').hidden=items.length===2;
  $('dialogue').hidden=!state.dialogue;
  $('lock').classList.toggle('compatible',scene==='door'&&state.selected==='tool');
  $('shade').hidden=!state.paused;
  game.inert=state.paused || scene==='end';
  pose();inventory();controls();
}
function action(){
  if(state.scene==='kitchen')speak();
  else if(state.scene==='door')tryLock();
  else if(state.scene==='chest'){
    if(!state.inventory.length)think('What can I take?',640,466,true);else goBack();
  }else if(state.scene==='room'){
    if(state.bag)closeBag();else inspect();
  }
}
function keyboard(e){
  if(!state||e.altKey||e.metaKey||e.ctrlKey)return;
  const k=e.key.toLowerCase();
  if(state.scene==='end'){
    if(k==='e'||(k==='enter'&&document.activeElement===game)){e.preventDefault();start();}
    return;
  }
  if(state.paused){
    if(k==='escape'||k==='p'){e.preventDefault();pause();}
    else if(k==='tab'){
      const row=[...$('panel').querySelectorAll('button,a')];
      e.preventDefault();row[(row.indexOf(document.activeElement)+(e.shiftKey?-1:1)+row.length)%row.length].focus();
    }
    return;
  }
  if(!Object.hasOwn(dirs,k)&&!['escape','p','tab','e','1','2','enter',' ','i'].includes(k))return;
  e.preventDefault();
  if(e.repeat||state.turnUntil)return;
  if(drag){if(k==='escape')cancelDrag();return;}
  if(state.scene==='kitchen'){if(['e','enter',' '].includes(k))speak();return;}
  if(k==='p')return pause();
  if(k==='escape'){
    if(state.scene==='chest')goBack();
    else if(state.bag)closeBag();
    else if(state.scene==='door'&&!state.unlocked)goBack();
    else pause();
    return;
  }
  if(k==='tab'||k==='i')return toggleBag();
  if(k==='1'||k==='2'){
    if(state.scene==='chest')collect(k==='1'?'tool':'book');
    else if(state.bag)select(state.inventory[Number(k)-1]);
    return;
  }
  if(k==='e'||k==='enter'||k===' ')return action();
  if(state.scene==='room'){
    if(state.asleep)wake();
    if(state.bag)closeBag();
    state.teach=false;controls();keys.add(k);
    // A short tap must still move the player even between frames.
    movement(35);
  }else if(state.scene==='door'&&state.unlocked&&k==='s')enterKitchen();
}

function tick(t){
  const dt=Math.min(50,t-previousTime);previousTime=t;
  if(state && !state.paused && state.scene!=='end' && !document.hidden){
    now+=dt;
    if(state.asleep && now>=3300)$('getup').hidden=false;
    if(state.scene==='room'&&!state.bag&&!state.asleep)movement(dt);
    if(state.turnUntil && now>=state.turnUntil){
      state.turnUntil=0;state.unlocked=true;state.bag=false;
      $('drag').hidden=true;display();announce(touch.matches?'The lock clicks. Tap Open door.':'The lock clicks. Press E to open the door.');
    }
    if(state.scene==='kitchen'&&!state.dialogue&&now-state.kitchenAt>=1230)speak();
    if((state.flashUntil && now>state.flashUntil)||(state.returnUntil && now>state.returnUntil)){
      if(state.flashUntil<now)state.flashUntil=0;
      if(state.returnUntil<now)state.returnUntil=0;
      if(!drag&&!state.turnUntil)inventory();
    }
    animateVoice();
  }
  requestAnimationFrame(tick);
}
function roomClick(e){
  if(!state||state.paused||e.target.closest('button'))return;
  if(state.asleep){wake();return;}
  const [x,y]=coords(e);
  const entry=Object.keys(places).find(name=>inside(x,y,places[name].box));
  approach(x,y,entry);
}
$('room').onclick=roomClick;
$('kitchen').onclick=speak;
$('door').onclick=e=>{
  if(state.turnUntil||e.target.closest('button'))return;
  if(state.unlocked)return enterKitchen();
  if(state.selected){state.selected=null;display();think('Not there.',640,477);fail();}
};
$('chest').onclick=e=>{
  if(!e.target.closest('button') && !state.paused)think('What else is here?',640,469,true);
};
const actions = {
  getup:wake, interact:inspect, bagkey:toggleBag, toggle:toggleBag, doorbag:toggleBag,
  tabhelp:toggleBag, back:goBack, pause, resume:pause,
  open:enterKitchen, lock:tryLock, replay:start, bagTouch:toggleBag,
  actionTouch:()=>{
    if(state.scene==='chest'||(state.scene==='door'&&!state.selected&&!state.unlocked))goBack();
    else if(!state.near&&state.scene==='room'&&!state.asleep)approach(640,445);
    else action();
  }
};
for(const [name,fn] of Object.entries(actions)){
  $(name).onclick=()=>{if(!state.turnUntil)fn();};
}
$('room').addEventListener('pointermove',e=>{
  const [x,y]=coords(e);
  $('room').style.cursor=state?.asleep||Object.values(places).some(p=>inside(x,y,p.box))?'pointer':'default';
});
$('shade').onclick=e=>{if(e.target===$('shade'))pause();};
$('reload').onclick=()=>location.reload();
stage.addEventListener('pointerdown',pointerStart);
stage.addEventListener('pointermove',pointerMove);
stage.addEventListener('pointerup',pointerEnd);
stage.addEventListener('pointercancel',cancelDrag);
stage.addEventListener('lostpointercapture',cancelDrag);
window.addEventListener('keydown',keyboard);
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();cancelDrag();});
touch.addEventListener('change',()=>{if(state)controls();});
if(location.protocol==='file:')document.querySelectorAll('.leave').forEach(a=>{
  a.textContent='Portfolio';a.href='https://santiago-avila-portfolio.pages.dev/#reality';
});
for(const [top,bottom,shift]of [[0,68,0],[68,78,12],[78,106,0],[106,118,-12],[118,180,0]]){
  const slice=document.createElement('span');
  slice.ariaHidden='true';slice.textContent='Reality';
  slice.style.clipPath='inset('+top+'px 0 '+(180-bottom)+'px)';
  slice.style.transform='translateX('+shift+'px)';
  $('mark').append(slice);
}
async function boot(){
  const urls=['bedroom.png','sleep.png','front.png','back.png','right.png','chest.png','door.png','tool.png','book.png','mouse.png','kitchen.png','friend.webp','fabric.svg','thought.svg'];
  const meter=document.querySelector('progress');
  try{
    await Promise.all([
      ...urls.map(async src=>{
        const pic=new Image();pic.src=src;
        await pic.decode();meter.value++;
      }),
      document.fonts.load("20px Silk"),document.fonts.load("700 32px Pixel"),document.fonts.load("500 36px Kreon")
    ]);
    start();
    restoreKitchen();
    requestAnimationFrame(tick);
  }catch{
    $('loading').querySelector('span').textContent='Could not load the room.';
    meter.hidden=true;$('reload').hidden=false;
  }
}
boot();
