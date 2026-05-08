export type CategorySeoContent = {
  h1: string
  paragraph: string
  metaTitle: string
  metaDescription: string
  ogImage: string
}

export const MOTOCIKLI_CATEGORY_CONTENT = {
  h1: 'Motocikli',
  paragraph:
    'Kupite nov ili polovan motor. Pronađite omiljeni brend i model motocikla.\n\nProdajte nov ili polovan motor brzo i jednostavno. Pravo mesto za vaš oglas.',
  metaTitle: 'Polovni motori | Novi motori | Kupite ili prodajte motocikl',
  metaDescription:
    'Kupite nov ili polovan motocikl. Veliki izbor motora i motocikala iz čitave Srbije. Oglasite prodaju novog ili polovnog motora. Pravo mesto za vaš oglas.',
}

export const CATEGORY_SEO: Record<string, CategorySeoContent> = {
  motocikli: {
    h1: MOTOCIKLI_CATEGORY_CONTENT.h1,
    paragraph: MOTOCIKLI_CATEGORY_CONTENT.paragraph,
    metaTitle: MOTOCIKLI_CATEGORY_CONTENT.metaTitle,
    metaDescription: MOTOCIKLI_CATEGORY_CONTENT.metaDescription,
    ogImage: '/og-images/moto-oglasi-motocikli.png',
  },
  skuteri: {
    h1: 'Skuteri',
    paragraph:
      'Kupite nov ili polovan skuter. Pronađite omiljeni brend i model skutera.\n\nProdajte nov ili polovan skuter brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Polovni skuteri | Novi skuteri | Kupite ili prodajte skuter',
    metaDescription:
      'Kupite nov ili polovan skuter. Veliki izbor skutera i mopeda iz čitave Srbije. Oglasite prodaju novog ili polovnog skutera. Pravo mesto za vaš oglas.',
    ogImage: '/og-images/moto-oglasi-skuteri.png',
  },
  kvadovi: {
    h1: 'Kvadovi',
    paragraph:
      'Kupite nov ili polovan kvad. Pronađite omiljeni brend i model kvada.\n\nProdajte nov ili polovan kvad brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Polovni kvadovi | Novi kvadovi | Kupite ili prodajte kvad',
    metaDescription:
      'Kupite nov ili polovan kvad. Veliki izbor kvadova i ATV-a iz čitave Srbije. Oglasite prodaju novog ili polovnog kvada. Pravo mesto za vaš oglas.',
    ogImage: '/og-images/moto-oglasi-kvadovi.png',
  },
  'elektricna-vozila': {
    h1: 'Električna vozila',
    paragraph:
      'Kupite nov ili polovan električni motor, skuter, tricikl, kvad, trotinet ili bicikl.\n\nProdajte novo ili polovno električno vozilo. Brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Nova i polovna električna vozila | Kupite ili prodajte',
    metaDescription:
      'Kupite nov ili polovan električni motor, skuter, tricikl, kvad, trotinet ili bicikl. Oglasite prodaju novog ili polovnog električnog vozila.',
    ogImage: '/og-images/moto-oglasi-elektricna-vozila.png',
  },
  kacige: {
    h1: 'Kacige',
    paragraph:
      'Kupite novu ili polovnu kacigu. Pronađite omiljeni brend i model kacige.\n\nProdajte novu ili polovnu kacigu brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Polovne kacige | Nove kacige | Kupite ili prodajte kacigu',
    metaDescription:
      'Kupite novu ili polovnu kacigu. Veliki izbor kaciga iz čitave Srbije. Oglasite prodaju nove ili polovne kacige. Pravo mesto za vaš oglas.',
    ogImage: '/og-images/moto-oglasi-kacige.png',
  },
  odeca: {
    h1: 'Odeća',
    paragraph:
      'Kupite novu ili polovnu moto jaknu, pantalone, rukavice, pojas ili aktivni veš.\n\nProdajte novu ili polovnu odeću. Brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Polovna odeća | Nova odeća | Kupite ili prodajte odeću',
    metaDescription:
      'Kupite novu ili polovnu moto jaknu, pantalone, rukavice, pojas ili aktivni veš. Oglasite prodaju nove ili polovne moto odeće.',
    ogImage: '/og-images/moto-oglasi-odeca.png',
  },
  obuca: {
    h1: 'Obuća',
    paragraph:
      'Kupite novu ili polovnu moto obuću. Pronađite omiljeni brend i tip obuće.\n\nProdajte novu ili polovnu obuću brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Polovna obuća | Nova obuća | Kupite ili prodajte obuću',
    metaDescription:
      'Kupite novu ili polovnu moto obuću. Veliki izbor moto obuće iz čitave Srbije. Oglasite prodaju nove ili polovne moto obuće. Pravo mesto za vaš oglas.',
    ogImage: '/og-images/moto-oglasi-obuca.png',
  },
  gume: {
    h1: 'Gume',
    paragraph:
      'Kupite nove ili polovne moto gume. Pronađite omiljeni brend i model gume.\n\nProdajte nove ili polovne moto gume. Brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Polovna obuća | Nova obuća | Kupite ili prodajte obuću',
    metaDescription:
      'Kupite nove ili polovne moto gume. Veliki izbor moto guma iz čitave Srbije. Oglasite prodaju novih ili polovnih moto guma. Pravo mesto za vaš oglas.',
    ogImage: '/og-images/moto-oglasi-gume.png',
  },
  delovi: {
    h1: 'Delovi',
    paragraph:
      'Kupite nove ili polovne moto delove. Pronađite delove za vaš brend i model vozila.\n\nProdajte nove ili polovne moto delove. Brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Polovni delovi | Novi delovi | Kupite ili prodajte delove',
    metaDescription:
      'Kupite nove ili polovne moto delove. Veliki izbor moto delova iz čitave Srbije. Oglasite prodaju novih ili polovnih moto delova. Pravo mesto za vaš oglas.',
    ogImage: '/og-images/moto-oglasi-delovi.png',
  },
  oprema: {
    h1: 'Oprema',
    paragraph:
      'Kupite novu ili polovnu moto opremu. Pronađite opremu za vaš brend i model vozila.\n\nProdajte novu ili polovnu moto opremu. Brzo i jednostavno. Pravo mesto za vaš oglas.',
    metaTitle: 'Nova i polovna moto oprema | Kupite ili prodajte moto opremu',
    metaDescription:
      'Kupite novu ili polovnu navigaciju, kofere, uređaje za komunikaciju, sigurnosne brave i zaštitu za motor. Oglasite prodaju nove ili polovne moto opreme.',
    ogImage: '/og-images/moto-oglasi-oprema.png',
  },
}

export const MOTOCIKLI_BRAND_TAG_CLOUD: Array<{ name: string; slug: string }> = [
  { name: 'Aprilia', slug: 'aprilia' },
  { name: 'Benelli', slug: 'benelli' },
  { name: 'BMW', slug: 'bmw' },
  { name: 'Ducati', slug: 'ducati' },
  { name: 'Harley Davidson', slug: 'harley-davidson' },
  { name: 'Honda', slug: 'honda' },
  { name: 'Husqvarna', slug: 'husqvarna' },
  { name: 'Indian', slug: 'indian' },
  { name: 'Italika', slug: 'italika' },
  { name: 'Kawasaki', slug: 'kawasaki' },
  { name: 'KTM', slug: 'ktm' },
  { name: 'Moto Guzzi', slug: 'moto-guzzi' },
  { name: 'MV Agusta', slug: 'mv-agusta' },
  { name: 'Piaggio', slug: 'piaggio' },
  { name: 'QJMOTOR', slug: 'qjmotor' },
  { name: 'Royal Enfield', slug: 'royal-enfield' },
  { name: 'Suzuki', slug: 'suzuki' },
  { name: 'Triumph', slug: 'triumph' },
  { name: 'Yadea', slug: 'yadea' },
  { name: 'Yamaha', slug: 'yamaha' },
  { name: 'Zongshen', slug: 'zongshen' },
  { name: 'Zontes', slug: 'zontes' },
]

export const MOTOCIKLI_BRAND_CONTENT: Record<
  string,
  {
    h1: string
    paragraph: string
    metaTitle: string
    metaDescription: string
  }
> = {
  'aprilia': {
    h1: 'Aprilia motocikli',
    paragraph:
      'Novi i polovni Aprilia motori. Kupite ili prodajte Aprilia motocikl.\n\nAprilia motore krase italijanska sofisticiranost i vrhunske performanse. Odlikuje ih agresivan stil u dizajnu, inovativni inženjering i trofeji u moto trkama.',
    metaTitle: 'Aprilia motori | Novi i polovni Aprilia motocikli | Aprilia',
    metaDescription:
      'Kupite nov ili polovan Aprilia motocikl. Veliki izbor Aprilia motora i motocikala. Osetite italijansku sofisticiranost, vrhunske performanse i pedigre šampiona.',
  },
  'benelli': {
    h1: 'Benelli motocikli',
    paragraph:
      'Novi i polovni Benelli motori. Kupite ili prodajte Benelli motocikl.\n\nBenelli motori se smatraju italijanskim ponosom zbog duge tradicije i neprolaznog stila. Odlikuje ih raznovrsna paleta agregata i tipova motocikala. Benelli ima pristupačan motor za vas, bilo da želite lagani odlazak u avanturu, brzu vožnju ili adrenalin na terenu.',
    metaTitle: 'Benelli motori | Novi i polovni Benelli motocikli | Benelli',
    metaDescription:
      'Kupite nov ili polovan Benelli motocikl. Veliki izbor Benelli motora i motocikala. Italijanska tradicija i ponos. Neprolazni stil po pristupačnoj ceni.',
  },
  'bmw': {
    h1: 'BMW motocikli',
    paragraph:
      'Novi i polovni BMW motori. Kupite ili prodajte BMW motocikl.\n\nBMW motore krase nemačka preciznost, luksuz i kultni status. Odlikuje ih inženjerska postojanost i kvalitet izrade pa su često prvi izbor za avanturističku vožnju.',
    metaTitle: 'BMW motori | Novi i polovni BMW motocikli | BMW motocikli',
    metaDescription:
      'Kupite nov ili polovan BMW motocikl. Veliki izbor BMW motora i motocikala. Osetite nemačku preciznost i kvalitet. Siguran partner za svaku avanturu.',
  },
  'cfmoto': {
    h1: 'CFMOTO motocikli',
    paragraph:
      'Novi i polovni CFMOTO motori. Kupite ili prodajte CFMOTO motocikl.\n\nCFMOTO motori su simbol novog, inovativnog talasa iz Kine. Odlikuje ih dobra završna obrada, dopadljiv izgled i pristupačna cena.',
    metaTitle: 'CFMOTO motori | Novi i polovni CFMOTO motocikli | CFMOTO',
    metaDescription:
      'Kupite nov ili polovan CFMOTO motocikl. Veliki izbor CFMOTO motora i motocikala. Osetite slobodu i mobilnost na talasu kineskih inovacija.',
  },
  'ducati': {
    h1: 'Ducati motocikli',
    paragraph:
      'Novi i polovni Ducati motori. Kupite ili prodajte Ducati motocikl.\n\nDucati motori su simbol bogate italijanske tradicije, spoj punokrvnog sportskog pedigrea i prestižne zanatske obrade. Odlikuju ih pasionirani dizajn i vrhunske performanse.',
    metaTitle: 'Ducati motori | Novi i polovni Ducati motocikli | Ducati',
    metaDescription:
      'Kupite nov ili polovan Ducati motocikl. Veliki izbor Ducati motora i motocikala. Osetite italijanski sportski pedigre i prestižnu zanatsku obradu.',
  },
  'harley-davidson': {
    h1: 'Harley Davidson motocikli',
    paragraph:
      'Novi i polovni Harley Davidson motori. Kupite ili prodajte Harley Davidson motocikl.\n\nHarley Davidson motori su postali više od simbola slobode i individualizma. Postali su način života sa bogatim istorijskim i kulturnim nasleđem. Odlikuje ih snaga, bezbednost i kvalitet uz prepoznatljiv stil u teškoj kategoriji kruzera.',
    metaTitle: 'Harley Davidson motori | Novi i polovni Harley Davidson motocikli',
    metaDescription:
      'Kupite nov ili polovan Harley Davidson motocikl. Veliki izbor Harley Davidson motora i motocikala. Osetite snagu i zvuk kultnog američkog proizvođača.',
  },
  'honda': {
    h1: 'Honda motocikli',
    paragraph:
      'Novi i polovni Honda motori. Kupite ili prodajte Honda motocikl.\n\nHonda motore krase japanska preciznost, inženjerska inovativnost i pouzdanost bez premca. Ubedljivo najprodavaniji brend motocikala u svetu. Odlikuje ih brzina, izdržljivost i sportska istorija bogata trofejima.',
    metaTitle: 'Honda motori | Novi i polovni Honda motocikli | Honda',
    metaDescription:
      'Kupite nov ili polovan Honda motocikl. Veliki izbor Honda motora i motocikala. Osetite japansku preciznost, pouzdanost i vrhunske performanse.',
  },
  'husqvarna': {
    h1: 'Husqvarna motocikli',
    paragraph:
      'Novi i polovni Husqvarna motori. Kupite ili prodajte Husqvarna motocikl.\n\nHusqvarna motore krase rafinirana skandinavska estetika, bogato nasleđe i vrhunske performanse. Odlikuje ih avangardni duh, izdržljivost za sve namene i trofeji u moto sportu.',
    metaTitle: 'Husqvarna motori | Novi i polovni Husqvarna motocikli',
    metaDescription:
      'Kupite nov ili polovan Husqvarna motocikl. Veliki izbor Husqvarna motora. Osetite duh skandinavske estetike i tradicije. Avangarda sa vrhunskim performansama.',
  },
  'indian': {
    h1: 'Indian motocikli',
    paragraph:
      'Novi i polovni Indian motori. Kupite ili prodajte Indian motocikl.\n\nIndian motore krase bogata istorija i klasično nasleđe. Najstariji američki proizvođač motocikala uspeo je da napravi spoj tradicije i modernog inženjeringa.',
    metaTitle: 'Indian motori | Novi i polovni Indian motocikli | Indian',
    metaDescription:
      'Kupite nov ili polovan Indian motocikl. Veliki izbor Indian motora i motocikala. Osetite američku tradiciju, klasičan stil i moderna tehnološka rešenja.',
  },
  'kawasaki': {
    h1: 'Kawasaki motocikli',
    paragraph:
      'Novi i polovni Kawasaki motori. Kupite ili prodajte Kawasaki motocikl.\n\nKawasaki motori su simbol japanske tradicije i brzine. Ninja među motorima. Odlikuju ih vrhunske performanse i najnaprednija tehnološka rešenja.',
    metaTitle: 'Kawasaki motori | Novi i polovni Kawasaki motocikli',
    metaDescription:
      'Kupite nov ili polovan Kawasaki motocikl. Veliki izbor Kawasaki motora i motocikala. Osetite brzinu i snagu japanskog nindže među motorima.',
  },
  'ktm': {
    h1: 'KTM motocikli',
    paragraph:
      'Novi i polovni KTM motori. Kupite ili prodajte KTM motocikl.\n\nKTM motore krase austrijska robusnost i izdržljivost. Odlikuje ih agresivan pristup brzini i istorija bogata trofejima u moto sportu.',
    metaTitle: 'KTM motori | Novi i polovni KTM motocikli | KTM',
    metaDescription:
      'Kupite nov ili polovan KTM motocikl. Veliki izbor KTM motora i motocikala. Osetite austrijsku robusnost, izdržljivost i vrhunske performanse.',
  },
  'moto-guzzi': {
    h1: 'Moto Guzzi motocikli',
    paragraph:
      'Novi i polovni Moto Guzzi motori. Kupite ili prodajte Moto Guzzi motocikl.\n\nMoto Guzzi motore krase italijanska sofisticiranost i duga tradicija. Najstariji evropski proizvođač motocikala. Odlikuje ih mehanički pristup inženjerningu i autentičan stil.',
    metaTitle: 'Moto Guzzi motori | Novi i polovni Moto Guzzi motocikli',
    metaDescription:
      'Kupite nov ili polovan Moto Guzzi motocikl. Veliki izbor Moto Guzzi motora i motocikala. Osetite italijansku sofisticiranost i dušu autentičnog stila.',
  },
  'mv-agusta': {
    h1: 'MV Agusta motocikli',
    paragraph:
      'Novi i polovni MV Agusta motori. Kupite ili prodajte MV Agusta motocikl.\n\nMV Agusta motore krase italijanska sofisticiranost i prestiž. Odlikuje ih umetnički pristup dizajnu, vrhunska zanatska obrada i ekskluzivnost.',
    metaTitle: 'MV Agusta motori | Novi i polovni MV Agusta motocikli',
    metaDescription:
      'Kupite nov ili polovan MV Agusta motocikl. Veliki izbor MV Agusta motora i motocikala. Osetite italijansku umetnost u dizajnu i završnoj obradi.',
  },
  'qjmotor': {
    h1: 'QJMOTOR motocikli',
    paragraph:
      'Novi i polovni QJMOTOR motori. Kupite ili prodajte QJMOTOR motocikl.\n\nQJMOTOR motori su simbol kineskog premium segmenta. Odlikuje ih napredan dizajn, vrhunska inženjerska rešenja i pristupačne cene.',
    metaTitle: 'QJMOTOR motori | Novi i polovni QJMOTOR motocikli | QJMOTOR',
    metaDescription:
      'Kupite nov ili polovan QJMOTOR motocikl. Veliki izbor QJMOTOR motora i motocikala. Osetite kineski premium segment po povoljnoj ceni.',
  },
  'royal-enfield': {
    h1: 'Royal Enfield motocikli',
    paragraph:
      'Novi i polovni Royal Enfield motori. Kupite ili prodajte Royal Enfield motocikl.\n\nRoyal Enfield motore krase engleska tradicija i autentičnost. Najstariji proizvođač motocikala na svetu. Odlikuje ih klasičan i retro stil u dizajnu, karakterističan zvuk i bogata istorija.',
    metaTitle: 'Royal Enfield motori | Novi i polovni Royal Enfield motocikli',
    metaDescription:
      'Kupite nov ili polovan Royal Enfield motocikl. Veliki izbor Royal Enfield motora i motocikala. Osetite englesku tradiciju, klasičan stil i autentičan zvuk.',
  },
  'suzuki': {
    h1: 'Suzuki motocikli',
    paragraph:
      'Novi i polovni Suzuki motori. Kupite ili prodajte Suzuki motocikl.\n\nSuzuki motori su simbol lake japanske konjice. Odlikuju ih jednostavnost upotrebe i održavanja, visoke performanse i pristupačne cene.',
    metaTitle: 'Suzuki motori | Novi i polovni Suzuki motocikli | Suzuki',
    metaDescription:
      'Kupite nov ili polovan Suzuki motocikl. Veliki izbor Suzuki motora i motocikala. Osetite brzinu i jednostavnost lake japanske konjice.',
  },
  'triumph': {
    h1: 'Triumph motocikli',
    paragraph:
      'Novi i polovni Triumph motori. Kupite ili prodajte Triumph motocikl.\n\nTriumph motore krase britanska sofisticiranost i visoke performanse. Odlikuje ih klasičan dizajn, autentičan stil i spoj zanatskog umeća i modernog inženjeringa.',
    metaTitle: 'Triumph motori | Novi i polovni Triumph motocikli | Triumph',
    metaDescription:
      'Kupite nov ili polovan Triumph motocikl. Veliki izbor Triumph motora i motocikala. Osetite britansku sofisticiranost i autentičan stil.',
  },
  'yamaha': {
    h1: 'Yamaha motocikli',
    paragraph:
      'Novi i polovni Yamaha motori. Kupite ili prodajte Yamaha motocikl.\n\nYamaha motore krase japanska preciznost i raznovrsnost agregata. Odlikuje ih spoj umetnosti i inženjeringa, spoj duše i performansi.',
    metaTitle: 'Yamaha motori | Novi i polovni Yamaha motocikli | Yamaha',
    metaDescription:
      'Kupite nov ili polovan Yamaha motocikl. Veliki izbor Yamaha motora i motocikala. Osetite japanski spoj preciznosti, umetnosti i performansi.',
  },
  'zongshen': {
    h1: 'Zongshen motocikli',
    paragraph:
      'Novi i polovni Zongshen motori. Kupite ili prodajte Zongshen motocikl.\n\nZongshen motori su simbol kineskog napretka i industrijskog titana iz kog je potekao ovaj brend motocikala. Odlikuje ih autentičan stil, robusnost i sofisticirana tehnologija.',
    metaTitle: 'Zongshen motori | Novi i polovni Zongshen motocikli',
    metaDescription:
      'Kupite nov ili polovan Zongshen motocikl. Veliki izbor Zongshen motora i motocikala. Osetite autentičan kineski dizajn i napredna tehnološka rešenja.',
  },
  'zontes': {
    h1: 'Zontes motocikli',
    paragraph:
      'Novi i polovni Zontes motori. Kupite ili prodajte Zontes motocikl.\n\nZontes motore krase kineska praktičnost i napredna tehnologija. Odlikuje ih futuristički dizajn, inovativni inženjering i povoljne cene.',
    metaTitle: 'Zontes motori | Novi i polovni Zontes motocikli | Zontes',
    metaDescription:
      'Kupite nov ili polovan Zontes motocikl. Veliki izbor Zontes motora i motocikala. Osetite kinesku praktičnost, naprednu tehnologiju i autentičan stil.',
  },
}
