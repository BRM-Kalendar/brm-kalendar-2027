// Ride medal images link to their source. Title medals come from Randonneurs Croatie.
const medalGallery = (() => {
  const brochure = 'https://www.audax-club-parisien.com/download/pbp/2023/PBP-BROCHURE-R%C3%89SULTATS-2023-FR.pdf';
  const brmPhotos = 'https://audax.lv/product/finisher-medal-brevet-200km-2024-2027/';
  const longRideImages = 'https://audax.ie/learn/audax/medals';
  const distances = [200,300,400,600,1000];
  const longRides = [
    {name:'Paris–Brest–Paris (PBP)',file:'pbp',
      hr:'Medalju za završetak Paris–Brest–Parisa vozač prima na cilju.',
      en:'Riders receive a medal at the finish of Paris–Brest–Paris.',
      source:longRideImages,credit:'Audax.ie'},
    {name:'Les Randonneurs Mondiaux (LRM) · 1.200+ km',enName:'Les Randonneurs Mondiaux (LRM) · 1,200+ km',file:'lrm',
      hr:'Za homologirani završetak breveta LRM od 1.200 km ili više. Medalju naručuje organizator.',
      en:'For a homologated finish on an LRM brevet of 1,200 km or more. The organiser orders the medal.',
      source:longRideImages,credit:'Audax.ie',
      rules:'https://www.randonneursmondiaux.org/files/LRM_Event_Regulations_2025.pdf#page=2'}
  ];
  const certificate = {file:'rc12-priznanje', name:'Primjer priznanja RC12', enName:'RC12 certificate sample'};
  const titles = {
    sr: {name:'Super Randonneur',file:'sr-2024',year:'2024',
      hr:'U istoj kalendarskoj godini završi po jedan homologirani BRM od 200, 300, 400 i 600 km.',
      en:'Finish one homologated BRM at each distance of 200, 300, 400 and 600 km in the same calendar year.',
      variants:[2007,2011,2015,2019].map(y=>({file:'sr-'+y,year:String(y)}))},
    rc12: {name:'RC12',file:'rc12',
      hr:'Priznanje Randonneurs Croatie za najmanje jednu priznatu vožnju u svakom od 12 uzastopnih mjeseci. Seriju možeš započeti u bilo kojem mjesecu.',
      en:'A Randonneurs Croatie award for at least one qualifying ride in each of 12 consecutive months. The series can start in any month.'},
    r5000: {name:'Randonneur 5000',file:'r5000',
      hr:'U četiri godine prikupi 5.000 km. Obvezne su vožnje BRM 200, 300, 400, 600 i 1.000 km, Paris–Brest–Paris i ekipni Flèche.',
      en:'Ride 5,000 km in four years, including the 200, 300, 400, 600 and 1,000 km BRMs, Paris–Brest–Paris and a team Flèche.',
      variants:[{file:'r5000-drugi'}]},
    r10000: {name:'Randonneur 10000',file:'r10000',
      hr:'U šest godina prikupi 10.000 km. Potrebne su dvije serije BRM od 200 do 1.000 km, Paris–Brest–Paris, još jedan LRM od najmanje 1.200 km, ekipni Flèche i dodatni BRM 600 km s najmanje 8.000 m uspona.',
      en:'Ride 10,000 km in six years, including two complete BRM series from 200 to 1,000 km, Paris–Brest–Paris, another LRM of at least 1,200 km, a team Flèche and a separate 600 km BRM with at least 8,000 m of climbing.'}
  };

  function brm(km) {
    return {name:'BRM '+fmt(km)+' km',file:'brm-'+km,year:'2024–2027',
      hr:'Za homologirani završetak breveta na '+fmt(km)+' km.',
      en:'For a homologated finish on a '+fmt(km)+' km brevet.',source:brmPhotos,credit:'Audax Latvia'};
  }

  function photo(item, variant=item, small=false) {
    const subtitle = variant.year || (variant!==item ? t('Drugi izgled','Alternate design') : '');
    const label = t(item.name,item.enName || item.name)+(subtitle?' · '+subtitle:'');
    return '<button type="button" class="medal-photo'+(small?' medal-thumb':'')+'" data-medal-photo="'+variant.file+
      '" aria-label="'+esc(t('Povećaj fotografiju','Enlarge photograph')+' · '+label)+'" aria-haspopup="dialog">'+
      '<img src="medalje/'+variant.file+'.webp" alt="'+esc(label)+'" loading="lazy"></button>';
  }

  function thumbnail(key) {
    const item = titles[key] || longRides.find(ride=>ride.file===key);
    return photo(item,item,true);
  }

  function titleCard([key,item]) {
    const variants = item.variants ? '<details class="medal-variants"><summary>'+t('Druga izdanja','Other editions')+'</summary><div>'+
      item.variants.map(v=>'<figure>'+photo(item,v,true)+'<figcaption>'+esc(v.year || t('Drugi izgled','Alternate design'))+
        '</figcaption></figure>').join('')+'</div></details>' : '';
    return '<article class="medal-award">'+photo(item)+'<div class="medal-description"><h4>'+item.name+'</h4>'+
      '<p>'+t(item.hr,item.en)+'</p><a href="?priznanja=napredak#'+key+'">'+t('Provjeri moj napredak','Check my progress')+
      '</a>'+(key==='rc12' ? '<a class="medal-certificate" href="medalje/'+certificate.file+'.webp" data-medal-photo="'+certificate.file+
        '" aria-haspopup="dialog">'+t('Pogledaj priznanje','View certificate')+'</a>' : '')+variants+'</div></article>';
  }

  function render() {
    $('other').innerHTML = '<div class="medals"><section aria-labelledby="medal-distances"><h3 id="medal-distances">'+
      t('Medalje po udaljenosti','Medals by distance')+'</h3><p class="medal-caption">'+
      t('ACP · Izdanje 2024.–2027. Medalju možeš zatražiti nakon homologacije breveta na odgovarajućoj udaljenosti.',
        'ACP · 2024–2027 edition. You can request a medal after homologation of a brevet at the corresponding distance.')+'</p>'+
      '<div class="medal-distances">'+distances.map(km=>{const item=brm(km);
        return '<figure>'+photo(item)+'<figcaption>'+item.name+'</figcaption></figure>';}).join('')+'</div>'+
      '<p class="medal-source">'+link(brmPhotos,t('Fotografije · Audax Latvia','Photos · Audax Latvia'))+' '+
      link(brochure+'#page=32',t('Serija u brošuri ACP-a, PDF str. 32','Series in the ACP brochure, PDF p. 32'))+'</p></section>'+
      '<section aria-labelledby="medal-titles"><h3 id="medal-titles">'+t('Medalje za titule i priznanja','Medals for awards and titles')+
      '</h3><div class="medal-awards">'+Object.entries(titles).map(titleCard).join('')+'</div><p class="medal-source">'+
      link(seriesRules,t('Fotografije i pravila · Randonneurs Croatie','Photographs and rules · Randonneurs Croatie'))+'</p></section>'+
      '<section aria-labelledby="medal-long-rides"><h3 id="medal-long-rides">'+t('Medalje za PBP i LRM','PBP and LRM medals')+
      '</h3><div class="medal-awards medal-long-rides">'+longRides.map(item=>
        '<article class="medal-award">'+photo(item)+'<div class="medal-description"><h4>'+t(item.name,item.enName || item.name)+'</h4>'+
        '<p>'+t(item.hr,item.en)+'</p>'+link(item.source,item.credit)+(item.rules?' '+link(item.rules,t('Pravila LRM-a','LRM rules')):'')+
        '</div></article>').join('')+'</div></section></div>';
  }

  function enlarge(file) {
    const distance = distances.map(brm).find(item=>item.file===file);
    const isCertificate = file===certificate.file;
    const item = (isCertificate && certificate) || distance || longRides.find(item=>item.file===file) || Object.values(titles).find(item=>item.file===file || item.variants?.some(v=>v.file===file));
    if (!item) return;
    const variant = item.variants?.find(v=>v.file===file) || item;
    const heading = t(item.name,item.enName || item.name)+(variant.year?' · '+variant.year:'');
    const dlg = document.createElement('dialog');
    dlg.className = 'modal medal-dialog';
    if (isCertificate) dlg.classList.add('medal-certificate-dialog');
    dlg.setAttribute('aria-labelledby','medal-dialog-title');
    dlg.innerHTML = '<div class="medal-dialog-head"><h2 id="medal-dialog-title">'+esc(heading)+'</h2>'+
      '<button type="button" autofocus>'+t('Zatvori','Close')+'</button></div>'+
      '<img class="medal-large'+(distance?' brm':'')+'" src="medalje/'+file+'.webp" alt="'+esc(heading)+'">'+
      (isCertificate ? '' : '<p>'+t(item.hr,item.en)+'</p>'+link(item.source || seriesRules,item.credit || 'Randonneurs Croatie'));
    document.body.append(dlg);
    dlg.querySelector('button').onclick = () => dlg.close();
    dlg.addEventListener('close',()=>dlg.remove(),{once:true});
    dlg.showModal();
  }

  document.addEventListener('click',event=>{
    const button = event.target.closest('[data-medal-photo]');
    if (!button) return;
    if (button.tagName==='A') {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
    }
    enlarge(button.dataset.medalPhoto);
  });
  return {render,thumbnail};
})();
