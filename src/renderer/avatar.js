// Personaje pixelado por piezas: cabeza, ojos, boca, pelo o sombrero,
// accesorio, mascota, traje completo, colores, fondo y marco. Se compone en una
// rejilla de 16×16 (más 1 de marco) y después se sombrea solo: los bordes de
// abajo y de la derecha se oscurecen y los de arriba a la izquierda brillan.
//
// Letras de las piezas: K contorno · S piel · s sombra de piel · B ropa ·
// b sombra de ropa · H pelo/sombrero · W blanco · R rojo · Y oro · y oro oscuro ·
// C cian · M boca · P rosa · O naranja · o naranja oscuro · G verde ·
// N marrón · n marrón oscuro · L metal · T tostada.

const AV_HEADS = {
  round: { label: 'REDONDA', rows: ['', '', '', '.....KKKKKK.....', '....KSSSSSSK....', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KsSSSSSSsK...', '....KsSSSSsK....', '.....KKKKKK.....'] },
  square: { label: 'CUADRADA', rows: ['', '', '', '...KKKKKKKKKK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KsSSSSSSsK...', '...KssssssssK...', '...KKKKKKKKKK...'] },
  alien: { label: 'ALIEN', rows: ['', '', '', '...KKKKKKKKKK...', '..KSSSSSSSSSSK..', '..KSSSSSSSSSSK..', '..KSSSSSSSSSSK..', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '....KSSSSSSK....', '....KsSSSSsK....', '.....KssssK.....', '......KKKK......'] },
  slime: { label: 'BLANDI', rows: ['', '', '', '', '.......KK.......', '.....KKSSKK.....', '....KSSSSSSK....', '...KSSSSSSSSK...', '..KSSSSSSSSSSK..', '..KSSSSSSSSSSK..', '..KsSSSSSSSSsK..', '..KssssssssssK..', '...KKKKKKKKKK...'] },
  cat: { label: 'GATO', rows: ['', '...KK......KK...', '...KSK....KSK...', '...KSSKKKKSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KsSSSSSSsK...', '....KsSSSSsK....', '.....KKKKKK.....'] },
  bear: { label: 'OSITO', rows: ['', '..KKK......KKK..', '..KsSK....KSsK..', '..KSSKKKKKKSSK..', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KsSSSSSSsK...', '....KsSSSSsK....', '.....KKKKKK.....'] },
  robot: { label: 'ROBOT', rows: ['', '.......RR.......', '.......KK.......', '...KKKKKKKKKK...', '...KSSSSSSSSK...', '..KKSSSSSSSSKK..', '..KKSSSSSSSSKK..', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KssssssssK...', '...KSSSSSSSSK...', '...KKKKKKKKKK...'] },
};
const AV_BODY = ['', '', '', '', '', '', '', '', '', '', '', '', '', '....KBBBBBBK....', '...KBBBBBBBBK...', '...KbBBBBBBbK...'];

const AV_EYES = {
  dots: { label: 'PUNTOS', y: 6, rows: ['.....K....K.....', '.....K....K.....'] },
  big: { label: 'GRANDES', y: 6, rows: ['....WW....WW....', '....WK....KW....'] },
  happy: { label: 'FELIZ', y: 6, rows: ['.....K....K.....', '....K.K..K.K....'] },
  angry: { label: 'ENFADO', y: 5, rows: ['....KK....KK....', '.....K....K.....', '.....K....K.....'] },
  shades: { label: 'GAFAS', y: 6, rows: ['...KKKKKKKKKK...', '....KCK..KCK....'] },
  visor: { label: 'VISOR', y: 6, rows: ['...KKKKKKKKKK...', '...KRRRRRRRRK...', '...KKKKKKKKKK...'] },
  cyclops: { label: 'CICLOPE', y: 6, rows: ['......WWWW......', '......WKKW......'] },
  sleepy: { label: 'DORMIDO', y: 7, rows: ['....KKK..KKK....'] },
  wink: { label: 'GUIÑO', y: 6, rows: ['....KK....K.....', '..........K.....'] },
  tired: { label: 'OJERAS', y: 6, rows: ['....KK....KK....', '....ss....ss....'] },
  hearts: { label: 'ENAMORADO', y: 5, rows: ['....R.R..R.R....', '....RRR..RRR....', '.....R....R.....'] },
  stars: { label: 'ESTRELLAS', y: 5, rows: ['.....Y....Y.....', '....YYY..YYY....', '.....Y....Y.....'] },
  ko: { label: 'K.O.', y: 5, rows: ['....K.K..K.K....', '.....K....K.....', '....K.K..K.K....'] },
  money: { label: 'CODICIA', y: 5, rows: ['.....G....G.....', '....GGG..GGG....', '.....G....G.....'] },
};

const AV_MOUTHS = {
  smile: { label: 'SONRISA', y: 9, rows: ['.....K....K.....', '......KKKK......'] },
  flat: { label: 'SERIO', y: 10, rows: ['......KKKK......'] },
  open: { label: 'GRITO', y: 9, rows: ['......KKKK......', '......KMMK......', '.......KK.......'] },
  grin: { label: 'DIENTES', y: 9, rows: ['.....KKKKKK.....', '.....KWKWKK.....'] },
  tongue: { label: 'LENGUA', y: 9, rows: ['......KKKK......', '.......RR.......'] },
  mustache: { label: 'BIGOTE', y: 9, rows: ['....KKKKKKKK....', '....K......K....'] },
  none: { label: 'NADA', y: 10, rows: [] },
  vampire: { label: 'VAMPIRO', y: 9, rows: ['.....KKKKKK.....', '......W..W......'] },
  oh: { label: '¡OH!', y: 9, rows: ['.......KK.......', '......KMMK......', '.......KK.......'] },
  smirk: { label: 'PILLO', y: 9, rows: ['..........K.....', '......KKKK......'] },
  drool: { label: 'BABA', y: 9, rows: ['......KKKK......', '.........C......', '.........C......'] },
  beard: { label: 'BARBA', y: 9, rows: ['....HHHHHHHH....', '...HHHKKKKHHH...', '...HHHHHHHHHH...', '....HHHHHHHH....', '.....HHHHHH.....'] },
};

const AV_HATS = {
  none: { label: 'NADA', rows: [] },
  cap: { label: 'GORRA', rows: ['', '', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHHHH.'] },
  spiky: { label: 'PINCHOS', rows: ['', '....H..HH..H....', '....HH.HH.HH....', '...HHHHHHHHHH...', '...HHHHHHHHHH...', '...HH......HH...'] },
  long: { label: 'MELENA', back: true, rows: ['', '', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '..HHH......HHH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..'] },
  crown: { label: 'CORONA', rows: ['', '....Y..YY..Y....', '....YY.YY.YY....', '....YYYYYYYY....'] },
  wizard: { label: 'MAGO', rows: ['.......HH.......', '......HHHH......', '.....HHYHHH.....', '...HHHHHHHHHH...'] },
  phones: { label: 'CASCOS', rows: ['', '', '....HHHHHHHH....', '...H........H...', '..H..........H..', '', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..'] },
  antenna: { label: 'ANTENA', rows: ['.......RR.......', '.......RR.......', '........K.......'] },
  band: { label: 'NINJA', rows: ['', '', '', '', '...HHHHHHHHHHHH.', '.............HH.', '..............H.'] },
  horns: { label: 'CUERNOS', rows: ['', '..W..........W..', '..WW........WW..', '...WW......WW...'] },
  party: { label: 'FIESTA', rows: ['.......Y........', '.......HH.......', '......HYHH......', '.....HHHHYH.....'] },
  tophat: { label: 'CHISTERA', rows: ['....KKKKKKKK....', '....KHHHHHHK....', '....KRRRRRRK....', '..KKKKKKKKKKKK..'] },
  halo: { label: 'AUREOLA', rows: ['.....YYYYYY.....', '....Y......Y....', '.....YYYYYY.....'] },
  viking: { label: 'VIKINGO', rows: ['', '..W..........W..', '..WW.HHHHHH.WW..', '...WHHHHHHHHW...', '...HHYHHHHYHH...'] },
  propeller: { label: 'HÉLICE', rows: ['...RRRRKKCCCC...', '.......KK.......', '.....HHHHHH.....', '....HYYHHYYHH...', '...HHHHHHHHHH...'] },
  chef: { label: 'CHEF', rows: ['.....WWWWWW.....', '....WWWWWWWW....', '....WWWWWWWW....', '.....WWWWWW.....', '...KWWWWWWWWK...'] },
  cowboy: { label: 'VAQUERO', rows: ['', '.....HHHHHH.....', '.....HHYYHH.....', '.....HHHHHH.....', '.HHHHHHHHHHHHHH.'] },
  bunny: { label: 'CONEJO', rows: ['....WW....WW....', '....WP....PW....', '....WP....PW....', '....WW....WW....'] },
  afro: { label: 'AFRO', rows: ['....HHHHHHHH....', '..HHHHHHHHHHHH..', '.HHHHHHHHHHHHHH.', '.HHHHHHHHHHHHHH.', '.HH..........HH.', '.HH..........HH.', '.HH..........HH.'] },
  mohawk: { label: 'CRESTA', rows: ['.......HH.......', '.......HH.......', '......HHHH......', '......HHHH......'] },
  pirate: { label: 'PIRATA', rows: ['', '', '', '...RRRRRRRRRR...', '...RRWRRRRWRRRR.', '.............RR.'] },
  pumpkin: { label: 'CALABAZA', rows: ['.......GG.......', '.....OOOOOO.....', '....OoOOOOoO....', '...OOoOOOOoOO...', '...OoOOOOOOoO...'] },
  bob: { label: 'MEDIA MELENA', rows: ['', '', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '..HHHH....HHHH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HHH......HHH..'] },
  ponytail: { label: 'COLETA', rows: ['', '', '.....HHHHHH.....', '....HHHHHHHH.HH.', '...HHHHHHHHHHHH.', '...HH......HHH..', '.............HH.', '.............HH.', '..............H.'] },
  bun: { label: 'MOÑO', rows: ['......HHHH......', '......HHHH......', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HH......HH...'] },
  curly: { label: 'RIZOS', rows: ['', '....H.H.H.H.....', '...HHHHHHHHHH...', '..HHHHHHHHHHHH..', '..HHHHHHHHHHHH..', '..HH.H....H.HH..', '..H..........H..'] },
  pigtails: { label: 'COLETAS', rows: ['', '', '.....HHHHHH.....', '....HHHHHHHH....', '.HH.HHHHHHHH.HH.', 'HHH.HH....HH.HHH', 'HH............HH', 'HH............HH', '.H............H.'] },
  fringe: { label: 'FLEQUILLO', rows: ['', '', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HHHHHH...H...', '...HHH..........'] },
  santa: { label: 'PAPÁ NOEL', rows: ['...........WW...', '........RRRWW...', '......RRRRR.....', '.....RRRRRRR....', '...WWWWWWWWWW...'] },
};

const AV_ACCS = {
  none: { label: 'NADA', rows: [] },
  blush: { label: 'MOFLETES', y: 8, rows: ['....PP....PP....'] },
  freckles: { label: 'PECAS', y: 8, rows: ['....s.s..s.s....'] },
  glasses: { label: 'GAFOTAS', y: 5, rows: ['....KKK..KKK....', '...K...KK...K...', '....KKK..KKK....'] },
  patch: { label: 'PARCHE', y: 4, rows: ['...K............', '....KK....KKK...', '......KKKKKKK...', '.........KKK....'] },
  bandage: { label: 'TIRITA', y: 4, rows: ['..........WW....', '.........WW.....'] },
  earrings: { label: 'PENDIENTES', y: 9, rows: ['..Y..........Y..'] },
  gum: { label: 'CHICLE', y: 9, rows: ['..........PPP...', '.........PPPPP..', '..........PPP...'] },
  flower: { label: 'FLOR', y: 4, rows: ['..P.P...........', '...Y............', '..P.P...........'] },
  mic: { label: 'MICRO', y: 7, rows: ['..K.............', '..K.............', '...KKK..........'] },
  sweat: { label: 'SUDOR', y: 4, rows: ['...........C....', '..........CC....', '..........CC....'] },
  scar: { label: 'CICATRIZ', y: 5, rows: ['....R...........', '.....R..........', '....R...........'] },
};

// Mascotas: 5×5 en la esquina de abajo a la derecha, con contorno automático.
const AV_PETS = {
  none: { label: 'NADA', rows: [] },
  cat: { label: 'GATITO', rows: ['O...O', 'OOOOO', 'OKOKO', 'OOOOO', '.O.O.'] },
  slime: { label: 'SLIME', rows: ['..G..', '.GGG.', 'GGGGG', 'GKGKG', 'GGGGG'] },
  ghost: { label: 'FANTASMA', rows: ['.WWW.', 'WWWWW', 'WKWKW', 'WWWWW', 'W.W.W'] },
  duck: { label: 'PATITO', rows: ['..YY.', '.YKY.', 'OOYY.', '.YYYY', '..YY.'] },
  bot: { label: 'ROBOTITO', rows: ['..R..', 'LLLLL', 'LCLCL', 'LLLLL', '.L.L.'] },
  dragon: { label: 'DRAGÓN', rows: ['G.G..', 'GGGG.', 'GKGGG', '.GGGG', 'G..G.'] },
  chick: { label: 'POLLITO', rows: ['.YYY.', 'YKYKY', 'YYOYY', '.YYY.', '.O.O.'] },
  invader: { label: 'INVASOR', rows: ['.C.C.', 'CCCCC', 'CKCKC', 'CCCCC', 'C...C'] },
  poop: { label: 'CAQUITA', rows: ['..N..', '.NNN.', 'NWNWN', 'NNNNN', 'nnnnn'] },
  pumpkin: { label: 'CALABACÍN', rows: ['..G..', 'OOOOO', 'OYOYO', 'OOOOO', '.OOO.'] },
  bat: { label: 'MURCIÉLAGO', rows: ['K...K', 'KK.KK', 'KRKRK', '.KKK.', '..K..'] },
  crab: { label: 'CANGREJO', rows: ['R...R', 'RR.RR', '.RRR.', 'RKRKR', 'R.R.R'] },
  penguin: { label: 'PINGÜINO', rows: ['.KKK.', 'KWKWK', 'KWOWK', 'KWWWK', '.O.O.'] },
  shroom: { label: 'CHAMPI', rows: ['.RRR.', 'RWRWR', 'RRRRR', '.WKW.', '.WWW.'] },
  heart: { label: 'CORAZÓN', rows: ['RR.RR', 'RRRRR', 'RRRRR', '.RRR.', '..R..'] },
};

// Trajes completos. Los que tienen «hueco» dejan ver la cara del jugador
// (ojos y boca incluidos); los demás traen su propia cara.
function suitRows(top, mid, bottom) {
  return [...top, ...Array(9).fill(mid), ...bottom];
}
const AV_SUITS = {
  none: { label: 'SIN TRAJE', rows: [] },
  banana: { label: 'PLÁTANO', hole: true, rows: suitRows(['.......NN.......', '......KYYK......', '.....KYYYYK.....', '...KKYYYYYYKK...'], '..KYYYYYYYYYYK..', ['..KYYYYYYYYYYK..', '...KyYYYYYYyK...', '....KyyyyyyK....']) },
  dino: { label: 'DINO', hole: true, teeth: true, rows: suitRows(['.....KGK.KGK....', '....KGGGKGGGK...', '...KGGGGGGGGGK..', '..KGGGGGGGGGGGK.'], '..KGGGGGGGGGGK..', ['..KGGGGGGGGGGK..', '..KGGYYYYYYGGK..', '..KGGYYYYYYGGK..']) },
  duck: { label: 'PATO', hole: true, rows: suitRows(['.....KKKKKK.....', '....KYYYYYYK....', '...KYYYYYYYYK...', '..KYYOOOOOOYYK..'], '..KYYYYYYYYYYK..', ['..KYYYYYYYYYYK..', '..KYYYWWWWYYYK..', '..KYYYYYYYYYYK..']) },
  shark: { label: 'TIBURÓN', hole: true, teeth: true, rows: suitRows(['.......KK.......', '......KLLK......', '.....KLLLLK.....', '..KKKLLLLLLKKK..'], '..KLLLLLLLLLLK..', ['..KLLLLLLLLLLK..', '..KLLWWWWWWLLK..', '..KLLWWWWWWLLK..']) },
  frog: { label: 'RANA', hole: true, rows: suitRows(['...KKK....KKK...', '..KWKWK..KWKWK..', '..KGGGKKKKGGGK..', '..KGGGGGGGGGGK..'], '..KGGGGGGGGGGK..', ['..KGGGGGGGGGGK..', '..KGGYYYYYYGGK..', '..KGGGGGGGGGGK..']) },
  toast: { label: 'TOSTADA', hole: 'T', rows: suitRows(['...KKKK..KKKK...', '..KNNNNKKNNNNK..', '..KNTTTTTTTTNK..', '..KNTTTTTTTTNK..'], '..KNTTTTTTTTNK..', ['..KNTTTTTTTTNK..', '..KNNNNNNNNNNK..', '...KKKKKKKKKK...']) },
  ghost: { label: 'SÁBANA', rows: ['', '.....KKKKKK.....', '....KWWWWWWK....', '...KWWWWWWWWK...', '...KWWWWWWWWK...', '..KWWKKWWKKWWK..', '..KWWKKWWKKWWK..', '..KWWWWWWWWWWK..', '..KWWWWKKWWWWK..', '..KWWWWKKWWWWK..', '..KWWWWWWWWWWK..', '..KWWWWWWWWWWK..', '..KWWWWWWWWWWK..', '..KWWWWWWWWWWK..', '..KWWKWWKWWKWK..', '..KK.KK..KK.KK..'] },
  astro: { label: 'ASTRONAUTA', rows: ['', '.....KKKKKK.....', '....KWWWWWWK....', '...KWWWWWWWWK...', '..KWWKKKKKKWWK..', '..KWKCCCCCCKWK..', '..KWKCWCCCCKWK..', '..KWKCCCCCCKWK..', '..KWKCCCCCCKWK..', '..KWWKKKKKKWWK..', '...KWWWWWWWWK...', '....KKKKKKKK....', '...KWWWWWWWWK...', '..KWWWRWWYWWWK..', '..KWWWWWWWWWWK..', '..KWWWWWWWWWWK..'] },
  robot: { label: 'MECA', rows: ['.......RR.......', '.......KK.......', '....KKKKKKKK....', '...KLLLLLLLLK...', '..KKLLLLLLLLKK..', '...KLCCLLCCLK...', '...KLCCLLCCLK...', '...KLLLLLLLLK...', '...KLKKKKKKLK...', '...KLLLLLLLLK...', '....KKKKKKKK....', '.....KLLLLK.....', '..KKKKKKKKKKKK..', '..KLLLLRRLLLLK..', '..KLLYLLLLYLLK..', '..KLLLLLLLLLLK..'] },
  knight: { label: 'CABALLERO', rows: ['.......RRR......', '......RRK.......', '.....KKKKKK.....', '....KLLLLLLK....', '...KLLLLLLLLK...', '...KLLLLLLLLK...', '...KLKKKKKKLK...', '...KLLLLLLLLK...', '...KLLKLLKLLK...', '...KLLLLLLLLK...', '....KLLLLLLK....', '.....KKKKKK.....', '...KKKKKKKKKK...', '..KLLLLRRLLLLK..', '..KLLLRRRRLLLK..', '..KLLLLRRLLLLK..'] },
  skeleton: { label: 'ESQUELETO', rows: ['', '', '.....KKKKKK.....', '....KWWWWWWK....', '...KWWWWWWWWK...', '...KWWWWWWWWK...', '...KWKKWWKKWK...', '...KWKKWWKKWK...', '...KWWWKKWWWK...', '....KWWWWWWK....', '....KWKWKWWK....', '.....KKKKKK.....', '......KWWK......', '...KWWWWWWWWK...', '...KKKKWWKKKK...', '...KWWWWWWWWK...'] },
  box: { label: 'CAJA', rows: ['', '', '', '..KKKKKKKKKKKK..', '..KNNNNNNNNNNK..', '..KNNNNNNNNNNK..', '..KNKKKKKKKKNK..', '..KNKWKKKKWKNK..', '..KNKKKKKKKKNK..', '..KNNNNNNNNNNK..', '..KnnnnnnnnnnK..', '..KNNNNNNNNNNK..', '..KNNNNNNNNNNK..', '..KNNNNNNNNNNK..', '..KNNNNNNNNNNK..', '..KKKKKKKKKKKK..'] },
  pizza: { label: 'PIZZA', face: true, rows: ['', '..KKKKKKKKKKKK..', '..KNNNNNNNNNNK..', '..KNNNNNNNNNNK..', '..KYYRYYYYRYYK..', '..KYYYYYYYYYYK..', '..KRYYYYYYYYRK..', '..KYYYYYYYYYYK..', '..KYYYYYYYYYYK..', '...KRYYYYYYRK...', '...KYYYYYYYYK...', '....KYYYYYYK....', '....KYYRYYYK....', '.....KYYYYK.....', '......KYYK......', '.......KK.......'] },
  avocado: { label: 'AGUACATE', hole: true, rows: suitRows(['.....KKKKKK.....', '....KGGGGGGK....', '...KGGYYYYGGK...', '..KGGYYYYYYGGK..'], '..KGYYYYYYYYGK..', ['..KGGYYYYYYGGK..', '...KGGNNNNGGK...', '....KKKKKKKK....']) },
  hotdog: { label: 'PERRITO', hole: true, rows: suitRows(['................', '...KKKKKKKKKK...', '..KRRRRRRRRRRK..', '..KRYRRYRRYRRK..'], '..KNNNNNNNNNNK..', ['..KNNNNNNNNNNK..', '...KNNNNNNNNK...', '....KKKKKKKK....']) },
  chicken: { label: 'POLLO DE GOMA', rows: ['.......RR.......', '......RRRR......', '.....KKKKKK.....', '....KYYYYYYK....', '...KYYYYYYYYK...', '...KYKYYYYKYK...', '...KYYYOOYYYK...', '...KYYYOOYYYK...', '...KYYYRRYYYK...', '....KYYYYYYK....', '.....KYYYYK.....', '....KYYYYYYK....', '...KYYYYYYYYK...', '..KYYYYYYYYYYK..', '..KYYYYYYYYYYK..', '...KOK....KOK...'] },
  ninja: { label: 'NINJA', rows: ['', '', '.....KKKKKK.....', '....KRRRRRRK....', '...KBBBBBBBBKRR.', '...KBBBBBBBBK.R.', '...KSSSSSSSSK...', '...KSKSSSSKSK...', '...KBBBBBBBBK...', '...KBBBBBBBBK...', '....KBBBBBBK....', '.....KBBBBK.....', '....KBBBBBBK....', '...KBBBBBBBBK...', '...KBRRRRRRBK...', '...KbBBBBBBbK...'] },
  jack: { label: 'CALABAZA', body: true, rows: ['.......GG.......', '......GG........', '....KKKKKKKK....', '...KOOOOOOOOK...', '..KOOoOOOOoOOK..', '..KOoYOOOOYoOK..', '..KOYYYOOYYYOK..', '..KOoOOYYOOoOK..', '..KOYOYYYYOYOK..', '..KOoYYYYYYoOK..', '...KOOOOOOOOK...', '....KKKKKKKK....'] },
};

const AV_SKINS = ['#ffd9b8', '#f1b98c', '#c98a5a', '#8d5a3b', '#5ad06a', '#7ab8ff', '#b9bccb', '#ff8ad8', '#ffe14a'];
const AV_CLOTH = ['#ff4d5a', '#ffb547', '#ffe14a', '#3ddc97', '#3dc8ff', '#7c5cff', '#ff4d8d', '#f2f2f2', '#2a2a3a', '#8b5a2b'];
const AV_BGS = ['accent', '#141022', '#0f2a3a', '#3a0f2a', '#163a12', '#3a2a0f', '#000000', '#2b2d42'];
const AV_BGFX = { plain: 'LISO', checker: 'CUADROS', stars: 'ESTRELLAS', rays: 'RAYOS', grid: 'REJILLA', sunset: 'ATARDECER', galaxy: 'GALAXIA', matrix: 'MATRIZ', hearts: 'CORAZONES', clouds: 'NUBES', pumpkins: 'NOCHE DE BRUJAS', snow: 'NIEVE' };
const AV_FRAMES = { none: 'SIN MARCO', pixel: 'PIXEL', gold: 'ORO', neon: 'NEON', rainbow: 'ARCOIRIS', wood: 'MADERA', ice: 'HIELO', fire: 'FUEGO', candy: 'CARAMELO', diamond: 'DIAMANTE', glitch: 'GLITCH' };
const FRAME_COLORS = {
  pixel: ['#ffffff'], gold: ['#ffd84d', '#b8860b'], wood: ['#8b5a2b', '#5e3b1a', '#a8703a'], ice: ['#bdf3ff', '#6fd3ff', '#ffffff'],
  fire: ['#ff4d1a', '#ffb547', '#ffe14a', '#ff7a1a'], candy: ['#ff4d8d', '#ff4d8d', '#ffffff', '#ffffff'], diamond: ['#7df9ff', '#ffffff', '#b48cff', '#7df9ff'],
  rainbow: ['#ff4d5a', '#ffb547', '#ffe14a', '#3ddc97', '#3dc8ff', '#7c5cff'], glitch: ['#ff00ff', '#00ffff', '#000000', '#ffffff', '#00ff66'],
};

const AV_DEFAULT = { head: 'round', eyes: 'big', mouth: 'smile', hat: 'cap', skin: 0, shirt: 5, hatc: 0, bg: 'accent', bgfx: 'stars', frame: 'neon', acc: 'none', pet: 'none', suit: 'none' };

function avConfig(cfg) {
  return { ...AV_DEFAULT, ...(cfg || {}) };
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function cssAccent() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  return /^#[0-9a-f]{6}$/i.test(v) ? v : '#7c5cff';
}

// Fondo del retrato (dibujo según bgfx).
function paintAvatarBg(ctx, c, accent, N, cell) {
  const px = (x, y, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * cell, y * cell, cell, cell);
  };
  const size = N * cell;
  const presets = { sunset: '#2a0f3a', galaxy: '#0d0620', matrix: '#000a02', clouds: '#3d8bff', pumpkins: '#140a26', snow: '#0f1d3a' };
  const bg = presets[c.bgfx] && c.bg === 'accent' ? presets[c.bgfx] : c.bg === 'accent' ? shade(accent, 0.32) : c.bg;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  const light = c.bg === 'accent' ? shade(accent, 0.55) : shade(bg === '#000000' ? '#202020' : bg, 1.35);
  const rnd = seededRng(`${c.bgfx}|${bg}`);
  if (c.bgfx === 'checker') for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) (x + y) % 2 && px(x, y, light);
  if (c.bgfx === 'grid') for (let i = 0; i < N; i += 3) for (let j = 0; j < N; j++) px(i, j, light), px(j, i, light);
  if (c.bgfx === 'stars') for (const [x, y] of [[2, 2], [14, 3], [4, 9], [15, 11], [12, 1], [1, 14], [9, 2]]) px(x, y, '#ffffff');
  if (c.bgfx === 'rays') {
    ctx.save();
    ctx.translate(size / 2, size * 0.45);
    ctx.fillStyle = light;
    for (let i = 0; i < 12; i += 2) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, size, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6);
      ctx.fill();
    }
    ctx.restore();
  }
  if (c.bgfx === 'sunset') {
    const sun = ['#ffe14a', '#ffc04a', '#ff9a4a', '#ff6b6b', '#ff4d8d', '#d63cc8'];
    for (let y = 2; y < 12; y++) {
      const w = Math.round(Math.sqrt(Math.max(0, 25 - (y - 7) ** 2)) * 1.25);
      if (y > 7 && y % 2 === 0) continue;
      for (let x = 9 - w; x < 9 + w; x++) px(x, y, sun[Math.min(5, Math.floor((y - 2) / 1.7))]);
    }
    for (let x = 0; x < N; x++) px(x, 12, '#ff4d8d');
    for (let y = 13; y < N; y++) for (let x = 0; x < N; x++) if ((x + (y > 14 ? 1 : 0)) % 4 === 0 || y === 15) px(x, y, '#7c2bd6');
  }
  if (c.bgfx === 'galaxy') {
    for (let i = 0; i < 40; i++) {
      const a = i * 0.5;
      const r = i * 0.22;
      px(Math.round(9 + Math.cos(a) * r), Math.round(9 + Math.sin(a) * r * 0.7), ['#5b2bd6', '#c86bff', '#3d8bff'][i % 3]);
    }
    for (let i = 0; i < 14; i++) px(Math.floor(rnd() * N), Math.floor(rnd() * N), '#ffffff');
  }
  if (c.bgfx === 'matrix') for (let x = 0; x < N; x += 2) { const len = 3 + Math.floor(rnd() * 8); const y0 = Math.floor(rnd() * N); for (let k = 0; k < len; k++) px(x, (y0 + k) % N, k === len - 1 ? '#b6ffc8' : k > len - 4 ? '#3ddc5a' : '#0f6b25'); }
  if (c.bgfx === 'hearts') for (const [x, y] of [[2, 2], [13, 4], [3, 12], [14, 13], [8, 1]]) for (const [dx, dy] of [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) px(x + dx - 1, y + dy, '#ff4d8d');
  if (c.bgfx === 'clouds') {
    for (let y = 12; y < N; y++) for (let x = 0; x < N; x++) px(x, y, y === 12 ? '#9fd0ff' : '#6fb2ff');
    for (const [x, y] of [[1, 3], [11, 6], [6, 1]]) for (const [dx, dy] of [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1]]) px(x + dx, y + dy, '#ffffff');
  }
  if (c.bgfx === 'pumpkins') {
    for (const [x, y] of [[13, 2], [14, 2], [14, 3]]) px(x, y, '#fff6c2');
    for (const [x, y] of [[1, 13], [14, 14]]) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [0, 2], [2, 2]]) px(x + dx, y + dy, dy === 0 ? '#3ddc5a' : '#ff8a1f');
    for (let i = 0; i < 6; i++) px(Math.floor(rnd() * N), Math.floor(rnd() * 8), '#c86bff');
  }
  if (c.bgfx === 'snow') {
    for (let i = 0; i < 26; i++) px(Math.floor(rnd() * N), Math.floor(rnd() * N), '#ffffff');
    for (let x = 0; x < N; x++) px(x, N - 1, '#e8f4ff'), x % 3 && px(x, N - 2, '#e8f4ff');
  }
}

// Devuelve el personaje como data URL (PNG pixelado).
const heroCache = new Map();
function heroAvatarUrl(cfg, cell = 8) {
  const c = avConfig(cfg);
  const accent = cssAccent();
  const key = `${JSON.stringify(c)}|${accent}|${cell}`;
  if (heroCache.has(key)) return heroCache.get(key);
  const N = 18;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N * cell;
  const ctx = cv.getContext('2d');
  const px = (x, y, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * cell, y * cell, cell, cell);
  };
  paintAvatarBg(ctx, c, accent, N, cell);

  const skin = AV_SKINS[c.skin] || AV_SKINS[0];
  const cloth = AV_CLOTH[c.shirt] || AV_CLOTH[5];
  const hatc = AV_CLOTH[c.hatc] || AV_CLOTH[0];
  const pal = {
    K: '#0b0b12', S: skin, s: shade(skin, 0.78), B: cloth, b: shade(cloth, 0.7), H: hatc, W: '#ffffff', R: '#ff4d5a', Y: '#ffd84d', y: '#c9a227',
    C: '#6ff3ff', M: '#7a1b2b', P: '#ff8ad8', O: '#ff8a1f', o: '#c25a00', G: '#4cd964', N: '#a0682e', n: '#6e4520', L: '#9aa7bd', T: '#e8b25c',
  };
  if (c.suit === 'ghost') pal.W = '#eef2ff';

  // Rejilla de letras: se compone por capas y luego se pinta sombreada.
  const grid = Array.from({ length: 16 }, () => Array(16).fill(null));
  const draw = (rows, y0 = 0, x0 = 0) =>
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        const gy = y + y0;
        const gx = x + x0;
        if (ch !== '.' && pal[ch] && gy >= 0 && gy < 16 && gx >= 0 && gx < 16) grid[gy][gx] = ch;
      }
    });

  const suit = AV_SUITS[c.suit];
  const hat = AV_HATS[c.hat] || AV_HATS.none;
  const eyes = AV_EYES[c.eyes] || AV_EYES.dots;
  const mouth = AV_MOUTHS[c.mouth] || AV_MOUTHS.smile;
  const acc = AV_ACCS[c.acc] || AV_ACCS.none;
  if (suit && suit.rows.length) {
    if (suit.body) draw(AV_BODY);
    draw(suit.rows);
    if (suit.face) {
      // Cara pintada encima del traje (sin hueco).
      draw(eyes.rows, eyes.y);
      draw(mouth.rows, mouth.y);
    }
    if (suit.hole) {
      // Hueco ovalado para la cara, con su borde negro.
      const fill = suit.hole === true ? 'S' : suit.hole;
      const inHole = (x, y) => y >= 5 && y <= 11 && x >= 4 && x <= 11 && !((y === 5 || y === 11) && (x === 4 || x === 11));
      for (let y = 4; y <= 12; y++)
        for (let x = 3; x <= 12; x++) {
          if (inHole(x, y)) grid[y][x] = fill;
          else if ([[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => inHole(x + dx, y + dy))) grid[y][x] = 'K';
        }
      if (suit.teeth) for (let x = 4; x <= 11; x++) if (x % 2 === 0) grid[5][x] = 'W';
      draw(eyes.rows, eyes.y);
      draw(mouth.rows, mouth.y);
      if (c.acc !== 'none' && !['flower', 'earrings', 'mic'].includes(c.acc)) draw(acc.rows, acc.y);
    }
  } else {
    if (hat.back) draw(hat.rows);
    draw(AV_BODY);
    draw((AV_HEADS[c.head] || AV_HEADS.round).rows);
    draw(eyes.rows, eyes.y);
    draw(mouth.rows, mouth.y);
    draw(acc.rows, acc.y);
    draw(hat.back ? hat.rows.slice(0, 5) : hat.rows);
  }

  // Mascota con contorno, abajo a la derecha.
  const pet = AV_PETS[c.pet];
  if (pet && pet.rows.length) {
    const x0 = 11;
    const y0 = 11;
    for (let y = y0 - 1; y <= y0 + 5; y++) for (let x = x0 - 1; x <= x0 + 5; x++) {
      if (y < 0 || y > 15 || x < 0 || x > 15) continue;
      const inside = (yy, xx) => pet.rows[yy - y0]?.[xx - x0] && pet.rows[yy - y0][xx - x0] !== '.';
      if (!inside(y, x) && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => inside(y + dy, x + dx))) grid[y][x] = 'K';
    }
    draw(pet.rows, y0, x0);
  }

  // Contorno automático: pelo, gorros y accesorios que asoman fuera de la
  // cabeza reciben su borde negro, como el resto del personaje.
  if (c.outline !== false) {
    const solid = (x, y) => y >= 0 && y < 16 && x >= 0 && x < 16 && grid[y][x] && grid[y][x] !== 'K';
    const ring = [];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!grid[y][x] && (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1))) ring.push([x, y]);
    for (const [x, y] of ring) grid[y][x] = 'K';
  }

  // Sombreado automático.
  const SHADE = new Set(['S', 'B', 'H', 'Y', 'G', 'O', 'W', 'L', 'N', 'T', 'P', 'C']);
  // Solo cuenta como borde el contorno exterior: los ojos y la boca (también
  // negros) no deben manchar la piel de alrededor.
  const empty = (x, y) => y < 0 || y > 15 || x < 0 || x > 15 || !grid[y][x];
  const outer = (x, y) => empty(x, y) || (grid[y][x] === 'K' && (empty(x + 1, y) || empty(x - 1, y) || empty(x, y + 1) || empty(x, y - 1)));
  const edge = outer;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const ch = grid[y][x];
      if (!ch) continue;
      let col = pal[ch];
      // Los ojos y dientes (blanco o cian junto a la piel) no se sombrean.
      const inFace = (ch === 'W' || ch === 'C') && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid[y + dy]?.[x + dx] === 'S');
      if (SHADE.has(ch) && !inFace) {
        const dark = edge(x + 1, y) || edge(x, y + 1);
        const lit = edge(x - 1, y) || edge(x, y - 1);
        if (dark && !lit) col = shade(col, 0.8);
        else if (lit && !dark) col = shade(col, 1.18);
      }
      px(x + 1, y + 1, col);
    }

  // Marco
  if (c.frame !== 'none') {
    const ring = c.frame === 'neon' ? [accent, shade(accent, 1.4)] : FRAME_COLORS[c.frame] || ['#fff'];
    let i = 0;
    for (let k = 0; k < N; k++) {
      for (const [x, y] of [[k, 0], [N - 1, k], [N - 1 - k, N - 1], [0, N - 1 - k]]) px(x, y, ring[i++ % ring.length]);
    }
    if (c.frame === 'diamond') for (const [x, y] of [[0, 0], [N - 1, 0], [0, N - 1], [N - 1, N - 1]]) px(x, y, '#ffffff');
  }
  const url = cv.toDataURL();
  if (heroCache.size > 400) heroCache.clear();
  heroCache.set(key, url);
  return url;
}

// Solo la mascota, con su contorno (para que se pasee por la pantalla).
function petSpriteUrl(id, cell = 6) {
  const pet = AV_PETS[id];
  if (!pet || !pet.rows.length) return null;
  const pal = { K: '#0b0b12', W: '#ffffff', R: '#ff4d5a', Y: '#ffd84d', C: '#6ff3ff', P: '#ff8ad8', O: '#ff8a1f', G: '#4cd964', N: '#a0682e', n: '#6e4520', L: '#9aa7bd' };
  const cv = document.createElement('canvas');
  cv.width = cv.height = 7 * cell;
  const ctx = cv.getContext('2d');
  const at = (x, y) => pet.rows[y - 1]?.[x - 1] && pet.rows[y - 1][x - 1] !== '.';
  for (let y = 0; y < 7; y++)
    for (let x = 0; x < 7; x++) {
      let col = null;
      if (at(x, y)) col = pal[pet.rows[y - 1][x - 1]];
      else if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) col = pal.K;
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  return cv.toDataURL();
}

// Personaje al azar (solo con piezas que tengas).
function randomHero() {
  const own = (slot) => (id) => typeof cosmeticOwned !== 'function' || cosmeticOwned(slot, id);
  const pick = (o, slot) => {
    const k = Object.keys(o).filter(own(slot));
    return k[Math.floor(Math.random() * k.length)];
  };
  const idx = (a) => Math.floor(Math.random() * a.length);
  return {
    head: pick(AV_HEADS, 'head'), eyes: pick(AV_EYES, 'eyes'), mouth: pick(AV_MOUTHS, 'mouth'), hat: pick(AV_HATS, 'hat'),
    skin: idx(AV_SKINS), shirt: idx(AV_CLOTH), hatc: idx(AV_CLOTH), bg: AV_BGS[idx(AV_BGS)], bgfx: pick(AV_BGFX, 'bgfx'), frame: pick(AV_FRAMES, 'frame'),
    acc: Math.random() < 0.5 ? 'none' : pick(AV_ACCS, 'acc'), pet: Math.random() < 0.5 ? 'none' : pick(AV_PETS, 'pet'), suit: 'none',
  };
}
