/* Ranked finishes from the public Croatian homologation tables. */
const hrRank = {
  distance:'', search:'',
  boards:{km:{limit:5,rider:''}, count:{limit:5,rider:''}}
};

function hrResetBoards() {
  for (const board of Object.values(hrRank.boards)) {
    board.limit=5; board.rider='';
  }
}
const hrNameSpellings = new Map([
  // RC results 2016–2020 and the cycling report by Crosport identify the earlier surname.
  ['kristina bećirović','Kristina Koter'],
  ['kristina bećirović koter','Kristina Koter'],
  ['kristina koter bećirović','Kristina Koter'],
  // RC lists Gerstman at registration and Gertsman for finish 340287 in the same event.
  ['petar gertsman','Petar Gerstman'],
  // Identitet potvrdio urednik: Zaprešić, 12. 4. 2025.
  ['tereze vuković','Tereza Vuković'],
  // Sveta Nedelja, homologacija 1012058; RC 2025, str. 22.
  ['marjan klujber','Marijan Klujber'],
  ['aleksander poredos','Aleksander Poredoš'],
  ['sinisa babić','Siniša Babić'],
  ['kresimir brleković','Krešimir Brleković'],
  // Urednički potvrđene inačice imena u arhivskim rezultatima.
  ['agata lenarska praljak','Agata Lenarska-Praljak'],
  ['marina cvitkovićtropp','Marina Cvitković Tropp'],
  ['deanjosip pende','Dean Josip Pende'],
  ['abadžić azur','Azur Abadžić'],
  ['adzijević zlatko','Zlatko Adžijević'],
  ['brlek eugen','Eugen Brlek'],
  ['novak zlatko','Zlatko Novak'],
  ['prelić branislav','Branislav Prelić'],
  ['skozrit mario','Mario Skozrit'],
  ['skozrit nenad','Nenad Skozrit'],
  ['vincetić dejan','Dejan Vincetić'],
  // Pojedinačno provjerene inačice iz izvornih rezultata i godišnjaka RC-a.
  ['jadranko frišćić','Jadranko Friščić'],
  ['kresimir čižmek','Krešimir Čižmek'],
  ['sandro briski','Sandro Briški'],
  ['dragan jurcic','Dragan Jurčić'],
  ['dario abačić','Dario Abičić'],
  ['krunoslav petričko','Kruno Petričko'],
  ['damir žibert','Damir Žibret'],
  ['boris manojlović','Borislav Manojlović'],
  ['zlatko kučinac','Zlatko Kućinac'],
  ['goran pihać','Goran Pihač'],
  ['kristian kaic','Kristian Kaić'],
  ['mladen matesic','Mladen Matešić'],
  ['voros ferenc','Ferenc Vörös'],
  ['silvijo pale-halic','Silvijo Pale-Halić'],
  ['leo petrićević','Leo Petričević'],
  ['mario noršić-hogač','Mario Noršić-Hogać'],
  ['jovan zivkovic','Jovan Živković'],
  ['zivkovic jovan','Jovan Živković'],
  ['živković jovan','Jovan Živković'],
  ['jovan å½ivkoviä†','Jovan Živković'],
  // The regional and individual sources list the same ride, date and time.
  ['ksenija oletic','Ksenija Oletić'],
  ['silvijo pale halić','Silvijo Pale-Halić'],
  // The Slovenian archive links both spellings to the same rider, or lists the Croatian finish.
  ['bojan trajkovic','Bojan Trajković'],
  ['david černetić','David Černetič'],
  // Randonneurs Austria confirms the Latin spelling of the mixed-script name.
  ['markus schӧnhart','Markus Schönhart'],
  ['mario noršič-hogać','Mario Noršić-Hogać'],
  ['alpár levente','Levente Alpár'],
  ['radović nenad','Nenad Radović'],
  ['damir simpović','Damir Šimpović'],
  ['kresimir burazin','Krešimir Burazin'],
  ['ivan sarac','Ivan Šarac'],
  ['vladimir skrapec','Vladimir Škrapec'],
  ['horvatek aleš','Aleš Horvatek'],
  ['kresimir hodak','Krešimir Hodak'],
  ['bernarda jurić','Bernarda Jurič'],
  ['andrea husajina','Andrea Heged']
]);

// Urednički potvrđene skupine iz pregleda imena v4.13.32. Prvi zapis je prikazno ime.
for (const [name,...variants] of [
  ["Adrian-Romulus Alecu","Alecu Adrian Romulus"],
  ["Aldin Joldić","Aldin Joldic"],
  ["Aleksandar Grubor","Grubor Aleksandar"],
  ["Aleksandar Janošević","Aleksandar Janosevic","Janošević Aleksandar"],
  ["Aleksandar Jelačić","Jelačić Aleksandar"],
  ["Aleksandar Knežević","Knezevic Aleksandar","Knežević Aleksandar"],
  ["Aleksandar Kocić","Kocić Aleksandar"],
  ["Aleksandar Milanović","Aleksandar Milanovic"],
  ["Aleksandar Milković","Milkovic Aleksandar","Milković Aleksandar"],
  ["Aleksandar Radulović","Radulović Aleksandar"],
  ["Aleksandar Ćosić","Aleksandar Cosic"],
  ["Aleksandar Ćoćić","Cocic Aleksandar","Ćoćić Aleksandar"],
  ["Aleksandar Škondrić","Škondrić Aleksandar"],
  ["Aleš Šraj","Sraj Ales"],
  ["Amir Zahirović","Amir Zahirovic","Zahirović Amir"],
  ["Andrej Štajer","Andrej Stajer"],
  ["Andrija Ceranić","Ceranic Andrija"],
  ["Antonio Ilić","Ilić Antonio"],
  ["Atila Ferenci","Ferenci Atila"],
  ["Attila Báthori","Báthori Attila","Attila Bathori"],
  ["Attila Deák","Attila Deak"],
  ["Balázs Velekei","Balazs Velekei"],
  ["Bernarda Jurič","Bernarda Juric"],
  ["Bojana Došev","Bojana Dosev","Došev Bojana"],
  ["Bojana Čejić","Bojana Cejic"],
  ["Boris Pupič","Boris Pupic"],
  ["Boris Stefanović","Boris Stefanovic","Stefanović Boris"],
  ["Boris Zečević","Boris Zecevic","Zečević Boris"],
  ["Borislav Bućan","Borislav Bucan","Bućan Borislav","Bucan Borislav"],
  ["Borna Šimić","Borna Simic"],
  ["Boško Đorđević","Bosko Djordjevic","Boško Djordjević","Đorđević Boško"],
  ["Branimir Blajić","Branimir Blajic"],
  ["Branislav Knežević","Knežević Branislav"],
  ["Branislav Lovrenčić","Lovrencic Branislav","Lovrenčić Branislav"],
  ["Branislav Rakić","Branislav Rakic","Rakic Branislav","Rakić Branislav"],
  ["Bratislav Stamenković","Stamenkovic Bratislav","Stamenković Bratislav"],
  ["Cvetko Maksimović","Cvetko Maksimovic","Maksimović Cvetko"],
  ["Dalibor Horvacki","Horvacki Dalibor"],
  ["Dalibor Ivković","Dalibor Ivkovic"],
  ["Dalibor Stanković","Stanković Dalibor"],
  ["Damir Čikarević","Čikarević Damir","Cikarevic Damir"],
  ["Danijel Radvanji","Radvanji Danijel"],
  ["Danilo Đokić","Danilo Djokic"],
  ["Darko Kovač","Darko Kovać","Kovač Darko"],
  ["Darko Pavlić","Darko Pavlic"],
  ["Darko Radić","Radic Darko"],
  ["Darko Stankulić","Darko Stankulic","Stankulić Darko"],
  ["Darko Stojanov","Stojanov Darko"],
  ["Darko Vujinović","Vujinovic Darko","Vujinović Darko"],
  ["Dejan Dimitrijević","Dimitrijević Dejan","Dimitrijevic Dejan"],
  ["Dejan Nikitić","Nikitić Dejan","Nikitic Dejan"],
  ["Dejan Vincetić","Dejan Vincetic"],
  ["Dejana Đorđević","Dejana Djordjevic","Dejana Djordjević"],
  ["Dmitrii Halyava","Halyava Dmitrii"],
  ["Dmitrii Kulinenkov","Kulinenkov Dmitrii"],
  ["Dragan Babić","Babić Dragan"],
  ["Dragan Bogović","Dragan Bogovic"],
  ["Dragan Knežević","Dragan Knezevic"],
  ["Dragan Mladenović","Dragan Mladenovic","Mladenović Dragan","Mladenovic Dragan"],
  ["Dragan Nikolić","Nikolić Dragan","Nikolic Dragan"],
  ["Dragan Ružić","Ružić Dragan"],
  ["Dragan Vukelić","Dragan Vukelic","Vukelić Dragan"],
  ["Dragan Zlatanović","Zlatanović Dragan"],
  ["Dušan Babović","Dusan Babovic"],
  ["Dušan Kojić","Dusan Kojic","Kojić Dušan"],
  ["Dušan Ranđelović","Dusan Randjelovic","Ranđelović Dušan"],
  ["Dušan Stefanović","Dusan Stefanovic"],
  ["Dušan Vezmar","Vezmar Dusan","Vezmar Dušan","Dusan Vezmar"],
  ["Dušan Zorko","Zorko Dušan"],
  ["Duško Stanojević","Stanojevic Dusko","Stanojević Duško"],
  ["Dzmitryi Halyava","Halyava Dzmitryi"],
  ["Dániel Tóth","Daniel Toth"],
  ["Emir Jagodić","Emir Jagodic"],
  ["Emira Miličević","Milicevic Emira","Miličević Emira"],
  ["Endre Kiš","Kiš Endre"],
  ["Filip Blagojević","Blagojević Filip","Blagojevic Filip"],
  ["Goran Bogosavljević","Goran Bogosavljevic"],
  ["Goran Jovanović","Goran Jovanovic"],
  ["Goran Nikolić","Nikolić Goran","Nikolic Goran"],
  ["Goran Piperski","Piperski Goran"],
  ["Goran Rakočević","Rakočević Goran","Goran Rakocevic","Rakocevic Goran"],
  ["Goran Rodić","Rodić Goran"],
  ["Goran Savuljić","Goran Savuljic","Savuljić Goran","Savuljic Goran"],
  ["Goran Zagorac","Zagorac Goran"],
  ["Goran Čupić","Čupić Goran"],
  ["Goran Đorđević","Djordjević Goran"],
  ["Gordan Grdić","Grdic Gordan"],
  ["Gregor Božič","Gregor Božić"],
  ["Gábor Horváth","Gábor Horvath"],
  ["Hiroaki Imai","Imai Hiroaki"],
  ["Igor Jerosimović","Igor Jerosimovic","Jerosimović Igor"],
  ["Igor Mahnjec","Mahnjec Igor"],
  ["Igor Nikolić","Nikolić Igor"],
  ["Igor Plužnikov","Plužnikov Igor"],
  ["Igor Ralić","Ralic Igor","Igor Ralic"],
  ["Igor Šćepanović","Igor Sćepanović","Scepanovic Igor","Šćepanović Igor"],
  ["Ilija Kalinić","Kalinic Ilija"],
  ["Ilijas Sala","Sala Ilijas"],
  ["Ivan Maričić","Ivan Maricic"],
  ["Ivan Popović","Popovic Ivan"],
  ["Ivan Puja","Puja Ivan"],
  ["Ivan Radovanović","Radovanović Ivan"],
  ["Ivan Đurić","Ivan Djuric","Djurić Ivan"],
  ["Ivica Smolić","Smolić Ivica"],
  ["Jani Bálint","Bálint Jani"],
  ["Jelena Popović","Jelena Popovic","Popović Jelena"],
  ["Jova Nedeljković","Nedeljkovic Jova","Nedeljković Jova"],
  ["Jovan Eraković","Jovan Erakovic","Erakovic Jovan"],
  ["Jovan Veličković","Velickovic Jovan"],
  ["Jovan Đurić","Jovan Djurić"],
  ["Jovo Bogdanović","Jovo Bogdanovic"],
  ["Karlo Hubai","Hubai Karlo"],
  ["Kornél Boros","Kornel Boros"],
  ["Kristijan Đurić","Đurić Kristijan"],
  ["Kristijana Pavlić","Kristijana Pavlic"],
  ["Laslo Boroš","Boros Laslo","Boroš Laslo"],
  ["Lazar Miljević","Miljevic Lazar","Miljević Lazar"],
  ["Lazar Pijović","Lazar Pijovic","Pijović Lazar"],
  ["Lazar Slijepčević","Slijepcevic Lazar","Slijepčević Lazar"],
  ["Ljubomir Mihajlović","Ljubomir Mihajlovic","Mihajlovic Ljubomir","Mihajlović Ljubomir"],
  ["Ljubomir Mijomanović","Mijomanovic Ljubomir","Mijomanović Ljubomir"],
  ["Luka Lakić","Luka Lakic","Lakić Luka","Lakic Luka"],
  ["Luka Veselinović","Veselinovic Luka","Veselinović Luka"],
  ["László Krizsán","Krizsán László"],
  ["László Árpád","Árpád László"],
  ["Marija Đaić","Đaić Marija"],
  ["Marjan Marjanović","Marjan Marjanovic","Marjanović Marjan"],
  ["Marko Batinić","Batinic Marko","Batinić Marko"],
  ["Marko Dobrijević","Dobrijevic Marko","Dobrijević Marko"],
  ["Marko Došen","Dosen Marko","Došen Marko"],
  ["Marko Herman","Herman Marko"],
  ["Marko Jakovljević","Jakovljevic Marko","Jakovljević Marko"],
  ["Marko Lopin","Lopin Marko"],
  ["Marko Mirtić","Mirtic Marko"],
  ["Marko Pavlović","Marko Pavlovic","Pavlovic Marko","Pavlović Marko"],
  ["Marko Rajević","Rajevic Marko","Rajević Marko"],
  ["Marko Stanković","Stankovic Marko","Stanković Marko"],
  ["Martin Stefanović","Stefanović Martin"],
  ["Martin Stevanović","Martin Stevanovic","Stevanovic Martin","Stevanović Martin"],
  ["Martin Červený","Červeny Martin"],
  ["Marton Maćaš","Macas Marton"],
  ["Mikloš Pot","Pot Miklos"],
  ["Milan Budimkić","Budimkic Milan"],
  ["Milan Janić","Janić Milan","Janic Milan","Milan Janic"],
  ["Milan Milovanović","Milovanović Milan"],
  ["Milan Mićunović","Mićunović Milan"],
  ["Milan Todorić","Todorić Milan"],
  ["Milan Velišić","Milan Velisic"],
  ["Mile Kokotović","Mile Kokotovic","Kokotović Mile"],
  ["Milenko Bognar","Bognar Milenko"],
  ["Milisav Bosanac","Bosanac Milisav"],
  ["Milorad Kovačević","Kovačević Milorad"],
  ["Miloslav Daniel","Daniel Miloslav"],
  ["Miloš Bekrić","Bekric Milos","Milos Bekric","Milos Bekrić"],
  ["Miloš Marković","Milos Markovic"],
  ["Miloš Milunović","Milos Milunovic","Milunović Miloš"],
  ["Miloš Starčević","Starcevic Milos"],
  ["Miloš Tomšik","Milos Tomsik"],
  ["Miloš Đurić","Djuric Milos"],
  ["Milutin Bulić","Bulić Milutin"],
  ["Miodrag Ivanović","Ivanović Miodrag"],
  ["Mirko Garevski","Garevski Mirko"],
  ["Mića Vukmirović","Vukmirović Mića"],
  ["Mladen Krstić","Krstić Mladen","Krstic Mladen"],
  ["Mladen Đorđević","Mladen Djordjević"],
  ["Mlađan Stojadinović","Mladjan Stojadinovic","Mladjan Stojadinović","Stojadinovic Mladjan"],
  ["Natalija Popović","Popović Natalija","Natalija Popovic"],
  ["Nataša Melentijević","Natasa Melentijevic"],
  ["Nebojša Lazarević","Nebojsa Lazarevic"],
  ["Nebojša Panzalović","Panzalovic Nebojsa","Panzalović Nebojša"],
  ["Nebojša Čikiriz","Cikiriz Nebojsa","Nebojsa Čikiriz","Čikiriz Nebojša"],
  ["Negomir Gajinov","Gajinov Negomir"],
  ["Nemanja Petković","Nemanja Petkovic","Petković Nemanja","Petkovic Nemanja"],
  ["Nenad Janićijević","Nenad Janicijevic","Janićijević Nenad"],
  ["Nenad Milunović","Milunovic Nenad","Milunović Nenad"],
  ["Nenad Vekić","Vekic Nenad","Vekić Nenad","Nenad Vekic"],
  ["Nikica Stanković","Stankovic Nikica","Stanković Nikica"],
  ["Nikola Gađanski","Nikola Gadjanski"],
  ["Nikola Kosanović","Nikola Kosanovic"],
  ["Nikola Mihaljčić","Nikola Mihaljcic","Mihaljčić Nikola","Mihaljcic Nikola"],
  ["Nikola Pantelić","Pantelić Nikola"],
  ["Nikola Prprović","Nikola Prprovic"],
  ["Nikola Savić","Nikola Savic"],
  ["Nikola Simić","Simić Nikola"],
  ["Nikola Trkulja","Trkulja Nikola"],
  ["Nikola Škundrić","Skundric Nikola","Škundrić Nikola"],
  ["Nikola Živanović","Zivanovic Nikola"],
  ["Novak Bacetić","Novak Bacetic"],
  ["Pane Prošić","Pane Prosic"],
  ["Petar Petrović","Petrovic Petar"],
  ["Peđa Milosavljević","Pedja Milosavljević"],
  ["Predrag Milosavljević","Predrag Milosavljevic","Milosavljević Predrag"],
  ["Predrag Pavljuk","Pavljuk Predrag"],
  ["Rastko Grujić","Grujić Rastko"],
  ["Ritchey Sia","Sia Ritchey"],
  ["Robert Biro","Biro Robert"],
  ["Saša Ranđelović","Sasa Randjelovic"],
  ["Sead Hadžić","Sead Hadzic","Sead Hadzić"],
  ["Siniša Alačević","Alačević Siniša","Alacevic Sinisa"],
  ["Siniša Mazalica","Mazalica Sinisa"],
  ["Siniša Mladenović","Mladenović Siniša","Mladenovic Sinisa"],
  ["Slađan Todorović","Sladjan Todorovic","Todorovic Sladjan","Todorović Slađan"],
  ["Slobodan Blagojević","Slobodan Blagojevic"],
  ["Slobodan Marković","Marković Slobodan","Slobodan Markovic"],
  ["Slobodan Petrović","Petrovic Slobodan"],
  ["Slobodan Spasojević","Spasojević Slobodan"],
  ["Spasoje Spasojević","Spasoje Spasojevic","Spasojević Spasoje","Spasojevic Spasoje"],
  ["Srđan Arsenijević","Arsenijević Srđan"],
  ["Srđan Bošnjak","Srdjan Bošnjak","Bošnjak Srdjan"],
  ["Srđan Mesarović","Srđan Mesarovic"],
  ["Srđan Mišić","Misic Srdjan","Srdjan Misic"],
  ["Srđan Radlović","Srdjan Radlović"],
  ["Srđan Savuljić","Savuljic Srdjan","Savuljić Srđan","Srdjan Savuljić"],
  ["Srđan Veljović","Srdjan Veljović"],
  ["Stefan Matić","Matić Stefan"],
  ["Stojan Ilić","Stojan Ilic","Ilić Stojan"],
  ["Sándor Tarczal","Sandor Tarczal"],
  ["Tamara Luhović","Tamara Luhovic"],
  ["Tamás Jagasits","Tamas Jagasits"],
  ["Thomas Stindl","Stindl Thomas"],
  ["Tibor Bata","Bata Tibor"],
  ["Tina Žarki","Tina Zarki"],
  ["Tomislav Stanojević","Stanojevic Tomislav","Stanojević Tomislav"],
  ["Toni Gualtieri","Gualtieri Toni"],
  ["Toni Smiljanić","Toni Smiljanic"],
  ["Vasa Bugarski","Bugarski Vasa"],
  ["Velinko Ostojić","Velinko Ostojic"],
  ["Veljko Đoković","Veljko Djoković"],
  ["Vesna Petrović","Vesna Petrovic","Petrović Vesna"],
  ["Vjekoslav Vondrouš","Vjekoslav Vondrous"],
  ["Vladimir Banić","Banic Vladimir"],
  ["Vladimir Bulatović","Vladimir Bulatovic"],
  ["Vladimir Erić","Erić Vladimir"],
  ["Vladimir Hofman","Hofman Vladimir"],
  ["Vladimir Jeremić","Vladimir Jeremic"],
  ["Vladimir Jovanović","Jovanović Vladimir","Vladimir Jovanovic"],
  ["Strahinja Jovanović","Strahinja Jovanovic"],
  ["Sneza Jovanović","Sneza Jovanovic"],
  ["Vladimir Negovanović","Negovanovic Vladimir","Negovanović Vladimir","Vladimir Negovanovic"],
  ["Vladimir Pejcic","Pejcic Vladimir"],
  ["Vladimir Radaković","Radakovic Vladimir","Radaković Vladimir"],
  ["Vladimir Sremčević","Vladimir Sremcević"],
  ["Vladimir Vasić","Vasić Vladimir","Vasic Vladimir"],
  ["Vladimir Ćupković","Vladimir Čupković"],
  ["Vladimir Žarković","Vladimir Zarkovic"],
  ["Voja Vukićević","Voja Vukičević","Vukicevic Voja","Vukićević Voja"],
  ["Vukašin Radetić","Radetic Vukasin","Radetić Vukašin","Vukasin Radetic"],
  ["Zoran Bjelotomić","Bjelotomić Zoran"],
  ["Zoran Kačavenda","Kačavenda Zoran"],
  ["Zoran Krčmarević","Krčmarević Zoran","Krcmarevic Zoran"],
  ["Zoran Lalić","Lalić Zoran","Zoran Lalic","Lalic Zoran"],
  ["Zoran Marijanović","Marijanovic Zoran"],
  ["Zoran Maćešić","Macesic Zoran","Zoran Maćesić"],
  ["Zoran Sikirica","Sikirica Zoran"],
  ["Zoran Stojšić","Stojsic Zoran","Stojšić Zoran"],
  ["Zoran Šijan","Zoran Sijan"],
  ["Áron Papp","Aron Papp"],
  ["Đerđ Ljumezi","Ljumezi Đerđ","Ljumezi Djerdj"],
  ["Đorđe Anđelković","Djordje Andjelkovic"],
  ["Đorđe Janićijević","Djordje Janićijević","Janićijević Djordje","Đorđe Janičijević"],
  ["Đura Gemeri","Gemeri Đura","Gemeri Djura"],
  ["Đurica Ćulibrk","Djurica Ćulibrk","ćulibrk Đurica"],
  ["Željko Gašpar","Gašpar Željko"],
  ["Željko Klaužar","Klaužar Željko"],
  ["Željko Petrović","Petrović Željko"]
]) {
  for (const variant of variants) hrNameSpellings.set(variant.toLocaleLowerCase('hr'),name);
}

function hrRiderName(raw) {
  const name=raw.normalize('NFC').trim().replace(/\s+/g,' ');
  return hrNameSpellings.get(name.toLocaleLowerCase('hr'))||name;
}

const hrCategoryByRider = new Map();
for (const group of hrCategorySources) {
  for (const code of ['M','Z']) {
    for (const name of group[code] || []) {
      hrCategoryByRider.set(hrRiderName(name).toLocaleLowerCase('hr'), {code,source:group.source,bookYear:group.bookYear,bookPage:group.bookPage,editorConfirmed:group.editorConfirmed===true,editorRule:group.editorRule===true});
    }
  }
}
let hrCategory = '';

function hrCategoryLabel(code) {
  if (code==='M') return t('Muškarci','Men');
  if (code==='Z') return t('Žene','Women');
  return t('Svi','All');
}

function hrCategoryFilter() {
  return '<div class="hr-views category-filters" role="group" aria-label="'+
    t('Kategorija poretka','Standings category')+'">'+['','M','Z'].map(code=>
      '<button type="button" class="ui-action" data-rider-category="'+code+'" aria-pressed="'+(code===hrCategory)+'">'+
      hrCategoryLabel(code)+'</button>').join('')+'</div>';
}

function hrCategoryNotice(totals) {
  const count = {M:0,Z:0};
  for (const rider of totals) {
    const entry = hrCategoryByRider.get(rider.key);
    if (entry) count[entry.code]++;
  }
  return '<p class="category-coverage">'+t('Vozači u odabiru','Riders in scope')+' · '+
    hrCategoryLabel('M')+' '+fmt(count.M)+' · '+hrCategoryLabel('Z')+' '+fmt(count.Z)+' · '+
    t('Bez potvrđene kategorije','Unconfirmed category')+' '+fmt(totals.length-count.M-count.Z)+
    '</p><p class="muted category-note">'+
    (totals.some(rider=>hrCategoryByRider.get(rider.key)?.editorRule)
      ? t('U pregledu vozača navedena je osnova kategorije. Dio arhivskih zapisa uvršten je u M prema pravilu urednika. Prikaz Svi uključuje i vozače koji čekaju provjeru.',
          'Rider details show how each category was assigned. Some archival entries are included in Men under the editor’s rule. All includes riders awaiting review.')
      : t('Poredak M/Ž obuhvaća vozače s potvrđenom kategorijom. U prikazu Svi obuhvaćeni su svi evidentirani vozači.',
          'The M/W standings cover riders with a documented category. All includes every recorded rider.'))+'</p>';
}

function hrInCategory(rider) {
  return !hrCategory || hrCategoryByRider.get(rider.key)?.code===hrCategory;
}

function hrCategoryEvidence(rider) {
  const entry=hrCategoryByRider.get(rider.key);
  if (!entry) return '';
  if (entry.editorRule) {
    return '<p class="muted">'+esc(hrCategoryLabel(entry.code))+' · '+t('arhivski zapis svrstan prema pravilu urednika','archival category assigned under the editor’s rule')+'</p>';
  }
  if (entry.editorConfirmed) {
    return '<p class="muted">'+esc(hrCategoryLabel(entry.code))+' · '+t('kategoriju potvrdio urednik evidencije','category confirmed by the records editor')+
      (entry.source?' · <a href="'+esc(entry.source)+'" target="_blank" rel="noopener noreferrer">'+t('Rezultat RC-a','RC result')+'</a>':'')+'</p>';
  }
  const label=hrCategoryLabel(entry.code)+' · '+t('izvor kategorije','category source');
  if (entry.bookYear) return '<p class="muted">'+esc(label)+' · '+esc(rcBookReference(entry,t('str.','p.')))+'</p>';
  return '<p class="muted"><a href="'+esc(entry.source)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></p>';
}

function hrRiderTotals(events, year, distance) {
  const riders=new Map();
  for (const event of events) {
    if (year && event.date.slice(0,4)!==year) continue;
    for (const result of event.riders) {
      if (distance && result.km!==Number(distance)) continue;
      const name=hrRiderName(result.name);
      const key=name.toLocaleLowerCase('hr');
      if (!key) continue;
      if (!riders.has(key)) riders.set(key,{key,name,km:0,count:0,rides:[]});
      const rider=riders.get(key);
      if (/[A-ZČĆĐŠŽ]{3}/u.test(rider.name) && !/[A-ZČĆĐŠŽ]{3}/u.test(name)) rider.name=name;
      rider.km+=result.km;
      rider.count++;
      rider.rides.push({event,result});
    }
  }
  return [...riders.values()];
}

function hrRankedRiders(totals, metric) {
  const sorted=[...totals].sort((a,b)=>b[metric]-a[metric] || a.name.localeCompare(b.name,'hr'));
  let rank=0;
  return sorted.map((r,i)=>{
    if (!i || r[metric]!==sorted[i-1][metric]) rank=i+1;
    return {...r,rank};
  });
}

function hrRankDistances(events, year) {
  const values=new Set();
  for (const event of events) if (!year || event.date.startsWith(year))
    for (const rider of event.riders) values.add(rider.km);
  return [...values].sort((a,b)=>a-b);
}

function hrRiderResults(rider) {
  const distances=new Map();
  const rows=rider.rides.map(({event,result})=>{
    distances.set(result.km,1+(distances.get(result.km)||0));
    return [esc(fullDate(event.date)),link(event.url,event.title),fmt(result.km),esc(result.time||'—'),hrHomLink(result)];
  });
  const breakdown=[...distances].sort((a,b)=>a[0]-b[0]).map(([km,n])=>fmt(n)+' × '+fmt(km)+' km').join(' · ');
  return '<div class="hr-rider-log"><b>'+esc(rider.name)+'</b>'+hrCategoryEvidence(rider)+'<p>'+breakdown+'</p>'+
    hrTable([t('Datum','Date'),t('Brevet','Brevet'),'km',t('Vrijeme','Time'),t('Homologacija','Homologation')],rows,{numbered:true})+'</div>';
}

function hrRankBoard(totals, metric) {
  const board=hrRank.boards[metric];
  const ranked=hrRankedRiders(totals,metric);
  const term=hrSearchText(hrRiderName(hrRank.search));
  const matches=term?ranked.filter(r=>hrSearchText(r.name).includes(term)):ranked;
  const byKm=metric==='km';
  const heading=byKm?t('Najviše kilometara u hrvatskoj evidenciji','Most kilometres in Croatian records'):t('Najviše završenih breveta u hrvatskoj evidenciji','Most brevet finishes in Croatian records');
  const headingId='hr-board-'+metric;
  const start='<section class="hr-board" aria-labelledby="'+headingId+'"><h4 id="'+headingId+'">'+heading+'</h4>';
  if (!matches.length) return start+'<p role="status">'+t('Nema vozača za odabrane uvjete.','No riders match these filters.')+'</p></section>';
  const last=matches[Math.min(board.limit,matches.length)-1][metric];
  const shown=matches.filter(r=>r[metric]>=last);
  const rows=shown.map(r=>{
    const open=r.key===board.rider;
    const name='<button class="hr-rider" type="button" data-hr-board="'+metric+'" data-hr-rider="'+esc(r.key)+'" aria-expanded="'+open+'">'+esc(r.name)+'</button>';
    return '<tr><td>'+fmt(r.rank)+'.</td><td>'+name+'</td><td>'+fmt(r[metric])+'</td></tr>'+
      (open?'<tr><td class="hr-rider-detail" colspan="3">'+hrRiderResults(r)+'</td></tr>':'');
  }).join('');
  return start+'<div class="hr-rank-table"><table><thead><tr><th scope="col">'+t('Mjesto','Rank')+'</th><th scope="col">'+
    t('Vozač','Rider')+'</th><th scope="col">'+(byKm?'km':t('Breveti','Brevets'))+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    (shown.length<matches.length?'<button class="hr-more" type="button" data-hr-board="'+metric+'" data-hr-more="'+shown.length+'">'+t('Prikaži još vozača','Show more riders')+'</button>':'')+'</section>';
}

function hrRankRows(events) {
  const totals=hrRiderTotals(events,hrStats.year,hrRank.distance);
  const classified=totals.filter(hrInCategory);
  return hrCategoryNotice(totals)+'<div class="hr-category-boards">'+hrRankBoard(classified,'km')+hrRankBoard(classified,'count')+'</div>';
}

function hrRankPanel(events, yearSelect) {
  const distances=hrRankDistances(events,hrStats.year);
  if (hrRank.distance && !distances.includes(Number(hrRank.distance))) hrRank.distance='';
  const distanceOpts=distances.map(k=>'<option value="'+k+'" '+(hrRank.distance===String(k)?'selected':'')+'>'+fmt(k)+' km</option>').join('');
  return '<section class="panel hr-ranking"><h3>'+t('Poredak vozača','Rider standings')+'</h3>'+
    hrCategoryFilter()+'<div class="hr-rank-filters">'+yearSelect+
    '<label>'+t('Distanca','Distance')+'<select id="hr-rank-distance"><option value="">'+t('Sve distance','All distances')+'</option>'+distanceOpts+'</select></label>'+
    '<label>'+t('Pronađi vozača','Find a rider')+'<input type="search" id="hr-rank-search" value="'+esc(hrRank.search)+'"></label></div>'+
    '<p class="muted">'+t('Kilometri se zbrajaju prema homologiranoj distanci. Vozači s jednakim rezultatom dijele mjesto. Odaberi ime za pregled vožnji.',
      'Kilometres use homologated distances. Riders with equal results share a rank. Select a name to see the rides.')+'</p>'+
    '<div id="hr-rank-results">'+(hrStats.feed?hrRankRows(events):'<p role="status">'+
    t(hrStats.loading?'Učitavanje rezultata…':'Rezultati trenutačno nisu dostupni.',hrStats.loading?'Loading results…':'Results are unavailable.')+'</p>')+'</div></section>';
}
