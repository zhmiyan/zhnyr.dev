import { catalog, decode, find } from './studio.js';

export const flowers = catalog.bows.items.slice(6,12);

export const seaEndings = {
  margin:['ren','In the Margins'], window:['ren','The Window Seat'],
  kite:['ren','A Line of Our Own'], twice:['ren','A Pair of Bookmarks'],
  pocket:['leo','Pocket Edition'], horizon:['leo','Out of Focus'],
  hands:['leo','A Camera for Two'], double:['leo','Double Exposure']
};
export const favorite = {ren:'blue',leo:'poppy'};
export function unpackPin(action) {
  if (typeof action!=='string' || !action.startsWith('pin:') || action.length>48) return null;
  const ids=action.slice(4).split(',');
  return ids.length===3 && ids.every(id=>flowers.some(f=>f.id===id)) ? ids : null;
}
export const pinOf = run => unpackPin(run.path.find(a=>a.startsWith('pin:')));
export function pinKind(run) {
  const pin=pinOf(run);
  if (!pin) return null;
  if (decode(run.outfit).bows===pin[0]) return 'pair';
  return pin[0]===favorite[run.who] ? 'favorite' : 'free';
}

const greetings = {
  lantern:'Remember the heart on my palm? It lasted three days. I washed my hands like a surgeon trying to save it.',
  atlas:'I put our pier on the map. Then I ran out of paper, so I thought we could take the train and see what goes on the next page.',
  bookmark:'You brought the bookmark! I was going to ask where you got to in the book, but I’d rather hear about your week.',
  frame:'I saved you a place in the next roll of film. Actually, it’s the whole roll. No pressure.',
  sugar:'I’ve got the tickets, two clean napkins, and strict instructions from the candy apple lady to stay away from her stall.',
  dance:'I found the name of that song! I’ve been practicing the part where the bar closed. Want to hear the end?'
};

// The festival ending decides what she brings along. The reply shows up
// immediately, then again as a private note on the back of your photo.
const encounters={
  lantern:{
    prompt:'She holds out a pen. “My palm’s free again. Do you want to put anything there?”',
    write:['Write the hour of the last train.','You know, we could always miss it.','I set my watch five minutes slow. Just in case.'],
    show:['Draw half a heart and offer your palm.','Give me your hand. I know where the other half goes.','We got ink all over the tickets. I kept those too.']
  },
  atlas:{
    prompt:'Rina’s map has a dotted line past our bench, right to the edge of the page. “I left the last stop up to you.”',
    write:['Mark a tiny bakery on the map.','I can smell warm bread just looking at that. Can we go before they close?','That bakery opens at five. I’ll bring the coffee if you bring the map.'],
    show:['Fold it until our houses touch.','You’ve made us neighbors. I hope you like the sound of a sewing machine.','I unfolded it to get home, then folded it right back. I liked us closer.']
  },
  bookmark:{
    prompt:'My bookmark slips out. Rina catches it. “Was I too shy to put my number on this? I was, wasn’t I?”',
    write:['Hand her a pencil. “There’s still room.”','I’ve never had someone watch me write my own number. Did I just put eleven sevens?','I checked the number three times after you left. It really does have that many sevens.'],
    show:['Show her the page you marked for her.','You saved me the part where the two women meet again. I love that part.','I read the chapter you marked. I’m glad we didn’t have to wait ten years like they did.']
  },
  frame:{
    prompt:'A strip of negatives slips out of Lia’s bag. “Look through it at the sky. See that empty frame on the end?”',
    write:['Name it “The things we almost said.”','I almost said I missed you. At breakfast. While you were still there.','I missed you on the walk home this time. A small improvement.'],
    show:['Hold the empty frame around her smile.','That one will never develop, you know. You’ll have to remember it.','I tried to do that smile in the mirror. Apparently I need you on the other side.']
  },
  sugar:{
    prompt:'Lia sets a paper bag on my knee. Inside are two perfectly sliced candy apples. “I learned from last time.”',
    write:['Give her a review on the bag. “Five stars.”','I’d like to thank the academy, my date, and the woman who lent me a knife.','My fridge now has a five-star review next to a very blurry poppy.'],
    show:['Offer her the slice with the most caramel.','You remembered the bit I like. I’m trying to be normal about that.','I bought an apple on my way home. It tasted ordinary without you.']
  },
  dance:{
    prompt:'The rails pick up a familiar rhythm. “Here’s the part of our song I forgot.” Lia taps a beat on the seat between us.',
    write:['Write a ridiculous last verse together.','You cannot rhyme “lighthouse” with “my house.” Actually… sing it again.','You’ve ruined that song for me. I can only sing our version now.'],
    show:['Let your fingertips dance beside hers.','A dance floor for four fingers. I think this is the smallest venue I’ve ever played.','My hand kept tapping your part on the train home.']
  }
};

export function letter(run) {
  const words=encounters[run.from][run.path.includes('write')?'write':'show'][2];
  const [middle,a,b]=pinOf(run);
  const bloom=find('bows',middle).label.toLowerCase();
  const extra=a===b ? 'The little pair on either side makes me think of us.' :
    pinKind(run)==='pair' ? 'I’m wearing mine again tomorrow. You?' :
    pinKind(run)==='favorite' ? 'You remembered my favorite.' : 'You have good taste in flowers.';
  const home=run.who==='ren' ? `I pinned the ${bloom} to my book bag.` : `Guess what’s on my camera strap now? Your ${bloom}.`;
  return [words,`${home} ${extra}`];
}

export function coastLines(run,look,top,name) {
  const rina=run.who==='ren';
  const previous=decode(run.previous.outfit);
  const beats=[];
  let place='Platform Two', background='platform';
  const say=(text,pose=0,options=null,speaker=name)=>beats.push({text,pose,options,speaker,place,background});
  say(greetings[run.from]);
  const key=look.dresses?'dresses':'tops';
  const same=Boolean(look.dresses)===Boolean(previous.dresses) && look[key]===previous[key];
  if (same && look.dye[key]===previous.dye[key]) {
    say(rina ? `That’s the ${top} you wore on the bridge. I can draw it from memory now.` : `Same ${top} as our first date. I think that officially makes it my lucky outfit.`,1);
  } else if (same) {
    const piece=look.dresses?'dress':find('tops',look.tops).label.toLowerCase();
    say(`Wait. That’s the same ${piece} as last time, but you dyed it! I love the ${top} on you.`,1);
  } else {
    say(rina ? `You look lovely in that ${top}. There. I said it before the train came.` : `The ${top} is new to me. Good thing I brought color film today.`,1);
  }
  const chose=id=>run.path.includes(id);
  const me=text=>say(text,0,null,'You');
  me(rina ? 'On the platform Rina opens a little blue book. The first page is a drawing of the two of us. She closes it very fast.' : 'Lia buys two tickets to the very last stop. On the back of hers she writes “Assignment: one perfect day off.”');
  say(rina ? 'Window seat? You can see the sea after the tunnel. Or we could sit across from each other. I could use a model.' : 'Want the window? Or sit across from me and help me figure out what a photographer does on her day off?',0,{
    window:'“Share the view with me.” Sit beside her.',
    face:rina ? '“Only if I get to draw you, too.”' : '“Trade me your camera for ten minutes.”'
  });
  place='Coast Line'; background='train';
  if(rina) {
    if(chose('window')) {
      me('In the tunnel our reflections appear in the window. In hers, I catch Rina trying to work up the courage to rest her head on my shoulder.');
      say('I was hoping for a longer tunnel.',1);
      me('I tilt my head toward hers. We miss the first glimpse of the sea entirely.');
    } else {
      me('The train jolts. The line I meant for Rina’s eyebrow travels halfway across the page.');
      say('Wait. Don’t erase it.',1);
      me('She turns the line into a kite string. The tiny version of me holding it is laughing.');
    }
    say('I’m binding a book for the station library. I want to put some of these drawings in it. I don’t know if I’m brave enough to show anyone.');
  } else {
    if(chose('window')) {
      me('A girl across the aisle points at the two of us, then at her instant camera. Lia looks to me. I nod.');
      say('I’ve spent years trying to get that lighthouse in the frame. I didn’t even notice it was there until she handed us the print.',1);
      me('In the picture, Lia is looking straight at me.');
    } else {
      me('I give Lia my camera instead. Two hands, thumbs and forefingers touching. She peers through the little square.');
      say('Battery life? Unlimited. Storage? Terrible. The girl in the viewfinder? Good enough to make me quit my job.',1);
      me('I pretend to be a shutter. She laughs so hard the conductor checks on us.');
    }
    say('My editor wants one photo by Monday. Something personal. All I’ve got so far is a whole lot of beautiful strangers.');
  }
  const memory=encounters[run.from];
  beats.push({speaker:'You',text:memory.prompt,pose:0,place,background,moment:true,
    options:{write:memory.write[0],show:memory.show[0]}});
  say(memory[chose('write')?'write':'show'][1],1);
  me('At the next stop a florist comes aboard with a tray of silk flowers and a box of brass pins. Three blossoms for a corsage.');
  say(rina ? 'My gran used to press forget-me-nots between the pages of her books. That little blue one looks just like them.' : 'Poppies! My first ever photo was a red poppy. A very blurry red poppy. Mum still has it on the fridge.',1);
  beats.push({speaker:'You',text:'Pick a center flower and two side blooms. I wonder what she’ll say if our flowers match?',craft:true,pose:0,place,background});
  const pin=pinOf(run);
  if (!pin) return beats;
  const bloom=find('bows',pin[0]).label.toLowerCase();
  const kind=pinKind(run);
  if (kind==='pair') say(rina ? `A ${bloom}, like the one in your hair. Now everyone on this train will know we came together.` : `A ${bloom} for me too? Okay, we have to get a photo of us wearing these. It’s a rule. I just made it up.`,1);
  else if (kind==='favorite') say(rina ? 'A forget-me-not. I wish Gran could meet the woman who made this for me.' : 'My red poppy! Except if I take a picture of this one, I’d like your hand to be in it, too.',1);
  else say(`A ${bloom}. Will you pin it on me? My hands are shaking a little.`,1);
  place='Lighthouse Bay'; background='shore';
  const window=chose('window');
  const close=(end,text)=>beats.push({end,text,place,background,pose:1,speaker:'You'});
  if(rina) {
    me('By sunset we’ve walked all the way to the lighthouse. Rina puts her sketchbook between us, open to the last page.');
    say(window ? 'I drew our reflection in the train window. I almost got your smile right.' : 'Look. That kite you gave me an idea for? I drew it all the way to the lighthouse.');
  } else {
    me('We take our shoes off at the water’s edge. Lia puts her camera in the sand, carefully, on top of her jacket.');
    say(window ? 'I keep thinking about the girl on the train. Somehow she got a picture of exactly how I feel about you.' : 'That camera you made with your hands? It’s the first time in a while I’ve wanted to take a picture just for me.');
  }
  const options={
    quiet:rina ? '“Can we keep this page just for us?”' : '“Let’s keep today off the record.”',
    together:rina ? '“Let’s put our names on it together.”' : '“Let’s make the photo together.”'
  };
  if (kind==='pair') options.match='“What if we wore these as girlfriends?”';
  say(rina ? 'What should I do with this one?' : 'I want to remember this. How about you?',0,options);
  if(chose('match')) {
    if(rina) {
      say('Can I say it back? My girlfriend made me a flower on the train today. Oh, I like how that sounds.',1);
      close('twice',`Inside the back cover we press two ${bloom} petals cut from paper. Rina dates the page and slips her hand into mine.`);
    } else {
      say('You want me to be your girlfriend? Yes. Hold on, I’m going to need a minute. I was so sure I’d be the one asking.',1);
      close('double',`Two portraits, one strip of film. My ${bloom} in her hair, her sunglasses on my nose. Underneath she writes “my girlfriend” twice.`);
    }
  } else if(chose('quiet')) {
    if (rina) {
      say('Yes. I was hoping you’d want to keep a little corner of the world for the two of us.',1);
      close('margin','On the train home we write to each other in the margins. Even sitting shoulder to shoulder, I feel a flutter every time she slides the book back.');
    } else {
      say('Then it’s ours. No assignment. I can send my editor a picture of those seagulls stealing my sandwich.',1);
      close('pocket','Lia folds our two tickets into a tiny paper boat. We shelter it in our hands until we reach the station. It lives on my windowsill now.');
    }
  } else if(rina) {
    say('You know the library has an opening night, right? Would you come with me? I’d like to introduce you as my date.',1);
    close(window?'window':'kite',window ? 'On opening night I find our drawing in the window. This time I lean my head on her shoulder first.' : 'A kite string loops through all the pages and ties our names together on the last one. Rina gives my hand a squeeze as the doors open.');
  } else {
    say('We get two vetoes each. Or a hundred. You’ll see it before anyone else does.',1);
    close(window?'horizon':'hands',window ? 'In the photo we choose, the lighthouse is a soft blur behind us. For once, Lia is looking right at the camera. I’m the one looking at her.' : 'In Sunday’s paper, the sun sets inside a square made of our fingers. I recognize her ring. She points out the ink stain on my thumb.');
  }
  return beats;
}
