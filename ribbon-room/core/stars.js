import {catalog, decode, find} from './studio.js';
import {pinOf,seaEndings} from './coast.js';

// Percent coordinates shared by the touch surface, dome and printed chart.
export const lights=[[11,29],[35,14],[63,20],[88,14],[19,57],[44,43],
  [69,55],[90,44],[9,84],[35,81],[58,88],[84,79]];

export function restoreDraft(draft) {
  const {points,name,closed}=draft || {};
  if (!Array.isArray(points) || points.length>8 || new Set(points).size!==points.length) return null;
  if (points.some(i=>!Number.isInteger(i) || i<0 || i>=lights.length)) return null;
  if (typeof name!=='string' || typeof closed!=='boolean') return null;
  if (name.length>24 || (closed && points.length<3)) return null;
  return {points,name,closed};
}
export function plot(points,name,closed) {
  if (!restoreDraft({points,name,closed}) || points.length<3) return null;
  name=name.trim();
  if (!name || name.length>24 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(name)) return null;
  return 'sky:'+JSON.stringify([points,name,closed]);
}
export function chart(token) {
  if (typeof token!=='string' || token.length>220 || !token.startsWith('sky:')) return null;
  try {
    const [points,name,closed]=JSON.parse(token.slice(4));
    return plot(points,name,closed)===token ? {points,name,closed} : null;
  } catch { return null; }
}
export const skyOf=run=>chart(run.path.find(v=>v.startsWith('sky:')));

export const jewels=catalog.bows.items.slice(12,18);
const glow={crescent:'#ffe184',cherub:'#ffb4e0',comet:'#96d6ff',saturn:'#dcb8ff',nova:'#ff9279',frost:'#9ffff3'};
const lightDye={berry:'#ff89a8',honey:'#ffda87',mint:'#94ffd6',sky:'#89d7ff',lilac:'#d7a5ff',ink:'#9ea9ff',pearl:'#fff7dc'};
export const starlight=look=>lightDye[look.dye.bows] || glow[look.bows] || '#ffeabb';

export const chapterOf=run=>!run?.from ? 1 : Object.hasOwn(nightEndings,run.from) ? 4 : Object.hasOwn(seaEndings,run.from) ? 3 : 2;
export const nightEndings={
  paper:['ren','A Paper Sky'], orbit:['ren','Same Time Next Year'],
  lucida:['ren','The Brightest Star'], marginlight:['ren','Light Left On'],
  unposed:['leo','No Camera Tonight'], negatives:['leo','Daylight Saving'],
  flash:['leo','A Little Closer'], east:['leo','The East Window']
};
const openings={
  margin:'I found one blank margin in our book. I thought I’d save it for tonight. You brought your pen, right?',
  window:'Remember our drawing in the library window? Someone from the planetarium saw it. They asked if I could draw on a much bigger page.',
  kite:'Our kite string made it all the way up here. The planetarium wants us to draw the sky for their reopening.',
  twice:'I told the caretaker I was bringing my girlfriend. Then I called back because I’d forgotten to ask for the keys.',
  pocket:'I’ve got the paper boat off your windowsill. I asked before I took it. You were half asleep, but you did say “aye, captain.”',
  horizon:'That lighthouse picture won us a night at the planetarium. Apparently people really like the way you look at me.',
  hands:'The paper ran our hands again. Look at the headline. “Local women frame the sun.” We sound like glamorous criminals.',
  double:'The lady at the desk asked if you were my girlfriend. I said yes so fast I dropped both tickets down the stairs.'
};
export function nightLines(run,look,name) {
  const rina=run.who==='ren';
  const together=['twice','double'].includes(run.from);
  const clip=find('bows',look.bows);
  const flower=find('bows',pinOf(run.previous)[0]).label.toLowerCase();
  const beats=[];
  let place='Starling Hill',background='hill';
  const chose=id=>run.path.includes(id);
  const speak=(text,pose=0,options=null,speaker=name,extra={})=>beats.push({text,pose,options,speaker,place,background,...extra});
  const me=(text,pose=0)=>speak(text,pose,null,'You');
  speak(openings[run.from]);
  me(rina ? `The ${flower} I made on the train is pinned to her bag. Next to it hangs a brass key on a strip of bookbinding silk.` : `The silk ${flower} from the train is still on her camera strap. Tonight the strap holds a brass key instead of a camera.`);
  if (clip && jewels.includes(clip)) {
    const jewel=clip.id==='saturn'?'Saturn pin':clip.label.toLowerCase();
    speak(rina ? `Your ${jewel} looks lovely in this light. May I borrow its color for the projector?` : `That ${jewel} in your hair? I’m stealing the color. Wait until you see the ceiling.`,1);
  } else if (clip) {
    speak(`There’s a little glint coming off your ${clip.label.toLowerCase()}. For a second I thought the stars were out early.`,1);
  } else {
    speak('I love your hair like that. Hang on. I’m going to need a second to remember what I was saying.',1);
  }
  me('An envelope is taped to the door. Inside are two instructions in blue pencil: “Lock up by midnight. Leave the sky a little better than you found it.”');
  speak(rina ? 'They’re opening again tomorrow. We get one blank slide in the projector. We could put anything up there.' : 'The caretaker owes me a favor. For one night we get to put our own stars in the sky. What do we show the world?',0,{
    secret:'“Could we keep tonight just for us?”',
    public:'“Let’s surprise the crowd tomorrow.”'
  });
  place='The planetarium';background='dome';
  const secret=chose('secret');
  if(rina) {
    if(secret) {
      me('She takes two paper stars out of her pocket and hands me one. She’s folded it from an old receipt. I recognize the date.');
      speak('Your first notebook. I was so happy when you came back for a second one. I thought you must write a lot.',1);
      me('I have eleven empty notebooks and no intention of telling her about the twelfth.');
    } else {
      me('Rina lays a proof of tomorrow’s program across my knees. There’s a blank line after her name.');
      speak('That space is yours, if you want it. I kept trying different ways to fit our names on the same line.',1);
      me('The margins are full of tiny ampersands. I circle the one that looks like a woman twirling her partner.');
    }
    speak('I have a terrible habit of putting what I want to say in the back of a book and hoping someone finds it.');
    speak('If I ask you something, will you give me a proper answer? Even if you think it’ll make me blush?',1,{
      truth:'“I bought those notebooks to see you.”',
      dare:'“Only if you tell me something first.”'
    });
    if(chose('truth')) {
      me('I count them on my fingers. By the time I get to twelve, Rina has tucked her face into my shoulder.',1);
      speak('I’ve been ordering the same blue paper for months because you said you liked it. Once.',1);
    } else {
      speak('I put the good paper on the bottom shelf because you always sit on the floor to look at it. I like sitting there with you.',1);
      me('We end up on the carpet between two rows of velvet seats. She puts her little paper star in my palm.');
    }
    speak('Here. The blank slide fits in this frame. I’ll hold the edges while you pick the stars.');
  } else {
    if(secret) {
      me('Lia tucks her phone into the padded case where her camera usually goes and snaps the latch.');
      speak('I’ve been taking pictures of every nice thing that happens. Then I get home and realize I don’t know how any of it sounded.',1);
      me('We listen. A fan ticks. A seat squeaks. My stomach growls so loudly we both lose it.');
    } else {
      me('Lia finds the announcement microphone. She taps it twice. The planetarium fills with her best late-night radio voice.');
      speak('Ladies and gentlemen, please locate your nearest exit. I’m about to tell a beautiful woman how I feel, and I may need it.',1);
      me('I applaud from the front row. For a moment, she looks genuinely startled to have an audience.');
    }
    speak('There’s something you should know. The paper offered me six Saturdays shooting the islands. First ferry out, last one back.');
    speak('I said I’d think about it. Saturdays are when I get to see you.',0,{
      truth:'“I’ll miss you. I still want you to go.”',
      dare:'“What if we stole Friday nights instead?”'
    });
    if(chose('truth')) {
      speak('I wanted both halves of that sentence so badly. Especially the first one.',1);
      me('She opens her calendar. Six tiny empty boxes. I find myself looking at the Sundays beside them.');
    } else {
      speak('Friday nights. We’ll have to be out by five in the morning. Think you can manage that?',1);
      me('She writes FRIDAY on her wrist in capital letters. Underneath it, much smaller, she adds my initial.');
    }
    speak('The projector’s ready. You pick the lights. I’ll turn the focus ring when you say.');
  }
  speak('A sky full of pinholes. A little spool of light. Where should our constellation begin?',0,null,'You',{trace:true});
  const sky=skyOf(run);
  if(!sky) return beats;
  const {name:label,closed,points}=sky;
  speak(`“${label}”`,0,null,'Our constellation',{projection:true});
  me(`One by one, ${points.length} stars light up above the empty seats. ${name} reaches for my hand in the dark.`);
  speak(closed ? 'You brought the last star back to the first one. Like leaving the porch light on for someone.' : 'I like that the ends are open. There’s room to add something the next time we come back.',1);
  if(secret) me('When she slides the little plate out of the projector, she wraps it in both our tickets. We leave the sky as we found it, except for one small secret.');
  else me('We leave the plate in the projector. Beside the switch I write the name we chose and two sets of initials.');
  place='The roof garden';background='roof';
  me('On the roof the clouds have cleared. With the whole town laid out below us, I can almost pick out the window of my room.');
  if(rina) {
    speak(chose('truth') ? 'Notebook number thirteen is on me, by the way. I’m going to write in it first.' : 'I’m moving the good paper up to the counter. Now I can just ask you to sit with me.');
    speak(together ? 'I’ve been practicing saying “my girlfriend” to other people. It still sounds best when you’re right here.' : 'Can I tell you what I wanted to write on the last page? “I hope she likes me as much as I like her.”',1);
  } else {
    speak(chose('truth') ? 'I’m taking the assignment. And I was thinking… Sunday breakfasts? I’ll come straight to you with the proofs.' : 'I meant it about Fridays. I’ll even bring the coffee if you walk me to the ferry.');
    speak(together ? 'I get to tell the whole crew my girlfriend helped me take this job. I hope they like hearing about you.' : 'I want to keep making plans with you. I usually get nervous about next week. With you I’m looking forward to next month.',1);
  }
  const options={kiss:'“Can I kiss you?”',close:'“Stay a little longer.” Offer her your hand.'};
  if(closed) options.promise='“Same night next year? Let’s promise.”';
  speak('She turns toward me. The clock on the harbor wall starts to strike twelve.',0,options,'You');
  const end=(id,text)=>speak(text,1,null,'You',{end:id});
  if(chose('promise')) {
    speak(rina ? 'Every year. I’ll make us a book with a page for each visit.' : 'Deal. One picture a year, same spot. When we’re eighty, we get to complain about those stairs.',1);
    end(rina?'orbit':'negatives',rina ? 'She hooks her little finger through mine. By the time we get down the steps we’ve already started planning page two.' : 'Lia sets a reminder on her phone and turns the screen to me. Under “Repeat,” she’s picked “Forever.”');
  } else if(chose('kiss')) {
    speak(rina ? 'Yes. I was hoping you’d ask.' : 'Yes, please. I’ve been standing on tiptoe for the last five minutes.',1);
    end(rina?'lucida':'flash',rina ? 'Rina kisses me softly. When we pull apart, a folded gold star has somehow found its way into my hand.' : 'Halfway through our kiss, the lighthouse beam sweeps across us. Lia starts laughing against my lips. “Perfect lighting.”');
  } else if(secret) {
    speak(rina ? 'Until the last light goes out down there?' : 'Scoot over, then. I don’t want to miss the view.',1);
    end(rina?'paper':'unposed',rina ? 'We count the windows until there’s only one. It stays bright for hours. I suspect the baker has fallen asleep again.' : 'Lia’s head settles on my shoulder. Somewhere a gate rattles, a dog barks twice, and she whispers, “That’s what tonight sounds like.”');
  } else {
    speak(rina ? 'Come back tomorrow? I want to see their faces when the lights go down.' : 'Second row, tomorrow. I’ll save you a seat.',1);
    end(rina?'marginlight':'east',rina ? 'At the first show, a little girl traces our stars with her finger. Rina reaches across the aisle for my hand. I’m already reaching for hers.' : 'The audience applauds. Lia, who has never stayed still for a photograph in her life, sits perfectly still beside me until the last star fades.');
  }
  return beats;
}

export function nightNote(run) {
  const rina=run.who==='ren';
  const {name}=skyOf(run);
  const chose=id=>run.path.includes(id);
  const lines=rina ? {
    kiss:'I made six paper stars before I managed to give you one. The other five are yours too.',
    promise:'Page one is finished. I’ve left room on page two for your handwriting.',
    close:chose('secret')?'I asked the baker. She leaves it on for us.':'I drew that little girl’s hand pointing up. Yours is in the picture too.'
  } : {
    kiss:'For once I’m glad I left the camera at home. That light was ours.',
    promise:'My phone asked when to stop reminding me. Easy question.',
    close:chose('secret')?'I can still hear that gate and that very small dog.':'Same seat tomorrow? I liked the view from beside you.'
  };
  return [`I looked for “${name}” on my way home.`,lines[run.path.at(-2)] || lines.close];
}
