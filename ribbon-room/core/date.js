import { find, encode, decode } from './studio.js';
import { coastLines, unpackPin, seaEndings } from './coast.js';
import { nightLines, nightEndings, chart, restoreDraft } from './stars.js';
import { sets,boothDraft,parseShot } from './booth.js';
import { pierLines,pierEndings } from './pier.js';

import { cafeEndings, flavors, cafeLines, counterDraft, unpackRecipe } from './cafe.js';

// Route keys and action IDs are persistent: old outfits and memories replay with the new cast.
export const cast = {
  ren: { name:'Rina', invitation:'“Meet me on the bridge? I made a little something for you.”', place:'Lantern Walk' },
  leo: { name:'Lia', invitation:'“Save me the last dance? Or at least half your dessert.”', place:'Night Market' }
};

export function beginDate(who, look) {
  if (!Object.hasOwn(cast,who)) return null;
  return {who, outfit:encode(look), path:[]};
}

const dyes = {berry:'raspberry',honey:'honey-yellow',mint:'mint',sky:'sky-blue',lilac:'lilac',ink:'ink-black',pearl:'pearl-white'};
const piecesByName = {
  knit:'knit cardigan', kitty:'kitty hoodie', milk:'lace-up vest',
  moto:'moto jacket', sailor:'sailor collar', daisy:'daisy sweater'
};
const dressNames = {
  midnight:'midnight dress',vow:'rose lace dress',velvet:'velvet gown',bat:'bat-wing dress',
  lagoon:'sea glass dress',tutu:'ballet dress',sakura:'cherry blossom dress',apron:'café apron',
  rain:'duck raincoat',tea:'gingham dress',bear:'plaid pinafore',marina:'sailor dress'
};
function garment(look) {
  const key=look.dresses?'dresses':'tops';
  const name=look.dresses?dressNames[look.dresses]:piecesByName[look.tops];
  return [dyes[look.dye[key]], name || find(key,look[key]).label.toLowerCase()].filter(Boolean).join(' ');
}
function greeting(who,look) {
  const top=garment(look);
  if (who === 'ren') return `I saw your ${top} from the bridge and thought, “That’s the girl I get to take out tonight.” I would’ve waved, but… both hands are full.`;
  return `That ${top} is unfair. I had a very good opening line and now I can’t remember a word of it.`;
}

export const keepsakes = {
  lantern: ['ren','A Second Light'],
  atlas: ['ren','The Long Way Home'],
  bookmark: ['ren','Between the Pages'],
  frame: ['leo','Frame Thirty-Six'],
  sugar: ['leo','Sugar on Your Sleeve'],
  dance: ['leo','One More Song']
};

// The only saved inputs are the outfit and actions. Rebuild the dialogue from
// those so a later line, pose or ending can depend on several earlier decisions.
function script(who,look,path) {
  const beats = [];
  const {name,place} = cast[who];
  const chose = id => path.includes(id);
  const scene = (where,background) => (text, pose=0, options=null, speaker=name, end=null) => {
    beats.push({text, pose, options, speaker, end, place:where, background});
  };
  const meet = scene(place,who==='ren' ? 'walk' : 'market');
  const river = scene('Wish Landing','river');
  const end = (id,text) => river(text,1,null,'You',id);
  const detail = look.bows ? find('bows',look.bows).label.toLowerCase() :
    look.dresses ? dressNames[look.dresses] :
    ({check:'plaid skirt',shorts:'shorts',toffee:'frilled skirt',chain:'silver chain',tulle:'starry skirt',denim:'denim shorts'})[look.bottoms]
      ?? find('bottoms',look.bottoms).label.toLowerCase();
  meet(greeting(who,look));
  if (who === 'ren') {
    meet('Rina, the bookbinder next door, peeks over a huge paper lantern. The woman I’ve been buying notebooks to see is finally here on a date with me.',0,null,'You');
    meet('This corner’s coming loose. If I let go, it falls apart. If I don’t, we’re spending our whole first date on this bridge.',0,{
      rescue:'“I’ve got you.” Take the loose corner.',
      watch:'“I like the view from here.” Smile at her.'
    });
    if (chose('rescue')) {
      meet('Our fingers meet under the paper. We both reach for the same piece of tape. Then we both let go of it.',1,null,'You');
      meet('…That was my last piece. Would you mind staying close until we reach the water?',1);
    } else {
      meet('The sunset? Oh. You’re looking at me.',1);
      meet('She ducks behind the lantern. When she peeks out again, there’s a strip of tape stuck to her cheek.',1,null,'You');
    }
    meet(`I drew us on this side. Wait, give me a pen. I have to put in your ${detail}.`,0);
    meet('Two women sit on the paper bridge. One has my smile. The other has Rina’s crescent hairpin. Their little ink hands are already touching.',0,null,'You');
    meet('I saved the other side for you. What should we put there?',0,{
      wish:'Write “I want a second date.”',
      map:'Draw a map to your favorite place.'
    });
    if (chose('wish')) {
      meet('Oh. Could you write that on something we aren’t about to send down a river?',1);
      meet('She offers me her palm. I write it again, very slowly. She doesn’t pull away when I finish.',1,null,'You');
    } else {
      meet('Under the railway arch, past the bakery… the little pier? I go there on Sundays to draw.',0);
      meet('Rina takes my pen. In the corner of my map she draws a bench with room for two.',1,null,'You');
    }
    river('At the last bell, the little bridge on our lantern lights up. We lower it to the water together.',0,null,'You');
    river(chose('rescue') ? 'You can let go of the paper now. My hand, though… that’s up to you.' : 'I think I finally see what you meant about the view.',1,{
      stay:'Lace your fingers through hers.',
      slow:'“Can we take this slowly?”'
    });
    if (chose('slow')) {
      river('Of course. Would it be all right if I walked you home? I’m in no hurry.',0);
      end('bookmark','At my door, Rina hands me a bookmark cut from the same paper. On it, the two of us are still halfway across the bridge.');
    } else if (chose('wish')) {
      river('Tomorrow, then? I can pick you up at six. And this time I’ll bring enough tape.',1);
      end('lantern','On the train home, a photo arrives. Rina’s palm, my handwriting, and a little ink heart she’s drawn beside it.');
    } else {
      river('That pier is in the opposite direction from home. Want to show me your shortcut?',1);
      end('atlas','The last boat is gone by the time we reach the pier. We sit on our bench until the bakery lights come on.');
    }
  } else {
    meet('Lia has candy apple glaze on her camera strap. I’ve had a crush on this woman for six months, and somehow this is making it worse.',0,null,'You');
    meet('I told my sister I’d leave the camera at home. She said, “You finally ask the prettiest girl in town out and you don’t want a picture?”',1);
    meet('One shot left on this roll. You call it.',1,{
      together:'“Set the timer. I want us both in it.”',
      portrait:'“Hand it over. My turn to take your picture.”'
    });
    if (chose('together')) {
      meet('The timer starts. Lia trips over a crate on her way back and lands in my arms. We’re still laughing when the shutter clicks.',0,null,'You');
      meet('You know what? I hope that one’s blurry.',1);
    } else {
      meet('I line up her portrait. Lia gives me the stiffest smile I’ve ever seen.',0,null,'You');
      meet('Okay, fine. I’m nervous. It’s the person behind the camera.',1);
      meet('I lower the camera to smile at her. The second she smiles back, I take the shot.',0,null,'You');
    }
    meet(`See our reflection in that shop window? Your ${detail} and my very red ears. I’m glad you can’t zoom in.`,1);
    meet('She pulls a pen from her jacket pocket and hands me the little paper sleeve for the negatives.',1,null,'You');
    meet('I label every roll. What do we call this one?',0,{
      confess:'“Our first date.” Underline “first.”',
      joke:'“The sticky camera incident.”'
    });
    if (chose('confess')) meet('Can I keep the pen? I’ve got a few ideas for the second.',1);
    else meet('For the record, you’re the one who said I could eat it in three bites.',0);
    river('Music spills out of a little bar by the water. Lia tucks the roll into my pocket and offers me her hand.',0,null,'You');
    river(chose('together') ? 'One dance? I promise I’m a lot better at this than I am at running.' : 'That smile you caught back there? I’d like to see yours again.',1,{
      print:'“Only if you bring me a print tomorrow.”',
      keep:'“Put the camera away. I want you all to myself.”'
    });
    if (chose('keep')) {
      river('Deal. And if anyone asks, you’re the one who taught me how to dance.',1);
      end('dance','The bar closes halfway through our song. Lia hums the rest against my hair. When I lean in, she kisses my cheek and forgets the tune.');
    } else if (chose('confess')) {
      river('Breakfast at nine? I know a place around the corner from the darkroom.',1);
      end('frame',chose('together') ? 'In the morning I get two prints. One of us laughing, one of the back of the sleeve. Under “first” she’s written “of many, I hope.”' : 'The print arrives with breakfast. On the back of her portrait: “Next time I want you in the frame with me.”');
    } else {
      river('I’ll deliver it in person. Do you think your favorite photographer might get another shot?',1);
      end('sugar','Over breakfast, I find a tiny red mark on my cuff. Across the table, Lia is already holding out a wet napkin.');
    }
  }
  return beats;
}

const chapters=[keepsakes,seaEndings,nightEndings,cafeEndings];
export const chapterOf=run=>run?.from ? chapters.findIndex(group=>Object.hasOwn(group,run.from))+2 : 1;
export function continueDate(origin,look) {
  if (!origin || chapterOf(origin)>=5) return null;
  const from=line(origin).end;
  return from ? { ...beginDate(origin.who,look), from, previous:origin } : null;
}

export function line(run) {
  if(chapterOf(run)===5){
    const look=decode(run.outfit);
    return pierLines(run,look,cast[run.who].name,garment(look))[run.path.length];
  }
  if (chapterOf(run)===4) {
    const look=decode(run.outfit);
    return cafeLines(run,look,cast[run.who].name,garment(look))[run.path.length];
  }
  if (chapterOf(run)===3) return nightLines(run,decode(run.outfit),cast[run.who].name)[run.path.length];
  if (run.from) {
    const look=decode(run.outfit);
    const top=garment(look);
    return coastLines(run,look,top,cast[run.who].name)[run.path.length];
  }
  return script(run.who,decode(run.outfit),run.path)[run.path.length];
}
export function advance(run,action) {
  const beat = line(run);
  if (beat.end || typeof action !== 'string') return run;
  if(beat.booth){
    if(!parseShot(action))return run;
  } else if (beat.mix) {
    if (!unpackRecipe(action)) return run;
  } else if (beat.trace) {
    if (!chart(action)) return run;
  } else if (beat.craft) {
    if (!unpackPin(action)) return run;
  } else if (beat.options ? !Object.hasOwn(beat.options,action) : action!=='next') return run;
  return {...run, path:[...run.path,action]};
}

function replayDate(saved,maxChapter=5) {
  if (!Array.isArray(saved?.path) || saved.path.length>32 || typeof saved.who !== 'string') return null;
  const look = decode(saved.outfit);
  if (!look) return null;
  let run = beginDate(saved.who,look);
  if (!run) return null;
  if (saved.from!==undefined) {
    if (typeof saved.from!=='string' || chapterOf(saved)>maxChapter ||
        !chapters.some(group=>Object.hasOwn(group,saved.from))) return null;
    const previous=replayDate(saved.previous,chapterOf(saved)-1);
    run=continueDate(previous,look);
    if (!run || run.from!==saved.from || run.who!==saved.who) return null;
  }
  for (const action of saved.path) {
    const next = advance(run,action);
    if (next===run) return null;
    run = next;
  }
  return run;
}

export function readJournal(raw) {
  let data;
  try { data=JSON.parse(raw); } catch { data=null; }
  const run = replayDate(data?.run);
  const endings = {};
  for (const key of Object.keys({...keepsakes,...seaEndings,...nightEndings,...cafeEndings,...pierEndings})) {
    const entry = replayDate(data?.endings?.[key]);
    if (entry && line(entry).end === key) endings[key] = entry;
  }
  const valid = ['cover','dress','invite','memories'];
  if (run) valid.push('date');
  const origin = replayDate(data?.ticket,4);
  const ticket = origin && line(origin).end ? origin : null;
  if (ticket) valid.push('departure');
  const screen = valid.includes(data?.screen) ? data.screen : 'cover';
  const beat=screen==='date' && line(run);
  const draft=beat.booth ? boothDraft(data.draft) : beat.trace ? restoreDraft(data.draft) : beat.mix ? counterDraft(data.draft) : null;
  return { screen, run, endings, ticket, draft };
}

export function transcript(run) {
  return [...run.path,null].map((action,n)=>{
    const {text,speaker,place,options}=line({...run,path:run.path.slice(0,n)});
    const flowers=unpackPin(action);
    const sky=chart(action);
    const dish=unpackRecipe(action);
    const frame=parseShot(action);
    const reply=frame ? frame.caption||'Our fourth picture' : dish ? `${dish.name} · ${flavors(dish.parts).join(' · ')}` : sky ? sky.name : flowers ? flowers.map(id=>find('bows',id).label).join(' · ') : options?.[action];
    return {speaker,place,text,reply};
  });
}
export const lineKey = ({speaker,place,text}) => [speaker,place,text].join('|');
export function skipRead(run,seen) {
  while (true) {
    const beat=line(run);
    if (beat.end || beat.booth || beat.proof || beat.mix || beat.served || beat.trace || beat.projection || beat.craft || beat.options || !seen.has(lineKey(beat))) return run;
    run=advance(run,'next');
  }
}

// Album pages are replayable inputs, not bitmaps or alternate story flags.
export const printLimit=24;
export const printScenes=run=>chapterOf(run)===5
  ? sets : chapterOf(run)===4
  ? {parlor:'Café',drizzle:'Tram',afterglow:'After rain',roof:'Roof',shore:'Sunset',river:'River'}
  : chapterOf(run)===3
  ? {roof:'Rooftop',hill:'Hill',dome:'Dome',river:'Lanterns',walk:'Bridge',shore:'Sunset'}
  : {river:'Lanterns',market:'Market',walk:'Bridge',platform:'Station',train:'Train',shore:'Sunset'};

function restorePrint(entry) {
  if(typeof entry?.message!=='string' || entry.message.length>34 || typeof entry.flip!=='boolean' ||
    typeof entry.place!=='string' || !decode(entry.outfit)) return null;
  const run=replayDate(entry.run);
  if(!run || !line(run).end || !Object.hasOwn(printScenes(run),entry.place)) return null;
  return {run,place:entry.place,message:entry.message,flip:entry.flip,outfit:entry.outfit};
}
export function hasPrint(album,print) {
  const id=JSON.stringify(print);
  return album.some(p=>JSON.stringify(p)===id);
}
export function keepPrint(album,entry) {
  if(album.length>=printLimit) return album;
  const print=restorePrint(entry);
  return !print || hasPrint(album,print) ? album : [print,...album];
}
export function readAlbum(raw) {
  let entries;
  try { entries=JSON.parse(raw); } catch { return []; }
  if(!Array.isArray(entries)) return [];
  return entries.slice(0,printLimit).reverse().reduce(keepPrint,[]);
}