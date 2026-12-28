import type { ClubBankEntry } from './clubBank';
import { normalizeTeamCodeKey } from './teamCodes';

export interface TeamHistoryInfo {
  founded?: number | string;
  city?: string;
  country?: string;
  stadium?: string;
  nickname?: string;
  originLeague: string;
  legend: string;
  isVerifiedEntry: boolean;
}

type RawClubRow = [
  founded: number,
  country: string,
  city: string,
  stadium: string | null,
  nickname: string | null,
  originLeague: string | null,
  legend: string
];

type RawNationalRow = [
  founded: number,
  country: string,
  nickname: string | null,
  originLeague: string,
  legend: string
];

const COMP_ORIGIN_FALLBACK: Record<string, { league: string; country: string }> = {
  L1: { league: 'LaLiga (España)', country: 'España' },
  L2: { league: 'Serie A (Italia)', country: 'Italia' },
  L3: { league: 'Premier League (Inglaterra)', country: 'Inglaterra' },
  L4: { league: 'Bundesliga (Alemania)', country: 'Alemania' },
  L5: { league: 'Eredivisie (Países Bajos)', country: 'Países Bajos' },
  L6: { league: 'Ligue 1 (Francia)', country: 'Francia' },
  L7: { league: 'Ligas Europeas (Misc. A)', country: 'Europa' },
  L8: { league: 'Ligas Europeas (Misc. B)', country: 'Europa' },
  L9: { league: 'Ligas Europeas (Misc. C)', country: 'Europa Central / Este' },
  L10: { league: 'Ligas Europeas (Misc. D)', country: 'Europa Nórdica / Islas' },
};

const BANK_TARGET_ORIGIN: Record<string, { league: string; country: string }> = {
  ES: { league: 'Sistema de Ligas de España', country: 'España' },
  IT: { league: 'Sistema de Ligas de Italia', country: 'Italia' },
  EN: { league: 'Sistema de Ligas de Inglaterra', country: 'Inglaterra' },
  DE: { league: 'Sistema de Ligas de Alemania', country: 'Alemania' },
  NL: { league: 'Sistema de Ligas de Países Bajos', country: 'Países Bajos' },
  FR: { league: 'Sistema de Ligas de Francia', country: 'Francia' },
  MI: { league: 'Ligas Europeas (Misc. A)', country: 'Europa' },
  MB: { league: 'Ligas Europeas (Misc. B)', country: 'Europa' },
  MC: { league: 'Ligas Europeas (Misc. C)', country: 'Europa Central / Este' },
  MD: { league: 'Ligas Europeas (Misc. D)', country: 'Europa Nórdica / Islas' },
  ANY: { league: 'Banco Internacional de Clubes', country: 'Internacional' },
};

const REGION_ORIGIN: Record<string, { league: string; confed: string }> = {
  EU: { league: 'UEFA · Europa', confed: 'Europa' },
  SA: { league: 'CONMEBOL · Sudamérica', confed: 'Sudamérica' },
  NA: { league: 'CONCACAF · Norteamérica y Caribe', confed: 'Norteamérica y Caribe' },
  AF: { league: 'CAF · África', confed: 'África' },
  AS: { league: 'AFC · Asia', confed: 'Asia' },
  OC: { league: 'OFC · Oceanía', confed: 'Oceanía' },
};

const NATIONAL_TEAM_HISTORY: Record<string, RawNationalRow> = {
  // UEFA (24)
  francia: [1919, 'Francia', 'Les Bleus', 'UEFA · Europa', 'Bicampeona del mundo (1998 y 2018) y doble campeona de la Eurocopa (1984 y 2000), referencia del fútbol moderno europeo.'],
  espana: [1909, 'España', 'La Roja', 'UEFA · Europa', 'Campeona del Mundial 2010 en Sudáfrica y máxima ganadora histórica de la Eurocopa (1964, 2008, 2012 y 2024).'],
  inglaterra: [1863, 'Inglaterra', 'The Three Lions', 'UEFA · Europa', 'Cuna del fútbol organizado a través de la FA; conquistó la Copa del Mundo en casa en 1966 en Wembley.'],
  alemania: [1900, 'Alemania', 'Die Mannschaft', 'UEFA · Europa', 'Tetracampeona del mundo (1954, 1974, 1990 y 2014) y tricampeona de Europa, sinónimo de competitividad en torneos mayores.'],
  portugal: [1914, 'Portugal', 'A Seleção das Quinas', 'UEFA · Europa', 'Campeona de la Eurocopa 2016 y de la Nations League 2019, heredera de la escuela técnica de Eusébio, Figo y Cristiano.'],
  'paises bajos': [1889, 'Países Bajos', 'La Oranje', 'UEFA · Europa', 'Creadora del «Fútbol Total» en los años 70; campeona de la Eurocopa 1988 y tres veces subcampeona mundial.'],
  italia: [1898, 'Italia', 'Gli Azzurri', 'UEFA · Europa', 'Tetracampeona del mundo (1934, 1938, 1982 y 2006) y bicampeona europea, maestra histórica del orden táctico y defensivo.'],
  croacia: [1912, 'Croacia', 'Vatreni', 'UEFA · Europa', 'Selección de enorme jerarquía competitiva: subcampeona del mundo en 2018 y tercera en 1998 y 2022.'],
  belgica: [1895, 'Bélgica', 'Los Diablos Rojos', 'UEFA · Europa', 'Pionera del fútbol europeo, alcanzó el tercer puesto en el Mundial 2018 y fue finalista de la Eurocopa 1980.'],
  dinamarca: [1889, 'Dinamarca', 'La Dinamita Roja', 'UEFA · Europa', 'Primera federación continental fuera de las Islas Británicas; protagonizó una gesta inolvidable al ganar la Eurocopa 1992.'],
  suiza: [1895, 'Suiza', 'La Nati', 'UEFA · Europa', 'Anfitriona del Mundial 1954 y presencia habitual en fases finales, reconocida por su disciplina colectiva.'],
  austria: [1904, 'Austria', 'Das Team', 'UEFA · Europa', 'Famosa en los años 30 por el legendario «Wunderteam» de Hugo Meisl y su tercer puesto en el Mundial de 1954.'],
  turquia: [1923, 'Turquía', 'Ay-Yıldızlılar', 'UEFA · Europa', 'Alcanzó un histórico tercer lugar en el Mundial 2002 y las semifinales de la Eurocopa 2008 con su característico empuje.'],
  noruega: [1902, 'Noruega', 'Løvene', 'UEFA · Europa', 'Selección nórdica de gran potencia física y juego directo, recordada por su brillante generación mundialista de los años 90.'],
  suecia: [1904, 'Suecia', 'Blågult', 'UEFA · Europa', 'Subcampeona del mundo como anfitriona en 1958 y tercera en 1950 y 1994, referente histórico del fútbol escandinavo.'],
  polonia: [1919, 'Polonia', 'Las Águilas Blancas', 'UEFA · Europa', 'Tercera en los Mundiales de 1974 y 1982 con figuras eternas como Grzegorz Lato, Kazimierz Deyna y Zbigniew Boniek.'],
  serbia: [1919, 'Serbia', 'Las Águilas', 'UEFA · Europa', 'Heredera de la escuela balcánica y yugoslava, caracterizada por su talento técnico y cantera inagotable de mediocampistas.'],
  escocia: [1873, 'Escocia', 'Tartan Army', 'UEFA · Europa', 'Disputó el primer partido internacional de selecciones de la historia frente a Inglaterra en 1872.'],
  ucrania: [1991, 'Ucrania', 'Zbirna', 'UEFA · Europa', 'Cuartofinalista en su debut mundialista en Alemania 2006 y protagonista habitual en las ediciones recientes de la Eurocopa.'],
  'republica checa': [1901, 'República Checa', 'Národní tým', 'UEFA · Europa', 'Campeona de la Eurocopa 1976 (como Checoslovaquia) y subcampeona en 1996, dueña de una sólida tradición futbolística.'],
  hungria: [1901, 'Hungría', 'Los Magiares Mágicos', 'UEFA · Europa', 'Revolucionó el fútbol mundial en los años 50 con Ferenc Puskás y fue subcampeona en los Mundiales de 1938 y 1954.'],
  grecia: [1926, 'Grecia', 'El Barco Pirata', 'UEFA · Europa', 'Protagonista de una de las mayores sorpresas del deporte al coronarse campeona de la Eurocopa 2004 en Portugal.'],
  rumania: [1909, 'Rumania', 'Tricolorii', 'UEFA · Europa', 'Vivió su época dorada en Estados Unidos 1994 liderada por Gheorghe Hagi, alcanzando los cuartos de final.'],
  gales: [1876, 'Gales', 'Los Dragones', 'UEFA · Europa', 'Tercera federación más antigua del planeta; brilló al llegar a las semifinales de la Eurocopa 2016.'],

  // CONMEBOL (10)
  argentina: [1893, 'Argentina', 'La Albiceleste', 'CONMEBOL · Sudamérica', 'Tricampeona del mundo (1978, 1986 y 2022) y máxima campeona histórica de la Copa América, cuna de Maradona y Messi.'],
  brasil: [1914, 'Brasil', 'La Canarinha', 'CONMEBOL · Sudamérica', 'Única pentacampeona mundial (1958, 1962, 1970, 1994 y 2002) y única selección presente en todas las Copas del Mundo.'],
  uruguay: [1900, 'Uruguay', 'La Celeste', 'CONMEBOL · Sudamérica', 'Primera campeona del mundo en 1930, autora del «Maracanazo» en 1950 y dueña de 15 títulos de Copa América.'],
  colombia: [1924, 'Colombia', 'Los Cafeteros', 'CONMEBOL · Sudamérica', 'Campeona invicta de la Copa América 2001 y cuartofinalista en Brasil 2014 con un recordado fútbol vistoso.'],
  ecuador: [1925, 'Ecuador', 'La Tri', 'CONMEBOL · Sudamérica', 'Consolidada en el siglo XXI como potencia física sudamericana, alcanzando los octavos de final en Alemania 2006.'],
  chile: [1895, 'Chile', 'La Roja', 'CONMEBOL · Sudamérica', 'Tercera en el Mundial de 1962 como anfitriona y bicampeona de América consecutiva en 2015 y 2016.'],
  paraguay: [1906, 'Paraguay', 'La Albirroja', 'CONMEBOL · Sudamérica', 'Bicampeona de la Copa América (1953 y 1979) y cuartofinalista en Sudáfrica 2010 gracias a su legendaria garra defensiva.'],
  peru: [1922, 'Perú', 'La Blanquirroja', 'CONMEBOL · Sudamérica', 'Bicampeona de América (1939 y 1975) y heredera de un estilo técnico refinado con referentes como Teófilo Cubillas.'],
  venezuela: [1925, 'Venezuela', 'La Vinotinto', 'CONMEBOL · Sudamérica', 'Selección en franco crecimiento durante las últimas décadas, semifinalista de la Copa América 2011.'],
  bolivia: [1925, 'Bolivia', 'La Verde', 'CONMEBOL · Sudamérica', 'Campeona invicta de la Copa América 1963 disputada en casa y participante en tres ediciones de la Copa del Mundo.'],

  // CAF (12)
  marruecos: [1955, 'Marruecos', 'Los Leones del Atlas', 'CAF · África', 'Primera selección africana y árabe en alcanzar las semifinales de un Mundial (Catar 2022) y campeona de África en 1976.'],
  senegal: [1960, 'Senegal', 'Los Leones de la Teranga', 'CAF · África', 'Cuartofinalista mundialista en 2002 tras derrotar a Francia y campeona de la Copa Africana de Naciones 2021.'],
  nigeria: [1945, 'Nigeria', 'Las Súper Águilas', 'CAF · África', 'Tres veces campeona de África y campeona olímpica en 1996, siempre protagonista en las citas mundialistas.'],
  'costa de marfil': [1960, 'Costa de Marfil', 'Los Elefantes', 'CAF · África', 'Tricampeona de África (1992, 2015 y 2023) y cuna de figuras legendarias como Didier Drogba y Yaya Touré.'],
  argelia: [1962, 'Argelia', 'Los Zorros del Desierto', 'CAF · África', 'Bicampeona de África (1990 y 2019) y recordada por su épica victoria sobre Alemania Federal en España 1982.'],
  egipto: [1921, 'Egipto', 'Los Faraones', 'CAF · África', 'Máxima ganadora histórica de la Copa Africana de Naciones con 7 títulos y primer país africano en jugar un Mundial (1934).'],
  camerun: [1959, 'Camerún', 'Los Leones Indomables', 'CAF · África', 'Pentacampeona de África y primera selección africana en llegar a cuartos de final de un Mundial (Italia 1990).'],
  ghana: [1957, 'Ghana', 'Las Estrellas Negras', 'CAF · África', 'Cuatro veces campeona africana y recordada por su inolvidable campaña hasta cuartos de final en Sudáfrica 2010.'],
  tunez: [1957, 'Túnez', 'Las Águilas de Cartago', 'CAF · África', 'Campeona africana en 2004 y primera selección del continente en ganar un partido en una Copa del Mundo (1978).'],
  mali: [1960, 'Malí', 'Las Águilas', 'CAF · África', 'Subcampeona africana en 1972 y habitual animadora de las fases finales continentales por su potencia física.'],
  'rd congo': [1919, 'RD Congo', 'Los Leopardos', 'CAF · África', 'Bicampeona de África (1968 y 1974) y primera selección del África subsahariana en disputar un Mundial (1974).'],
  sudafrica: [1991, 'Sudáfrica', 'Bafana Bafana', 'CAF · África', 'Campeona de África como anfitriona en 1996 y primera nación africana en albergar la Copa del Mundo en 2010.'],

  // AFC & OFC (11)
  japon: [1921, 'Japón', 'Los Samuráis Azules', 'AFC · Asia', 'Máxima campeona histórica de la Copa Asiática con 4 títulos y presencia ininterrumpida en todos los Mundiales desde 1998.'],
  'corea del sur': [1933, 'Corea del Sur', 'Los Guerreros Taeguk', 'AFC · Asia', 'Selección asiática con más participaciones mundialistas y semifinalista histórica como coanfitriona en 2002.'],
  australia: [1961, 'Australia', 'Socceroos', 'AFC · Asia', 'Cuatro veces campeona de Oceanía y campeona de la Copa Asiática 2015 tras integrarse en la confederación asiática.'],
  'arabia saudita': [1956, 'Arabia Saudita', 'Los Halcones Verdes', 'AFC · Asia', 'Tricampeona de Asia y autora de recordadas gestas mundialistas, incluida la victoria ante Argentina en Catar 2022.'],
  iran: [1920, 'Irán', 'Team Melli', 'AFC · Asia', 'Tricampeona consecutiva de Asia (1968, 1972 y 1976) y una de las selecciones más sólidas de la AFC.'],
  catar: [1960, 'Catar', 'Al-Annabi', 'AFC · Asia', 'Bicampeona de la Copa Asiática (2019 y 2023) y país organizador de la Copa del Mundo FIFA 2022.'],
  uzbekistan: [1946, 'Uzbekistán', 'Los Lobos Blancos', 'AFC · Asia', 'Potencia emergente de Asia Central, campeona de los Juegos Asiáticos de 1994 y semifinalista continental en 2011.'],
  irak: [1948, 'Irak', 'Los Leones de Mesopotamia', 'AFC · Asia', 'Protagonizó una emotiva conquista de la Copa Asiática 2007 tras superar adversidades históricas dentro y fuera del campo.'],
  'emiratos arabes': [1971, 'Emiratos Árabes Unidos', 'Al-Abyad', 'AFC · Asia', 'Participó en el Mundial de Italia 1990 y fue subcampeona de la Copa Asiática en 1996.'],
  'nueva zelanda': [1891, 'Nueva Zelanda', 'All Whites', 'OFC · Oceanía', 'Pentacampeona de Oceanía; terminó invicta su participación en el Mundial de Sudáfrica 2010.'],

  // CONCACAF (7)
  usa: [1913, 'Estados Unidos', 'The Stars and Stripes', 'CONCACAF · Norte y Centroamérica', 'Tercera en el primer Mundial de 1930, anfitriona en 1994 y múltiples veces campeona de la Copa Oro de la CONCACAF.'],
  mexico: [1927, 'México', 'El Tri', 'CONCACAF · Norte y Centroamérica', 'Dos veces anfitriona mundialista (1970 y 1986), campeona de la Copa Confederaciones 1999 y reina histórica de la Copa Oro.'],
  canada: [1912, 'Canadá', 'Les Rouges', 'CONCACAF · Norte y Centroamérica', 'Campeona de la Copa Oro 2000 y protagonista de un renacimiento futbolístico que la devolvió al Mundial en 2022.'],
  'costa rica': [1921, 'Costa Rica', 'Los Ticos', 'CONCACAF · Norte y Centroamérica', 'Selección centroamericana más laureada; firmó una memorable carrera hasta cuartos de final en Brasil 2014.'],
  panama: [1937, 'Panamá', 'La Marea Roja', 'CONCACAF · Norte y Centroamérica', 'Vivió un hito nacional al debutar en la Copa del Mundo en Rusia 2018 tras consolidarse entre las mejores de CONCACAF.'],
  jamaica: [1910, 'Jamaica', 'Reggae Boyz', 'CONCACAF · Norte y Centroamérica', 'Hizo historia al clasificar al Mundial de Francia 1998 y ser doble subcampeona de la Copa Oro.'],
  honduras: [1951, 'Honduras', 'La Bicolor', 'CONCACAF · Norte y Centroamérica', 'Tres veces mundialista (1982, 2010 y 2014) y campeona de la Copa CONCACAF en 1981.'],
};

const CLUB_HISTORY: Record<string, RawClubRow> = {
  // === ESPAÑA (L1 / ES: 1ª, 2ª, 3ª) ===
  'real madrid': [1902, 'España', 'Madrid', 'Santiago Bernabéu', 'Los Merengues', 'LaLiga (España)', 'Club más laureado de Europa en la Copa de Europa/Champions League y referente histórico del fútbol mundial.'],
  'fc barcelona': [1899, 'España', 'Barcelona', 'Spotify Camp Nou', 'Culés / Blaugranas', 'LaLiga (España)', 'Emblema del fútbol asociativo y del juego de posición; conquistó múltiples Ligas y Champions League bajo su lema «Més que un club».'],
  'atletico madrid': [1903, 'España', 'Madrid', 'Riyadh Air Metropolitano', 'Colchoneros', 'LaLiga (España)', 'Tercer gigante histórico de España, célebre por su carácter combativo, títulos ligueros y conquistas de Europa League.'],
  'real betis': [1907, 'España', 'Sevilla', 'Benito Villamarín', 'Verdiblancos', 'LaLiga (España)', 'Campeón de Liga en 1935 y múltiple campeón de la Copa del Rey, respaldado por una de las aficiones más fieles de España.'],
  'real sociedad': [1909, 'España', 'San Sebastián', 'Reale Arena (Anoeta)', 'Txuri-urdin', 'LaLiga (España)', 'Bicampeón consecutivo de Liga en 1981 y 1982 y referente de cantera guipuzcoana en Zubieta.'],
  'athletic club': [1898, 'España', 'Bilbao', 'San Mamés', 'Los Leones', 'LaLiga (España)', 'Miembro fundador de LaLiga que nunca ha descendido de Primera; único en mantener su filosofía centenaria de jugadores locales.'],
  'villarreal cf': [1923, 'España', 'Villarreal', 'Estadio de la Cerámica', 'El Submarino Amarillo', 'LaLiga (España)', 'Modelo de gestión desde una pequeña localidad que conquistó la Europa League 2021 y alcanzó semifinales de Champions.'],
  'sevilla fc': [1890, 'España', 'Sevilla', 'Ramón Sánchez-Pizjuán', 'Nervionenses', 'LaLiga (España)', 'Decano del fútbol andaluz en la élite y rey indiscutible de la UEFA Europa League con siete títulos continentales.'],
  alaves: [1921, 'España', 'Vitoria-Gasteiz', 'Mendizorroza', 'El Glorioso', 'LaLiga (España)', 'Histórico club vasco que rozó la gloria continental al disputar la épica final de la Copa de la UEFA 2001 ante el Liverpool.'],
  osasuna: [1920, 'España', 'Pamplona', 'El Sadar', 'Rojillos', 'LaLiga (España)', 'Orgullo de Navarra desde 1920, famoso por el ambiente inexpugnable de El Sadar y sus dos finales de Copa del Rey.'],
  'rayo vallecano': [1924, 'España', 'Madrid (Vallecas)', 'Estadio de Vallecas', 'Franjirrojos', 'LaLiga (España)', 'Club de barrio con profunda identidad obrera y futbolística en el sur de Madrid, protagonista del famoso «Matagigantes».'],
  espanyol: [1900, 'España', 'Barcelona / Cornellà', 'RCDE Stadium', 'Periquitos', 'LaLiga (España)', 'Miembro fundador de LaLiga con cuatro Copas del Rey y dos finales europeas disputadas en su centenaria trayectoria.'],
  'celta vigo': [1923, 'España', 'Vigo', 'Balaídos', 'Celestes', 'LaLiga (España)', 'Principal referente del fútbol vigués desde la fusión de 1923, recordado por el «EuroCelta» de finales de los 90.'],
  'levante ud': [1909, 'España', 'Valencia', 'Ciutat de València', 'Granotas', 'LaLiga (España)', 'Decano del fútbol valenciano, originario del barrio marítimo del Cabanyal y campeón de la Copa de la España Libre de 1937.'],
  'girona fc': [1930, 'España', 'Girona', 'Montilivi', 'Blanc-i-vermells', 'LaLiga (España)', 'Histórico club catalán que dio el salto definitivo a la élite europea clasificando a la Champions League en 2024.'],
  'elche cf': [1923, 'España', 'Elche', 'Martínez Valero', 'Franjiverdes', 'LaLiga (España)', 'Clásico conjunto alicantino con más de dos décadas en Primera División y una recordada final de Copa en 1969.'],
  'valencia cf': [1919, 'España', 'Valencia', 'Mestalla', 'Chés', 'LaLiga (España)', 'Uno de los grandes clubes españoles por palmarés: seis Ligas, ocho Copas del Rey, Copa de la UEFA y dos finales de Champions.'],
  getafe: [1983, 'España', 'Getafe', 'Coliseum', 'Azulones', 'LaLiga (España)', 'Club del sur de Madrid que se consolidó en Primera desde 2004, alcanzando dos finales de Copa y cuartos de Copa de la UEFA.'],
  mallorca: [1916, 'España', 'Palma de Mallorca', 'Son Moix', 'Bermellones', 'LaLiga (España)', 'Campeón de la Copa del Rey en 2003 y subcampeón de la última Recopa de Europa en 1999.'],
  'real oviedo': [1926, 'España', 'Oviedo', 'Carlos Tartiere', 'Carbayones', 'LaLiga (España)', 'Histórico club asturiano nacido en 1926, cantera de figuras como Isidro Lángara y con 38 temporadas en Primera.'],
  // ES 2ª
  'racing santander': [1913, 'España', 'Santander', 'El Sardinero', 'Verdiblancos', 'Segunda División (España)', 'Miembro fundador de LaLiga en 1929 y emblema de Cantabria con más de cuarenta campañas en Primera División.'],
  'dep la coruna': [1906, 'España', 'A Coruña', 'Riazor', 'Branquiazuis', 'Segunda División (España)', 'Autor del inolvidable «SuperDépor» que conquistó LaLiga en 2000 y alcanzó las semifinales de la Champions 2004.'],
  almeria: [1989, 'España', 'Almería', 'UD Almería Stadium', 'Indálicos', 'Segunda División (España)', 'Representante del fútbol almeriense en el siglo XXI, habitual animador entre Primera y Segunda División.'],
  castellon: [1922, 'España', 'Castellón de la Plana', 'Castalia', 'Orelluts', 'Segunda División (España)', 'Centenario club castellonense con once temporadas en Primera y subcampeón de Copa en 1973.'],
  'burgos cf': [1985, 'España', 'Burgos', 'El Plantío', 'Blanquinegros', 'Segunda División (España)', 'Heredero de la tradición futbolística burgalesa, reconocido por la solidez defensiva que exhibe en El Plantío.'],
  'sd eibar': [1940, 'España', 'Eibar', 'Ipurua', 'Armeros', 'Segunda División (España)', 'Ejemplo mundial de sostenibilidad que enlazó siete temporadas seguidas en Primera desde una ciudad de 27 000 habitantes.'],
  'fc andorra': [1942, 'Andorra', 'Encamp', 'Estadi Nacional', 'Tricolors', 'Segunda División (España)', 'Decano del Principado de Andorra que compite en el sistema español desde 1948 y ganó la Copa Cataluña de 1994.'],
  'cultural leonesa': [1923, 'España', 'León', 'Reino de León', 'La Cultu', 'Segunda División (España)', 'Histórico club leonés fundado en 1923 que militó en Primera en 1955-56 y cuenta con más de un siglo de historia.'],
  'ad ceuta': [1956, 'España', 'Ceuta', 'Alfonso Murube', 'Caballas', 'Segunda División (España)', 'Principal referente del fútbol ceutí, heredero de los clubes de la ciudad autónoma que compiten en categoría nacional.'],
  'las palmas': [1949, 'España', 'Las Palmas de Gran Canaria', 'Estadio de Gran Canaria', 'Pío-pío', 'Segunda División (España)', 'Símbolo del fútbol canario nacido de la fusión de cinco clubes en 1949; subcampeón de Liga en 1969 y de Copa en 1978.'],
  leganes: [1928, 'España', 'Leganés', 'Butarque', 'Pepineros', 'Segunda División (España)', 'Club histórico del sur madrileño que dio el salto a Primera en 2016 y eliminó al Real Madrid en Copa del Rey 2018.'],
  'cordoba cf': [1954, 'España', 'Córdoba', 'Nuevo Arcángel', 'Blanquiverdes', 'Segunda División (España)', 'Conjunto referente de la campiña andaluza con nueve campañas en la máxima categoría del fútbol español.'],
  mirandes: [1927, 'España', 'Miranda de Ebro', 'Anduva', 'Jabatos', 'Segunda División (España)', 'Famoso «matagigantes» copero en España tras alcanzar dos veces las semifinales de la Copa del Rey (2012 y 2020).'],
  'granada cf': [1931, 'España', 'Granada', 'Nuevo Los Cármenes', 'Nazaríes', 'Segunda División (España)', 'Clásico club andaluz con 27 temporadas en Primera, finalista de Copa en 1959 y cuartofinalista de Europa League en 2021.'],
  'sporting gijon': [1905, 'España', 'Gijón', 'El Molinón', 'Rojiblancos', 'Segunda División (España)', 'Juega en El Molinón, el estadio más antiguo del fútbol profesional español, y fue cuna de «El Brujo» Quini.'],
  'malaga cf': [1904, 'España', 'Málaga', 'La Rosaleda', 'Boquerones', 'Segunda División (España)', 'Heredero del CD Málaga que deslumbró en Europa al alcanzar los cuartos de final de la Champions League 2012-13.'],
  'cadiz cf': [1910, 'España', 'Cádiz', 'Nuevo Mirandilla', 'Submarino Amarillo', 'Segunda División (España)', 'Uno de los clubes más carismáticos de Andalucía, recordado por «Mágico» González y su vibrante afición en el Carranza.'],
  valladolid: [1928, 'España', 'Valladolid', 'José Zorrilla', 'Pucelanos', 'Segunda División (España)', 'Club histórico castellano con más de 45 temporadas en Primera División y campeón de la Copa de la Liga en 1984.'],
  'real zaragoza': [1932, 'España', 'Zaragoza', 'La Romareda', 'Los Maños', 'Segunda División (España)', 'Posee seis Copas del Rey y la legendaria Recopa de Europa de 1995 conquistada con el gol de Nayim en París.'],
  albacete: [1940, 'España', 'Albacete', 'Carlos Belmonte', 'El Queso Mecánico', 'Segunda División (España)', 'Apodado el «Queso Mecánico» por su inolvidable ascenso y brillante fútbol en los años 90 bajo la dirección de Benito Floro.'],
  // ES 3ª
  cartagena: [1995, 'España', 'Cartagena', 'Cartagonova', 'Albinegros', 'Primera RFEF (España)', 'Continuador de la tradición futbolística cartagenera desde 1919 y protagonista reciente del fútbol de plata español.'],
  'real murcia': [1908, 'España', 'Murcia', 'Enrique Roca', 'Pimentoneros', 'Primera RFEF (España)', 'Uno de los clubes más antiguos del sureste español, campeón histórico de Segunda División en ocho ocasiones.'],
  'ud ibiza': [2015, 'España', 'Ibiza', 'Can Misses', 'Celestes', 'Primera RFEF (España)', 'Joven proyecto balear de rápido crecimiento que logró debutar en Segunda División en apenas seis años de vida.'],
  'nastic tarragona': [1886, 'España', 'Tarragona', 'Nou Estadi', 'Granas', 'Primera RFEF (España)', 'Su entidad polideportiva data de 1886; la sección de fútbol es una de las más veteranas de Cataluña y jugó en Primera.'],
  'racing ferrol': [1919, 'España', 'Ferrol', 'A Malata', 'Diablos Verdes', 'Primera RFEF (España)', 'Club centenario gallego, finalista de la Copa del Rey en 1939 y clásico histórico de la categoría de plata.'],
  'hercules cf': [1922, 'España', 'Alicante', 'José Rico Pérez', 'Herculanos', 'Primera RFEF (España)', 'Conjunto alicantino con veinte temporadas en Primera División y un quinto puesto liguero como mejor marca histórica.'],
  'sd ponferradina': [1922, 'España', 'Ponferrada', 'El Toralín', 'La Ponfe', 'Primera RFEF (España)', 'Centenario referente de El Bierzo que ha disputado diez temporadas en Segunda División en el siglo XXI.'],
  'cd lugo': [1953, 'España', 'Lugo', 'Anxo Carro', 'Albivermellos', 'Primera RFEF (España)', 'Histórico representante lucense que encadenó once temporadas consecutivas en Segunda División entre 2012 y 2023.'],
  'cd tenerife': [1912, 'España', 'Santa Cruz de Tenerife', 'Heliodoro Rodríguez López', 'Chicharreros', 'Primera RFEF (España)', 'Semifinalista de la Copa de la UEFA en 1997 y protagonista de dos recordadas definiciones ligueras ante el Real Madrid.'],
  'sd huesca': [1960, 'España', 'Huesca', 'El Alcoraz', 'Oscenses', 'Primera RFEF (España)', 'Emblema del Alto Aragón que alcanzó por primera vez la Primera División en 2018 bajo su lema «Sin reblar».'],
  eldense: [1921, 'España', 'Elda', 'Nuevo Pepico Amat', 'Azulgranas', 'Primera RFEF (España)', 'Decano de la provincia de Alicante en competiciones nacionales, fundado en 1921 y regresado a Segunda en 2023.'],
  'algeciras cf': [1909, 'España', 'Algeciras', 'Nuevo Mirador', 'Albirrojos', 'Primera RFEF (España)', 'Club centenario del Campo de Gibraltar con nueve campañas en la división de plata del fútbol español.'],
  'antequera cf': [1992, 'España', 'Antequera', 'El Maulí', 'Verdiblancos', 'Primera RFEF (España)', 'Proyecto andaluz heredero del CD Antequerano de 1939 que destaca por su fútbol asociativo en Primera RFEF.'],
  'pontevedra cf': [1941, 'España', 'Pontevedra', 'Pasarón', 'Granates', 'Primera RFEF (España)', 'Recordado por el célebre «Hai que roelo» de los años 60, cuando compitió durante seis temporadas en Primera División.'],
  'recreativo huelva': [1889, 'España', 'Huelva', 'Nuevo Colombino', 'El Decano', 'Primera RFEF (España)', 'Reconocido oficialmente como el club decano del fútbol español tras fundarse el 23 de diciembre de 1889.'],
  'marbella fc': [1997, 'España', 'Marbella', 'Dama de Noche', 'Blanquillos', 'Primera RFEF (España)', 'Representante de la Costa del Sol que mantiene viva la tradición futbolística marbellí en categoría nacional.'],
  'unionistas cf': [2013, 'España', 'Salamanca', 'Reina Sofía', 'Blanquinegros', 'Primera RFEF (España)', 'Club popular fundado por aficionados en homenaje a la extinta UD Salamanca, gestionado bajo propiedad democrática de socios.'],
  'ce sabadell': [1903, 'España', 'Sabadell', 'Nova Creu Alta', 'Arlequinados', 'Primera RFEF (España)', 'Clásico catalán de camiseta arlequinada con catorce temporadas en Primera y una final de Copa en 1935.'],
  'sestao river': [1996, 'España', 'Sestao', 'Las Llanas', 'Verdinegros', 'Primera RFEF (España)', 'Sucesor del histórico Sestao Sport de 1916 en el mítico campo vizcaíno de Las Llanas.'],
  'barakaldo cf': [1917, 'España', 'Barakaldo', 'Lasesarre', 'Fabriles', 'Primera RFEF (España)', 'Histórico club industrial vizcaíno con más de treinta temporadas disputadas en la Segunda División española.'],

  // === ITALIA (L2 / IT: 1ª, 2ª, 3ª) ===
  'as roma': [1927, 'Italia', 'Roma', 'Stadio Olimpico', 'Giallorossi', 'Serie A (Italia)', 'Tres veces campeona de la Serie A y campeona de la primera UEFA Conference League en 2022, icono de Francesco Totti.'],
  lazio: [1900, 'Italia', 'Roma', 'Stadio Olimpico', 'Biancocelesti', 'Serie A (Italia)', 'Club más antiguo de la capital italiana; conquistó dos Scudetti (1974 y 2000), la Recopa de 1999 y siete Copas Italia.'],
  'inter milan': [1908, 'Italia', 'Milán', 'Giuseppe Meazza (San Siro)', 'Nerazzurri', 'Serie A (Italia)', 'Único club italiano que jamás ha descendido de la Serie A; tricampeón de Europa y autor del triplete histórico en 2010.'],
  'ac milan': [1899, 'Italia', 'Milán', 'San Siro', 'Rossoneri', 'Serie A (Italia)', 'Segundo club con más Copas de Europa/Champions League (7) y múltiple campeón del Scudetto bajo el sello de San Siro.'],
  como: [1907, 'Italia', 'Como', 'Giuseppe Sinigaglia', 'Lariani', 'Serie A (Italia)', 'Club lombardo a orillas del lago de Como que regresó a la Serie A en 2024 tras más de dos décadas de ausencia.'],
  napoli: [1926, 'Italia', 'Nápoles', 'Diego Armando Maradona', 'Partenopei', 'Serie A (Italia)', 'Emblema del sur italiano que vivió su edad de oro con Diego Maradona (1987 y 1990) y reconquistó el Scudetto en 2023 y 2025.'],
  bologna: [1909, 'Italia', 'Bolonia', 'Renato Dall’Ara', 'Rossoblù', 'Serie A (Italia)', 'Siete veces campeón de Italia y miembro fundador de la Serie A, recordado por el «squadrone che tremare il mondo fa».'],
  juventus: [1897, 'Italia', 'Turín', 'Allianz Stadium', 'La Vecchia Signora', 'Serie A (Italia)', 'Club más laureado de Italia en campeonatos ligueros (36 Scudetti) y primero en conquistar las tres grandes copas europeas.'],
  atalanta: [1907, 'Italia', 'Bérgamo', 'Gewiss Stadium', 'La Dea', 'Serie A (Italia)', 'Cantera histórica de Lombardía que alcanzó la élite continental al conquistar la UEFA Europa League invicta en 2024.'],
  torino: [1906, 'Italia', 'Turín', 'Olimpico Grande Torino', 'Il Toro', 'Serie A (Italia)', 'Protagonista del legendario «Grande Torino» que ganó cinco ligas consecutivas en los años 40 antes de la tragedia de Superga.'],
  fiorentina: [1926, 'Italia', 'Florencia', 'Artemio Franchi', 'La Viola', 'Serie A (Italia)', 'Bicampeona de Italia (1956 y 1969), campeona de la primera Recopa de Europa en 1961 y hogar de Gabriel Batistuta.'],
  genoa: [1893, 'Italia', 'Génova', 'Luigi Ferraris', 'Il Grifone', 'Serie A (Italia)', 'Club de fútbol más antiguo en activo de Italia y ganador del primer campeonato italiano en 1898 (nueve títulos en total).'],
  cagliari: [1920, 'Italia', 'Cagliari', 'Unipol Domus', 'Rossoblù', 'Serie A (Italia)', 'Orgullo de Cerdeña que logró una hazaña memorable al ganar el Scudetto de 1970 liderado por Luigi Riva.'],
  sassuolo: [1920, 'Italia', 'Sassuolo', 'Mapei Stadium', 'Neroverdi', 'Serie A (Italia)', 'Club emiliano que ascendió desde las divisiones amateurs hasta competir con éxito durante una década en Serie A y Europa League.'],
  udinese: [1896, 'Italia', 'Údine', 'Bluenergy Stadium', 'Friulani', 'Serie A (Italia)', 'Segundo club italiano más antiguo; referente moderno de scouting internacional con presencia estable en Serie A desde 1995.'],
  parma: [1913, 'Italia', 'Parma', 'Ennio Tardini', 'Ducali', 'Serie A (Italia)', 'Potencia inolvidable de los años 90 que conquistó dos Copas de la UEFA, una Recopa y tres Copas de Italia.'],
  pisa: [1909, 'Italia', 'Pisa', 'Arena Garibaldi', 'Nerazzurri', 'Serie A (Italia)', 'Tradicional club toscano bicampeón de la Copa Mitropa y protagonista clásico entre Serie A y Serie B.'],
  verona: [1903, 'Italia', 'Verona', 'Marcantonio Bentegodi', 'Gialloblù', 'Serie A (Italia)', 'Protagonizó uno de los títulos más románticos del calcio al coronarse campeón de la Serie A en 1984-85.'],
  lecce: [1908, 'Italia', 'Lecce', 'Via del Mare', 'Salentini', 'Serie A (Italia)', 'Representante histórico de la región de Apulia, acostumbrado a luchar entre la Serie A y la Serie B desde 1985.'],
  cremonese: [1903, 'Italia', 'Cremona', 'Giovanni Zini', 'Grigiorossi', 'Serie A (Italia)', 'Club lombardo centenario que conquistó la Copa Anglo-Italiana en Wembley en 1993 y formó a Gianluca Vialli.'],
  // IT 2ª
  frosinone: [1906, 'Italia', 'Frosinone', 'Benito Stirpe', 'Ciociari', 'Serie B (Italia)', 'Principal club del Lacio meridional, estrenado en Serie A en 2015 con un estadio moderno construido sobre la afición local.'],
  monza: [1912, 'Italia', 'Monza', 'U-Power Stadium', 'Biancorossi', 'Serie B (Italia)', 'Club histórico de Lombardía que finalmente debutó en la Serie A en 2022 tras más de cuarenta campañas en Serie B.'],
  palermo: [1900, 'Italia', 'Palermo', 'Renzo Barbera', 'Rosanero', 'Serie B (Italia)', 'Emblema de Sicilia con casi treinta temporadas en Serie A y grandes campañas europeas en los años 2000.'],
  modena: [1912, 'Italia', 'Módena', 'Alberto Braglia', 'Canarini', 'Serie B (Italia)', 'Club emiliano bicampeón de la Copa Anglo-Italiana y con trece temporadas en la máxima categoría.'],
  venezia: [1907, 'Italia', 'Venecia', 'Pier Luigi Penzo', 'Lagunari', 'Serie B (Italia)', 'Famoso por jugar en el estadio isleño de Sant’Elena accesible en barco; campeón de la Coppa Italia en 1941.'],
  avellino: [1912, 'Italia', 'Avellino', 'Partenio-Lombardi', 'Lupi', 'Serie B (Italia)', 'Orgullo de Irpinia que resistió diez temporadas consecutivas en la exigente Serie A entre 1978 y 1988.'],
  padova: [1910, 'Italia', 'Padua', 'Euganeo', 'Biancoscudati', 'Serie B (Italia)', 'Uno de los clubes más antiguos del Véneto, tercero en la Serie A de 1958 bajo el mando de Nereo Rocco.'],
  pescara: [1936, 'Italia', 'Pescara', 'Adriatico', 'Delfini', 'Serie B (Italia)', 'Club abrucense célebre por el fútbol ofensivo de Zdeněk Zeman que lanzó a Verratti, Insigne e Immobile en 2012.'],
  sampdoria: [1946, 'Italia', 'Génova', 'Luigi Ferraris', 'Blucerchiati', 'Serie B (Italia)', 'Campeona del Scudetto 1991, Recopa 1990 y subcampeona de Europa en 1992 con Vialli y Mancini.'],
  brescia: [1911, 'Italia', 'Brescia', 'Mario Rigamonti', 'Rondinelle', 'Serie B (Italia)', 'Poseedor del récord de temporadas en Serie B y hogar del tramo final de la carrera de Roberto Baggio y Andrea Pirlo.'],
  cesena: [1940, 'Italia', 'Cesena', 'Dino Manuzzi', 'Cavallucci Marini', 'Serie B (Italia)', 'Histórico representante de la Romaña con trece temporadas en Serie A y participación en la Copa de la UEFA de 1976.'],
  salernitana: [1919, 'Italia', 'Salerno', 'Arechi', 'Granata', 'Serie B (Italia)', 'Club centenario de Campania famoso por la pasión desbordante de su estadio Arechi y cinco campañas en la élite.'],
  bari: [1908, 'Italia', 'Bari', 'San Nicola', 'Galletti', 'Serie B (Italia)', 'Referente de Apulia con treinta temporadas en Serie A y campeón de la Copa Mitropa en 1990.'],
  spezia: [1906, 'Italia', 'La Spezia', 'Alberto Picco', 'Aquilotti', 'Serie B (Italia)', 'Ganador del histórico campeonato de guerra de 1944 y debutante en Serie A entre 2020 y 2023.'],
  cosenza: [1914, 'Italia', 'Cosenza', 'San Vito-Gigi Marulla', 'Lupi', 'Serie B (Italia)', 'Clásico representante del fútbol calabrés, ganador de la Copa Anglo-Italiana de 1983.'],
  mantova: [1911, 'Italia', 'Mantua', 'Danilo Martelli', 'Virgiliani', 'Serie B (Italia)', 'Club lombardo que vivió su época dorada en los años 60 con siete temporadas en la Serie A.'],
  'juve stabia': [1907, 'Italia', 'Castellammare di Stabia', 'Romeo Menti', 'Vespe', 'Serie B (Italia)', 'Uno de los clubes más antiguos del sur italiano, fundado en 1907 en el golfo de Nápoles.'],
  carrarese: [1908, 'Italia', 'Carrara', 'Dei Marmi', 'Apuani', 'Serie B (Italia)', 'Centenario club toscano estrechamente ligado a la ciudad del mármol y al exportero Gianluigi Buffon.'],
  empoli: [1920, 'Italia', 'Empoli', 'Carlo Castellani', 'Azzurri', 'Serie B (Italia)', 'Reputada cantera toscana que ha formado a decenas de internacionales italianos y disputó la Copa de la UEFA 2007.'],
  catanzaro: [1929, 'Italia', 'Catanzaro', 'Nicola Ceravolo', 'Aquile del Sud', 'Serie B (Italia)', 'Primer club de Calabria en alcanzar la Serie A (1971) y finalista de la Coppa Italia en 1966.'],
  // IT 3ª
  vicenza: [1902, 'Italia', 'Vicenza', 'Romeo Menti', 'Biancorossi', 'Serie C (Italia)', 'Subcampeón de Italia en 1978 con Paolo Rossi y campeón de la Coppa Italia en 1997.'],
  benevento: [1929, 'Italia', 'Benevento', 'Ciro Vigorito', 'Stregoni', 'Serie C (Italia)', 'Club samnita que alcanzó la Serie A en 2017 por primera vez en su historia tras un doble ascenso consecutivo.'],
  catania: [1946, 'Italia', 'Catania', 'Angelo Massimino', 'Rossazzurri', 'Serie C (Italia)', 'Gran representante de Sicilia oriental con diecisiete temporadas en la Serie A italiana.'],
  ternana: [1925, 'Italia', 'Terni', 'Libero Liberati', 'Fere', 'Serie C (Italia)', 'Histórico club de Umbría que debutó en Serie A en 1972 bajo el estilo pionero del técnico Corrado Viciani.'],
  spal: [1907, 'Italia', 'Ferrara', 'Paolo Mazza', 'Biancazzurri', 'Serie C (Italia)', 'Club emiliano centenario con diecinueve campañas en Serie A y una final de Coppa Italia en 1962.'],
  ascoli: [1898, 'Italia', 'Ascoli Piceno', 'Cino e Lillo Del Duca', 'Picchio', 'Serie C (Italia)', 'Cuarto club más antiguo de Italia; completó dieciséis temporadas en Serie A con el mítico presidente Costantino Rozzi.'],
  triestina: [1918, 'Italia', 'Trieste', 'Nereo Rocco', 'Alabardati', 'Serie C (Italia)', 'Miembro fundador de la Serie A y subcampeón italiano en 1947-48 bajo la dirección de Nereo Rocco.'],
  perugia: [1905, 'Italia', 'Perugia', 'Renato Curi', 'Grifoni', 'Serie C (Italia)', 'Recordado por firmar una temporada invicta en Serie A 1978-79 (segundo puesto) y ganar la Copa Intertoto 2003.'],
  sudtirol: [1974, 'Italia', 'Bolzano', 'Druso', 'Biancorossi', 'Serie C / Serie B (Italia)', 'Referente del Alto Adigio/Tirol del Sur que logró un histórico ascenso a la Serie B en 2022.'],
  reggiana: [1919, 'Italia', 'Reggio Emilia', 'Mapei Stadium', 'Granata', 'Serie C / Serie B (Italia)', 'Tradicional club emiliano con siete temporadas en Serie A y una historia centenaria vinculada a Carlo Ancelotti.'],
  cittadella: [1973, 'Italia', 'Cittadella', 'Pier Cesare Tombolato', 'Granata', 'Serie C / Serie B (Italia)', 'Modelo de gestión familiar en el Véneto que ha rozado el ascenso a Serie A en múltiples playoffs.'],
  crotone: [1910, 'Italia', 'Crotone', 'Ezio Scida', 'Squali', 'Serie C (Italia)', 'Club calabrés que brilló al alcanzar la Serie A en 2016 y logró una permanencia épica en la última jornada.'],
  foggia: [1920, 'Italia', 'Foggia', 'Pino Zaccheria', 'Satanelli', 'Serie C (Italia)', 'Célebre por la era «Zemanlandia» en los años 90, cuando maravilló a la Serie A con su tridente ofensivo.'],
  monopoli: [1966, 'Italia', 'Monopoli', 'Vito Simone Veneziani', 'Gabbiani', 'Serie C (Italia)', 'Consolidado animador del grupo sur de la Serie C en representación de la costa adriática de Apulia.'],
  'audace cerignola': [1912, 'Italia', 'Cerignola', 'Domenico Monterisi', 'Ofantini', 'Serie C (Italia)', 'Club centenario de la provincia de Foggia que regresó al fútbol profesional italiano tras más de ochenta años.'],
  feralpisalo: [2009, 'Italia', 'Salò', 'Lino Turina', 'Leoni del Garda', 'Serie C (Italia)', 'Club del lago de Garda surgido de la fusión de 2009 que debutó en Serie B en 2023.'],
  'virtus entella': [1914, 'Italia', 'Chiavari', 'Comunale', 'Diavoli Neri', 'Serie C (Italia)', 'Club ligur fundado en honor al río Entella, habitual protagonista entre la Serie C y la Serie B.'],
  novara: [1908, 'Italia', 'Novara', 'Silvio Piola', 'Azzurri', 'Serie C (Italia)', 'Club piamontés donde brilló Silvio Piola, máximo goleador histórico de la Serie A italiana.'],
  'pro vercelli': [1892, 'Italia', 'Vercelli', 'Silvio Piola', 'Leoni', 'Serie C (Italia)', 'Gigante pionero del fútbol italiano que conquistó siete Scudetti entre 1908 y 1922.'],
  trento: [1921, 'Italia', 'Trento', 'Briamasco', 'Aquilotti', 'Serie C (Italia)', 'Histórico representante futbolístico de la región alpina del Trentino desde 1921.'],

  // === INGLATERRA (L3 / EN: 1ª, 2ª, 3ª) ===
  'arsenal fc': [1886, 'Inglaterra', 'Londres', 'Emirates Stadium', 'The Gunners', 'Premier League (Inglaterra)', 'Trece veces campeón de Inglaterra y autor de la legendaria campaña invicta «The Invincibles» en 2003-04.'],
  'manchester city': [1880, 'Inglaterra', 'Mánchester', 'Etihad Stadium', 'Citizens / Sky Blues', 'Premier League (Inglaterra)', 'Dominador reciente del fútbol inglés que coronó su historia con el triplete europeo en 2022-23.'],
  brighton: [1901, 'Inglaterra', 'Brighton & Hove', 'Amex Stadium', 'The Seagulls', 'Premier League (Inglaterra)', 'Club de la costa sur famoso por su proyecto de análisis de datos y juego ofensivo que le llevó a debutar en Europa en 2023.'],
  'liverpool fc': [1892, 'Inglaterra', 'Liverpool', 'Anfield', 'The Reds', 'Premier League (Inglaterra)', 'Club inglés con más Copas de Europa/Champions League (6) y veinte títulos de liga en el mítico Anfield.'],
  brentford: [1889, 'Inglaterra', 'Londres', 'Gtech Community Stadium', 'The Bees', 'Premier League (Inglaterra)', 'Histórico club del oeste londinense que regresó a la máxima categoría tras 74 años gracias a un modelo innovador.'],
  'leeds united': [1919, 'Inglaterra', 'Leeds', 'Elland Road', 'The Peacocks / Whites', 'Premier League (Inglaterra)', 'Tricampeón de Inglaterra y protagonista de grandes noches europeas en los años 70 y principios de los 2000.'],
  'chelsea fc': [1905, 'Inglaterra', 'Londres', 'Stamford Bridge', 'The Blues', 'Premier League (Inglaterra)', 'Bicampeón de la Champions League (2012 y 2021) y múltiple campeón de Premier League desde Stamford Bridge.'],
  'aston villa': [1874, 'Inglaterra', 'Birmingham', 'Villa Park', 'The Villans', 'Premier League (Inglaterra)', 'Miembro fundador de la Football League en 1888, siete veces campeón inglés y campeón de Europa en 1982.'],
  bournemouth: [1899, 'Inglaterra', 'Bournemouth', 'Vitality Stadium', 'The Cherries', 'Premier League (Inglaterra)', 'Club sureño que protagonizó una escalada histórica desde la cuarta categoría hasta asentarse en la Premier League.'],
  newcastle: [1892, 'Inglaterra', 'Newcastle upon Tyne', 'St James’ Park', 'The Magpies', 'Premier League (Inglaterra)', 'Cuatro veces campeón de liga y seis veces campeón de la FA Cup, impulsado por la apasionada «Toon Army».'],
  tottenham: [1882, 'Inglaterra', 'Londres', 'Tottenham Hotspur Stadium', 'Spurs', 'Premier League (Inglaterra)', 'Primer club británico en ganar un trofeo europeo (Recopa 1963) y autor del primer doblete Liga-Copa del siglo XX (1961).'],
  everton: [1878, 'Inglaterra', 'Liverpool', 'Goodison Park / Bramley-Moore', 'The Toffees', 'Premier League (Inglaterra)', 'Miembro fundador de la liga inglesa y nueve veces campeón, poseedor del récord de más temporadas en la élite inglesa.'],
  wolves: [1877, 'Inglaterra', 'Wolverhampton', 'Molineux Stadium', 'Wolves', 'Premier League (Inglaterra)', 'Club fundador de la liga inglesa y tricampeón en los años 50 cuyos duelos nocturnos inspiraron la creación de la Copa de Europa.'],
  'nottingham forest': [1865, 'Inglaterra', 'Nottingham', 'City Ground', 'The Tricky Trees', 'Premier League (Inglaterra)', 'Uno de los clubes más antiguos del mundo; bajo Brian Clough ganó la liga inglesa y dos Copas de Europa seguidas (1979 y 1980).'],
  fulham: [1879, 'Inglaterra', 'Londres', 'Craven Cottage', 'The Cottagers', 'Premier League (Inglaterra)', 'Club profesional más antiguo de Londres, asentado junto al Támesis en el icónico estadio de Craven Cottage.'],
  'man united': [1878, 'Inglaterra', 'Mánchester', 'Old Trafford', 'The Red Devils', 'Premier League (Inglaterra)', 'Veinte veces campeón de Inglaterra y tricampeón de Europa; primer club inglés en conquistar la Copa de Europa en 1968.'],
  'west ham': [1895, 'Inglaterra', 'Londres', 'London Stadium', 'The Hammers', 'Premier League (Inglaterra)', 'Cantera histórica del este de Londres que aportó pilares a la Inglaterra campeona mundial de 1966 y ganó la Conference League 2023.'],
  burnley: [1882, 'Inglaterra', 'Burnley', 'Turf Moor', 'The Clarets', 'Premier League (Inglaterra)', 'Miembro fundador de la Football League y bicampeón de Inglaterra (1921 y 1960) desde el histórico Turf Moor.'],
  sunderland: [1879, 'Inglaterra', 'Sunderland', 'Stadium of Light', 'The Black Cats', 'Premier League (Inglaterra)', 'Seis veces campeón de la liga inglesa y campeón de la FA Cup en 1973, dueño de una rivalidad ancestral en el noreste.'],
  'crystal palace': [1905, 'Inglaterra', 'Londres', 'Selhurst Park', 'The Eagles', 'Premier League (Inglaterra)', 'Emblema del sur de Londres, célebre por la atmósfera eléctrica de Selhurst Park y sus vibrantes generaciones de extremos.'],
  // EN 2ª
  middlesbrough: [1876, 'Inglaterra', 'Middlesbrough', 'Riverside Stadium', 'Boro', 'Championship (Inglaterra)', 'Club histórico del noreste inglés, campeón de la Copa de la Liga 2004 y subcampeón de la Copa de la UEFA 2006.'],
  'hull city': [1904, 'Inglaterra', 'Kingston upon Hull', 'MKM Stadium', 'The Tigers', 'Championship (Inglaterra)', 'Conjunto de Yorkshire con varias etapas en la Premier League y subcampeón de la FA Cup 2014.'],
  'stoke city': [1863, 'Inglaterra', 'Stoke-on-Trent', 'bet365 Stadium', 'The Potters', 'Championship (Inglaterra)', 'Segundo club profesional más antiguo del mundo tras Notts County, campeón de la Copa de la Liga en 1972.'],
  'ipswich town': [1878, 'Inglaterra', 'Ipswich', 'Portman Road', 'Tractor Boys', 'Championship (Inglaterra)', 'Campeón de Inglaterra en 1962 con Alf Ramsey y campeón de la Copa de la UEFA en 1981 bajo Bobby Robson.'],
  'west bromwich': [1878, 'Inglaterra', 'West Bromwich', 'The Hawthorns', 'The Baggies', 'Championship (Inglaterra)', 'Miembro fundador de la Football League, campeón de Inglaterra en 1920 y cinco veces ganador de la FA Cup.'],
  'coventry city': [1883, 'Inglaterra', 'Coventry', 'Coventry Building Society Arena', 'Sky Blues', 'Championship (Inglaterra)', 'Ganador de la inolvidable final de la FA Cup de 1987 y presencia continua en la élite inglesa durante 34 años.'],
  'birmingham city': [1875, 'Inglaterra', 'Birmingham', 'St Andrew’s', 'Blues', 'Championship (Inglaterra)', 'Dos veces campeón de la Copa de la Liga (1963 y 2011) y finalista de la Copa de Ferias en 1960 y 1961.'],
  southampton: [1885, 'Inglaterra', 'Southampton', 'St Mary’s Stadium', 'The Saints', 'Championship (Inglaterra)', 'Campeón de la FA Cup en 1976 y prolífica academia donde surgieron Alan Shearer, Gareth Bale y Matt Le Tissier.'],
  wrexham: [1864, 'Gales', 'Wrexham', 'Racecourse Ground', 'The Red Dragons', 'Championship (Inglaterra)', 'Club más antiguo de Gales y tercero más antiguo del planeta; juega en el estadio internacional más longevo del mundo.'],
  portsmouth: [1898, 'Inglaterra', 'Portsmouth', 'Fratton Park', 'Pompey', 'Championship (Inglaterra)', 'Bicampeón consecutivo de Inglaterra en 1949 y 1950 y campeón de la FA Cup en 1939 y 2008.'],
  'sheffield united': [1889, 'Inglaterra', 'Sheffield', 'Bramall Lane', 'The Blades', 'Championship (Inglaterra)', 'Campeón de Inglaterra en 1898 y cuatro veces ganador de la FA Cup desde el histórico Bramall Lane.'],
  'swansea city': [1912, 'Gales', 'Swansea', 'Swansea.com Stadium', 'The Swans', 'Championship (Inglaterra)', 'Primer club galés en disputar la Premier League (2011) y campeón de la Copa de la Liga Inglesa en 2013.'],
  'leicester city': [1884, 'Inglaterra', 'Leicester', 'King Power Stadium', 'The Foxes', 'Championship (Inglaterra)', 'Protagonista del mayor milagro del fútbol moderno al conquistar la Premier League 2015-16 contra todo pronóstico.'],
  'bristol city': [1894, 'Inglaterra', 'Bristol', 'Ashton Gate', 'The Robins', 'Championship (Inglaterra)', 'Subcampeón de la liga inglesa en 1907 y de la FA Cup en 1909, principal estandarte del suroeste de Inglaterra.'],
  'luton town': [1885, 'Inglaterra', 'Luton', 'Kenilworth Road', 'The Hatters', 'Championship (Inglaterra)', 'Primer club profesional del sur de Inglaterra en 1891 y campeón de la Copa de la Liga 1988 en Wembley.'],
  'norwich city': [1902, 'Inglaterra', 'Norwich', 'Carrow Road', 'The Canaries', 'Championship (Inglaterra)', 'Bicampeón de la Copa de la Liga (1962 y 1985) y tercero en la primera edición de la Premier League en 1993.'],
  watford: [1881, 'Inglaterra', 'Watford', 'Vicarage Road', 'The Hornets', 'Championship (Inglaterra)', 'Subcampeón de Inglaterra en 1983 y dos veces finalista de la FA Cup bajo la recordada era de Graham Taylor y Elton John.'],
  qpr: [1882, 'Inglaterra', 'Londres', 'Loftus Road', 'The Hoops', 'Championship (Inglaterra)', 'Club del oeste londinense campeón de la Copa de la Liga en 1967 y subcampeón de liga en 1976.'],
  blackburn: [1875, 'Inglaterra', 'Blackburn', 'Ewood Park', 'Rovers', 'Championship (Inglaterra)', 'Fundador de la Football League, tricampeón de liga (incluyendo la Premier 1994-95 con Alan Shearer) y seis veces ganador de FA Cup.'],
  'derby county': [1884, 'Inglaterra', 'Derby', 'Pride Park', 'The Rams', 'Championship (Inglaterra)', 'Miembro fundador de la liga y bicampeón de Inglaterra en 1972 y 1975 bajo la legendaria etapa de Brian Clough.'],
  // EN 3ª
  'charlton athletic': [1905, 'Inglaterra', 'Londres', 'The Valley', 'The Addicks', 'League One (Inglaterra)', 'Campeón de la FA Cup en 1947 y clásico club del sureste de Londres asentado en The Valley.'],
  'bolton wanderers': [1874, 'Inglaterra', 'Bolton', 'Toughsheet Community Stadium', 'The Trotters', 'League One (Inglaterra)', 'Miembro fundador de la liga en 1888 y ganador en cuatro ocasiones de la FA Cup con Nat Lofthouse.'],
  'huddersfield town': [1908, 'Inglaterra', 'Huddersfield', 'John Smith’s Stadium', 'The Terriers', 'League One (Inglaterra)', 'Primer club inglés en ganar tres títulos consecutivos de Primera División (1924, 1925 y 1926).'],
  'cardiff city': [1899, 'Gales', 'Cardiff', 'Cardiff City Stadium', 'The Bluebirds', 'League One (Inglaterra)', 'Único club no inglés que ha conquistado la FA Cup (1927), llevando el trofeo a tierras galesas.'],
  'plymouth argyle': [1886, 'Inglaterra', 'Plymouth', 'Home Park', 'The Pilgrims', 'League One (Inglaterra)', 'Histórico representante del condado de Devon, apodado «Los Peregrinos» en alusión a los colonos de 1620.'],
  'wycombe wanderers': [1887, 'Inglaterra', 'High Wycombe', 'Adams Park', 'The Chairboys', 'League One (Inglaterra)', 'Club de Buckinghamshire que coronó una larga trayectoria en el fútbol amateur antes de alcanzar el Championship en 2020.'],
  'stockport county': [1883, 'Inglaterra', 'Stockport', 'Edgeley Park', 'The Hatters', 'League One (Inglaterra)', 'Centenario club del Gran Mánchester que regresó con fuerza a las divisiones profesionales tras su etapa en ligas menores.'],
  'reading fc': [1871, 'Inglaterra', 'Reading', 'Select Car Leasing Stadium', 'The Royals', 'League One (Inglaterra)', 'Uno de los clubes ingleses más antiguos; batió récords de puntos al ascender a la Premier League en 2006 (106 pts).'],
  'preston ne': [1880, 'Inglaterra', 'Preston', 'Deepdale', 'The Lilywhites', 'League One (Inglaterra)', 'Primer campeón de la historia de la liga inglesa en 1888-89 completando la temporada invicto y logrando el doblete.'],
  'sheffield wed': [1867, 'Inglaterra', 'Sheffield', 'Hillsborough', 'The Owls', 'League One (Inglaterra)', 'Cuatro veces campeón de Inglaterra y tres veces ganador de la FA Cup, fundado originalmente como club de críquet.'],
  millwall: [1885, 'Inglaterra', 'Londres', 'The Den', 'The Lions', 'League One (Inglaterra)', 'Orgullo obrero del sureste londinense nacido junto a los astilleros y finalista de la FA Cup en 2004.'],
  blackpool: [1887, 'Inglaterra', 'Blackpool', 'Bloomfield Road', 'The Seasiders', 'League One (Inglaterra)', 'Protagonista de la legendaria «Final de Stanley Matthews» en la FA Cup de 1953 en Wembley.'],
  barnsley: [1887, 'Inglaterra', 'Barnsley', 'Oakwell', 'The Tykes', 'League One (Inglaterra)', 'Campeón de la FA Cup en 1912 y clásico club minero de South Yorkshire con presencia habitual en el Championship.'],
  'leyton orient': [1881, 'Inglaterra', 'Londres', 'Brisbane Road', 'The O’s', 'League One (Inglaterra)', 'Segundo club profesional más antiguo de Londres, célebre por sus 189 futbolistas que sirvieron en la I Guerra Mundial.'],
  'lincoln city': [1884, 'Inglaterra', 'Lincoln', 'LNER Stadium', 'The Imps', 'League One (Inglaterra)', 'Club histórico de Lincolnshire que en 2017 se convirtió en el primer equipo amateur en 103 años en llegar a cuartos de FA Cup.'],
  'peterborough utd': [1934, 'Inglaterra', 'Peterborough', 'London Road', 'The Posh', 'League One (Inglaterra)', 'Famoso por su vocación ofensiva y su capacidad para descubrir goleadores rumbo a la Premier League.'],
  'rotherham utd': [1925, 'Inglaterra', 'Rotherham', 'New York Stadium', 'The Millers', 'League One (Inglaterra)', 'Club de South Yorkshire bicampeón del EFL Trophy en Wembley y finalista de la primera Copa de la Liga en 1961.'],
  'wigan athletic': [1932, 'Inglaterra', 'Wigan', 'Brick Community Stadium', 'The Latics', 'League One (Inglaterra)', 'Protagonizó una de las mayores gestas coperas al vencer al Manchester City para ganar la FA Cup 2013.'],
  'mansfield town': [1897, 'Inglaterra', 'Mansfield', 'Field Mill', 'The Stags', 'League One (Inglaterra)', 'Juega en Field Mill, uno de los estadios en uso continuado más antiguos del mundo desde 1861.'],
  'exeter city': [1901, 'Inglaterra', 'Exeter', 'St James Park', 'The Grecians', 'League One (Inglaterra)', 'Club propiedad de sus aficionados que disputó en 1914 el primer partido internacional de la historia ante la selección de Brasil.'],

  // === ALEMANIA (L4 / DE: 1ª, 2ª, 3ª) ===
  'bayern munich': [1900, 'Alemania', 'Múnich', 'Allianz Arena', 'Die Roten', 'Bundesliga (Alemania)', 'Gigante absoluto de Alemania con más de treinta ligas y seis Copas de Europa/Champions League, incluyendo dos tripletes.'],
  'b dortmund': [1909, 'Alemania', 'Dortmund', 'Signal Iduna Park', 'Die Schwarzgelben', 'Bundesliga (Alemania)', 'Campeón de la Champions League en 1997 y ocho veces campeón alemán, célebre por el «Muro Amarillo» de su estadio.'],
  'rb leipzig': [2009, 'Alemania', 'Leipzig', 'Red Bull Arena', 'Die Roten Bullen', 'Bundesliga (Alemania)', 'Club sajón de meteórico ascenso hasta la Bundesliga, bicampeón de la DFB-Pokal y semifinalista de Champions 2020.'],
  'sc freiburg': [1904, 'Alemania', 'Friburgo', 'Europa-Park Stadion', 'Breisgau-Brasilianer', 'Bundesliga (Alemania)', 'Referente de estabilidad e identidad formativa en la Selva Negra alemana, habitual en competiciones europeas.'],
  'b leverkusen': [1904, 'Alemania', 'Leverkusen', 'BayArena', 'Die Werkself', 'Bundesliga (Alemania)', 'Campeón de la Copa de la UEFA 1988 y autor de la histórica Bundesliga invicta 2023-24 junto a la DFB-Pokal.'],
  'werder bremen': [1899, 'Alemania', 'Bremen', 'Weserstadion', 'Die Grün-Weißen', 'Bundesliga (Alemania)', 'Cuatro veces campeón de Alemania, campeón de la Recopa de Europa 1992 y club histórico de la Bundesliga.'],
  'e frankfurt': [1899, 'Alemania', 'Fráncfort', 'Deutsche Bank Park', 'Die Adler', 'Bundesliga (Alemania)', 'Finalista de la Copa de Europa 1960 y bicampeón de la Copa de la UEFA / Europa League (1980 y 2022).'],
  'vfb stuttgart': [1893, 'Alemania', 'Stuttgart', 'MHPArena', 'Die Schwaben', 'Bundesliga (Alemania)', 'Cinco veces campeón de Alemania y cantera de élite mundial donde se formaron Klinsmann, Kimmich y Musiala.'],
  'fc koln': [1948, 'Alemania', 'Colonia', 'RheinEnergieStadion', 'Die Geißböcke', 'Bundesliga (Alemania)', 'Primer campeón de la historia de la Bundesliga en 1964 y tres veces campeón de Alemania, con su cabra Hennes como símbolo.'],
  hoffenheim: [1899, 'Alemania', 'Sinsheim', 'PreZero Arena', 'Kraichgauer', 'Bundesliga (Alemania)', 'De origen centenario como club de aldea en Baden, irrumpió en 2008 en la Bundesliga y debutó en Champions en 2018.'],
  'mainz 05': [1905, 'Alemania', 'Maguncia', 'Mewa Arena', 'Die Nullfünfer', 'Bundesliga (Alemania)', 'Club renano célebre por lanzar las carreras técnicas de Jürgen Klopp y Thomas Tuchel hacia la élite mundial.'],
  augsburg: [1907, 'Alemania', 'Augsburgo', 'WWK Arena', 'Fuggerstädter', 'Bundesliga (Alemania)', 'Estable representante de Suabia en la Bundesliga desde 2011; cuna futbolística de Helmut Haller y Bernd Schuster.'],
  'hamburger sv': [1887, 'Alemania', 'Hamburgo', 'Volksparkstadion', 'Der Dino', 'Bundesliga (Alemania)', 'Seis veces campeón alemán y campeón de la Copa de Europa en 1983, único club que estuvo 55 años seguidos en la Bundesliga.'],
  wolfsburg: [1945, 'Alemania', 'Wolfsburgo', 'Volkswagen Arena', 'Die Wölfe', 'Bundesliga (Alemania)', 'Campeón de la Bundesliga 2008-09 con Grafite y Džeko y ganador de la DFB-Pokal en 2015.'],
  'm gladbach': [1900, 'Alemania', 'Mönchengladbach', 'Borussia-Park', 'Die Fohlen', 'Bundesliga (Alemania)', 'Dominó Alemania en los años 70 junto al Bayern ganando cinco Bundesligas y dos Copas de la UEFA.'],
  'union berlin': [1966, 'Alemania', 'Berlín', 'An der Alten Försterei', 'Die Eisernen', 'Bundesliga (Alemania)', 'Club de culto de Berlín Este cuyos hinchas reconstruyeron el estadio con sus propias manos antes de llegar a la Champions.'],
  heidenheim: [1846, 'Alemania', 'Heidenheim', 'Voith-Arena', 'FCH', 'Bundesliga (Alemania)', 'Entidad polideportiva fundada en 1846 que culminó un ascenso desde las categorías regionales hasta Europa en 2024.'],
  'st pauli': [1910, 'Alemania', 'Hamburgo', 'Millerntor-Stadion', 'Kiezkicker', 'Bundesliga (Alemania)', 'Club emblemático del puerto de Hamburgo conocido mundialmente por su cultura alternativa y su símbolo pirata.'],
  // DE 2ª
  'hertha bsc': [1892, 'Alemania', 'Berlín', 'Olympiastadion', 'Die Alte Dame', '2. Bundesliga (Alemania)', 'Miembro fundador de la DFB y de la Bundesliga, bicampeón alemán en 1930 y 1931 en la capital germana.'],
  'sc paderborn': [1907, 'Alemania', 'Paderborn', 'Home Deluxe Arena', 'SCP', '2. Bundesliga (Alemania)', 'Club de Westfalia reconocido por su apuesta ofensiva que le permitió alcanzar dos veces la 1. Bundesliga.'],
  'sv elversberg': [1907, 'Alemania', 'Spiesen-Elversberg', 'Waldstadion Kaiserlinde', 'Die Elv', '2. Bundesliga (Alemania)', 'Modesto club del Sarre fundado en 1907 que sorprendió al fútbol alemán al encadenar ascensos hasta la 2. Bundesliga.'],
  'fc nurnberg': [1900, 'Alemania', 'Núremberg', 'Max-Morlock-Stadion', 'Der Club', '2. Bundesliga (Alemania)', 'Histórico «Rekordmeister» durante décadas con nueve títulos de campeón alemán y cuatro DFB-Pokal.'],
  'fc magdeburg': [1965, 'Alemania', 'Magdeburgo', 'Avnet Arena', 'FCM', '2. Bundesliga (Alemania)', 'Único club de la antigua Alemania Oriental que conquistó un título europeo: la Recopa de Europa de 1974 ante el Milan.'],
  'arminia bielefeld': [1905, 'Alemania', 'Bielefeld', 'SchücoArena', 'Die Arminen', '2. Bundesliga (Alemania)', 'Tradicional club de Westfalia Oriental conocido como el «equipo ascensor» por sus ocho ascensos a la máxima categoría.'],
  'schalke 04': [1904, 'Alemania', 'Gelsenkirchen', 'Veltins-Arena', 'Die Knappen', '2. Bundesliga (Alemania)', 'Siete veces campeón de Alemania y campeón de la Copa de la UEFA 1997, orgullo minero de la cuenca del Ruhr.'],
  'dynamo dresden': [1953, 'Alemania', 'Dresde', 'Rudolf-Harbig-Stadion', 'SGD', '2. Bundesliga (Alemania)', 'Ocho veces campeón de la Alemania Oriental y poseedor de una de las hinchadas más numerosas del país.'],
  'preussen munster': [1906, 'Alemania', 'Münster', 'Preußenstadion', 'Die Adler', '2. Bundesliga (Alemania)', 'Miembro fundador de la Bundesliga en 1963 y uno de los clubes históricos de Renania del Norte-Westfalia.'],
  'vfl bochum': [1848, 'Alemania', 'Bochum', 'Vonovia Ruhrstadion', 'Die Unabsteigbaren', '2. Bundesliga (Alemania)', 'Su asociación matriz data de 1848, siendo una de las instituciones deportivas más antiguas de Alemania.'],
  'darmstadt 98': [1898, 'Alemania', 'Darmstadt', 'Merck-Stadion am Böllenfalltor', 'Die Lilien', '2. Bundesliga (Alemania)', 'Histórico club de Hesse con varias etapas heroicas en la 1. Bundesliga respaldado por el Böllenfalltor.'],
  'f dusseldorf': [1895, 'Alemania', 'Düsseldorf', 'Merkur Spiel-Arena', 'F95', '2. Bundesliga (Alemania)', 'Campeón de Alemania en 1933, bicampeón de la DFB-Pokal y subcampeón de la Recopa de Europa en 1979 ante el Barcelona.'],
  essen: [1907, 'Alemania', 'Essen', 'Stadion an der Hafenstraße', 'RWE', '2. Bundesliga / 3. Liga (Alemania)', 'Campeón de Alemania en 1955 con Helmut Rahn y ganador de la Copa de Alemania de 1953 en el corazón del Ruhr.'],
  'karlsruher sc': [1894, 'Alemania', 'Karlsruhe', 'BBBank Wildpark', 'KSC', '2. Bundesliga (Alemania)', 'Bicampeón de la DFB-Pokal (1955 y 1956) y cantera de Oliver Kahn, Mehmet Scholl y Jens Nowotny.'],
  kaiserslautern: [1900, 'Alemania', 'Kaiserslautern', 'Fritz-Walter-Stadion', 'Die Roten Teufel', '2. Bundesliga (Alemania)', 'Cuatro veces campeón alemán; único equipo en ganar la Bundesliga recién ascendido (1998) y hogar de Fritz Walter.'],
  'hannover 96': [1896, 'Alemania', 'Hannover', 'Heinz von Heiden Arena', 'Die Roten', '2. Bundesliga (Alemania)', 'Bicampeón alemán (1938 y 1954) y ganador de la DFB-Pokal en 1992 siendo equipo de segunda división.'],
  'greuther furth': [1903, 'Alemania', 'Fürth', 'Sportpark Ronhof', 'Kleeblätter', '2. Bundesliga (Alemania)', 'Tricampeón alemán en la era clásica (1914, 1926 y 1929) y líder histórico de la tabla acumulada de la 2. Bundesliga.'],
  'holstein kiel': [1900, 'Alemania', 'Kiel', 'Holstein-Stadion', 'Die Störche', '2. Bundesliga (Alemania)', 'Campeón de Alemania en 1912 y primer club de Schleswig-Holstein en alcanzar la Bundesliga moderna en 2024.'],
  // DE 3ª
  '1860 munchen': [1860, 'Alemania', 'Múnich', 'Grünwalder Stadion', 'Die Löwen', '3. Liga (Alemania)', 'Miembro fundador de la Bundesliga, campeón alemán en 1966 y subcampeón de la Recopa de Europa en 1965.'],
  'hansa rostock': [1965, 'Alemania', 'Rostock', 'Ostseestadion', 'Kogge', '3. Liga (Alemania)', 'Último campeón de la liga de Alemania Oriental (1991) y estandarte futbolístico de la costa báltica.'],
  '1 fc saarbrucken': [1903, 'Alemania', 'Sarrebruck', 'Ludwigsparkstadion', 'Molschder', '3. Liga (Alemania)', 'Fundador de la Bundesliga en 1963 y participante de la primera Copa de Europa de la historia en 1955-56.'],
  'energie cottbus': [1966, 'Alemania', 'Cottbus', 'LEAG Energie Stadion', 'FCE', '3. Liga (Alemania)', 'Subcampeón de la DFB-Pokal en 1997 y protagonista de seis temporadas en la máxima categoría alemana.'],
  'vfl osnabruck': [1899, 'Alemania', 'Osnabrück', 'Bremer Brücke', 'Lila-Weiß', '3. Liga (Alemania)', 'Clásico club de Baja Sajonia poseedor de un estadio famoso por la cercanía de sus gradas al césped.'],
  'wehen wiesbaden': [1926, 'Alemania', 'Wiesbaden', 'Brita-Arena', 'SVWW', '3. Liga (Alemania)', 'Club de Hesse que alterna presencias entre la 2. Bundesliga y la 3. Liga desde 2007.'],
  'ingolstadt 04': [2004, 'Alemania', 'Ingolstadt', 'Audi-Sportpark', 'Die Schanzer', '3. Liga (Alemania)', 'Nacido de la fusión de dos clubes locales en 2004; alcanzó la 1. Bundesliga entre 2015 y 2017.'],
  'e braunschweig': [1895, 'Alemania', 'Brunswick', 'Eintracht-Stadion', 'Die Löwen', '3. Liga / 2. Bundesliga (Alemania)', 'Campeón de la Bundesliga en 1967 y primer equipo alemán en lucir publicidad comercial en su camiseta en 1973.'],
  'ssv ulm': [1846, 'Alemania', 'Ulm', 'Donaustadion', 'Die Spatzen', '3. Liga (Alemania)', 'Una de las asociaciones deportivas más antiguas de Alemania, con pasado en la 1. Bundesliga en 1999-2000.'],
  'jahn regensburg': [1889, 'Alemania', 'Ratisbona', 'Jahnstadion', 'Die Jahnelf', '3. Liga (Alemania)', 'Tradicional club bávaro a orillas del Danubio con múltiples etapas en la segunda categoría alemana.'],
  'msv duisburg': [1902, 'Alemania', 'Duisburgo', 'Schauinsland-Reisen-Arena', 'Die Zebras', '3. Liga (Alemania)', 'Fundador de la Bundesliga en 1963, subcampeón en 1964 y cuatro veces finalista de la Copa de Alemania.'],
  'erzgebirge aue': [1946, 'Alemania', 'Aue-Bad Schlema', 'Erzgebirgsstadion', 'Die Veilchen', '3. Liga (Alemania)', 'Tricampeón de Alemania Oriental en los años 50 (como Wismut) y orgullo minero de los Montes Metálicos.'],
  'waldhof mannheim': [1907, 'Alemania', 'Mannheim', 'Carl-Benz-Stadion', 'Buwe', '3. Liga (Alemania)', 'Club obrero de Baden-Wurtemberg con siete campañas en la Bundesliga y cuna de Sepp Herberger.'],
  'alemannia aachen': [1900, 'Alemania', 'Aquisgrán', 'Tivoli', 'Kartoffelkäfer', '3. Liga (Alemania)', 'Subcampeón de la Bundesliga en 1969 y tres veces finalista de la DFB-Pokal desde el histórico Tivoli.'],
  'viktoria koln': [1904, 'Alemania', 'Colonia', 'Sportpark Höhenberg', 'Viktoria', '3. Liga (Alemania)', 'Club de la orilla derecha del Rin en Colonia con raíces que se remontan al FC Germania Kalk de 1904.'],
  'sc verl': [1924, 'Alemania', 'Verl', 'Sportclub Arena', 'Sportclub', '3. Liga (Alemania)', 'Compacto club de Westfalia que compite con solidez en el fútbol profesional alemán de tercera categoría.'],
  'sv sandhausen': [1916, 'Alemania', 'Sandhausen', 'GP Stadion am Hardtwald', 'SVS', '3. Liga (Alemania)', 'Club de un municipio de 15 000 habitantes que resistió once temporadas consecutivas en la 2. Bundesliga.'],
  unterhaching: [1925, 'Alemania', 'Unterhaching', 'Sportpark Unterhaching', 'Die Vorstädter', '3. Liga (Alemania)', 'Modesto club vecino de Múnich recordado por sus dos temporadas en la élite de la Bundesliga (1999-2001).'],

  // === PAÍSES BAJOS (L5 / NL: 1ª, 2ª, 3ª) ===
  'psv eindhoven': [1913, 'Países Bajos', 'Eindhoven', 'Philips Stadion', 'Boeren', 'Eredivisie (Países Bajos)', 'Nacido entre empleados de Philips; campeón de la Copa de Europa en 1988 completando el triplete con Guus Hiddink.'],
  ajax: [1900, 'Países Bajos', 'Ámsterdam', 'Johan Cruyff Arena', 'De Godenzonen', 'Eredivisie (Países Bajos)', 'Club más laureado de los Países Bajos con cuatro Copas de Europa/Champions y templo del Fútbol Total de Johan Cruyff.'],
  feyenoord: [1908, 'Países Bajos', 'Róterdam', 'De Kuip', 'De Stadionclub', 'Eredivisie (Países Bajos)', 'Primer club neerlandés en conquistar la Copa de Europa (1970) y doble campeón de la Copa de la UEFA (1974 y 2002).'],
  'az alkmaar': [1967, 'Países Bajos', 'Alkmaar', 'AFAS Stadion', 'Kaaskoppen', 'Eredivisie (Países Bajos)', 'Bicampeón de la Eredivisie (1981 y 2009) y finalista de la Copa de la UEFA 1981 con una reconocida academia juvenil.'],
  'fc twente': [1965, 'Países Bajos', 'Enschede', 'De Grolsch Veste', 'The Tukkers', 'Eredivisie (Países Bajos)', 'Campeón de la Eredivisie en 2010 y subcampeón de la Copa de la UEFA en 1975.'],
  heerenveen: [1920, 'Países Bajos', 'Heerenveen', 'Abe Lenstra Stadion', 'De Superfriezen', 'Eredivisie (Países Bajos)', 'Orgullo de Frisia que luce los nenúfares de su bandera regional y ganó la Copa KNVB en 2009.'],
  'fortuna sittard': [1968, 'Países Bajos', 'Sittard', 'Fortuna Sittard Stadion', 'Fortunezen', 'Eredivisie (Países Bajos)', 'Primer club profesional de los Países Bajos (1954 como Fortuna 54) y ganador de dos Copas KNVB.'],
  'go ahead eagles': [1902, 'Países Bajos', 'Deventer', 'De Adelaarshorst', 'Kowet', 'Eredivisie (Países Bajos)', 'Cuatro veces campeón de liga antes de la era profesional y clásico club inglés en espíritu junto al río IJssel.'],
  groningen: [1971, 'Países Bajos', 'Groninga', 'Euroborg', 'Trots van het Noorden', 'Eredivisie (Países Bajos)', 'Referente del norte neerlandés que formó a Ronald Koeman, Arjen Robben y Virgil van Dijk, y ganó la Copa 2015.'],
  utrecht: [1970, 'Países Bajos', 'Utrecht', 'Stadion Galgenwaard', 'Domstedelingen', 'Eredivisie (Países Bajos)', 'Único club fuera del «Top 3» neerlandés que jamás ha descendido de la Eredivisie desde su fundación en 1970.'],
  excelsior: [1902, 'Países Bajos', 'Róterdam', 'Van Donge & De Roo Stadion', 'Kralingers', 'Eredivisie (Países Bajos)', 'Club centenario de Róterdam pionero del fútbol de barrio neerlandés con frecuentes campañas en la Eredivisie.'],
  'sparta rotterdam': [1888, 'Países Bajos', 'Róterdam', 'Het Kasteel', 'Kasteelheren', 'Eredivisie (Países Bajos)', 'Club de fútbol profesional más antiguo de los Países Bajos y seis veces campeón nacional desde su mítico «Castillo».'],
  'nec nijmegen': [1900, 'Países Bajos', 'Nimega', 'Goffertstadion', 'NEC', 'Eredivisie (Países Bajos)', 'Histórico club de Güeldres con cinco finales de la Copa KNVB disputadas y presencias en competición europea.'],
  'pec zwolle': [1910, 'Países Bajos', 'Zwolle', 'MAC³PARK Stadion', 'Blauwvingers', 'Eredivisie (Países Bajos)', 'Campeón inolvidable de la Copa KNVB 2014 tras golear 5-1 al Ajax en De Kuip y ganador de la Supercopa ese año.'],
  'sc telstar': [1963, 'Países Bajos', 'Velsen-Zuid', 'BUKO Stadion', 'De Witte Leeuwen', 'Eredivisie (Países Bajos)', 'Club costero bautizado en honor al primer satélite de comunicaciones lanzado en 1962; cuna de Louis van Gaal.'],
  'heracles almelo': [1903, 'Países Bajos', 'Almelo', 'Asito Stadion', 'Heraclieden', 'Eredivisie (Países Bajos)', 'Bicampeón de los Países Bajos en 1927 y 1941, consolidado en la máxima división durante el siglo XXI.'],
  'fc volendam': [1977, 'Países Bajos', 'Volendam', 'Kras Stadion', 'Het Andere Oranje', 'Eredivisie (Países Bajos)', 'Famoso equipo del pueblo pesquero con orígenes en 1920, recordado como la cantera inagotable de Wim Jonk y los hermanos Mühren.'],
  'nac breda': [1912, 'Países Bajos', 'Breda', 'Rat Verlegh Stadion', 'De Parel van het Zuiden', 'Eredivisie (Países Bajos)', 'Campeón nacional en 1921 y campeón de Copa en 1973, famoso por la célebre «Noche de NAC» y su fiel hinchada.'],
  // NL 2ª
  'sc cambuur': [1964, 'Países Bajos', 'Leeuwarden', 'Kooi Stadion', 'Geel-Blauwen', 'Eerste Divisie (Países Bajos)', 'Representante de la capital de Frisia, protagonista de intensos derbis regionales y nueve temporadas en Eredivisie.'],
  'jong az': [1967, 'Países Bajos', 'Alkmaar / Wijdewormer', 'AFAS Trainingscomplex', 'Jong AZ', 'Eerste Divisie (Países Bajos)', 'Filial sub-23 del AZ Alkmaar, cuna de la generación campeona de la UEFA Youth League 2023.'],
  'quick boys': [1920, 'Países Bajos', 'Katwijk aan Zee', 'Nieuw Zuid', 'Blauwwitten', 'Tweede / Eerste Divisie (Países Bajos)', 'Uno de los clubes amateur de mayor tradición e hinchada de los Países Bajos en la costa de Holanda Meridional.'],
  'de graafschap': [1954, 'Países Bajos', 'Doetinchem', 'De Vijverberg', 'Superboeren', 'Eerste Divisie (Países Bajos)', 'Emblemático club de la región de Achterhoek con más de veinte temporadas en la Eredivisie.'],
  'fc emmen': [1925, 'Países Bajos', 'Emmen', 'De Oude Meerdijk', 'Drenten', 'Eerste Divisie (Países Bajos)', 'Primer club de la provincia de Drenthe que alcanzó la Eredivisie (2018) en toda la historia del fútbol neerlandés.'],
  'vvv venlo': [1903, 'Países Bajos', 'Venlo', 'De Koel', 'The Good Old', 'Eerste Divisie (Países Bajos)', 'Histórico club limburgués campeón de la Copa KNVB en 1959 y catapulta hacia Europa de Keisuke Honda.'],
  'fc eindhoven': [1909, 'Países Bajos', 'Eindhoven', 'Jan Louwers Stadion', 'Blauwwitten', 'Eerste Divisie (Países Bajos)', 'Campeón de los Países Bajos en 1954 y rival ciudadano original del PSV en la ciudad de Eindhoven.'],
  'fc den bosch': [1965, 'Países Bajos', 'Bolduque', 'De Vliert', 'Blue White Dragons', 'Eerste Divisie (Países Bajos)', 'Club de Brabante donde se forjó Ruud van Nistelrooy, con cuatro etapas en la Eredivisie.'],
  'jong ajax': [1900, 'Países Bajos', 'Ámsterdam', 'De Toekomst', 'Jong Ajax', 'Eerste Divisie (Países Bajos)', 'Equipo reserva de la célebre academia de De Toekomst; campeón de la Eerste Divisie en 2017-18.'],
  'jong psv': [1913, 'Países Bajos', 'Eindhoven', 'De Herdgang', 'Jong PSV', 'Eerste Divisie (Países Bajos)', 'Filial sub-23 del PSV Eindhoven que compite en la categoría de plata desde 2013 formando talentos internacionales.'],
  'willem ii': [1896, 'Países Bajos', 'Tilburgo', 'Koning Willem II Stadion', 'Tricolores', 'Eerste Divisie (Países Bajos)', 'Tricampeón de los Países Bajos (1916, 1952 y 1955) y primer campeón del fútbol profesional neerlandés en 1955.'],
  'ado den haag': [1905, 'Países Bajos', 'La Haya', 'Bingoal Stadion', 'De Residentieclub', 'Eerste Divisie (Países Bajos)', 'Bicampeón de liga (1942 y 1943) y bicampeón de la Copa KNVB en la capital administrativa del país.'],
  'jong fc utrecht': [1970, 'Países Bajos', 'Utrecht', 'Zoudenbalch', 'Jong Utrecht', 'Eerste Divisie (Países Bajos)', 'Conjunto filial del FC Utrecht integrado en la Eerste Divisie desde 2016 para foguear a sus jóvenes promesas.'],
  'almere city': [2001, 'Países Bajos', 'Almere', 'Yanmar Stadion', 'Zwarte Schapen', 'Eerste Divisie (Países Bajos)', 'Club más joven del fútbol profesional neerlandés que logró su histórico debut en Eredivisie en 2023.'],
  'roda jc': [1962, 'Países Bajos', 'Kerkrade', 'Parkstad Limburg', 'Koempels', 'Eerste Divisie (Países Bajos)', 'Orgullo de la cuenca minera de Limburgo, bicampeón de Copa (1997 y 2000) y subcampeón liguero en 1995.'],
  'mvv maastricht': [1902, 'Países Bajos', 'Maastricht', 'De Geusselt', 'Sterrendragers', 'Eerste Divisie (Países Bajos)', 'Centenario representante de Maastricht con 36 temporadas en la máxima división neerlandesa.'],
  'fc dordrecht': [1883, 'Países Bajos', 'Dordrecht', 'M-Scores Stadion', 'Schapenkoppen', 'Eerste Divisie (Países Bajos)', 'Uno de los clubes más antiguos del país, ganador de la Copa de los Países Bajos en 1914 y 1932.'],
  'rkc waalwijk': [1940, 'Países Bajos', 'Waalwijk', 'Mandemakers Stadion', 'Geelblauwen', 'Eerste Divisie (Países Bajos)', 'Tradicional club de Brabante Septentrional que ha disputado cerca de treinta temporadas en la Eredivisie.'],
  // NL 3ª
  'afc amsterdam': [1895, 'Países Bajos', 'Ámsterdam', 'Sportpark Goed Genoeg', 'The Reds', 'Tweede Divisie (Países Bajos)', 'Club histórico del sur de Ámsterdam fundado en 1895 y campeón de la Tweede Divisie neerlandesa.'],
  'sv spakenburg': [1931, 'Países Bajos', 'Spakenburg', 'De Westmaat', 'De Blauwen', 'Tweede Divisie (Países Bajos)', 'Gigante del fútbol amateur neerlandés, semifinalista histórico de la Copa KNVB en 2023 tras eliminar a dos clubes de Eredivisie.'],
  'vv katwijk': [1939, 'Países Bajos', 'Katwijk', 'De Krom', 'Kattukers', 'Tweede Divisie (Países Bajos)', 'Múltiple campeón absoluto del fútbol amateur nacional y bicampeón de la Tweede Divisie en 2022 y 2023.'],
  'rijnsburgse boys': [1930, 'Países Bajos', 'Rijnsburg', 'Middelmors', 'De Uien', 'Tweede Divisie (Países Bajos)', 'Club tradicional de Holanda Meridional conocido por su potente ofensiva y gran rivalidad en el municipio de Katwijk.'],
  'de treffers': [1919, 'Países Bajos', 'Groesbeek', 'Sportpark Zuid', 'De Rood-Zwarten', 'Tweede Divisie (Países Bajos)', 'Uno de los clubes dominicales más laureados del fútbol no profesional neerlandés desde 1919.'],
  'hhc hardenberg': [1954, 'Países Bajos', 'Hardenberg', 'De Boshoek', 'Oranje-Zwart', 'Tweede Divisie (Países Bajos)', 'Referente de Overijssel en la Tweede Divisie desde la refundación de la categoría en 2016.'],
  'koninklijke hfc': [1879, 'Países Bajos', 'Haarlem', 'Spanjaardslaan', 'De Koninklijke', 'Tweede Divisie (Países Bajos)', 'Primer club de fútbol fundado en los Países Bajos en 1879 por Pim Mulier y tres veces campeón de la Copa KNVB.'],
  vitesse: [1892, 'Países Bajos', 'Arnhem', 'GelreDome', 'Vitas', 'Eerste / Tweede Divisie (Países Bajos)', 'Segundo club profesional más antiguo de los Países Bajos y campeón de la Copa KNVB en 2017.'],
  'helmond sport': [1967, 'Países Bajos', 'Helmond', 'GS Staalwerken Stadion', 'Kattenmeppers', 'Eerste Divisie (Países Bajos)', 'Clásico conjunto de Brabante con dos temporadas en la Eredivisie y una final de Copa KNVB en 1985.'],
  'top oss': [1928, 'Países Bajos', 'Oss', 'Frans Heesen Stadion', 'TOP', 'Eerste Divisie (Países Bajos)', 'Histórico club de Brabante Septentrional asentado en la división de plata desde los años 90.'],
  ijsselmeervogels: [1932, 'Países Bajos', 'Spakenburg', 'De Westmaat', 'De Rooien', 'Tweede Divisie (Países Bajos)', 'Club amateur más laureado de los Países Bajos con siete campeonatos nacionales absolutos.'],
  'gvvv veenendaal': [1947, 'Países Bajos', 'Veenendaal', 'Sportpark Panhuis', 'De Blauwen', 'Tweede Divisie (Países Bajos)', 'Animador tradicional de la provincia de Utrecht en la Tweede Divisie neerlandesa.'],
  'kozakken boys': [1932, 'Países Bajos', 'Werkendam', 'De Zwaaier', 'De Boys', 'Tweede Divisie (Países Bajos)', 'Club nombrado en recuerdo de los cosacos que liberaron la localidad en 1813; referente de la Tweede Divisie.'],
  barendrecht: [1926, 'Países Bajos', 'Barendrecht', 'De Bongerd', 'BVV', 'Tweede Divisie (Países Bajos)', 'Fuerte club del área metropolitana de Róterdam, campeón nacional de sábado en 2010.'],
  'excelsior maassluis': [1918, 'Países Bajos', 'Maassluis', 'Dijkpolder', 'Tricolores', 'Tweede Divisie (Países Bajos)', 'Centenario representante de Holanda Meridional, campeón nacional amateur en 2016.'],
  'rkav volendam': [1920, 'Países Bajos', 'Volendam', 'Hein Koning Stadion', 'De Palingboeren', 'Tweede Divisie (Países Bajos)', 'Rama amateur original de 1920 de la gran escuela futbolística del puerto de Volendam.'],
  'jong sparta': [1888, 'Países Bajos', 'Róterdam', 'Sportcomplex Nieuw Terbregge', 'Jong Sparta', 'Tweede Divisie (Países Bajos)', 'Equipo filial del histórico Sparta Rotterdam, protagonista habitual de la Tweede Divisie.'],
  'jong almere city': [2001, 'Países Bajos', 'Almere', 'Yanmar Stadion', 'Jong Almere', 'Tweede Divisie (Países Bajos)', 'Cantera y filial sub-23 del Almere City, consolidado en la tercera categoría neerlandesa.'],

  // === FRANCIA (L6 / FR: 1ª, 2ª, 3ª) ===
  psg: [1970, 'Francia', 'París', 'Parc des Princes', 'Les Parisiens', 'Ligue 1 (Francia)', 'Club más laureado de Francia, dominador de la Ligue 1 moderna y campeón de la Recopa de Europa en 1996 y de la Champions 2025.'],
  marseille: [1899, 'Francia', 'Marsella', 'Stade Vélodrome', 'L’OM / Phocéens', 'Ligue 1 (Francia)', 'Primer club francés en conquistar la UEFA Champions League (1993) y dueño de nueve campeonatos de liga y diez Copas de Francia.'],
  'ogc nice': [1904, 'Francia', 'Niza', 'Allianz Riviera', 'Les Aiglons', 'Ligue 1 (Francia)', 'Cuatro veces campeón de Francia en los años 50 y ganador de tres Copas de Francia en la Costa Azul.'],
  'lille osc': [1944, 'Francia', 'Lille', 'Stade Pierre-Mauroy', 'Les Dogues', 'Ligue 1 (Francia)', 'Cuatro veces campeón de la Ligue 1 (incluyendo 2011 y 2021) y ganador de seis Copas de Francia desde el norte galo.'],
  'olympique lyon': [1950, 'Francia', 'Lyon', 'Groupama Stadium', 'Les Gones', 'Ligue 1 (Francia)', 'Autor de una dinastía irrepetible al ganar siete títulos consecutivos de Ligue 1 entre 2002 y 2008.'],
  brest: [1950, 'Francia', 'Brest', 'Stade Francis-Le Blé', 'Les Pirates', 'Ligue 1 (Francia)', 'Orgullo de Bretaña occidental que sorprendió a Francia al clasificarse por primera vez a la Champions League en 2024.'],
  'paris fc': [1969, 'Francia', 'París', 'Stade Charléty', 'Les Bleus de Paris', 'Ligue 1 (Francia)', 'Raíz original de la unión parisina de 1969 que comparte ciudad con el PSG y volvió a la élite en 2025.'],
  'as monaco': [1924, 'Mónaco / Francia', 'Mónaco', 'Stade Louis-II', 'Les Monégasques', 'Ligue 1 (Francia)', 'Ocho veces campeón de la Ligue 1, subcampeón de la Champions League 2004 y una de las mayores canteras de Europa.'],
  'rc lens': [1906, 'Francia', 'Lens', 'Stade Bollaert-Delelis', 'Sang et Or', 'Ligue 1 (Francia)', 'Campeón de Francia en 1998 y símbolo minero de Pas-de-Calais con una de las aficiones más fervorosas de Europa.'],
  strasbourg: [1906, 'Francia', 'Estrasburgo', 'Stade de la Meinau', 'Racing', 'Ligue 1 (Francia)', 'Campeón de Francia en 1979 y tricampeón de la Coupe de France; estandarte futbolístico de Alsacia.'],
  'stade rennais': [1901, 'Francia', 'Rennes', 'Roazhon Park', 'Les Rouge et Noir', 'Ligue 1 (Francia)', 'Tricampeón de la Coupe de France y cantera de élite mundial donde crecieron Ousmane Dembélé y Eduardo Camavinga.'],
  toulouse: [1970, 'Francia', 'Toulouse', 'Stadium de Toulouse', 'Les Pitchouns', 'Ligue 1 (Francia)', 'Emblema de Occitania y campeón de la Coupe de France en 2023 con un proyecto apoyado en datos y cantera.'],
  'fc lorient': [1926, 'Francia', 'Lorient', 'Stade du Moustoir', 'Les Merlus', 'Ligue 1 (Francia)', 'Campeón de la Coupe de France 2002 y famoso en Francia por su estilo asociativo bajo la era Christian Gourcuff.'],
  'fc nantes': [1943, 'Francia', 'Nantes', 'Stade de la Beaujoire', 'Les Canaris', 'Ligue 1 (Francia)', 'Ocho veces campeón de la Ligue 1 y creador del célebre «jeu à la nantaise», escuela de Didier Deschamps y Marcel Desailly.'],
  'aj auxerre': [1905, 'Francia', 'Auxerre', 'Stade de l’Abbé-Deschamps', 'AJA', 'Ligue 1 (Francia)', 'Símbolo del histórico entrenador Guy Roux (44 años al mando), campeón de liga en 1996 y cuatro veces ganador de Copa.'],
  'fc metz': [1932, 'Francia', 'Metz', 'Stade Saint-Symphorien', 'Les Grenats', 'Ligue 1 (Francia)', 'Club de Lorena con más de sesenta temporadas en la élite francesa y recordado por eliminar al Barcelona en 1984.'],
  'angers sco': [1919, 'Francia', 'Angers', 'Stade Raymond Kopa', 'Les Scoïstes', 'Ligue 1 (Francia)', 'Club centenario de Anjou que formó a Raymond Kopa y alcanzó dos finales de la Coupe de France (1957 y 2017).'],
  'le havre': [1872, 'Francia', 'El Havre', 'Stade Océane', 'Les Ciel et Marine', 'Ligue 1 (Francia)', 'Club decano del fútbol francés fundado en 1872 y ganador de la Coupe de France en 1959.'],
  // FR 2ª
  'saint etienne': [1919, 'Francia', 'Saint-Étienne', 'Geoffroy-Guichard', 'Les Verts', 'Ligue 2 (Francia)', 'Gigante histórico de Francia con diez títulos de Ligue 1 y la recordada final de Copa de Europa de 1976 en Glasgow.'],
  montpellier: [1974, 'Francia', 'Montpellier', 'Stade de la Mosson', 'La Paillade', 'Ligue 2 (Francia)', 'Campeón histórico de la Ligue 1 en 2011-12 liderado por Olivier Giroud y campeón de Copa en 1990.'],
  'stade reims': [1911, 'Francia', 'Reims', 'Stade Auguste-Delaune', 'Les Stadistes', 'Ligue 2 (Francia)', 'Dominador de los años 50 con seis ligas y dos finales de Copa de Europa disputadas ante el Real Madrid (1956 y 1959).'],
  'stade lavallois': [1902, 'Francia', 'Laval', 'Stade Francis Le Basser', 'Les Tangos', 'Ligue 2 (Francia)', 'Club centenario de Mayenne que militó trece años en Primera y eliminó al Dinamo de Kiev en la Copa de la UEFA 1983.'],
  'as nancy': [1967, 'Francia', 'Nancy', 'Marcel Picot', 'Les Chardons', 'Ligue 2 / National (Francia)', 'Club donde debutó Michel Platini y que conquistó la Coupe de France en 1978 y la Copa de la Liga en 2006.'],
  'le mans fc': [1985, 'Francia', 'Le Mans', 'Stade Marie-Marvingt', 'Les Mucistes', 'Ligue 2 / National (Francia)', 'Célebre por impulsar las carreras de Didier Drogba y Gervinho durante su etapa en la Ligue 1.'],
  'valenciennes fc': [1913, 'Francia', 'Valenciennes', 'Stade du Hainaut', 'Les Athéniens', 'Ligue 2 / National (Francia)', 'Club norteño con cuarenta temporadas en la primera división francesa desde 1935.'],
  'amiens sc': [1901, 'Francia', 'Amiens', 'Stade de la Licorne', 'Les Licornes', 'Ligue 2 (Francia)', 'Club centenario de Picardía, finalista de la Copa de Francia en 2001 y tres temporadas en Ligue 1.'],
  'sc bastia': [1905, 'Francia', 'Bastia', 'Armand-Cesari (Furiani)', 'Turchini', 'Ligue 2 (Francia)', 'Orgullo de Córcega, campeón de Copa en 1981 y finalista de la Copa de la UEFA de 1978 ante el PSV.'],
  'pau fc': [1920, 'Francia', 'Pau', 'Nouste Camp', 'Les Maynats', 'Ligue 2 (Francia)', 'Representante de los Pirineos Atlánticos consolidado en la Ligue 2 francesa desde 2020.'],
  'ea guingamp': [1912, 'Francia', 'Guingamp', 'Stade du Roudourou', 'EAG', 'Ligue 2 (Francia)', 'Localidad de 7 000 habitantes cuyo club ganó dos Copas de Francia (2009 y 2014) ante el Stade Rennais.'],
  'chamois niortais': [1925, 'Francia', 'Niort', 'René-Gaillard', 'Les Chamois', 'Ligue 2 / National (Francia)', 'Tradicional representante de Nueva Aquitania durante más de treinta campañas en la Ligue 2.'],
  'rodez af': [1929, 'Francia', 'Rodez', 'Stade Paul-Lignon', 'Les Sang et Or', 'Ligue 2 (Francia)', 'Club de Aveyron semifinalista de la Coupe de France en 1991 y competitivo animador de Ligue 2.'],
  'sm caen': [1913, 'Francia', 'Caen', 'Michel-d’Ornano', 'Malherbe', 'Ligue 2 (Francia)', 'Estable representante de Normandía con dieciocho temporadas en Ligue 1 y participación en Copa de la UEFA 1992.'],
  'fc annecy': [1927, 'Francia', 'Annecy', 'Parc des Sports', 'Les Reds', 'Ligue 2 (Francia)', 'Club alpino de Alta Saboya que alcanzó las semifinales de la Coupe de France en 2023.'],
  'es troyes ac': [1986, 'Francia', 'Troyes', 'Stade de l’Aube', 'ESTAC', 'Ligue 2 (Francia)', 'Heredero del ASTS de 1900; campeón de la Copa Intertoto 2001 y clásico club ascensor entre Ligue 1 y Ligue 2.'],
  'usl dunkerque': [1909, 'Francia', 'Dunkerque', 'Marcel-Tribut', 'Les Maritimes', 'Ligue 2 (Francia)', 'Club portuario centenario del norte francés que regresó a la Ligue 2 tras más de veinte años en divisiones inferiores.'],
  'red star fc': [1897, 'Francia', 'Saint-Ouen (París)', 'Stade Bauer', 'L’Étoile Rouge', 'Ligue 2 (Francia)', 'Fundado por Jules Rimet en 1897; pentacampeón de la Coupe de France y uno de los clubes más icónicos de París.'],
  // FR 3ª
  'fc sochaux': [1928, 'Francia', 'Montbéliard', 'Auguste-Bonal', 'Les Lionceaux', 'National (Francia)', 'Fundado por Peugeot en 1928; poseedor del récord de más temporadas en Primera División francesa y bicampeón nacional.'],
  'us boulogne': [1898, 'Francia', 'Boulogne-sur-Mer', 'Stade de la Libération', 'USBCO', 'National (Francia)', 'Club centenario de la Costa de Ópalo que formó a Franck Ribéry y alcanzó la Ligue 1 en 2009.'],
  'dijon fco': [1998, 'Francia', 'Dijon', 'Gaston-Gérard', 'Les Hiboux', 'National (Francia)', 'Club borgoñón nacido en 1998 que completó seis temporadas en la Ligue 1 entre 2011 y 2021.'],
  'us orleans': [1976, 'Francia', 'Orleans', 'Stade de la Source', 'Les Guêpes', 'National (Francia)', 'Club de Centro-Valle del Loira, subcampeón de la Coupe de France en 1980.'],
  'us concarneau': [1911, 'Francia', 'Concarneau', 'Guy-Piriou', 'Les Thoniers', 'National (Francia)', 'Histórico club pesquero de Bretaña fundado en 1911 que debutó en Ligue 2 en 2023.'],
  'quevilly rouen': [1902, 'Francia', 'Le Petit-Quevilly', 'Robert-Diochon', 'QRM', 'National (Francia)', 'Finalista de la Coupe de France en 1927 y 2012; célebre por sus épicas campañas coperas desde Normandía.'],
  'fc rouen': [1899, 'Francia', 'Ruan', 'Robert-Diochon', 'Les Diables Rouges', 'National (Francia)', 'Histórico campeón de Francia en 1945 con diecinueve temporadas en la máxima división gala.'],
  'grenoble foot': [1997, 'Francia', 'Grenoble', 'Stade des Alpes', 'GF38', 'National / Ligue 2 (Francia)', 'Representante alpino con raíces en 1892 y presencia en Ligue 1 entre 2008 y 2010.'],
  'ac ajaccio': [1910, 'Francia', 'Ajaccio', 'Michel-Moretti', 'L’Ours', 'National / Ligue 2 (Francia)', 'Club corso centenario con catorce temporadas en Ligue 1 desde 1967.'],
  'bourg en bresse': [1942, 'Francia', 'Bourg-en-Bresse', 'Marcel-Verchère', 'FBBP01', 'National (Francia)', 'Club de Ain que compitió en Ligue 2 entre 2015 y 2018 tras brillar en la Copa de Francia.'],
  'fc versailles': [1989, 'Francia', 'Versalles', 'Jean-Bouin', 'FCV', 'National (Francia)', 'Club de Yvelines que alcanzó las semifinales de la Coupe de France en 2022 antes de ascender a National.'],
  'lb chateauroux': [1883, 'Francia', 'Châteauroux', 'Gaston-Petit', 'La Berrichonne', 'National (Francia)', 'Entidad centenaria del Berry, finalista de la Coupe de France 2004 ante el PSG.'],
  'nimes olympique': [1937, 'Francia', 'Nimes', 'Stade des Antonins', 'Les Crocodiles', 'National (Francia)', 'Cuatro veces subcampeón de la Ligue 1 y con treinta y seis campañas en la élite francesa.'],
  'clermont foot': [1911, 'Francia', 'Clermont-Ferrand', 'Gabriel-Montpied', 'Les Lanciers', 'National / Ligue 2 (Francia)', 'Orgullo de Auvernia que debutó en Ligue 1 en 2021 y finalizó octavo en la campaña 2022-23.'],
  'fc martigues': [1921, 'Francia', 'Martigues', 'Francis-Turcan', 'Sang et Or', 'National (Francia)', 'Club provenzal conocido como la «Venecia provenzal», presente en Ligue 1 entre 1993 y 1996.'],
  'aubagne fc': [1989, 'Francia', 'Aubagne', 'De Lattre-de-Tassigny', 'AFC', 'National (Francia)', 'Representante de Bocas del Ródano que logró en 2024 su histórico ascenso a la tercera categoría nacional.'],
  'paris 13 atletico': [1968, 'Francia', 'París', 'Stade Pelé', 'Les Gobelins', 'National (Francia)', 'Club formador del distrito XIII de París que compite en la división National de Francia.'],
  'fc villefranche': [1927, 'Francia', 'Villefranche-sur-Saône', 'Armand-Chouffet', 'Les Caladois', 'National (Francia)', 'Club centenario del departamento del Ródano consolidado en la tercera categoría francesa.'],

  // === MISCELÁNEA A & B (L7 / MI y L8 / MB: 1ª, 2ª, 3ª) ===
  // MI 1ª
  'sporting cp': [1906, 'Portugal', 'Lisboa', 'José Alvalade', 'Os Leões', 'Primeira Liga (Portugal)', 'Uno de los tres grandes de Portugal; campeón de la Recopa de Europa 1964 y academia de Luís Figo y Cristiano Ronaldo.'],
  galatasaray: [1905, 'Turquía', 'Estambul', 'RAMS Park', 'Cimbom', 'Süper Lig (Turquía)', 'Club más laureado de Turquía y único club turco en conquistar un trofeo UEFA (Copa de la UEFA y Supercopa en 2000).'],
  'union sg': [1897, 'Bélgica', 'Bruselas', 'Joseph Marien', 'Les Unionistes', 'Pro League (Bélgica)', 'Once veces campeón de Bélgica antes de la II Guerra Mundial y protagonista de un histórico renacimiento en el siglo XXI.'],
  'slavia praga': [1892, 'República Checa', 'Praga', 'Fortuna Arena', 'Sešívaní', 'Chance Liga (Rep. Checa)', 'Decano del fútbol checo, múltiple campeón nacional y protagonista del histórico derbi ante el Sparta de Praga.'],
  'celtic fc': [1887, 'Escocia', 'Glasgow', 'Celtic Park', 'The Hoops / Bhoys', 'Scottish Premiership (Escocia)', 'Primer club británico en ganar la Copa de Europa en 1967 con los legendarios «Lisbon Lions», nacidos todos cerca de Glasgow.'],
  'qarabag fk': [1951, 'Azerbaiyán', 'Bakú (origen Agdam)', 'Tofiq Bahramov', 'Atlılar', 'Premier League (Azerbaiyán)', 'Dominador absoluto del fútbol azerí y primer club de su país en disputar la fase de grupos de la Champions League (2017).'],
  'fc midtjylland': [1999, 'Dinamarca', 'Herning', 'MCH Arena', 'Ulvene', 'Superliga (Dinamarca)', 'Referente moderno de fútbol analítico y balón parado en Escandinavia, múltiples veces campeón de la Superliga danesa.'],
  'estrella roja': [1945, 'Serbia', 'Belgrado', 'Rajko Mitić (Marakana)', 'Crveno-beli', 'SuperLiga (Serbia)', 'Club más laureado de Serbia y campeón de la Copa de Europa e Intercontinental en 1991 con Prosinečki y Savićević.'],
  'sc braga': [1921, 'Portugal', 'Braga', 'Estádio Municipal de Braga', 'Os Arcebispos', 'Primeira Liga (Portugal)', 'Cuarta fuerza consolidada del fútbol portugués, finalista de la Europa League 2011 y múltiple campeón de Copa y Copa de la Liga.'],
  'shakhtar d': [1936, 'Ucrania', 'Donetsk', 'Donbass Arena', 'Hirnyky', 'Liga Premier (Ucrania)', 'Potencia ucraniana campeona de la última Copa de la UEFA en 2009 y presencia habitual en la UEFA Champions League.'],
  'hearts fc': [1874, 'Escocia', 'Edimburgo', 'Tynecastle Park', 'Jambos', 'Scottish Premiership (Escocia)', 'Club más antiguo de Edimburgo, cuatro veces campeón de Escocia y ocho veces ganador de la Copa de Escocia.'],
  'rb salzburg': [1933, 'Austria', 'Salzburgo', 'Red Bull Arena', 'Die Roten Bullen', 'Bundesliga (Austria)', 'Dominador de la liga austríaca en las últimas dos décadas y cantera estrella europea donde despuntó Erling Haaland.'],
  'krc genk': [1988, 'Bélgica', 'Genk', 'Cegeka Arena', 'De Smurfen', 'Pro League (Bélgica)', 'Cuatro veces campeón de Bélgica y famosa factoría de talento mundial (De Bruyne, Courtois, Carrasco).'],
  lask: [1908, 'Austria', 'Linz', 'Raiffeisen Arena', 'Die Athletiker', 'Bundesliga (Austria)', 'En 1965 se convirtió en el primer club ajeno a Viena en ganar el campeonato austríaco de fútbol.'],
  'slovan bratislava': [1919, 'Eslovaquia', 'Bratislava', 'Tehelné pole', 'Belasí', 'Niké Liga (Eslovaquia)', 'Club más laureado de Eslovaquia y campeón de la Recopa de Europa 1969 tras derrotar al FC Barcelona en Basilea.'],
  panathinaikos: [1908, 'Grecia', 'Atenas', 'Apostolos Nikolaidis / OAKA', 'El Trébol', 'Superliga (Grecia)', 'Veinte veces campeón de Grecia y único club griego en alcanzar la final de la Copa de Europa (Wembley 1971).'],
  besiktas: [1903, 'Turquía', 'Estambul', 'Tüpraş Stadyumu', 'Kara Kartallar', 'Süper Lig (Turquía)', 'Club deportivo más antiguo de Turquía (1903), dieciséis veces campeón de liga y autor de la única liga invicta (1991-92).'],
  'sturm graz': [1909, 'Austria', 'Graz', 'Merkur Arena', 'Die Schwoazn', 'Bundesliga (Austria)', 'Histórico conjunto de Estiria, cinco veces campeón de Austria y protagonista habitual de torneos europeos.'],
  // MB 1ª
  'fc porto': [1893, 'Portugal', 'Oporto', 'Estádio do Dragão', 'Os Dragões', 'Primeira Liga (Portugal)', 'Dos veces campeón de Europa (1987 y 2004), bicampeón de la Europa League y treinta veces campeón de liga en Portugal.'],
  benfica: [1904, 'Portugal', 'Lisboa', 'Estádio da Luz', 'As Águias', 'Primeira Liga (Portugal)', 'Club más laureado de Portugal y bicampeón consecutivo de la Copa de Europa (1961 y 1962) en la era de Béla Guttmann y Eusébio.'],
  'club brugge': [1891, 'Bélgica', 'Brujas', 'Jan Breydel', 'Blauw-Zwart', 'Pro League (Bélgica)', 'Diecinueve veces campeón de Bélgica y único club belga que disputó la final de la Copa de Europa (1978).'],
  fenerbahce: [1907, 'Turquía', 'Estambul', 'Şükrü Saracoğlu', 'Sarı Kanaryalar', 'Süper Lig (Turquía)', 'Uno de los grandes colosos de Estambul, múltiple campeón de liga y semifinalista de la UEFA Europa League 2013.'],
  'bodo glimt': [1916, 'Noruega', 'Bodø', 'Aspmyra Stadion', 'Glimt', 'Eliteserien (Noruega)', 'Club del círculo polar ártico que revolucionó el fútbol escandinavo ganando múltiples ligas noruegas y llegando a semifinales europeas.'],
  olympiacos: [1925, 'Grecia', 'El Pireo', 'Georgios Karaiskakis', 'Thrylos', 'Superliga (Grecia)', 'Club más laureado de Grecia (48 ligas) y primer club griego en ganar un título europeo masculino al alzar la Conference League 2024.'],
  'sparta praga': [1893, 'República Checa', 'Praga', 'epet ARENA', 'Železná Sparta', 'Chance Liga (Rep. Checa)', 'Club más laureado de la República Checa y antiguo dominio centroeuropeo con más de treinta ligas nacionales.'],
  'dinamo zagreb': [1911, 'Croacia', 'Zagreb', 'Maksimir', 'Modri', 'HNL (Croacia)', 'Dominador absoluto del fútbol croata, campeón de la Copa de Ferias 1967 y cantera de Luka Modrić y Zvonimir Boban.'],
  trabzonspor: [1967, 'Turquía', 'Trebisonda', 'Papara Park', 'Karadeniz Fırtınası', 'Süper Lig (Turquía)', 'Primer club ajeno a Estambul en ganar la liga turca (1976), rompiendo el dominio capitalino con ocho títulos totales.'],
  paok: [1926, 'Grecia', 'Salónica', 'Toumba Stadium', 'El Águila Bicéfala', 'Superliga (Grecia)', 'Fundado por refugiados de Constantinopla; cuatro veces campeón de Grecia incluyendo una liga invicta en 2018-19.'],
  'aek athens': [1924, 'Grecia', 'Atenas', 'OPAP Arena', 'Enosis', 'Superliga (Grecia)', 'Trece veces campeón de Grecia y dieciséis veces campeón de Copa, fundado por exiliados griegos en 1924.'],
  'fc copenhague': [1992, 'Dinamarca', 'Copenhague', 'Parken Stadium', 'Løverne', 'Superliga (Dinamarca)', 'Club más laureado de Dinamarca en la era moderna y habitual en octavos de final de la UEFA Champions League.'],
  'lech poznan': [1922, 'Polonia', 'Poznań', 'Enea Stadion', 'Kolejorz', 'Ekstraklasa (Polonia)', 'Orgullo ferroviario de Gran Polonia con nueve campeonatos de la Ekstraklasa y vibrante afición.'],
  ferencvaros: [1899, 'Hungría', 'Budapest', 'Groupama Aréna', 'Fradi', 'NB I (Hungría)', 'Club más laureado y popular de Hungría (35 ligas), campeón de la Copa de Ferias en 1965.'],
  'rangers fc': [1872, 'Escocia', 'Glasgow', 'Ibrox Stadium', 'The Gers', 'Scottish Premiership (Escocia)', '55 veces campeón de Escocia y ganador de la Recopa de Europa en 1972 en el Camp Nou.'],
  'viktoria plzen': [1911, 'República Checa', 'Pilsen', 'Doosan Arena', 'Viktorka', 'Chance Liga (Rep. Checa)', 'Seis veces campeón checo en el siglo XXI y protagonista de múltiples fases finales europeas.'],
  anderlecht: [1908, 'Bélgica', 'Bruselas', 'Lotto Park', 'Les Mauves', 'Pro League (Bélgica)', 'Club más laureado de Bélgica (34 títulos de liga), bicampeón de la Recopa (1976 y 1978) y campeón de la Copa UEFA 1983.'],
  'pafos fc': [2014, 'Chipre', 'Pafos', 'Stelios Kyriakides', 'Pafites', 'Primera División (Chipre)', 'Proyecto chipriota nacido en 2014 que conquistó la Copa y la liga de Chipre abriéndose paso en Europa.'],
  // MI 2ª
  'fc basel': [1893, 'Suiza', 'Basilea', 'St. Jakob-Park', 'Bebbi', 'Super League (Suiza)', 'Veinte veces campeón suizo; club formativo donde emergieron Roger Federer (socio), Ivan Rakitić y Mohamed Salah.'],
  'kaa gent': [1900, 'Bélgica', 'Gante', 'Planet Group Arena', 'De Buffalo’s', 'Pro League (Bélgica)', 'Campeón de Bélgica en 2015 y cuatro veces ganador de la Copa de Bélgica en Flandes Oriental.'],
  basaksehir: [1990, 'Turquía', 'Estambul', 'Başakşehir Fatih Terim', 'Boz Baykuşlar', 'Süper Lig (Turquía)', 'Sexto club de la historia en ganar la Süper Lig turca al coronarse campeón en la campaña 2019-20.'],
  'vitoria sc': [1922, 'Portugal', 'Guimarães', 'D. Afonso Henriques', 'Conquistadores', 'Primeira Liga (Portugal)', 'Orgullo de la cuna de Portugal en Guimarães, campeón de la Copa de Portugal 2013 y célebre por su gran afición.'],
  'dynamo kyiv': [1927, 'Ucrania', 'Kiev', 'Olímpico de Kiev', 'Bilo-Syni', 'Liga Premier (Ucrania)', 'Coloso soviético y ucraniano bicampeón de la Recopa de Europa (1975 y 1986) bajo la batuta de Valeriy Lobanovskyi.'],
  'sabah fk': [2017, 'Azerbaiyán', 'Bakú', 'Bank Respublika Arena', 'Bayquşlar', 'Premier League (Azerbaiyán)', 'Joven club azerí fundado en 2017 que rápidamente se convirtió en animador de las plazas europeas.'],
  'motherwell fc': [1886, 'Escocia', 'Motherwell', 'Fir Park', 'The Steelmen', 'Scottish Premiership (Escocia)', 'Campeón de Escocia en 1932 y ganador de la Copa de Escocia en 1952 y 1991.'],
  'hibernian fc': [1875, 'Escocia', 'Edimburgo', 'Easter Road', 'Hibs', 'Scottish Premiership (Escocia)', 'Primer club británico en participar en la Copa de Europa en 1955-56; cuatro veces campeón de Escocia.'],
  'austria viena': [1911, 'Austria', 'Viena', 'Generali Arena', 'Die Veilchen', 'Bundesliga (Austria)', 'Veinticuatro veces campeón de Austria y 27 veces campeón de Copa; hogar histórico del mítico Matthias Sindelar.'],
  'kv mechelen': [1904, 'Bélgica', 'Malinas', 'AFAS Stadion Achter de Kazerne', 'Malinwa', 'Pro League (Bélgica)', 'Cuatro veces campeón belga y campeón de la Recopa de Europa en 1988 tras derrotar al Ajax en Estrasburgo.'],
  'legia warsaw': [1916, 'Polonia', 'Varsovia', 'Stadion Wojska Polskiego', 'Wojskowi', 'Ekstraklasa (Polonia)', 'Club más laureado de Polonia en títulos de liga y copa, semifinalista de la Copa de Europa de 1970.'],
  'hajduk split': [1911, 'Croacia', 'Split', 'Poljud', 'Bili', 'HNL (Croacia)', 'Fundado por estudiantes de Split en Praga; diecisiete ligas entre Yugoslavia y Croacia y tres cuartos de Copa de Europa.'],
  'maccabi tel aviv': [1906, 'Israel', 'Tel Aviv', 'Bloomfield Stadium', 'The Yellows', 'Ligat ha’Al (Israel)', 'Club más antiguo y laureado de Israel, bicampeón asiático de clubes antes del ingreso de Israel en la UEFA.'],
  'malmo ff': [1910, 'Suecia', 'Malmö', 'Eleda Stadion', 'Di Blåe', 'Allsvenskan (Suecia)', 'Club más laureado de Suecia (24 ligas) y único nórdico en disputar una final de Copa de Europa (1979).'],
  rosenborg: [1917, 'Noruega', 'Trondheim', 'Lerkendal Stadion', 'Troillongan', 'Eliteserien (Noruega)', 'Dominador absoluto de Noruega con trece ligas seguidas (1992-2004) y 26 títulos nacionales totales.'],
  charleroi: [1904, 'Bélgica', 'Charleroi', 'Stade du Pays de Charleroi', 'Les Zèbres', 'Pro League (Bélgica)', 'Referente de Valonia conocido como «Las Cebras», subcampeón de Bélgica en 1969.'],
  'estoril praia': [1939, 'Portugal', 'Estoril', 'António Coimbra da Mota', 'Canarinhos', 'Primeira Liga (Portugal)', 'Tradicional club de la Riviera portuguesa que alcanzó las semifinales de Copa y clasificó dos veces a Europa League.'],
  'rio ave fc': [1939, 'Portugal', 'Vila do Conde', 'Estádio dos Arcos', 'Vilacondenses', 'Primeira Liga (Portugal)', 'Histórico club pesquero del norte portugués, dos veces subcampeón de la Copa de Portugal y habitual en Primera.'],
  // MB 2ª
  'viking fk': [1899, 'Noruega', 'Stavanger', 'SR-Bank Arena', 'Mørkeblå', 'Eliteserien (Noruega)', 'Ocho veces campeón de la liga noruega y seis veces campeón de Copa desde su fundación en el siglo XIX.'],
  famalicao: [1931, 'Portugal', 'Vila Nova de Famalicão', 'Municipal 22 de Junho', 'Fama', 'Primeira Liga (Portugal)', 'Centenario club del Miño revitalizado recientemente como plataforma de jóvenes talentos en la Primeira Liga.'],
  'gil vicente': [1924, 'Portugal', 'Barcelos', 'Cidade de Barcelos', 'Gilistas', 'Primeira Liga (Portugal)', 'Club histórico del distrito de Braga bautizado en homenaje al célebre dramaturgo portugués del siglo XVI.'],
  'servette fc': [1890, 'Suiza', 'Ginebra', 'Stade de Genève', 'Les Grenats', 'Super League (Suiza)', 'Diecisiete veces campeón de Suiza y único club presente de forma ininterrumpida en la élite helvética hasta 2005.'],
  samsunspor: [1965, 'Turquía', 'Samsun', 'Samsun 19 Mayıs', 'Kırmızı Şimşekler', 'Süper Lig (Turquía)', 'Estandarte del mar Negro con el escudo en homenaje a Mustafa Kemal Atatürk y campeón de la Copa Balcánica 1994.'],
  'rapid viena': [1899, 'Austria', 'Viena', 'Allianz Stadion', 'Die Grün-Weißen', 'Bundesliga (Austria)', 'Club más laureado de Austria con 32 ligas, campeón de Alemania en 1941 y dos veces finalista de la Recopa.'],
  'young boys': [1898, 'Suiza', 'Berna', 'Wankdorf', 'YB', 'Super League (Suiza)', 'Diecisiete veces campeón suizo y campeón reciente de múltiples ligas desde el célebre estadio Wankdorf.'],
  'kairat almaty': [1954, 'Kazajistán', 'Almatý', 'Estadio Central', 'Halyq Komandasy', 'Liga Premier (Kazajistán)', 'Club más emblemático de Kazajistán, campeón de múltiples ligas y copas nacionales en Asia Central.'],
  'hnk rijeka': [1906, 'Croacia', 'Rijeka', 'Rujevica', 'Riječki Bijeli', 'HNL (Croacia)', 'Campeón de la liga croata en 2017 y 2025 y ocho veces campeón de Copa nacional entre Yugoslavia y Croacia.'],
  'royal antwerp': [1880, 'Bélgica', 'Amberes', 'Bosuilstadion', 'The Great Old', 'Pro League (Bélgica)', 'Club de fútbol más antiguo de Bélgica (1880), matrícula n.º 1, cinco veces campeón belga y finalista de Recopa 1993.'],
  'brondby if': [1964, 'Dinamarca', 'Brøndby', 'Brøndby Stadion', 'Drengene fra Vestegnen', 'Superliga (Dinamarca)', 'Once veces campeón de Dinamarca, cuna de Michael y Brian Laudrup y Peter Schmeichel.'],
  ludogorets: [2001, 'Bulgaria', 'Razgrad', 'Huvepharma Arena', 'Las Águilas', 'Primera Liga (Bulgaria)', 'Dominador absoluto del fútbol búlgaro moderno con una racha histórica de títulos de liga consecutivos desde 2012.'],
  partizan: [1945, 'Serbia', 'Belgrado', 'Stadion Partizana', 'Parni Valjak', 'SuperLiga (Serbia)', '27 veces campeón nacional entre Yugoslavia y Serbia y finalista de la Copa de Europa 1966 ante el Real Madrid.'],
  'fc zurich': [1896, 'Suiza', 'Zúrich', 'Letzigrund', 'FCZ', 'Super League (Suiza)', 'Trece veces campeón suizo y dos veces semifinalista de la Copa de Europa (1964 y 1977).'],
  'standard liege': [1898, 'Bélgica', 'Lieja', 'Maurice Dufrasne (Sclessin)', 'Les Rouches', 'Pro League (Bélgica)', 'Diez veces campeón de Bélgica y ocho veces campeón de Copa; subcampeón de la Recopa de Europa 1982.'],
  'aik estocolmo': [1891, 'Suecia', 'Solna (Estocolmo)', 'Strawberry Arena', 'Gnaget', 'Allsvenskan (Suecia)', 'Doce veces campeón de Suecia y uno de los clubes polideportivos más históricos de Escandinavia.'],
  'sheriff tiraspol': [1997, 'Moldavia', 'Tiráspol', 'Sheriff Stadium', 'Zhelto-Chernye', 'Superliga (Moldavia)', 'Dominador indiscutible de Moldavia que firmó una gesta europea al vencer al Real Madrid en el Bernabéu en 2021.'],
  'cercle brugge': [1899, 'Bélgica', 'Brujas', 'Jan Breydel', 'De Vereniging', 'Pro League (Bélgica)', 'Tricampeón de Bélgica entre 1911 y 1930 y tradicional rival ciudadano del Club Brugge.'],
  // MI 3ª
  arouca: [1951, 'Portugal', 'Arouca', 'Estádio Municipal de Arouca', 'Lobos', 'Primeira Liga (Portugal)', 'Club del distrito de Aveiro que alcanzó la élite portuguesa en 2013 y ha disputado las rondas europeas.'],
  moreirense: [1938, 'Portugal', 'Moreira de Cónegos', 'Joaquim de Almeida Freitas', 'Cónegos', 'Primeira Liga (Portugal)', 'Campeón de la Taça da Liga portuguesa en 2017 con una destacada presencia estable en la Primeira Liga.'],
  'santa clara': [1927, 'Portugal', 'Ponta Delgada', 'Estádio de São Miguel', 'Açorianos', 'Primeira Liga (Portugal)', 'Único representante de las Islas Azores en competir regularmente en la élite del fútbol portugués y en Europa.'],
  'rakow czestochowa': [1921, 'Polonia', 'Częstochowa', 'Miejski Stadion Piłkarski', 'Medaliki', 'Ekstraklasa (Polonia)', 'Campeón de la Ekstraklasa en 2023 y bicampeón de la Copa de Polonia tras su espectacular ascenso moderno.'],
  jagiellonia: [1920, 'Polonia', 'Białystok', 'Chorten Arena', 'Jaga', 'Ekstraklasa (Polonia)', 'Orgullo de Podlaquia fundado por soldados en 1920; conquistó su primera liga polaca en 2023-24.'],
  'gornik zabrze': [1948, 'Polonia', 'Zabrze', 'Arena Zabrze', 'Górnicy', 'Ekstraklasa (Polonia)', 'Catorce veces campeón de Polonia y finalista de la Recopa de Europa en 1970 con Włodzimierz Lubański.'],
  'djurgardens if': [1891, 'Suecia', 'Estocolmo', '3Arena', 'Blåränderna', 'Allsvenskan (Suecia)', 'Doce veces campeón de Suecia; uno de los grandes clubes de la capital sueca fundado en la isla de Djurgården.'],
  'aberdeen fc': [1903, 'Escocia', 'Aberdeen', 'Pittodrie Stadium', 'The Dons', 'Scottish Premiership (Escocia)', 'Campeón de la Recopa y la Supercopa de Europa en 1983 ante el Real Madrid y el Hamburgo bajo Sir Alex Ferguson.'],
  'bk hacken': [1940, 'Suecia', 'Gotemburgo', 'Bravida Arena', 'Getingarna', 'Allsvenskan (Suecia)', 'Campeón de la Allsvenskan sueca en 2022 y organizador de la célebre Gothia Cup juvenil en Gotemburgo.'],
  'molde fk': [1911, 'Noruega', 'Molde', 'Aker Stadion', 'MFK', 'Eliteserien (Noruega)', 'Cinco veces campeón de Noruega y seis veces campeón de Copa; club donde se forjó como técnico Ole Gunnar Solskjær.'],
  'sk brann': [1908, 'Noruega', 'Bergen', 'Brann Stadion', 'Rødtrøyene', 'Eliteserien (Noruega)', 'Tricampeón de Noruega y siete veces ganador de la Copa Noruega en la histórica ciudad portuaria de Bergen.'],
  'agf aarhus': [1880, 'Dinamarca', 'Aarhus', 'Ceres Park', 'De Hviie', 'Superliga (Dinamarca)', 'Cinco veces campeón danés y poseedor del récord de nueve Copas de Dinamarca desde 1880.'],
  'boavista fc': [1903, 'Portugal', 'Oporto', 'Estádio do Bessa', 'As Panteras', 'Primeira Liga / Liga Portugal (Portugal)', 'Campeón histórico de Portugal en 2000-01 y semifinalista de la Copa de la UEFA 2003 con su célebre camiseta ajedrezada.'],
  sivasspor: [1967, 'Turquía', 'Sivas', 'BG Group 4 Eylül', 'Yiğidolar', 'Süper Lig (Turquía)', 'Subcampeón de Turquía en 2009 y campeón de la Copa de Turquía en 2022 en la meseta anatolia.'],
  nordsjaelland: [1991, 'Dinamarca', 'Farum', 'Right to Dream Park', 'Tigrene', 'Superliga (Dinamarca)', 'Campeón danés en 2012 y referente internacional en formación juvenil gracias a su academia Right to Dream.'],
  'banik ostrava': [1922, 'República Checa', 'Ostrava', 'Městský stadion', 'Baníček', 'Chance Liga (Rep. Checa)', 'Cuatro veces campeón nacional entre Checoslovaquia y República Checa y ganador de la Copa Mitropa 1989.'],
  'hapoel beer sheva': [1949, 'Israel', 'Beerseba', 'Turner Stadium', 'Gamels', 'Ligat ha’Al (Israel)', 'Pentacampeón de Israel (incluyendo un triplete consecutivo entre 2016 y 2018) en el desierto del Néguev.'],
  'maccabi haifa': [1913, 'Israel', 'Haifa', 'Sammy Ofer Stadium', 'Los Verdes', 'Ligat ha’Al (Israel)', 'Quince veces campeón de Israel y primer club israelí en disputar la fase de grupos de la UEFA Champions League (2002).'],
  // MB 3ª
  'casa pia ac': [1920, 'Portugal', 'Lisboa', 'Estádio Pina Manique', 'Os Gansos', 'Primeira Liga (Portugal)', 'Histórico club benéfico de Lisboa fundado en 1920 que regresó a la Primeira Liga tras 83 años de ausencia.'],
  farense: [1910, 'Portugal', 'Faro', 'São Luís', 'Os Leões de Faro', 'Primeira Liga / Segunda Liga (Portugal)', 'Principal referente histórico del Algarve desde 1910, finalista de la Copa de Portugal en 1990.'],
  'nacional madeira': [1910, 'Portugal', 'Funchal', 'Estádio da Madeira', 'Alvinegros', 'Primeira Liga (Portugal)', 'Club centenario de la isla de Madeira donde dio sus primeros pasos juveniles Cristiano Ronaldo antes de fichar por el Sporting.'],
  'aris salonica': [1914, 'Grecia', 'Salónica', 'Kleanthis Vikelidis', 'El Dios de la Guerra', 'Superliga (Grecia)', 'Tricampeón de Grecia y campeón de la Copa de Grecia de 1970 en la ciudad de Tesalónica.'],
  konyaspor: [1922, 'Turquía', 'Konya', 'Konya Büyükşehir', 'Anadolu Kartalı', 'Süper Lig (Turquía)', 'Centenario club anatolio que conquistó la Copa y la Supercopa de Turquía en 2017.'],
  goztepe: [1925, 'Turquía', 'Esmirna', 'Gürsel Aksel', 'Göz Göz', 'Süper Lig (Turquía)', 'Primer club turco en alcanzar las semifinales de una competición europea (Copa de Ferias 1969).'],
  lugano: [1908, 'Suiza', 'Lugano', 'Cornaredo', 'Bianconeri', 'Super League (Suiza)', 'Tricampeón de Suiza (1938, 1941 y 1949) y cuatro veces ganador de la Copa Suiza en el cantón del Tesino.'],
  'dundee united': [1909, 'Escocia', 'Dundee', 'Tannadice Park', 'The Terrors', 'Scottish Premiership (Escocia)', 'Campeón de Escocia en 1983, semifinalista de Copa de Europa 1984 y finalista de la Copa de la UEFA 1987.'],
  'st gallen': [1879, 'Suiza', 'San Galo', 'kybunpark', 'Espen', 'Super League (Suiza)', 'Club de fútbol más antiguo de Suiza y de toda Europa continental fuera de Gran Bretaña aún en activo (1879).'],
  westerlo: [1933, 'Bélgica', 'Westerlo', 'Het Kuipje', 'De Kemphanen', 'Pro League (Bélgica)', 'Campeón de la Copa de Bélgica en 2001 y tradicional representante de la región de Campine en Amberes.'],
  'oh leuven': [2002, 'Bélgica', 'Lovaina', 'King Power at Den Dreef', 'OHL', 'Pro League (Bélgica)', 'Nacido de la unión de tres clubes de la ciudad universitaria de Lovaina, consolidado en la élite belga.'],
  fcsb: [1947, 'Rumania', 'Bucarest', 'Arena Națională', 'Roș-Albaștrii', 'SuperLiga (Rumania)', 'Heredero histórico del Steaua Bucarest que se coronó campeón de la Copa de Europa de 1986 en Sevilla ante el Barcelona.'],
  antalyaspor: [1966, 'Turquía', 'Antalya', 'Corendon Airlines Park', 'Akrepler', 'Süper Lig (Turquía)', 'Principal club de la costa mediterránea turca, dos veces finalista de la Copa de Turquía.'],
  'kilmarnock fc': [1869, 'Escocia', 'Kilmarnock', 'Rugby Park', 'Killie', 'Scottish Premiership (Escocia)', 'Club profesional más antiguo de Escocia (1869); campeón de liga en 1965 y tres veces campeón de Copa.'],
  'cfr cluj': [1907, 'Rumania', 'Cluj-Napoca', 'Dr. Constantin Rădulescu', 'Feroviarii', 'SuperLiga (Rumania)', 'Club ferroviario de Transilvania con ocho campeonatos rumanos conquistados desde 2008.'],
  'cska sofia': [1948, 'Bulgaria', 'Sofía', 'Balgarska Armia', 'Los Rojos', 'Primera Liga (Bulgaria)', 'Club más laureado de Bulgaria (31 ligas) y dos veces semifinalista de la Copa de Europa (1967 y 1982).'],
  'levski sofia': [1914, 'Bulgaria', 'Sofía', 'Georgi Asparuhov', 'Los Azules', 'Primera Liga (Bulgaria)', 'Bautizado en honor al héroe nacional Vasil Levski; 26 veces campeón de Bulgaria y récord de 26 Copas nacionales.'],
  'wolfsberger ac': [1931, 'Austria', 'Wolfsberg', 'Lavanttal-Arena', 'Die Wölfe', 'Bundesliga (Austria)', 'Orgullo de Carintia que ha brillado en la fase de grupos de la UEFA Europa League derrotando a grandes clubes europeos.'],
  // Adicionales populares del Banco de Equipos
  'dinamo tbilisi': [1925, 'Georgia', 'Tiflis', 'Boris Paichadze', 'Lurj-Tetrebi', 'Erovnuli Liga (Georgia)', 'Campeón de la Recopa de Europa en 1981 y club más laureado en la historia del fútbol georgiano.'],
  // === MISCELÁNEA C (L9 / MC) ===
  'apoel nicosia': [1926, 'Chipre', 'Nicosia', 'GSP Stadium', 'Thrylos', 'First Division (Chipre)', 'Club más laureado de Chipre y cuartofinalista histórico de la UEFA Champions League 2011–12.'],
  'omonia nicosia': [1948, 'Chipre', 'Nicosia', 'GSP Stadium', 'Trifylli', 'First Division (Chipre)', 'Uno de los grandes históricos de Chipre, con más de veinte ligas y presencia habitual en torneos UEFA.'],
  'spartak trnava': [1923, 'Eslovaquia', 'Trnava', 'Antona Malatinského', 'Bíli Andeli', 'Niké liga (Eslovaquia)', 'Dominador checoslovaco en los años 60 y 70; semifinalista de la Copa de Europa 1969.'],
  'pogon szczecin': [1948, 'Polonia', 'Szczecin', 'Florian Krygier', 'Portowcy', 'Ekstraklasa (Polonia)', 'Tradicional club del Báltico polaco, subcampeón de liga y habitual animador de la Ekstraklasa.'],
  cracovia: [1906, 'Polonia', 'Cracovia', 'Józef Piłsudski', 'Pasy', 'Ekstraklasa (Polonia)', 'Club profesional más antiguo de Polonia aún en activo (1906), cinco veces campeón nacional.'],
  'univ craiova': [1948, 'Rumania', 'Craiova', 'Ion Oblemenco', 'Știința', 'SuperLiga (Rumania)', 'Mítico equipo de Oltenia, semifinalista de la Copa de la UEFA 1983 y referente del fútbol rumano.'],
  'rapid bucuresti': [1923, 'Rumania', 'Bucarest', 'Superbet Arena-Giulești', 'Giuleștenii', 'SuperLiga (Rumania)', 'Histórico club ferroviario de Bucarest, tres veces campeón de liga y trece veces ganador de Copa.'],
  'puskas akademia': [2005, 'Hungría', 'Felcsút', 'Pancho Aréna', 'Akadémia', 'NB I (Hungría)', 'Proyecto moderno inspirado en la leyenda Ferenc Puskás, consolidado en el podio húngaro y torneos UEFA.'],
  'nk celje': [1919, 'Eslovenia', 'Celje', 'Stadion Z’dežele', 'Grofje', 'PrvaLiga (Eslovenia)', 'Club esloveno en pleno auge europeo, campeón de liga y protagonista reciente en Conference League.'],
  'nk maribor': [1960, 'Eslovenia', 'Maribor', 'Ljudski vrt', 'Vijoličasti', 'PrvaLiga (Eslovenia)', 'Institución más laureada de Eslovenia, con tres participaciones en la fase de grupos de Champions League.'],
  'zrinjski mostar': [1905, 'Bosnia y Herzegovina', 'Mostar', 'Pod Bijelim Brijegom', 'Plemići', 'Premijer Liga (Bosnia)', 'Primer club bosnio en disputar una fase de grupos UEFA y dominador contemporáneo del campeonato local.'],
  'borac banja luka': [1926, 'Bosnia y Herzegovina', 'Bania Luka', 'Gradski stadion', 'Crveno-plavi', 'Premijer Liga (Bosnia)', 'Campeón de la Copa de Yugoslavia 1988 y referente histórico de la República Srpska.'],
  'fc astana': [2009, 'Kazajistán', 'Astaná', 'Astana Arena', 'Sary-Qara', 'Premier League (Kazajistán)', 'Primer club kazajo en alcanzar la fase de grupos de la UEFA Champions League (2015).'],
  'zorya luhansk': [1923, 'Ucrania', 'Luhansk', 'Avanhard / Záp', 'Muzhyky', 'Premier League (Ucrania)', 'Campeón de la URSS en 1972 y habitual representante ucraniano en competiciones europeas.'],
  'polissya zhytomyr': [1959, 'Ucrania', 'Zhytomyr', 'Tsentralnyi Stadion', 'Zgraia', 'Premier League (Ucrania)', 'Club en rápida expansión en la élite ucraniana con debut europeo en Conference League.'],
  'sigma olomouc': [1919, 'República Checa', 'Olomouc', 'Andrův stadion', 'Hanáci', 'Chance Liga (Rep. Checa)', 'Tradicional club de Moravia, cuartofinalista de la Copa de la UEFA 1992 y ganador de Copa checa.'],
  'tsc backa topola': [1913, 'Serbia', 'Bačka Topola', 'TSC Arena', 'Plavi Lavovi', 'SuperLiga (Serbia)', 'Club revelación de Serbia con moderna infraestructura y presencia reciente en Europa League y Conference.'],
  'maccabi netanya': [1934, 'Israel', 'Netanya', 'Netanya Stadium', 'Yahalomim', 'Premier League (Israel)', 'Cinco veces campeón de Israel, célebre por su juego ofensivo durante la época dorada de los años 70 y 80.'],
  'beitar jerusalem': [1936, 'Israel', 'Jerusalén', 'Teddy Stadium', 'HaMenora', 'Premier League (Israel)', 'Uno de los clubes más populares y apasionados de Israel, seis veces campeón nacional.'],
  'aris limassol': [1930, 'Chipre', 'Limassol', 'Alphamega Stadium', 'Taxiarchia', 'First Division (Chipre)', 'Campeón chipriota en 2023 y reciente protagonista en la fase de grupos de la Europa League.'],
  'olimpija ljubljana': [2005, 'Eslovenia', 'Liubliana', 'Stožice', 'Zmaji', 'PrvaLiga (Eslovenia)', 'Representante de la capital eslovena, ganador de múltiples ligas y copas en el último decenio.'],
  'nk osijek': [1947, 'Croacia', 'Osijek', 'Opus Arena', 'Bijelo-plavi', 'HNL (Croacia)', 'Referente de Eslavonia con uno de los estadios más modernos de Croacia.'],
  'slask wroclaw': [1947, 'Polonia', 'Breslavia', 'Tarczyński Arena', 'Wojskowi', 'Ekstraklasa (Polonia)', 'Dos veces campeón de Polonia y equipo insignia de la ciudad de Breslavia.'],
  'widzew lodz': [1910, 'Polonia', 'Łódź', 'Stadion Widzewa', 'Czerwona Armia', 'Ekstraklasa (Polonia)', 'Cuatro veces campeón polaco y semifinalista de la Copa de Europa 1983.'],
  'sepsi osk': [2011, 'Rumania', 'Sfântu Gheorghe', 'Sepsi Arena', 'Secuii', 'SuperLiga (Rumania)', 'Club de rápido ascenso en Rumania, bicampeón consecutivo de la Copa rumana.'],
  'dinamo bucuresti': [1948, 'Rumania', 'Bucarest', 'Arena Națională', 'Câinii Roșii', 'SuperLiga (Rumania)', '18 veces campeón de Rumania y semifinalista de la Copa de Europa 1984.'],
  'fehervar fc': [1941, 'Hungría', 'Székesfehérvár', 'Sóstói Stadion', 'Vidi', 'NB I (Hungría)', 'Finalista de la Copa de la UEFA 1985 ante el Real Madrid y triple campeón húngaro.'],
  'debreceni vsc': [1902, 'Hungría', 'Debrecen', 'Nagyerdei Stadion', 'Loki', 'NB I (Hungría)', 'Dominador húngaro de la década del 2000 con siete ligas y pase a grupos de Champions 2009.'],
  'dac dunajska': [1904, 'Eslovaquia', 'Dunajská Streda', 'MOL Aréna', 'Žltomodrí', 'Niké liga (Eslovaquia)', 'Club insignia de la minoría húngara en Eslovaquia, habitual en puestos europeos.'],
  'mfk ruzomberok': [1906, 'Eslovaquia', 'Ružomberok', 'Štadión pod Čebraťom', 'Ruže', 'Niké liga (Eslovaquia)', 'Campeón de liga y copa eslovaca en 2006, con destacadas eliminatorias europeas.'],
  'kryvbas kryvyi': [1959, 'Ucrania', 'Kryvyi Rih', 'Hirnyk', 'Chervono-Bili', 'Premier League (Ucrania)', 'Histórico club industrial ucraniano que volvió al podio nacional y a competiciones UEFA.'],
  'fk vojvodina': [1914, 'Serbia', 'Novi Sad', 'Karađorđe', 'Lale', 'SuperLiga (Serbia)', 'Dos veces campeón de Yugoslavia y tradicional tercera fuerza del fútbol serbio.'],
  'botev plovdiv': [1912, 'Bulgaria', 'Plovdiv', 'Hristo Botev', 'Kanarchetata', 'Primera Liga (Bulgaria)', 'Club profesional más antiguo de Bulgaria (1912), campeón de liga y varias copas nacionales.'],
  'cherno more': [1913, 'Bulgaria', 'Varna', 'Ticha', 'Moryatsite', 'Primera Liga (Bulgaria)', 'Decano de Varna en el Mar Negro, campeón histórico de la Copa de Bulgaria.'],
  'dinamo minsk': [1927, 'Bielorrusia', 'Minsk', 'Dinamo', 'Belo-Golubye', 'Premier League (Bielorrusia)', 'Campeón soviético de 1982 y club histórico más ganador de Bielorrusia.'],
  'rfs riga': [2016, 'Letonia', 'Riga', 'LNK Sporta Parks', 'RFS', 'Virslīga (Letonia)', 'Nuevo gigante letón con títulos ligueros consecutivos y presencia en fase de liga europea.'],
  'fc noah': [2017, 'Armenia', 'Ereván', 'Abovyan City', 'Noah', 'Premier League (Armenia)', 'Equipo revelación de Armenia que alcanzó la fase de liga de la Conference League tras superar cuatro rondas.'],
  'pyunik yerevan': [1992, 'Armenia', 'Ereván', 'Republican Stadium', 'Narnjaguynner', 'Premier League (Armenia)', 'Club más laureado de Armenia y habitual protagonista en previas de Champions League.'],
  'neftci baku': [1937, 'Azerbaiyán', 'Bakú', 'Neftçi Arena', 'Ağ-Qaralar', 'Premier League (Azerbaiyán)', 'Histórico referente azerbaiyano y primer club del país en jugar grupos de Europa League.'],
  'iberia 1999': [1999, 'Georgia', 'Tiflis', 'Mikheil Meskhi', 'Iberia', 'Erovnuli Liga (Georgia)', 'Campeón de Georgia (antes Saburtalo) con una de las mejores canteras del Cáucaso.'],
  'riga fc': [2014, 'Letonia', 'Riga', 'Skonto Stadium', 'Lauvas', 'Virslīga (Letonia)', 'Potencia financiera y deportiva letona, múltiple campeón consecutivo de la Virslīga.'],
  'zalgiris vilnius': [1947, 'Lituania', 'Vilna', 'LFF Stadium', 'Žaliai Balti', 'A Lyga (Lituania)', 'Club más ganador de Lituania y primero del país en disputar una fase de grupos UEFA.'],
  'flora tallinn': [1990, 'Estonia', 'Tallin', 'A. Le Coq Arena', 'Kaktused', 'Meistriliiga (Estonia)', 'Institución más laureada de Estonia y pionero estonio en fases de grupos europeas.'],
  'fci levadia': [1998, 'Estonia', 'Tallin', 'A. Le Coq Arena', 'Levadia', 'Meistriliiga (Estonia)', 'Eterno rival capitalino de Flora y múltiple campeón de liga y copa en Estonia.'],
  petrocub: [1994, 'Moldavia', 'Hîncești', 'Stadionul Orășenesc', 'Leii', 'Super Liga (Moldavia)', 'Campeón moldavo que rompió la hegemonía de Sheriff y alcanzó la fase de liga europea.'],
  'fc ballkani': [1947, 'Kosovo', 'Suva Reka', 'City Stadium', 'Portokallinjtë', 'Superliga (Kosovo)', 'Primer club de Kosovo en clasificar a una fase de grupos de competición UEFA (2022 y 2023).'],
  'kf egnatia': [1964, 'Albania', 'Rrogozhinë', 'Egnatia Arena', 'Rrogozhinasit', 'Kategoria Superiore (Albania)', 'Club revelación albanés, doble ganador de Copa y campeón de liga.'],
  'partizani tirana': [1946, 'Albania', 'Tirana', 'Arena e Demave', 'Demat e Kuq', 'Kategoria Superiore (Albania)', 'Uno de los grandes clásicos de Albania, con diecisiete campeonatos nacionales.'],
  'kf shkendija': [1979, 'Macedonia del Norte', 'Tetovo', 'Ecolog Arena', 'Kuqezinjtë', 'First League (Macedonia)', 'Múltiple campeón macedonio con sólidas campañas en fases previas de torneos UEFA.'],
  buducnost: [1925, 'Montenegro', 'Podgorica', 'Gradski stadion', 'Plavo-bijeli', 'Prva CFL (Montenegro)', 'Principal club de Montenegro y el más laureado de la liga independiente.'],
  'fk sarajevo': [1946, 'Bosnia y Herzegovina', 'Sarajevo', 'Asim Ferhatović Hase', 'Bordo tim', 'Premijer Liga (Bosnia)', 'Dos veces campeón de Yugoslavia y referente histórico de la capital bosnia.'],
  'tobol kostanay': [1967, 'Kazajistán', 'Kostanái', 'Central Stadium', 'Tobol', 'Premier League (Kazajistán)', 'Bicampeón kazajo con recordadas eliminatorias europeas en Europa League y Conference.'],
  'hjk helsinki': [1907, 'Finlandia', 'Helsinki', 'Bolt Arena', 'Klubi', 'Veikkausliiga (Finlandia)', 'Club más laureado de Finlandia (más de 30 ligas) y único finlandés en jugar grupos de Champions.'],
  // === MISCELÁNEA D (L10 / MD) ===
  'hammarby if': [1889, 'Suecia', 'Estocolmo', 'Tele2 Arena', 'Bajen', 'Allsvenskan (Suecia)', 'Uno de los clubes con mayor afición de Escandinavia, campeón sueco en 2001.'],
  'if elfsborg': [1904, 'Suecia', 'Borås', 'Borås Arena', 'Di Gule', 'Allsvenskan (Suecia)', 'Seis veces campeón de Suecia y protagonista reciente en la Europa League.'],
  'ifk goteborg': [1904, 'Suecia', 'Gotemburgo', 'Gamla Ullevi', 'Blåvitt', 'Allsvenskan (Suecia)', 'Gigante histórico escandinavo, bicampeón de la Copa de la UEFA (1982 y 1987).'],
  'fc luzern': [1901, 'Suiza', 'Lucerna', 'Swissporarena', 'Die Leuchten', 'Super League (Suiza)', 'Campeón suizo en 1989 y triple ganador de la Copa de Suiza.'],
  'fc sion': [1909, 'Suiza', 'Sion', 'Stade de Tourbillon', 'Valaisans', 'Super League (Suiza)', 'Famoso en Europa por su increíble eficacia en finales de la Copa de Suiza (13 de 14 ganadas).'],
  grasshopper: [1886, 'Suiza', 'Zúrich', 'Letzigrund', 'Hoppers', 'Super League (Suiza)', 'Club más laureado en la historia del fútbol suizo con 27 ligas y 19 copas nacionales.'],
  'sint truiden': [1924, 'Bélgica', 'Sint-Truiden', 'Stayen', 'De Kanaries', 'Pro League (Bélgica)', 'Tradicional club de Limburgo conocido por su cantera y vínculos con el fútbol japonés.'],
  'kv kortrijk': [1901, 'Bélgica', 'Cortrique', 'Guldensporenstadion', 'De Kerels', 'Pro League (Bélgica)', 'Tradicional representante flamenco en la máxima categoría belga.'],
  'zulte waregem': [2001, 'Bélgica', 'Waregem', 'Elindus Arena', 'Essevee', 'Pro League (Bélgica)', 'Dos veces campeón de la Copa de Bélgica y subcampeón liguero en 2013.'],
  'randers fc': [2003, 'Dinamarca', 'Randers', 'Cepheus Park', 'Hestene', 'Superliga (Dinamarca)', 'Bicampeón de la Copa de Dinamarca y habitual en fases europeas de verano.'],
  'silkeborg if': [1917, 'Dinamarca', 'Silkeborg', 'JYSK Park', 'SIF', 'Superliga (Dinamarca)', 'Campeón de liga en 1994 y ganador de la Copa de Dinamarca 2024.'],
  'tromso il': [1920, 'Noruega', 'Tromsø', 'Romssa Arena', 'Gutan', 'Eliteserien (Noruega)', 'El club profesional más septentrional del mundo en torneos UEFA, bicampeón de Copa noruega.'],
  'lillestrom sk': [1917, 'Noruega', 'Lillestrøm', 'Åråsen Stadion', 'Kanarifuglene', 'Eliteserien (Noruega)', 'Cinco veces campeón de liga y seis veces ganador de la Copa de Noruega.'],
  alanyaspor: [1948, 'Turquía', 'Alanya', 'Gain Park', 'Şimşekler', 'Süper Lig (Turquía)', 'Consolidado club mediterráneo de la élite turca con participaciones en Europa League.'],
  kasimpasa: [1921, 'Turquía', 'Estambul', 'Recep Tayyip Erdoğan', 'Apaçiler', 'Süper Lig (Turquía)', 'Histórico club del distrito portuario de Estambul, habitual en la Süper Lig.'],
  atromitos: [1923, 'Grecia', 'Peristeri', 'Peristeri Stadium', 'Astri', 'Super League (Grecia)', 'Dos veces finalista de la Copa de Grecia y habitual en la zona media-alta griega.'],
  'ofi crete': [1925, 'Grecia', 'Heraclión', 'Theodoros Vardinogiannis', 'Omilos', 'Super League (Grecia)', 'Principal club de la isla de Creta y campeón de la Copa de Grecia 1987.'],
  'fc vizela': [1939, 'Portugal', 'Vizela', 'Estádio do FC Vizela', 'Vizelenses', 'Liga Portugal (Portugal)', 'Club del Miño portugués con recientes temporadas en la máxima división lusa.'],
  'cs maritimo': [1910, 'Portugal', 'Funchal', 'Estádio do Marítimo', 'Verde-Rubros', 'Liga Portugal (Portugal)', 'Club histórico de Madeira con más de 40 temporadas en la primera división portuguesa.'],
  'gd chaves': [1949, 'Portugal', 'Chaves', 'Eng.º Manuel Branco Teixeira', 'Valentes Transmontanos', 'Liga Portugal (Portugal)', 'Orgullo de Trás-os-Montes, clasificado en varias ocasiones para torneos europeos.'],
  'pacos ferreira': [1950, 'Portugal', 'Paços de Ferreira', 'Capital do Móvel', 'Castores', 'Liga Portugal (Portugal)', 'Tercero en la liga portuguesa 2012–13 y habitual en rondas previas UEFA.'],
  'st mirren': [1877, 'Escocia', 'Paisley', 'SMiSA Stadium', 'The Buddies', 'Scottish Premiership (Escocia)', 'Uno de los clubes más antiguos de Escocia (1877), tres veces campeón de la Copa de Escocia.'],
  'ross county': [1929, 'Escocia', 'Dingwall', 'Global Energy Stadium', 'The Staggies', 'Scottish Premiership (Escocia)', 'Club de las Tierras Altas escocesas, campeón de la Copa de la Liga 2016.'],
  'st johnstone': [1884, 'Escocia', 'Perth', 'McDiarmid Park', 'The Saints', 'Scottish Premiership (Escocia)', 'Autor de un histórico doblete de copas en Escocia en la temporada 2020–21.'],
  'blau weiss linz': [1997, 'Austria', 'Linz', 'Hofmann Personal Stadion', 'Königsblaue', 'Bundesliga (Austria)', 'Heredero del histórico VÖEST Linz, consolidado en la Bundesliga austríaca.'],
  'scr altach': [1929, 'Austria', 'Altach', 'CASHPOINT Arena', 'SCRA', 'Bundesliga (Austria)', 'Principal equipo de Vorarlberg en la élite austríaca, con presencia en previas europeas.'],
  'wsg tirol': [1930, 'Austria', 'Wattens', 'Tivoli Stadion Tirol', 'WSG', 'Bundesliga (Austria)', 'Club del Tirol austríaco con varias temporadas consecutivas en la Bundesliga.'],
  'aalborg bk': [1885, 'Dinamarca', 'Aalborg', 'Aalborg Portland Park', 'AaB', 'Superliga (Dinamarca)', 'Cuatro veces campeón danés y recordado en fase de grupos de Champions League.'],
  'viborg ff': [1896, 'Dinamarca', 'Viborg', 'Energi Viborg Arena', 'De Grønne', 'Superliga (Dinamarca)', 'Campeón de la Copa de Dinamarca 2000 y club histórico de Jutlandia.'],
  valerenga: [1913, 'Noruega', 'Oslo', 'Intility Arena', 'Enga', 'Eliteserien (Noruega)', 'Cinco veces campeón de Noruega y principal equipo popular de la capital, Oslo.'],
  'sarpsborg 08': [2008, 'Noruega', 'Sarpsborg', 'Sarpsborg Stadion', 'S08', 'Eliteserien (Noruega)', 'Llegó a la fase de grupos de la UEFA Europa League 2018–19 eliminando a rivales de mayor presupuesto.'],
  'ifk norrkoping': [1897, 'Suecia', 'Norrköping', 'PlatinumCars Arena', 'Peking', 'Allsvenskan (Suecia)', 'Trece veces campeón de Suecia, uno de los gigantes clásicos del país.'],
  'kalmar ff': [1910, 'Suecia', 'Kalmar', 'Guldfågeln Arena', 'Smålands Stolthet', 'Allsvenskan (Suecia)', 'Campeón de la Allsvenskan 2008 y tres veces ganador de la Copa sueca.'],
  'kups kuopio': [1923, 'Finlandia', 'Kuopio', 'Väre Areena', 'Keltamustat', 'Veikkausliiga (Finlandia)', 'Múltiple campeón de Finlandia y habitual competidor europeo en el último decenio.'],
  kayserispor: [1966, 'Turquía', 'Kayseri', 'RHG Enertürk Enerji', 'Anadolu Yıldızı', 'Süper Lig (Turquía)', 'Campeón de la Copa de Turquía 2008 y sólido referente de Anatolia central.'],
  'asteras tripolis': [1931, 'Grecia', 'Trípoli', 'Theodoros Kolokotronis', 'Arkades', 'Super League (Grecia)', 'Club del Peloponeso con varias participaciones en la fase de grupos de Europa League.'],
  'shamrock rovers': [1899, 'Irlanda', 'Dublín', 'Tallaght Stadium', 'The Hoops', 'League of Ireland (Irlanda)', 'Club más laureado de Irlanda y primero en alcanzar rondas eliminatorias UEFA.'],
  'derry city': [1928, 'Irlanda', 'Derry', 'Ryan McBride Brandywell', 'Candystripes', 'League of Ireland (Irlanda)', 'Club de Irlanda del Norte que compite en la liga irlandesa con múltiples copas y ligas.'],
  'shelbourne fc': [1895, 'Irlanda', 'Dublín', 'Tolka Park', 'Shels', 'League of Ireland (Irlanda)', 'Histórico de Dublín con catorce ligas irlandesas y tradición centenaria.'],
  'st patrick s': [1929, 'Irlanda', 'Dublín', 'Richmond Park', 'The Saints', 'League of Ireland (Irlanda)', 'Uno de los clubes capitalinos más laureados de Irlanda, con múltiples ligas y copas FAI.'],
  'the new saints': [1959, 'Gales', 'Oswestry', 'Park Hall', 'TNS', 'Cymru Premier (Gales)', 'Dominador absoluto del fútbol galés y primer club de su liga en fase de liga europea.'],
  'linfield fc': [1886, 'Irlanda del Norte', 'Belfast', 'Windsor Park', 'The Blues', 'NIFL Premiership (Irl. Norte)', 'Posee el récord mundial de títulos de liga conquistados (más de 55 campeonatos).'],
  'larne fc': [1889, 'Irlanda del Norte', 'Larne', 'Inver Park', 'The Invermen', 'NIFL Premiership (Irl. Norte)', 'Primer club norirlandés en alcanzar una fase de liga de competición UEFA.'],
  'vikingur r': [1908, 'Islandia', 'Reikiavik', 'Víkingsvöllur', 'Víkingar', 'Besta deild (Islandia)', 'Múltiple campeón islandés y primer club de Islandia en jugar eliminatorias de Conference League.'],
  breidablik: [1950, 'Islandia', 'Kópavogur', 'Kópavogsvöllur', 'Blikar', 'Besta deild (Islandia)', 'Primer equipo islandés en alcanzar una fase de grupos de competición UEFA (2023).'],
  'valur reykjavik': [1911, 'Islandia', 'Reikiavik', 'Hlíðarendi', 'Valsarar', 'Besta deild (Islandia)', 'Uno de los dos gigantes históricos de Islandia con más de 20 títulos de liga.'],
  'ki klaksvik': [1904, 'Islas Feroe', 'Klaksvík', 'Við Djúpumýrar', 'KÍ', 'Betri deildin (Islas Feroe)', 'Hizo historia en 2023 como el primer club de Islas Feroe en jugar una fase de grupos UEFA.'],
  'hb torshavn': [1904, 'Islas Feroe', 'Tórshavn', 'Gundadalur', 'HB', 'Betri deildin (Islas Feroe)', 'Club más laureado de Islas Feroe con más de 24 títulos nacionales desde su fundación.'],
  'differdange 03': [2003, 'Luxemburgo', 'Differdange', 'Municipal', 'FCD03', 'BGL Ligue (Luxemburgo)', 'Campeón de Luxemburgo y múltiple vencedor de la Copa nacional en el siglo XXI.'],
  'f91 dudelange': [1991, 'Luxemburgo', 'Dudelange', 'Jos Nosbaum', 'F91', 'BGL Ligue (Luxemburgo)', 'Primer club luxemburgués en alcanzar la fase de grupos de la UEFA Europa League (2018).'],
  'hamrun spartans': [1907, 'Malta', 'Ħamrun', 'Victor Tedesco', 'Tas-Sikkina', 'Maltese Premier (Malta)', 'Histórico campeón maltés que dio el salto a las últimas rondas previas europeas.'],
  'lincoln red imps': [1976, 'Gibraltar', 'Gibraltar', 'Victoria Stadium', 'Red Imps', 'Gibraltar Football League', 'Dominador total de Gibraltar y primer club gibraltareño en fase de grupos UEFA (2021).'],
  'inter escaldes': [1991, 'Andorra', 'Escaldes-Engordany', 'Estadi Nacional', 'Inter', 'Primera Divisió (Andorra)', 'Tricampeón reciente de Andorra con campañas sólidas en previas de Conference League.'],
  'fc vaduz': [1932, 'Liechtenstein', 'Vaduz', 'Rheinpark Stadion', 'Fuz', 'Challenge League (Suiza)', 'Club insignia de Liechtenstein, récord de 50 Copas nacionales y presencia en grupos de Conference League.'],
};

const RAW_TO_TEAM_HISTORY = (
  entry: RawClubRow,
  fallbackOrigin: string
): TeamHistoryInfo => ({
  founded: entry[0],
  country: entry[1],
  city: entry[2],
  stadium: entry[3] ?? undefined,
  nickname: entry[4] ?? undefined,
  originLeague: entry[5] ?? fallbackOrigin,
  legend: entry[6],
  isVerifiedEntry: true,
});

export function resolveTeamHistory(params: {
  name: string;
  isFlag: boolean;
  region?: string | null;
  presetCompMeta?: { compId: string; div: 1 | 2 | 3 } | null;
  bankMatch?: ClubBankEntry | null;
  matchedCompId?: string | null;
  matchedDiv?: 1 | 2 | 3;
  strength?: number;
}): TeamHistoryInfo {
  const {
    name,
    isFlag,
    region,
    presetCompMeta,
    bankMatch,
    matchedCompId,
    matchedDiv,
    strength,
  } = params;

  const key = normalizeTeamCodeKey(name);

  if (isFlag) {
    const nat = NATIONAL_TEAM_HISTORY[key];
    if (nat) {
      return {
        founded: nat[0],
        country: nat[1],
        nickname: nat[2] ?? undefined,
        originLeague: nat[3],
        legend: nat[4],
        isVerifiedEntry: true,
      };
    }

    const regInfo = region ? REGION_ORIGIN[region] : null;
    return {
      country: name,
      originLeague: regInfo?.league || 'Selecciones FIFA',
      legend: regInfo
        ? `Selección nacional representante de ${regInfo.confed} en competiciones internacionales FIFA.`
        : `Selección nacional que compite en torneos internacionales y eliminatorias oficiales.`,
      isVerifiedEntry: false,
    };
  }

  // Clubes conocidos
  const originFromPreset = presetCompMeta
    ? COMP_ORIGIN_FALLBACK[presetCompMeta.compId]
    : null;
  const originFromMatched =
    matchedCompId && COMP_ORIGIN_FALLBACK[matchedCompId]
      ? COMP_ORIGIN_FALLBACK[matchedCompId]
      : null;
  const originFromBank = bankMatch
    ? BANK_TARGET_ORIGIN[bankMatch.targetLeague] || BANK_TARGET_ORIGIN.ANY
    : null;

  const divSuffix =
    presetCompMeta?.div && presetCompMeta.div > 1
      ? ` · ${presetCompMeta.div}ª Div.`
      : matchedCompId &&
          COMP_ORIGIN_FALLBACK[matchedCompId] &&
          matchedDiv &&
          matchedDiv > 1
        ? ` · ${matchedDiv}ª Div.`
        : '';

  const fallbackOrigin = originFromPreset
    ? `${originFromPreset.league}${divSuffix}`
    : originFromBank
      ? `${originFromBank.league}${bankMatch?.country ? ` (${bankMatch.country})` : ''}`
      : originFromMatched
        ? `${originFromMatched.league}${divSuffix}`
        : 'Club Personalizado';

  const clubRow = CLUB_HISTORY[key];
  if (clubRow) {
    return RAW_TO_TEAM_HISTORY(clubRow, fallbackOrigin);
  }

  // Fallback para clubes creados por el usuario o del Banco sin entrada curada
  const country =
    bankMatch?.country ||
    originFromPreset?.country ||
    originFromMatched?.country ||
    originFromBank?.country ||
    'Internacional';

  const tierDesc =
    typeof strength === 'number'
      ? strength >= 11
        ? 'plantel de alto calibre competitivo'
        : strength >= 8
          ? 'escuadra equilibrada y combativa'
          : 'club emergente con margen de crecimiento'
      : 'club participante';

  const legend = bankMatch
    ? `Club incorporado al Banco de Equipos${bankMatch.country ? ` (${bankMatch.country})` : ''} orientado a ${originFromBank?.league || 'ligas europeas'}; ${tierDesc}.`
    : originFromPreset
      ? `Club perteneciente a ${originFromPreset.league}${divSuffix}, preparado para competir por ascensos y títulos.`
      : `Club personalizado registrado en esta partida (${tierDesc}), listo para disputar ligas y torneos.`;

  return {
    country,
    originLeague: fallbackOrigin,
    legend,
    isVerifiedEntry: false,
  };
}

export { CLUB_HISTORY, NATIONAL_TEAM_HISTORY };
