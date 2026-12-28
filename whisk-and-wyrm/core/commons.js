// One village per shop. Construction only consumes the delivery once, at dawn.
const commons=(()=>{
  const projects=[
    ['Windmill',4,'+5% work speed','The first flour sails turn again.'],
    ['Post office',12,'+2 XP per order','Pip has somewhere dry to sort the mail.'],
    ['Forge',24,'+2 throw damage','Russet can finally hang up the travelling anvil.'],
    ['Fountain',40,'+12 max HP','Even the shyest beasts come here to drink.'],
    ['Observatory',64,'+2 armor','Orla spots incoming raids among the stars.'],
    ['Clock tower',100,'+10% work speed','The bells are loud enough to hear across the strait.']
  ].map(([name,cost,bonus,story],id)=>({id,name,cost,bonus,story}));
  const capacity=projects.reduce((n,p)=>n+p.cost,0);
  const built=(s,i)=>s.construction[i]===projects[i].cost;
  const settled=s=>projects.filter(p=>built(s,p.id)).length;
  const target=s=>s.focus!==-1?s.focus:projects.findIndex(p=>!built(s,p.id));
  function focus(s,id){
    if(!Number.isInteger(id)||id< -1||id>=projects.length||(id!==-1&&built(s,id)))return false;
    s.focus=id;return true;
  }
  const marks=s=>[s.xp,s.toolXp,s.coatXp];
  function init(s){
    return {construction:projects.map(()=>0),goods:0,focus:-1,receipts:[],retries:0,
      marks:s?marks(s):[0,0,0],partial:!!s&&!!(s.baked||s.progress||s.wins)};
  }
  function deliver(s,goods){
    s.goods+=goods;
    const finished=[];
    let left=goods;
    while(left>0){
      const i=target(s);if(i<0)break;
      const sent=Math.min(left,projects[i].cost-s.construction[i]);
      s.construction[i]+=sent;left-=sent;
      if(built(s,i)){finished.push(i);s.focus=-1;}
    }
    const [xp,tool,coat]=marks(s).map((n,i)=>n-s.marks[i]);
    s.receipts.unshift({night:s.wins,boss:s.star.active?12:s.route,goods,xp,tool,coat,retries:s.retries,finished,partial:s.partial});
    s.receipts.length=Math.min(5,s.receipts.length);
    s.retries=0;s.marks=marks(s);s.partial=false;
  }
  function valid(s,count){
    const a=s.construction,completed=s.wins-Number(s.mode==='won');
    return Array.isArray(a)&&a.length===projects.length&&a.every((n,i)=>count(n)&&n<=projects[i].cost)&&
      count(s.goods)&&a.reduce((n,x)=>n+x,0)===Math.min(s.goods,capacity)&&
      (s.focus===-1||(count(s.focus)&&s.focus<a.length&&!built(s,s.focus)))&&count(s.retries)&&
      typeof s.partial==='boolean'&&Array.isArray(s.marks)&&s.marks.length===3&&
      s.marks.every((v,i)=>count(v)&&v<=marks(s)[i])&&Array.isArray(s.receipts)&&s.receipts.length<=5&&
      s.receipts.every((r,i)=>r&&r.night===completed-i&&r.night>0&&count(r.boss)&&(r.boss<s.stamps.length||(r.boss===12&&s.star.clears>0))&&
        [r.goods,r.xp,r.tool,r.coat,r.retries].every(count)&&typeof r.partial==='boolean'&&
        Array.isArray(r.finished)&&r.finished.length<=projects.length&&r.finished.every(j=>count(j)&&j<a.length&&built(s,j)));
  }
  return {init,built,settled,target,focus,deliver,projects,valid};
})();
if(typeof module!=='undefined')module.exports=commons;
