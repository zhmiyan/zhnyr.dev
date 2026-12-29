import {dessertOf} from './cafe.js';
import {skyOf} from './stars.js';
import {charms,shotOf} from './booth.js';

const callbacks={
  binding:'My apprentice has taken to calling that chair “her chair.” She won’t even put a box on it.',
  trial:'Good news from the shop. The glue has been granted early release for good behavior.',
  fare:'We got off at the right stop! I’m almost disappointed.',
  reserved:'I’ve put our reservation in my calendar. In ink. You know what that means to me.',
  contact:'I got the ferry tickets. Two seats on the sunny side. I’m hoping you’ll fall asleep on me.',
  scoop:'Keep an eye on your snacks. I think I saw Scoop on top of the ticket office.',
  transfer:'I’ve got our tram tickets home. And a spare pair, in case you want to get lost again.',
  regulars:'My sister tried to come along. I gave her money for a sundae and sent her in the opposite direction.'
};
export function pierLines(run,look,name,garmentName){
  const dish=dessertOf(run.previous),sky=skyOf(run.previous.previous);
  const rina=run.who==='ren',chose=id=>run.path.includes(id);
  const beats=[];
  let place='Jubilee Pier',background='pier';
  const say=(text,pose=0,options=null,speaker=name,extra={})=>beats.push({text,pose,options,speaker,place,background,...extra});
  const me=(text,pose=0)=>say(text,pose,null,'You');
  me(`On the back of our receipt for “${dish.name}”, ${name} drew a little wheel. Tonight I find her standing under the real thing.`);
  say(callbacks[run.from],1);
  const clip=charms.find(c=>c.id===look.bows);
  say(rina ? `They put your ${garmentName} in the window at the arcade. At least, I think they did. I walked into the door looking at you.` :
    `You, that ${garmentName}, the lights coming on. I can tell you the exact picture I’d take. I left the camera at home.`);
  if(rina){
    me('She slips a strip of photos from her sleeve. Two women in enormous sunglasses make faces at each other in a booth.');
    say('My grandmother and her best friend came here every August. Every year, new sunglasses. Same two seats.');
    say('Gran says you can tell how much two people like each other by the last picture. Want to test her theory?',0,{
      bold:'“How much can we get away with in four pictures?”',gentle:'“Will you show her the last one?”'
    });
    if(chose('bold')){
      me('Rina holds the strip up to the light. Her fingertip pauses on the last little square.');
      say('If I’m very brave, I think we can beat the sunglasses.',1);
    }else{
      say('She’s already asked for a copy. Actually she asked when she gets to meet you.',1);
      me('She says it all in such a rush that for a second I’m convinced her grandmother is on the pier with us.');
    }
  }else{
    me('There’s a square of pale skin on her wrist where the camera strap usually sits. She keeps touching it with her thumb.');
    say('My sister is making an album for my birthday. Apparently there are six hundred pictures of her and about four of me.');
    say('She wants one where I’m happy. How am I supposed to look happy on command?',0,{
      bold:'“Come here. I know a shortcut.” Kiss her cheek.',gentle:'“When are you happiest?”'
    });
    if(chose('bold')){
      me('I brush my lips against her cheek. A little boy at the ring toss wins a giant squid and the whole pier erupts.',1);
      say('That was either an extremely good kiss or an extremely good throw.',1);
    }else{
      say('Lately? When you come out of a shop and look for me. There’s a second when you find me and your whole face changes.',1);
      me('She does a very unfair impression of my face. Unfortunately she’s dead on.');
    }
  }
  place='Penny Arcade';background='arcade';
  me('The photo booth is occupied by six girls trying to fit a giant squid through the curtain. We have time for one game.');
  say('One token each. What’s it going to be?',0,{claw:'Try to win the sleepy cat.',race:'Challenge her to a motorcycle race.'});
  if(chose('claw')){
    me('Her claw drops the cat right at the chute. Mine gives it one tiny shove. Two paws, a tail and a pair of felt whiskers tumble into the tray.');
    say(rina?'Shared custody? You get weekdays. I’ll visit on the days that end in Y.':'She has my eyes. And your talent for falling asleep absolutely anywhere.',1);
  }else{
    me('I take the last turn too fast. She looks over to see if I’m okay and drives straight into the same pixelated cabbage stand.');
    say(rina?'We’ll have to get the tram home. I’m never driving again.':'You have to admit, that was a very romantic way to come in last.',1);
  }
  say(clip?`They have your ${clip.label.toLowerCase()} on the sticker sheet! Put one on our print?`:
    'You can even change my outfit on the screen. Do you remember what I wore on our first date?');
  me('The curtain closes. For the first three flashes we grin, make faces, fix each other’s hair. For the fourth, she looks straight at me.');
  say('The screen asks us to decorate the last picture. She passes me the little pink pen.',0,null,'You',{booth:true});
  const photo=shotOf(run);
  if(!photo)return beats;
  const match=photo.marks.some(([id])=>id===look.bows);
  say(photo.caption||'Our fourth picture',1,null,'Pocket Booth',{proof:true});
  say(['The festival! I’d forgotten how nervous I was that day.','My train outfit! I still have those flowers.',
    'We did look good that night at the planetarium.','My café outfit! Now I want another sundae.',
    'I spent an hour tying this sash. I’m glad you kept it in the picture.'][photo.style],1);
  if(match)me(`She taps the little ${clip.label.toLowerCase()} on our picture, then the one in my hair. “Perfect.”`,1);
  place='Carriage nine';background='fireworks';
  me(`From the top of the wheel the pier looks like “${sky.name}”. I trace our constellation on the glass.`);
  if(rina){
    say('I asked Gran why she kept those strips. She said one day she looked down at the last picture and knew she wanted another fifty summers.');
    say('I’m looking at ours now. I think I know what she meant.',1);
  }else{
    say('In every picture I’ve ever liked, somebody is looking at somebody else. You can follow their eyes right out of the frame.');
    say('This time you can see who I’m looking at.',1);
  }
  const options={pocket:rina?'“Let’s go see your grandmother.”':'“Send it to your sister.”',
    stay:'Put the print away. Take her hand.'};
  if(match)options.pair='“One more strip. This time, kiss me?”';
  say('A burst of gold fills the carriage. The wheel starts moving again.',0,options,'You');
  const end=text=>say(text,1,null,'You',{end:pierOutcome(run)});
  if(chose('pair')){
    say(rina?'Yes. But I’d like to practice before we get back down.':'Absolutely. Fair warning, I’m very particular about retakes.',1);
    end(rina?'We get four pictures of an empty seat and the tips of our noses. Rina writes “Summer One” on the back.':'We miss the first flash entirely. By the fourth, Lia has stopped counting and so have I.');
  }else if(chose('stay')){
    say(rina?'Your fingers are cold. Here, there’s room in my sleeve.':'Could you stay like this until the lights come back on?',1);
    end(rina?'The girl at the gate gives us another turn. All the way up, our hands stay tucked inside one sleeve.':'The fireworks finish. In the glass I can see Lia’s smile and my own, with the whole dark sea behind us.');
  }else if(chose('bold')){
    say(rina?'Tonight? Give me a minute. She’ll want to put her good sunglasses on.':'I sent it. Oh no. She’s typing in capital letters.',1);
    end(rina?'Her grandmother opens the door in two enormous pink hearts. She has a matching pair ready for me.':'The birthday album arrives a week early. Our photo takes up the cover, right under the title “Finally.”');
  }else{
    say(rina?'Would Sunday be all right? She makes a wonderful lunch.':'Will you help me write the caption? There’s room for both our names.',1);
    end(rina?'On Sunday there are three places set at the table. Beside mine is a little stack of pictures, one for every August.':'We spend the ride down writing two names on the back of the print. Lia draws a crooked heart between them.');
  }
  return beats;
}

export const pierEndings={
  shades:['ren','Rose Glasses'],august:['ren','Every August'],sleeve:['ren','One Sleeve'],summer:['ren','Summer One'],
  covergirl:['leo','Cover Girls'],signed:['leo','Both Our Names'],reflection:['leo','After the Lights'],retake:['leo','Retakes']
};
function pierOutcome(run){
  const options=run.who==='ren'?['summer','sleeve','shades','august']:['retake','reflection','covergirl','signed'];
  return options[['pair','stay','bold','gentle'].findIndex(id=>run.path.includes(id))];
}
export function pierNote(run){
  const rina=run.who==='ren';
  const words={summer:'I’m keeping the empty seat. It’s the one that makes me blush.',sleeve:'I found your ticket in my sleeve. I think I’ll sew it in.',
    shades:'Gran says pink suits you. I told her I knew that already.',august:'She’s left a page for us at the end of the album.',
    retake:'Four tries. Still my favorite way to spend a roll of film.',reflection:'I wish you could have seen us in the glass.',
    covergirl:'I’ve never been so happy to be on the wrong side of the camera.',signed:'I practiced that heart. It came out crooked anyway.'};
  return [words[pierOutcome(run)],run.path.includes('claw')?(rina?'The cat misses you. So do I.':'I’ve named the cat Flash.'):
    (rina?'I’ll pay for the cabbages.':'I demand a rematch. No vegetables.')];
}