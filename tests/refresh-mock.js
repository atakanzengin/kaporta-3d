(() => {
 const store={};const listeners=[];
 for(let i=1;i<=3;i++)store['favorite:sahibinden:135375833'+i]={id:'sahibinden:135375833'+i,site:'sahibinden',url:'https://www.sahibinden.com/ilan/vasita-otomobil-skoda-test-135375833'+i+'/detay',title:'Örnek araç '+i,price:'800.000 TL',year:i===1?'2016':'',km:i===1?'150.000':'',location:i===1?'İstanbul, Ataşehir':'',city:i===1?'İstanbul':'',coords:i===1?{lat:40.98,lng:29.1,kind:'manual'}:null,createdAt:i};
 window.refreshTest={calls:[],store,fail:true};
 window.chrome={runtime:{getURL:p=>new URL('../extension/'+p,location.href).href,sendMessage:async m=>{
  if(m.type==='refreshFavorite'){
   const id=KaportaFavorites.identity(m.url).id;refreshTest.calls.push(id);await new Promise(r=>setTimeout(r,600));
   if(id.endsWith('3')&&refreshTest.fail){store['favorite:'+id].refreshStatus='failed';return {ok:false,error:'Site doğrulama istiyor.'};}
   const record=store['favorite:'+id];Object.assign(record,{year:'2016',km:'150.000',location:'İstanbul, Ataşehir',city:'İstanbul',refreshStatus:'updated',detailsUpdatedAt:Date.now()});
   return {ok:true,value:{record,complete:true}};
  }
  if(m.type==='searchLocation')return {ok:true,value:[]};
  return {ok:true};
 }},storage:{local:{get:async()=>structuredClone(store)},onChanged:{addListener:fn=>listeners.push(fn)}}};
})();