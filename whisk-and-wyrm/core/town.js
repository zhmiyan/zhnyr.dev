// Stable sheet order: materials 0..5, two tools, goods 8..15. No prices or currency.
const town = (() => {
  const compile = rows => rows.map(([name,needs,power,gift],id)=>({name,needs,power,gift,id}));
  const baker = {
    name:'Pippa', job:'Baker', shop:'Hearth & Honey', tool:'Copper whisk', coat:'Cherry apron',
    burst:'Whisk burst', specialty:'Every burst heals 8 HP.',
    phases:['Gather','Mix','Bake','Pack'],
    supplies:['flour','butter','egg','honey','berries','chocolate'],
    goods:compile([
      ['Butter roll', {flour:2,butter:1}, 7,'heart'],
      ['Star cookie', {flour:1,butter:1,egg:1}, 8,'spark'],
      ['Croissant', {flour:2,butter:2}, 9,'pierce'],
      ['Honey waffle', {flour:1,egg:2,honey:1}, 10,'guard'],
      ['Berry tart', {butter:1,flour:2,berries:2}, 11,'spark'],
      ['Cocoa ring', {chocolate:2,flour:1,egg:1}, 12,'slow'],
      ['Blueberry muffin', {berries:2,egg:1,flour:2}, 13,'heart'],
      ['Cloud cake', {berries:2,butter:2,egg:2}, 14,'pierce']
    ])
  };
  const dresser = {
    name:'Mina',job:'Dressmaker',shop:'Moonspool Atelier', tool:'Silk spindle', coat:'Star pinafore',
    burst:'Silk snare', specialty:'Every burst binds the enemy for 0.7 s.',
    phases:['Gather','Cut','Stitch','Wrap'],
    supplies:['cotton','thread','button','lace','silk','opal'],
    goods:compile([
      ['Sun bow',{cotton:2,thread:1},8,'spark'],
      ['Star clip',{opal:1,button:1,thread:1},9,'pierce'],
      ['Ember scarf',{cotton:1,thread:2,lace:1},10,'slow'],
      ['Honey hood',{cotton:2,button:1,lace:1},11,'guard'],
      ['Pocket bunny',{cotton:2,button:2,thread:1},11,'heart'],
      ['Midnight hat',{silk:2,thread:1,opal:1},12,'spark'],
      ['Moth cape',{lace:2,silk:2,opal:1},13,'slow'],
      ['Rose gown',{silk:2,lace:2,opal:2},14,'guard']
    ])
  };
  const wood = {
    name:'Rowan',job:'Woodmaker',shop:'The Copper Nest',tool:'Oak mallet',coat:'Hide apron',
    burst:'Owl strike',specialty:'Every burst sends a clockwork owl past echoes for 12 direct damage.',
    phases:['Gather','Shape','Polish','Pack'],
    supplies:['timber','boards','gears','cord','resin','crystal'],
    goods:compile([
      ['Oak acorn',{timber:2,resin:1},7,'spark'],
      ['Sailboat',{boards:1,timber:1,cord:1},8,'slow'],
      ['Spin top',{timber:2,cord:1,resin:1},9,'pierce'],
      ['Kite shield',{boards:2,gears:1,resin:1},10,'guard'],
      ['Pocket owl',{timber:2,gears:2,crystal:1},11,'heart'],
      ['Tin rabbit',{gears:2,timber:1,cord:1},12,'spark'],
      ['Cuckoo clock',{boards:2,gears:2,crystal:1},13,'slow'],
      ['Carousel',{timber:2,cord:2,crystal:2},14,'pierce']
    ])
  };
  const coder = {
    name:'Lumi',job:'Coder',shop:'Starbyte Studio',tool:'Rune terminal',coat:'Midnight cloak',
    burst:'Star loop',specialty:'Star loop sends a drone to repeat the next two throws for 9 direct damage each.',
    phases:['Gather','Code','Compile','Deploy'],
    supplies:['wire','chip','cell','quartz','lens','scroll'],
    goods:compile([
      ['Spark bit',{wire:2,cell:1},7,'spark'],
      ['Bit bot',{chip:1,wire:1,cell:1},8,'guard'],
      ['Sky rocket',{cell:2,chip:1,scroll:1},9,'pierce'],
      ['Heart patch',{quartz:1,wire:2,chip:1},10,'heart'],
      ['Star drone',{lens:2,wire:1,chip:2},11,'spark'],
      ['Flux magnet',{wire:2,quartz:1,cell:1},12,'slow'],
      ['Bytewing',{scroll:2,chip:2,lens:1},13,'pierce'],
      ['Pocket orbit',{quartz:2,lens:2,cell:2},14,'guard']
    ])
  };
  const residents = [
    ['Pip','Postcat','I saved the sunny route for you.'],
    ['Clover','Florist','The bluebells finally opened!'],
    ['Orla','Archivist','I found your name in an old song.'],
    ['Crumb','Pilferer','I only borrow things. Forever.'],
    ['Russet','Smith','That handle should fit you now.'],
    ['Sir Plume','Watchman','No one gets past this bill.']
  ].map(([name,trade,greeting],id)=>({name,trade,greeting,id}));
  const visits = [
    [0,'First post','Morning','A letter for the castle!','Rain or shine, I deliver.','First post, first bite!'],
    [1,'Market flowers','Morning','Payment in peonies?','A posy for your counter!','The roses smell like jam.'],
    [2,'Library run','Morning','A hungry shadow crossed the hill.','The old stories were right.','Something stirred at the gate.'],
    [3,'Sneak thief','Noon','What? I always wear this mask.','One for me? I asked this time.','Nice lock. Where’s the spare?'],
    [4,'Tool tune-up','Noon','A quick polish, on the house.','Try the grip now!','I brought a little stardust.'],
    [0,'Market rush','Noon','The whole street’s here!','I swear they followed me.','Is this the end of the queue?'],
    [1,'Lantern fair','Dusk','Light the lanterns early.','Save one for the night watch.','The valley’s gone quiet.'],
    [5,'Watch patrol','Dusk','I’ll hold the west gate!','Shields up. Stay by me.','My armour is freshly polished.'],
    [2,'Last call','Dusk','Look out the window!','That shadow has teeth.','There goes the dinner bell…']
  ];
  // One local guest book per craft. Each bond pays out through play, never a claim button.
  function visit(day,slot){
    const [guest,title,time,...lines]=visits[slot];
    const line=lines[day%lines.length];
    const xp=[12,14,15,21,16,25,18,18,26][slot];
    const tools=slot===4?36:slot===5?16:10;
    const bonus=slot===5?2:slot===7?1:0;
    return {guest,title,time,line,xp,tools,bonus};
  }
  const raids=[
    ['Jamjaw',4,'Jelly splash','Berry downpour',26,3000,'The scent of berries drew him to the door.'],
    ['Fudge Goliath',5,'Cocoa quake','Avalanche',38,3700,'Each footstep rattles the shop windows.'],
    ['Meringue Mage',7,'Vanilla vortex','Snow squall',20,2450,'A drift of icing buries the road.'],
    ['Count Crumble',6,'Midnight bite','Wing buffet',25,2750,'Those aren’t bats. They’re crumbs.'],
    ['Queen Brûlée',3,'Honey sting','Royal lance',33,3150,'The hive has come for its tithe.'],
    ['The Layer King',2,'Candied fire','Crown inferno',36,3300,'The king demands the entire tray.']
  ];
  return {baker,dresser,wood,coder,residents,visit,raids};
})();
if(typeof module!=='undefined') module.exports=town;
