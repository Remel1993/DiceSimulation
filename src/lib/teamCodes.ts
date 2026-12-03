// src/lib/teamCodes.ts
// Siglas oficiales / estándar de 3 letras estilo transmisión internacional para todos los clubes y selecciones

export const normalizeTeamCodeKey = (name: string): string => {
  if (!name || typeof name !== 'string') return '';
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .replace(/ß/g, 'ss')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Mapa exhaustivo de siglas de 3 letras (A-Z) para todos los clubes de 1ª y 2ª división
 * y todas las selecciones nacionales del catálogo.
 */
export const TEAM_CODES: Record<string, string> = {
  // ==========================================
  // ESPAÑA - 1ª DIVISIÓN (ES)
  // ==========================================
  'real madrid': 'RMA',
  'fc barcelona': 'BAR',
  'atletico madrid': 'ATM',
  'athletic club': 'ATH',
  'villarreal cf': 'VIL',
  'real sociedad': 'RSO',
  'real betis': 'BET',
  'girona fc': 'GIR',
  'celta vigo': 'CEL',
  'valencia cf': 'VAL',
  'sevilla fc': 'SEV',
  'osasuna': 'OSA',
  'getafe': 'GET',
  'mallorca': 'MLL',
  'rayo vallecano': 'RAY',
  'elche cf': 'ELC',
  'alaves': 'ALA',
  'levante ud': 'LEV',
  'real oviedo': 'OVI',
  'espanyol': 'ESP',

  // ==========================================
  // ESPAÑA - 2ª DIVISIÓN (ES2)
  // ==========================================
  'almeria': 'ALM',
  'cadiz cf': 'CAD',
  'granada cf': 'GRA',
  'sd eibar': 'EIB',
  'sporting gijon': 'SPG',
  'valladolid': 'VLL',
  'las palmas': 'LPA',
  'real zaragoza': 'ZAR',
  'racing santander': 'RAC',
  'leganes': 'LEG',
  'cd tenerife': 'TEN',
  'burgos cf': 'BGS',
  'sd huesca': 'HUE',
  'malaga cf': 'MAL',
  'dep la coruna': 'DEP',
  'castellon': 'CAS',
  'cordoba cf': 'COR',
  'albacete': 'ALB',
  'mirandes': 'MIR',
  'eldense': 'ELD',

  // ==========================================
  // ITALIA - SERIE A (IT)
  // ==========================================
  'inter milan': 'INT',
  'atalanta': 'ATA',
  'napoli': 'NAP',
  'juventus': 'JUV',
  'ac milan': 'MIL',
  'as roma': 'ROM',
  'lazio': 'LAZ',
  'fiorentina': 'FIO',
  'bologna': 'BOL',
  'torino': 'TOR',
  'como': 'COM',
  'genoa': 'GEN',
  'udinese': 'UDI',
  'parma': 'PAR',
  'sassuolo': 'SAS',
  'cagliari': 'CAG',
  'pisa': 'PIS',
  'verona': 'VER',
  'lecce': 'LEC',
  'cremonese': 'CRE',

  // ==========================================
  // ITALIA - SERIE B (IT2)
  // ==========================================
  'monza': 'MON',
  'frosinone': 'FRO',
  'salernitana': 'SAL',
  'sampdoria': 'SAM',
  'palermo': 'PAL',
  'venezia': 'VEN',
  'brescia': 'BRS',
  'bari': 'BRI',
  'empoli': 'EMP',
  'spezia': 'SPE',
  'catanzaro': 'CTZ',
  'reggiana': 'REG',
  'sudtirol': 'SUD',
  'modena': 'MOD',
  'cosenza': 'COS',
  'cittadella': 'CIT',
  'mantova': 'MAN',
  'cesena': 'CES',
  'juve stabia': 'JST',
  'carrarese': 'CAR',

  // ==========================================
  // INGLATERRA - PREMIER LEAGUE (EN)
  // ==========================================
  'manchester city': 'MCI',
  'liverpool fc': 'LIV',
  'arsenal fc': 'ARS',
  'aston villa': 'AVL',
  'chelsea fc': 'CHE',
  'newcastle': 'NEW',
  'tottenham': 'TOT',
  'brighton': 'BHA',
  'man united': 'MUN',
  'nottingham forest': 'NFO',
  'bournemouth': 'BOU',
  'brentford': 'BRE',
  'fulham': 'FUL',
  'crystal palace': 'CRY',
  'west ham': 'WHU',
  'everton': 'EVE',
  'wolves': 'WOL',
  'leeds united': 'LEE',
  'burnley': 'BUR',
  'sunderland': 'SUN',

  // ==========================================
  // INGLATERRA - CHAMPIONSHIP (EN2)
  // ==========================================
  'leicester city': 'LEI',
  'ipswich town': 'IPS',
  'sheffield united': 'SHU',
  'luton town': 'LUT',
  'west bromwich': 'WBA',
  'norwich city': 'NOR',
  'southampton': 'SOU',
  'middlesbrough': 'MID',
  'coventry city': 'COV',
  'hull city': 'HUL',
  'watford': 'WAT',
  'bristol city': 'BRC',
  'swansea city': 'SWA',
  'preston ne': 'PNE',
  'qpr': 'QPR',
  'stoke city': 'STK',
  'sheffield wed': 'SHW',
  'blackburn': 'BLB',
  'millwall': 'MLW',
  'derby county': 'DER',

  // ==========================================
  // PAÍSES BAJOS - EREDIVISIE (NL)
  // ==========================================
  'psv eindhoven': 'PSV',
  'feyenoord': 'FEY',
  'ajax': 'AJA',
  'az alkmaar': 'AZA',
  'fc twente': 'TWE',
  'utrecht': 'UTR',
  'sparta rotterdam': 'SPA',
  'go ahead eagles': 'GAE',
  'nec nijmegen': 'NEC',
  'heerenveen': 'HEE',
  'fortuna sittard': 'FOR',
  'heracles almelo': 'HER',
  'pec zwolle': 'PEC',
  'fc volendam': 'VOL',
  'excelsior': 'EXC',
  'sc telstar': 'TEL',
  'groningen': 'GRO',
  'nac breda': 'NAC',

  // ==========================================
  // PAÍSES BAJOS - EERSTE DIVISIE (NL2)
  // ==========================================
  'willem ii': 'WIL',
  'vitesse': 'VIT',
  'almere city': 'ALC',
  'de graafschap': 'DGR',
  'ado den haag': 'ADO',
  'sc cambuur': 'CAM',
  'fc emmen': 'EMM',
  'roda jc': 'ROD',
  'mvv maastricht': 'MVV',
  'vvv venlo': 'VVV',
  'fc dordrecht': 'DOR',
  'helmond sport': 'HEL',
  'fc eindhoven': 'EIN',
  'rkc waalwijk': 'RKC',
  'top oss': 'TOP',
  'fc den bosch': 'DBO',
  'jong ajax': 'JAJ',
  'jong psv': 'JPS',

  // ==========================================
  // ALEMANIA - BUNDESLIGA (DE)
  // ==========================================
  'bayern munich': 'BAY',
  'b leverkusen': 'LVK',
  'b dortmund': 'BVB',
  'rb leipzig': 'RBL',
  'e frankfurt': 'SGE',
  'vfb stuttgart': 'STU',
  'sc freiburg': 'SCF',
  'mainz 05': 'MAI',
  'werder bremen': 'SVW',
  'wolfsburg': 'WOB',
  'm gladbach': 'BMG',
  'augsburg': 'FCA',
  'union berlin': 'FCU',
  'fc koln': 'KOE',
  'hoffenheim': 'TSG',
  'hamburger sv': 'HSV',
  'heidenheim': 'HEI',
  'st pauli': 'STP',

  // ==========================================
  // ALEMANIA - 2. BUNDESLIGA (DE2)
  // ==========================================
  'vfl bochum': 'BOC',
  'darmstadt 98': 'DAR',
  'holstein kiel': 'KIE',
  'hertha bsc': 'BSC',
  'schalke 04': 'SCH',
  'hannover 96': 'HAN',
  'f dusseldorf': 'DUS',
  'karlsruher sc': 'KSC',
  'fc nurnberg': 'FCN',
  'sc paderborn': 'PAD',
  'greuther furth': 'SGF',
  'sv elversberg': 'ELV',
  'fc magdeburg': 'FCM',
  'e braunschweig': 'EBS',
  'kaiserslautern': 'FCK',
  'ssv ulm': 'ULM',
  'essen': 'RWE',
  'jahn regensburg': 'JAH',

  // ==========================================
  // FRANCIA - LIGUE 1 (FR)
  // ==========================================
  'psg': 'PSG',
  'as monaco': 'ASM',
  'marseille': 'MAR',
  'lille osc': 'LIL',
  'olympique lyon': 'LYO',
  'rc lens': 'RCL',
  'ogc nice': 'NIC',
  'brest': 'BST',
  'strasbourg': 'RCS',
  'stade rennais': 'REN',
  'toulouse': 'TOU',
  'fc nantes': 'NAN',
  'fc lorient': 'FCL',
  'paris fc': 'PFC',
  'aj auxerre': 'AUX',
  'le havre': 'HAC',
  'fc metz': 'MET',
  'angers sco': 'ANG',

  // ==========================================
  // FRANCIA - LIGUE 2 (FR2)
  // ==========================================
  'clermont foot': 'CLE',
  'valenciennes fc': 'VLC',
  'chamois niortais': 'NIO',
  'stade reims': 'REI',
  'rodez af': 'RAF',
  'sm caen': 'SMC',
  'ea guingamp': 'EAG',
  'amiens sc': 'AMI',
  'sc bastia': 'SCB',
  'pau fc': 'PAU',
  'grenoble foot': 'GRE',
  'fc annecy': 'ANN',
  'es troyes ac': 'TRO',
  'ac ajaccio': 'ACA',
  'usl dunkerque': 'DUN',
  'red star fc': 'RED',
  'saint etienne': 'STE',
  'montpellier': 'MHS',

  // ==========================================
  // RESTO DE EUROPA A - 1ª & 2ª (MI)
  // ==========================================
  'sporting cp': 'SCP',
  'galatasaray': 'GAL',
  'celtic fc': 'CLT',
  'rb salzburg': 'RBS',
  'slavia praga': 'SLA',
  'shakhtar d': 'SHK',
  'estrella roja': 'CZV',
  'panathinaikos': 'PAO',
  'sc braga': 'BRG',
  'besiktas': 'BJK',
  'union sg': 'USG',
  'fc basel': 'BSL',
  'sturm graz': 'STG',
  'krc genk': 'GNK',
  'dynamo kyiv': 'DYK',
  'vitoria sc': 'VSC',
  'kaa gent': 'GNT',
  'malmo ff': 'MFF',

  'hajduk split': 'HAJ',
  'hearts fc': 'HEA',
  'boavista fc': 'BOA',
  'basaksehir': 'IBK',
  'hibernian fc': 'HIB',
  'legia warsaw': 'LWA',
  'fc midtjylland': 'MDJ',
  'rio ave fc': 'RIO',
  'antalyaspor': 'ANT',
  'kv mechelen': 'KVM',
  'rosenborg': 'RBK',
  'austria viena': 'AUV',
  'qarabag fk': 'QAR',
  'kilmarnock fc': 'KIL',
  'maccabi tel aviv': 'MTA',
  'charleroi': 'CHA',
  'estoril praia': 'ETP',
  'motherwell fc': 'MOT',

  // ==========================================
  // RESTO DE EUROPA B - 1ª & 2ª (MB)
  // ==========================================
  'benfica': 'SLB',
  'fc porto': 'FCP',
  'fenerbahce': 'FEN',
  'club brugge': 'CLB',
  'olympiacos': 'OLY',
  'dinamo zagreb': 'DZG',
  'rangers fc': 'RAN',
  'sparta praga': 'SPP',
  'fc copenhague': 'COP',
  'paok': 'POK',
  'aek athens': 'AEK',
  'young boys': 'YBO',
  'anderlecht': 'AND',
  'trabzonspor': 'TRA',
  'bodo glimt': 'BOD',
  'royal antwerp': 'ANW',
  'aberdeen fc': 'ABE',
  'viktoria plzen': 'PLZ',

  'ferencvaros': 'FTC',
  'rapid viena': 'RAP',
  'samsunspor': 'SMS',
  'standard liege': 'STA',
  'partizan': 'PTZ',
  'ludogorets': 'LUD',
  'brondby if': 'BRO',
  'famalicao': 'FAM',
  'sivasspor': 'SIV',
  'servette fc': 'SER',
  'fc zurich': 'FCZ',
  'lech poznan': 'LPO',
  'cercle brugge': 'CER',
  'dundee united': 'DNU',
  'gil vicente': 'GIL',
  'hnk rijeka': 'RIJ',
  'aik estocolmo': 'AIK',
  'sheriff tiraspol': 'SHE',

  // ==========================================
  // BANCO DE EQUIPOS (MISCELÁNEAS)
  // ==========================================
  'slovan bratislava': 'SLO',
  'sabah fk': 'SAB',
  'sabah futbol klubu': 'SAB',
  'viking fk': 'VIK',
  'lask': 'LAS',
  'pafos fc': 'PAF',
  'kairat almaty': 'KAI',
  'kairat': 'KAI',

  // ==========================================
  // EXPANSIÓN & BANCO DE EQUIPOS POR LIGAS
  // ==========================================
  'fc andorra': 'FCA',
  'cultural leonesa': 'CUL',
  'ad ceuta': 'CEU',
  'avellino': 'AVE',
  'padova': 'PDV',
  'pescara': 'PES',
  'birmingham city': 'BIR',
  'wrexham': 'WRE',
  'portsmouth': 'POM',
  'jong az': 'JAZ',
  'quick boys': 'QBO',
  'jong fc utrecht': 'JUT',
  'arminia bielefeld': 'DSC',
  'dynamo dresden': 'SGD',
  'preussen munster': 'PRM',
  'stade lavallois': 'LAV',
  'as nancy': 'NNC',
  'le mans fc': 'LEM',

  // ==========================================
  // ESPAÑA - 1ª RFEF / 3ª DIVISIÓN (ES3)
  // ==========================================
  'cartagena': 'CTG',
  'real murcia': 'RMU',
  'ud ibiza': 'IBZ',
  'nastic tarragona': 'NAS',
  'racing ferrol': 'RFE',
  'hercules cf': 'HRC',
  'sd ponferradina': 'PON',
  'cd lugo': 'LUG',
  'algeciras cf': 'AGC',
  'antequera cf': 'ATQ',
  'pontevedra cf': 'PTV',
  'recreativo huelva': 'REC',
  'marbella fc': 'MRB',
  'unionistas cf': 'UNI',
  'ce sabadell': 'CES',
  'sestao river': 'SES',
  'barakaldo cf': 'BRK',
  'ourense cf': 'OUR',
  'ad merida': 'MER',
  'cd arenteiro': 'ARE',

  // ==========================================
  // ITALIA - SERIE C / 3ª DIVISIÓN (IT3)
  // ==========================================
  'vicenza': 'VIC',
  'benevento': 'BEN',
  'catania': 'CAT',
  'ternana': 'TER',
  'spal': 'SPL',
  'ascoli': 'ASC',
  'triestina': 'TRI',
  'perugia': 'PRG',
  'crotone': 'CRT',
  'foggia': 'FOG',
  'monopoli': 'MNP',
  'audace cerignola': 'ACG',
  'feralpisalo': 'FER',
  'virtus entella': 'ENT',
  'novara': 'NOV',
  'pro vercelli': 'PRV',
  'trento': 'TRE',
  'rimini': 'RIM',
  'potenza': 'POT',
  'casertana': 'CST',

  // ==========================================
  // INGLATERRA - LEAGUE ONE / 3ª DIVISIÓN (EN3)
  // ==========================================
  'charlton athletic': 'CAH',
  'bolton wanderers': 'BLW',
  'huddersfield town': 'HUD',
  'cardiff city': 'CDF',
  'plymouth argyle': 'PLY',
  'wycombe wanderers': 'WYC',
  'stockport county': 'STO',
  'reading fc': 'REA',
  'blackpool': 'BLP',
  'barnsley': 'BRN',
  'leyton orient': 'LEY',
  'lincoln city': 'LIN',
  'peterborough utd': 'PET',
  'rotherham utd': 'ROT',
  'wigan athletic': 'WIG',
  'mansfield town': 'MNS',
  'exeter city': 'EXE',
  'stevenage': 'STV',
  'northampton town': 'NTH',
  'burton albion': 'BRT',

  // ==========================================
  // ALEMANIA - 3. LIGA / 3ª DIVISIÓN (DE3)
  // ==========================================
  '1860 munchen': 'MUC',
  'hansa rostock': 'FCH',
  '1 fc saarbrucken': 'FCS',
  'energie cottbus': 'FCE',
  'vfl osnabruck': 'OSN',
  'wehen wiesbaden': 'WIE',
  'ingolstadt 04': 'FCI',
  'msv duisburg': 'MSV',
  'erzgebirge aue': 'AUE',
  'waldhof mannheim': 'WMA',
  'alemannia aachen': 'AAC',
  'viktoria koln': 'VKO',
  'sc verl': 'VRL',
  'sv sandhausen': 'SVS',
  'unterhaching': 'UHG',
  'vfb stuttgart ii': 'STB',
  'b dortmund ii': 'BDB',
  'tsv havelse': 'HAV',

  // ==========================================
  // PAÍSES BAJOS - TWEEDE DIVISIE / 3ª DIVISIÓN (NL3)
  // ==========================================
  'afc amsterdam': 'AFC',
  'sv spakenburg': 'SPK',
  'vv katwijk': 'KAT',
  'rijnsburgse boys': 'RJB',
  'de treffers': 'TRF',
  'hhc hardenberg': 'HHC',
  'koninklijke hfc': 'HFC',
  'ijsselmeervogels': 'IJS',
  'gvvv veenendaal': 'GVV',
  'kozakken boys': 'KOZ',
  'barendrecht': 'BRD',
  'excelsior maassluis': 'EXM',
  'rkav volendam': 'RKV',
  'jong sparta': 'JSP',
  'jong almere city': 'JAC',
  'acv assen': 'ACV',
  'ado 20': 'ADH',
  'svv scheveningen': 'SCV',

  // ==========================================
  // FRANCIA - NATIONAL / 3ª DIVISIÓN (FR3)
  // ==========================================
  'fc sochaux': 'SOC',
  'us boulogne': 'USB',
  'dijon fco': 'DIJ',
  'us orleans': 'USO',
  'us concarneau': 'CON',
  'quevilly rouen': 'QRM',
  'fc rouen': 'FCR',
  'bourg en bresse': 'FBB',
  'fc versailles': 'FCV',
  'lb chateauroux': 'LBC',
  'nimes olympique': 'NIM',
  'fc martigues': 'MTG',
  'aubagne fc': 'AUB',
  'paris 13 atletico': 'PAT',
  'fc villefranche': 'VLF',
  'so cholet': 'CHO',
  'sas epinal': 'EPI',
  'us avranches': 'AVR',

  // ==========================================
  // RESTO DE EUROPA A - 3ª DIVISIÓN (MI3)
  // ==========================================
  'arouca': 'ARO',
  'moreirense': 'MOR',
  'santa clara': 'STC',
  'rakow czestochowa': 'RAK',
  'jagiellonia': 'JAG',
  'gornik zabrze': 'GZA',
  'djurgardens if': 'DIF',
  'bk hacken': 'BKH',
  'molde fk': 'MOL',
  'sk brann': 'SKB',
  'agf aarhus': 'AGF',
  'nordsjaelland': 'NDJ',
  'banik ostrava': 'BAN',
  'hapoel beer sheva': 'HBS',
  'maccabi haifa': 'MHA',
  'omonia nicosia': 'OMO',
  'dinamo tbilisi': 'DTB',
  'shamrock rovers': 'SHR',

  // ==========================================
  // RESTO DE EUROPA B - 3ª DIVISIÓN (MB3)
  // ==========================================
  'casa pia ac': 'CPA',
  'farense': 'FAR',
  'nacional madeira': 'CNM',
  'aris salónica': 'ARI',
  'aris salonica': 'ARI',
  'konyaspor': 'KON',
  'goztepe': 'GOZ',
  'lugano': 'LGN',
  'st gallen': 'SGA',
  'westerlo': 'WES',
  'oh leuven': 'OHL',
  'fcsb': 'FSB',
  'cfr cluj': 'CFR',
  'cska sofia': 'CSK',
  'levski sofia': 'LVS',
  'wolfsberger ac': 'WAC',
  'spartak trnava': 'SPT',
  'nk maribor': 'NKM',
  'hjk helsinki': 'HJK',

  // ==========================================
  // SELECCIONES NACIONALES (FIFA 3 LETRAS)
  // ==========================================
  'francia': 'FRA',
  'france': 'FRA',
  'espana': 'ESP',
  'spain': 'ESP',
  'inglaterra': 'ENG',
  'england': 'ENG',
  'alemania': 'GER',
  'germany': 'GER',
  'portugal': 'POR',
  'paises bajos': 'NED',
  'netherlands': 'NED',
  'holanda': 'NED',
  'italia': 'ITA',
  'italy': 'ITA',
  'croacia': 'CRO',
  'croatia': 'CRO',
  'belgica': 'BEL',
  'belgium': 'BEL',
  'dinamarca': 'DEN',
  'denmark': 'DEN',
  'suiza': 'SUI',
  'switzerland': 'SUI',
  'austria': 'AUT',
  'turquia': 'TUR',
  'turkey': 'TUR',
  'noruega': 'NOR',
  'norway': 'NOR',
  'suecia': 'SWE',
  'sweden': 'SWE',
  'polonia': 'POL',
  'poland': 'POL',
  'serbia': 'SRB',
  'escocia': 'SCO',
  'scotland': 'SCO',
  'ucrania': 'UKR',
  'ukraine': 'UKR',
  'republica checa': 'CZE',
  'czech republic': 'CZE',
  'chequia': 'CZE',
  'hungria': 'HUN',
  'hungary': 'HUN',
  'grecia': 'GRE',
  'greece': 'GRE',
  'rumania': 'ROU',
  'romania': 'ROU',
  'gales': 'WAL',
  'wales': 'WAL',

  'argentina': 'ARG',
  'brasil': 'BRA',
  'brazil': 'BRA',
  'uruguay': 'URU',
  'colombia': 'COL',
  'ecuador': 'ECU',
  'chile': 'CHI',
  'paraguay': 'PAR',
  'peru': 'PER',
  'venezuela': 'VEN',
  'bolivia': 'BOL',

  'marruecos': 'MAR',
  'morocco': 'MAR',
  'senegal': 'SEN',
  'nigeria': 'NGA',
  'costa de marfil': 'CIV',
  'ivory coast': 'CIV',
  'argelia': 'ALG',
  'algeria': 'ALG',
  'egipto': 'EGY',
  'egypt': 'EGY',
  'camerun': 'CMR',
  'cameroon': 'CMR',
  'ghana': 'GHA',
  'tunez': 'TUN',
  'tunisia': 'TUN',
  'mali': 'MLI',
  'rd congo': 'COD',
  'sudafrica': 'RSA',
  'south africa': 'RSA',

  'japon': 'JPN',
  'japan': 'JPN',
  'corea del sur': 'KOR',
  'south korea': 'KOR',
  'australia': 'AUS',
  'arabia saudita': 'KSA',
  'saudi arabia': 'KSA',
  'iran': 'IRN',
  'catar': 'QAT',
  'qatar': 'QAT',
  'uzbekistan': 'UZB',
  'irak': 'IRQ',
  'iraq': 'IRQ',
  'emiratos arabes': 'UAE',
  'emiratos arabes unidos': 'UAE',
  'uae': 'UAE',
  'nueva zelanda': 'NZL',
  'new zealand': 'NZL',

  'usa': 'USA',
  'estados unidos': 'USA',
  'united states': 'USA',
  'mexico': 'MEX',
  'canada': 'CAN',
  'costa rica': 'CRC',
  'panama': 'PAN',
  'jamaica': 'JAM',
  'honduras': 'HON'
};

const STOP_WORDS = new Set([
  'fc', 'cf', 'cd', 'sd', 'ud', 'sc', 'as', 'ac', 'rc', 'ca', 'sv', 'vfl', 'vfb',
  'ssv', 'sc', 'rb', 'usl', 'es', 'ea', 'sm', 'ogc', 'rcd', 'real', 'club',
  'deportivo', 'dep', 'atletico', 'sporting', 'olympique', 'fk', 'sk', 'if', 'ff',
  'de', 'la', 'del', 'el', 'the'
]);

/**
 * Genera una sigla determinística de exactamente 3 letras (A-Z) para equipos personalizados o desconocidos.
 */
export const generateFallbackTeamCode = (name?: string | null): string => {
  const norm = normalizeTeamCodeKey(name || '');
  if (!norm) return 'CLB';

  const rawWords = norm.split(' ').filter(Boolean);
  const meaningful = rawWords.filter(w => !STOP_WORDS.has(w) && /^[a-z0-9]+$/.test(w));
  const words = meaningful.length > 0 ? meaningful : rawWords;

  const alphaOnly = (s: string) => s.replace(/[^a-z]/g, '');

  if (words.length >= 3) {
    const initials = words.slice(0, 3).map(w => alphaOnly(w)[0] || '').join('');
    if (initials.length === 3) return initials.toUpperCase();
  }

  if (words.length === 2) {
    const a = alphaOnly(words[0]);
    const b = alphaOnly(words[1]);
    const combined = (a.slice(0, 2) + b.slice(0, 1)) || (a.slice(0, 1) + b.slice(0, 2));
    if (combined.length === 3) return combined.toUpperCase();
  }

  const joined = alphaOnly(words.join('')) || alphaOnly(norm);
  if (joined.length >= 3) return joined.slice(0, 3).toUpperCase();
  if (joined.length > 0) return joined.padEnd(3, 'X').toUpperCase();
  return 'CLB';
};

/**
 * Devuelve la sigla oficial de 3 letras de un equipo (objeto o nombre).
 * Respeta `team.code` si ya está definido y es válido (3 letras), luego busca en el catálogo
 * y finalmente genera un fallback determinístico de 3 letras.
 */
export const getTeamCode = (
  teamOrName?: string | { name?: string; code?: string } | null
): string => {
  if (!teamOrName) return 'TBD';

  if (typeof teamOrName === 'object') {
    const explicit = typeof teamOrName.code === 'string' ? teamOrName.code.trim().toUpperCase() : '';
    if (/^[A-Z]{3}$/.test(explicit)) return explicit;
    const key = normalizeTeamCodeKey(teamOrName.name || '');
    if (key && TEAM_CODES[key]) return TEAM_CODES[key];
    return generateFallbackTeamCode(teamOrName.name);
  }

  const key = normalizeTeamCodeKey(teamOrName);
  if (key && TEAM_CODES[key]) return TEAM_CODES[key];
  return generateFallbackTeamCode(teamOrName);
};
