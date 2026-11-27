(() => {
  const all=Object.fromEntries(KaportaParser.PARTS.map(p=>[p.id,'original']));
  const damage={...all,hood:'replaced',leftFrontDoor:'painted',leftRearFender:'painted',rightFrontFender:'local'};
  const viewers=[];
  for(const [body,label]of Object.entries(Kaporta3D.BODY_LABELS)){
    const card=document.createElement('article'),canvas=document.createElement('canvas'),footer=document.createElement('footer'),title=document.createElement('h2'),hint=document.createElement('small');
    title.textContent=label;hint.textContent='360°';footer.append(title,hint);card.append(canvas,footer);document.getElementById('grid').append(card);
    const viewer=new Kaporta3D.Viewer(canvas,id=>{hint.textContent=KaportaParser.PARTS.find(p=>p.id===id)?.label||'360°';});viewer.update(body,all);viewers.push([body,viewer]);
  }
  let showDamage=false;
  document.getElementById('toggle').addEventListener('click',e=>{showDamage=!showDamage;viewers.forEach(([body,v])=>v.update(body,showDamage?damage:all));e.target.textContent=showDamage?'Orijinal görünümü göster':'Boya/değişen örneğini göster';});
})();
