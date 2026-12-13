(function(){
  'use strict';
  const norm=s=>String(s||'').replace(/\u00a0/g,' ').trim().toLocaleLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ');
  const match=(row,value)=>value&&(norm(row.name_ar)===norm(value)||norm(row.name_en)===norm(value));
  function options(root,id,list){let el=root.getElementById(id);if(!el){el=root.createElement('datalist');el.id=id;root.body.appendChild(el)}el.replaceChildren(...list.map(item=>{const o=root.createElement('option');o.value=item.name_ar||item.name_en;o.label=item.name_en&&item.name_en!==item.name_ar?item.name_en:'';return o}));}
  async function init(root,custom=[]){
    const gov=root.getElementById('checkoutGovernorate'),center=root.getElementById('checkoutCity'),city=root.getElementById('checkoutArea');if(!gov||!center||!city)return;
    let groups;try{const r=await fetch('/data/egypt-locations.json',{cache:'force-cache'});if(!r.ok)throw Error('unavailable');groups=await r.json()}catch(_){return;}
    const g=groups.governorates.slice(),c=groups.center_govs.slice(),v=groups.city_centers.slice();
    for(const [index,entry] of (Array.isArray(custom)?custom:[]).entries()){
      const govname=String(entry.governorate||'').trim(),centername=String(entry.center||'').trim(),cityname=String(entry.locality||'').trim();if(!govname||!centername||!cityname)continue;
      let gr=g.find(item=>match(item,govname));if(!gr){gr={id:'manual-g-'+index,name_ar:govname,name_en:govname};g.push(gr)}
      let cr=c.find(item=>item.governorate_id===gr.id&&match(item,centername));if(!cr){cr={id:'manual-c-'+index,name_ar:centername,name_en:centername,governorate_id:gr.id};c.push(cr)}
      v.push({id:'manual-v-'+index,name_ar:cityname,name_en:cityname,center_gov_id:cr.id,governorate_id:gr.id});
    }
    gov.setAttribute('list','rafEgyptGovernorates');center.setAttribute('list','rafEgyptCenters');city.setAttribute('list','rafEgyptCities');
    options(root,'rafEgyptGovernorates',g);
    function drawCities(){const gr=g.find(item=>match(item,gov.value));const cr=c.find(item=>gr&&item.governorate_id===gr.id&&match(item,center.value));
      options(root,'rafEgyptCities',v.filter(item=>gr&&item.governorate_id===gr.id&&(!cr||item.center_gov_id===cr.id)));
    }
    function drawCenters(){const gr=g.find(item=>match(item,gov.value));options(root,'rafEgyptCenters',c.filter(item=>gr&&item.governorate_id===gr.id));drawCities();}
    gov.addEventListener('input',()=>{const previouslySelected=center.dataset.gov||'';if(previouslySelected&&norm(previouslySelected)!==norm(gov.value)){center.value='';city.value=''}center.dataset.gov=gov.value;drawCenters()});
    center.addEventListener('input',()=>{city.value='';drawCities()});
    drawCenters();
    root.getElementById('rafEgyptAddressStatus')?.replaceChildren(root.createTextNode('تم تحميل 27 محافظة و351 مركزًا و5716 مدينة/قرية. اكتب للبحث، أو أضف موقعًا آخر يدويًا.'));
  }
  window.RAF_EGYPT_ADDRESSES={init};
})();
