import {catalog,wear,paint} from './studio.js';
import {skyOf} from './stars.js';

// Atlas order is visual. The journal records stable ingredient IDs, never row numbers.
const ingredients=rows=>rows.map(([id,label],index)=>({id,label,index}));
export const menu=[
  ingredients([['jam','Berry jam'],['honey','Honeycomb'],['cake','Sponge'],
    ['blueberry','Blueberries'],['coffee','Coffee jelly'],['crumbs','Crumble']]),
  ingredients([['berry','Strawberry'],['vanilla','Vanilla'],['cocoa','Chocolate'],
    ['ube','Ube'],['chip','Blue chip'],['mango','Mango']]),
  catalog.bows.items.slice(18,24).map(({id,label},index)=>({id,label,index}))
];
export const ingredient=(layer,id)=>menu[layer].find(item=>item.id===id);
export function counterDraft(draft) {
  const {parts,name}=draft || {};
  if(!Array.isArray(parts) || parts.length!==3 || typeof name!=='string' || name.length>22 ||
    /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(name))return null;
  for(let i=0;i<3;i++) if(parts[i]!==null && !ingredient(i,parts[i]))return null;
  return {parts:[...parts],name};
}
export function recipe(parts,name) {
  if(!counterDraft({parts,name}) || parts.includes(null) || !name.trim())return null;
  return 'dish:'+JSON.stringify([parts,name.trim()]);
}
export function unpackRecipe(action) {
  if(typeof action!=='string' || !action.startsWith('dish:') || action.length>170)return null;
  try {
    const [parts,name]=JSON.parse(action.slice(5));
    return recipe(parts,name)===action ? {parts,name} : null;
  } catch { return null; }
}
export const dessertOf=run=>unpackRecipe(run.path.find(s=>s.startsWith('dish:')));
export const flavors=parts=>parts.map((id,i)=>ingredient(i,id).label);

export const orders=[
  {id:'alarm',title:'Wake-up Call',parts:['coffee','vanilla','catcookie'],
    hints:['Cubed caffeine','Little black seeds in white','Something with whiskers']},
  {id:'luna',title:'Moon Rabbit',parts:['blueberry','ube','mallow'],
    hints:['Little blue berries','Purple yam','Two long ears']},
  {id:'shoreline',title:'Beach Day',parts:['crumbs','chip','biscuit'],
    hints:['Crushed cookies for sand','Blue waves with dark chips','A star for the tide pool']},
  {id:'beeline',title:'Sun Kiss',parts:['honey','mango','bonbon'],
    hints:['A gift from bees','Golden tropical fruit','A little chocolate heart']},
  {id:'blush',title:'Pink Picnic',parts:['cake','berry','macaron'],
    hints:['Fluffy squares of cake','A scoop of pink berries','A pastel sandwich from Paris']},
  {id:'encore',title:'Double Take',parts:['jam','cocoa','cherries'],
    hints:['Red fruit spread','Dark and fudgy','Two fruits tied with a bow']}
];
export const scoreOrder=(order,parts)=>order.parts.map((id,i)=>parts[i]===id);
export function readCounter(raw) {
  let data;
  try { data=JSON.parse(raw); } catch { data=null; }
  const served=orders.map(o=>o.id).filter(id=>Array.isArray(data?.served) && data.served.includes(id));
  const draft=counterDraft(data?.draft);
  if(draft)draft.order=orders.find(o=>o.id===data.draft.order)?.id ?? null;
  return {served,draft};
}
// The base selects the silhouette, the scoop sets the dye and the topping is a real clip.
export function styleDish(look,parts) {
  if(!recipe(parts,'Style'))return look;
  const [base,scoop]=parts.map((id,i)=>ingredient(i,id).index);
  const [dress,shoes,place]=[
    ['sakura','mary','walk'],['rain','winged','drizzle'],['tea','pumps','parlor'],
    ['tutu','ballet','hill'],['apron','oxford','platform'],['bear','loafer','afterglow']
  ][base];
  const hue=['berry','pearl','ink','lilac','sky','honey'][scoop];
  let next=wear(wear(look,'dresses',dress),'shoes',shoes);
  next=wear(wear(next,'bows',parts[2]),'scenes',place);
  next=paint(paint(next,'bows','original'),'shoes','original');
  return paint(next,'dresses',hue);
}

const rainCheck={
  paper:'The baker left the light on again. This time I got there early enough to bring us rolls.',
  orbit:'Page two. I drew the view from up there. Would you mind drawing the view from down here?',
  lucida:'Did the paper star survive the wash? I found one in my pocket. Funny how little I remember about the walk downstairs.',
  marginlight:'The little girl in the front row came into the shop. She wanted to know if we make other skies.',
  unposed:'Hear the bell above that door? There. Now you know what a Sunday with me sounds like.',
  negatives:'I moved the annual picture to the morning. I want to get your good side. All four hundred of them.',
  flash:'I saw the lighthouse from the ferry. Nearly dropped my lens cap overboard thinking about that kiss.',
  east:'I went back for the afternoon show. There was a woman in your seat and I got a little territorial.'
};
export function cafeLines(run,look,name,garmentName) {
  const sky=skyOf(run.previous);
  const beats=[];
  let place='Tram Street',background='drizzle';
  const say=(text,pose=0,options=null,speaker=name,extra={})=>beats.push({text,pose,options,speaker,place,background,...extra});
  const me=(text,pose=0)=>say(text,pose,null,'You');
  me(`On the steamed-up window of the sundae shop, someone has traced “${sky.name}”. ${name} spots me through the last star and waves.`);
  say(rainCheck[run.from],1);
  const rina=run.who==='ren';
  const chose=id=>run.path.includes(id);
  const official=['twice','double'].includes(run.previous.from);
  say(rina ? `Wait. There’s a thread on your ${garmentName}. May I?` : `Don’t move. The raindrops on your ${garmentName} are doing that sparkly thing again.`);
  me(rina ? 'She winds the thread around one finger. There’s a dark streak of ink along her jaw. Her hands are shaking a little.' : 'I wait for the shutter. It never comes. Lia’s camera is still zipped in its case, the lens cap tucked behind one ear.');
  place='Sugarbell Café';background='parlor';
  if(rina){
    say('I nearly called you to cancel. I’ve spent three days sewing a wedding album for a stranger. This morning I shut it and the whole spine came away.');
    me('She puts her sketchbook on the table between us. The same square of cloth is glued to four different pages.');
    say('I had all sorts of plans for today. Now I keep thinking about glue. Some date I am.',0,{
      honest:'“I came to see you. Glue crisis and all.”',
      tease:'“I could give the glue a stern talking-to.”'
    });
    if(chose('honest')){
      say('I know. I just wanted you to see me being good at something.',1);
      me('I tell her about the woman who once held a paper lantern together all the way across a bridge.');
    } else {
      me('I turn to the sketchbook. “You’ve embarrassed a very pretty woman. Do you have anything to say for yourself?”');
      say('Apparently it’s sticking to its story.',1);
    }
    me('A laugh escapes her. She slips the book off the table and onto the empty chair.');
    say('Can I ask for something terribly mundane? Just an hour here. You can tell me about your week.',0,{
      share:'Tell her about your disaster in the laundry room.',
      hush:'“Mind if we just sit for a bit first?”'
    });
    if(chose('share')){
      me('I explain how one red sock turned my entire drawer pink. Rina gets out a pencil to see if I can identify the exact shade.');
      say('That’s almost the color of my dress! If you need an accomplice next time, I have a few pillowcases.',1);
    } else {
      me('We sit until the sugar in the bottom of her tea dissolves. Under the table she hooks one ankle around mine.');
      say('I’ve had a sentence ready for ten minutes. I think I like the quiet better.',1);
    }
    say('My grandmother used to order ube here. She let me turn my tongue purple and then made a show of fainting when I stuck it out.',1);
  }else{
    say(run.previous.path.includes('truth') ? 'First Saturday on the islands. You know how I promised you proofs with breakfast? I brought you a very late breakfast.' : 'I owe you a Friday night. I fell asleep on you before we even got to the ferry.');
    me('She puts a photo on the marble. A gull has flown straight at the lens. Two acres of beak. Somewhere behind it, an entire island.');
    say('I gave the paper thirty good shots. They picked the bird. I’ve been mad about it for seventeen hours.',0,{
      honest:'“Can I see the one you wanted them to pick?”',
      tease:'Slide the gull a menu. “She looks hungry.”'
    });
    if(chose('honest')){
      me('Two women sit on the deck in work boots. One is braiding the other’s hair. In the distance, the island is just waking up.');
      say('They do that every crossing. I think I’d like to be someone’s morning habit.',1);
    }else{
      say('She had my sandwich! Look, you can see the mustard.',1);
      me('Sure enough, right on the beak. I prop the picture against the sugar jar. Lia gets it a napkin.');
    }
    say('I’ve got five more Saturdays of this. I missed you so much I almost called you at four in the morning.',0,{
      share:'“Next time, call. I want to hear the boat.”',
      hush:'“Leave me a message for when I wake up.”'
    });
    if(chose('share')){
      say('You say that now. Wait until the first foghorn.',1);
      me('She does an excellent impression of one. Three people turn to look out the window.');
    }else{
      me('Lia borrows my phone and records a test. All I hear is rain, the clink of a cup and a very soft “good morning, gorgeous.”');
      say('Keep that one. It took a lot of nerve.',1);
    }
    say('I’m paying off a debt today. Half your dessert, remember? I’ll trade you my half of anything with mango.',1);
  }
  const clip=ingredient(2,look.bows);
  if(official)me(`The woman at the counter knows ${name}. “Is this the girlfriend?” she asks. “The very one,” I tell her.`);
  say(clip ? `Look at the toppings. They’ve got your ${clip.label.toLowerCase()}! Think we can get them to match?` :
    'Pick whatever you like. I’ll get two spoons. And a glass of water, in case you pick the really sweet stuff.',1);
  say('The menu has three little boxes to tick and a blank line for the name of our sundae.',0,null,'You',{mix:true});
  const dish=dessertOf(run);
  if(!dish)return beats;
  const [base,scoop,top]=flavors(dish.parts);
  const match=clip?.id===dish.parts[2];
  const favorite=dish.parts[1]===(rina?'ube':'mango');
  say(`“${dish.name}”`,1,null,'Table for two',{served:true});
  if(favorite){
    if(rina){
      me('I stick out my tongue. Rina clutches at her pearls, discovers she isn’t wearing any, and faints against me anyway.',1);
      say('You remembered the ube. Hang on. Let me get a better look at you before my next fainting spell.',1);
    }else{
      say('Mango! Okay, about that whole “half” arrangement…',1);
      me('She draws a line with her spoon. My half is considerably larger. Lia pretends not to notice.',1);
    }
  }else{
    say(rina ? `${scoop} and ${base.toLowerCase()}. Do you mind if I go straight to the bottom? I like the bit where everything melts together.` :
      `${scoop} with ${base.toLowerCase()}? You know, we could probably fit a second one on this table if we move the seagull.`,1);
  }
  if(match) {
    me(`She holds the ${top.toLowerCase()} up beside my hair. It’s a perfect match.`,1);
    say(rina ? 'I think we’ve just invented a house special.' : 'I’m tempted to order this by pointing at you.',1);
  }else me(`We both go for the ${top.toLowerCase()}. The spoons ring against each other like tiny bells.`);
  place='The last tram';background='afterglow';
  me('Outside, the pavement is full of little upside-down sunsets. Our tram rattles into the stop across the street.');
  if(rina) {
    say(chose('honest') ? 'I almost missed this for a pot of glue.' : 'Tell your client the glue I’m giving it a second chance.',1);
    say('I always wait until I’ve had a good day to ask you over. Could we try it the other way round?');
  }else{
    say(chose('share') ? 'I’ve set an alarm for four. Remind me I promised to call if I lose my nerve.' : 'I might record that whole crossing for you. Even the lady who sells coffee has a wonderful voice.');
    say('If I only show you the good pictures, you miss most of my week. I’d like you to have the rest of it, too.');
  }
  const choices={yes:rina?'“Show me your workbench.”':'“Show me the whole roll.”',
    wait:'“One more stop together?” Hold out your hand.'};
  if(match)choices.usual='“Same table next Sunday? Our usual.”';
  say('The driver looks at us over the rim of a thermos. We have just enough time to decide.',0,choices,'You');
  const end=text=>say(text,1,null,'You',{end:cafeOutcome(run)});
  if(chose('usual')){
    say(rina?'One second. I need to make a reservation.':'One second. There’s someone I need to tell.',1);
    if(rina){
      me('She taps on the café window. The owner turns the menu around. There, in purple ink, is the name we gave our sundae.',1);
      end('Rina draws two tiny chairs in the square for next Sunday. She hands me the pencil. I draw them again the week after.');
    }else{
      me('She sends her sister a picture of our empty glasses. Almost immediately the phone lights up. “YOU FINALLY SHARED?”',1);
      end('On our fourth Sunday the owner brings two spoons before we order. On our fifth, she brings three. Lia’s sister pulls up a chair.');
    }
  }else if(chose('wait')){
    say(rina?'I’d like that. May I keep hold of your hand on the way?':'Just one? You’re a very tough negotiator.',1);
    end(rina?'We miss our stop. At the next one Rina gets out, turns on the step and offers me her hand all over again.':'Lia buys two more tickets while I’m looking out the window. We take the long loop around the bay.');
  }else if(chose('honest')){
    say(rina?'It’s a mess. There’s tea, though. And a second chair. I bought it on the way home from the planetarium.':'All right. Start with frame one. Promise you won’t laugh at the horizon.',1);
    end(rina?'On the underside of my new chair, in Rina’s neat script, are the words “For good days and terrible ones.”':'The first frame is a sliver of sea and a very large thumb. The last is the empty seat beside her, lit by the sunrise.');
  }else{
    say(rina?'On one condition. You have to do the voice again when we get to the glue.':'On one condition. You have to give the bird a name.',1);
    end(rina?'By closing time the glue has a lawyer, the spine is holding, and Rina has kissed the ink off my fingertips.':'We call the gull Scoop. On Monday an envelope slides under my door. Inside is a print signed with a very convincing webbed footprint.');
  }
  return beats;
}

export const cafeEndings={
  binding:['ren','A Second Chair'],trial:['ren','The Glue Trial'],fare:['ren','One Stop More'],reserved:['ren','Table for Two'],
  contact:['leo','Frame One'],scoop:['leo','Front Page Bird'],transfer:['leo','The Long Loop'],regulars:['leo','The Regulars']
};
function cafeOutcome({who,path}) {
  const route=['usual','wait','honest','tease'].find(id=>path.includes(id));
  const key=who==='ren'?{honest:'binding',tease:'trial',wait:'fare',usual:'reserved'}:
    {honest:'contact',tease:'scoop',wait:'transfer',usual:'regulars'};
  return key[route];
}
export function cafeNote(run) {
  const lines={
    binding:'I put your chair by the window. I want you there on the good days, too.',
    trial:'The album went out this morning. The newlyweds have no idea what we went through.',
    fare:'I knew we’d missed it. I wanted another five minutes.',
    reserved:'The owner gave us a key to the sugar tin. Apparently that makes us regulars.',
    contact:'I saved you that seat on the ferry. Come with me one Saturday?',
    scoop:'Scoop has requested a sandwich in lieu of royalties.',
    transfer:'I still have two tickets left. I bought four.',
    regulars:'My sister likes you. I knew she would. Next Sunday, though, I want you to myself.'
  };
  return [lines[cafeOutcome(run)],run.path.includes('share') ? (run.who==='ren'?'I’ve got a red sock ready.':'Four in the morning. It’s a date.') :
    (run.who==='ren'?'I liked that quiet hour with you.':'I recorded the rain for you on my way home.')];
}