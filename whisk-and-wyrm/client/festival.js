// The first showing follows the save's simulated victory clock. A replay only
// changes this view, inside the already-paused journal; it never ticks the game.
function wishView(g,stage,panel,tile){
  const $=id=>document.getElementById(id);
  const story=$('story'),actors=g.roles.map(role=>g.craft({role}).name);
  const beats=[
    ['A wish in the dark','Vesper had been collecting lights for someone too small to reach the sky.'],
    ['One last lantern','Pippa brought the wax. Mina stitched the silk. Rowan carved two little wings.'],
    ['Lift off!','Lumi wrote one last loop: when a light goes out, pass yours along.'],
    ['Welcome home, Starling','The smallest wyrm in Hearthwick flew first. Every lantern followed.']
  ];
  let start=null,beat=-1;
  const lanterns=count=>Array.from({length:count},(_,i)=>`<i class="wish lantern" style="left:${(i*37+4)%97}%;top:${(i*19+10)%84}%;--delay:-${i*1.13}s;--float:${6+i%7}s"></i>`).join('');
  $('sky').innerHTML=lanterns(11);
  $('starscape').innerHTML=lanterns(20);
  $('charms').innerHTML=lanterns(12);
  $('parade').innerHTML=actors.map(name=>`<i class="actor ${name.toLowerCase()}"></i>`).join('');
  function frame(elapsed){
    const moment=Math.min(3,Math.floor(elapsed/3000));
    if(beat===moment&&!story.hidden)return;
    beat=moment;story.hidden=false;story.dataset.beat=String(beat);
    $('chapter').textContent=`Wishlight Festival · ${beat+1} / 4`;
    $('line-title').textContent=beats[beat][0];$('line-text').textContent=beats[beat][1];
    Array.from($('parade').children).forEach((el,n)=>tile(el,beat===3||n===beat?3:0));
  }
  function show(s,home){
    const showing=!home&&s.star.active&&s.mode==='won';
    stage.classList.toggle('parading',showing);
    $('shift').inert=showing;
    if(showing)frame(12000-s.wait);
    else if(start===null)story.hidden=true;
  }
  function replay(){
    if(start!==null||!panel.open)return;
    start=Date.now();beat=-1;panel.append(story);panel.classList.add('cinema');
    $('return').hidden=false;frame(0);$('return').focus({preventScroll:true});
  }
  function stop(){
    start=null;beat=-1;panel.classList.remove('cinema');stage.append(story);
    $('return').hidden=true;story.hidden=true;
  }
  return {show,replay,stop,playing:()=>start!==null,
    animate(now){if(start!==null)frame(Math.max(0,now-start));}};
}
