/* citta.js - elenco di luoghi per il tema natale: [nome, latitudine, longitudine (est positiva), fuso IANA].
 * Coordinate al centesimo di grado (circa 1 km): bastano per ascendente e Luna. Nessuna rete. */
(function (root) {
  'use strict';
  var R = 'Europe/Rome';
  var IT = [
    ['Agrigento',37.31,13.58],['Alessandria',44.91,8.61],['Ancona',43.62,13.52],['Andria',41.23,16.30],['Aosta',45.74,7.32],
    ['Arezzo',43.46,11.88],['Ascoli Piceno',42.85,13.58],['Asti',44.90,8.21],['Avellino',40.91,14.79],['Bari',41.12,16.87],
    ['Barletta',41.32,16.28],['Belluno',46.14,12.22],['Benevento',41.13,14.78],['Bergamo',45.70,9.67],['Biella',45.57,8.05],
    ['Bologna',44.49,11.34],['Bolzano',46.50,11.35],['Brescia',45.54,10.22],['Brindisi',40.63,17.94],['Busto Arsizio',45.61,8.85],
    ['Cagliari',39.22,9.12],['Caltanissetta',37.49,14.06],['Campobasso',41.56,14.66],['Carpi',44.78,10.88],['Carrara',44.08,10.10],
    ['Caserta',41.07,14.33],['Castellammare di Stabia',40.70,14.49],['Catania',37.50,15.09],['Catanzaro',38.91,16.59],['Cesena',44.14,12.24],
    ['Chieti',42.35,14.17],['Como',45.81,9.09],['Cosenza',39.30,16.25],['Cremona',45.13,10.02],['Crotone',39.08,17.13],
    ['Cuneo',44.38,7.54],['Enna',37.57,14.28],['Faenza',44.29,11.88],['Fano',43.84,13.02],['Ferrara',44.84,11.62],
    ['Firenze',43.77,11.25],['Foggia',41.46,15.54],['Forlì',44.22,12.04],['Frosinone',41.64,13.34],['Gallarate',45.66,8.79],
    ['Gela',37.07,14.25],['Genova',44.41,8.93],['Giugliano in Campania',40.93,14.20],['Gorizia',45.94,13.62],['Grosseto',42.76,11.11],
    ['Imola',44.36,11.71],['Imperia',43.89,8.03],['Isernia',41.59,14.23],['L\'Aquila',42.35,13.40],['La Spezia',44.10,9.82],
    ['Lamezia Terme',38.97,16.31],['Latina',41.47,12.90],['Lecce',40.35,18.17],['Lecco',45.86,9.40],['Livorno',43.55,10.31],
    ['Lodi',45.31,9.50],['Lucca',43.84,10.50],['Macerata',43.30,13.45],['Mantova',45.16,10.79],['Marsala',37.80,12.43],
    ['Massa',44.04,10.14],['Matera',40.67,16.60],['Messina',38.19,15.55],['Milano',45.46,9.19],['Modena',44.65,10.93],
    ['Monza',45.58,9.27],['Napoli',40.85,14.27],['Novara',45.45,8.62],['Nuoro',40.32,9.33],['Olbia',40.92,9.50],
    ['Oristano',39.90,8.59],['Padova',45.41,11.88],['Palermo',38.12,13.36],['Parma',44.80,10.33],['Pavia',45.19,9.16],
    ['Perugia',43.11,12.39],['Pesaro',43.91,12.91],['Pescara',42.46,14.21],['Piacenza',45.05,9.69],['Pisa',43.72,10.40],
    ['Pistoia',43.93,10.92],['Pordenone',45.96,12.66],['Potenza',40.64,15.80],['Pozzuoli',40.83,14.12],['Prato',43.88,11.10],
    ['Ragusa',36.93,14.73],['Ravenna',44.42,12.20],['Reggio Calabria',38.11,15.65],['Reggio Emilia',44.70,10.63],['Rieti',42.40,12.86],
    ['Rimini',44.06,12.57],['Roma',41.90,12.50],['Rovigo',45.07,11.79],['Salerno',40.68,14.77],['Sanremo',43.82,7.78],
    ['Sassari',40.73,8.56],['Savona',44.31,8.48],['Sesto San Giovanni',45.53,9.24],['Siena',43.32,11.33],['Siracusa',37.08,15.29],
    ['Sondrio',46.17,9.87],['Taranto',40.47,17.24],['Teramo',42.66,13.70],['Terni',42.56,12.64],['Torino',45.07,7.69],
    ['Trani',41.28,16.42],['Trapani',38.02,12.51],['Trento',46.07,11.12],['Treviso',45.67,12.24],['Trieste',45.65,13.78],
    ['Udine',46.06,13.24],['Varese',45.82,8.83],['Venezia',45.44,12.32],['Verbania',45.92,8.55],['Vercelli',45.32,8.42],
    ['Verona',45.44,10.99],['Viareggio',43.87,10.25],['Vibo Valentia',38.68,16.10],['Vicenza',45.55,11.55],['Viterbo',42.42,12.11]
  ].map(function (c) { return [c[0], c[1], c[2], R]; });
  var WORLD = [
    ['Amburgo',53.55,9.99,'Europe/Berlin'],['Amsterdam',52.37,4.90,'Europe/Amsterdam'],['Atene',37.98,23.73,'Europe/Athens'],
    ['Barcellona',41.39,2.17,'Europe/Madrid'],['Belgrado',44.79,20.45,'Europe/Belgrade'],['Berlino',52.52,13.40,'Europe/Berlin'],
    ['Bruxelles',50.85,4.35,'Europe/Brussels'],['Bucarest',44.43,26.10,'Europe/Bucharest'],['Budapest',47.50,19.04,'Europe/Budapest'],
    ['Copenaghen',55.68,12.57,'Europe/Copenhagen'],['Dublino',53.35,-6.26,'Europe/Dublin'],['Francoforte',50.11,8.68,'Europe/Berlin'],
    ['Ginevra',46.20,6.14,'Europe/Zurich'],['Helsinki',60.17,24.94,'Europe/Helsinki'],['Istanbul',41.01,28.98,'Europe/Istanbul'],
    ['Kiev',50.45,30.52,'Europe/Kyiv'],['Lisbona',38.72,-9.14,'Europe/Lisbon'],['Londra',51.51,-0.13,'Europe/London'],
    ['Madrid',40.42,-3.70,'Europe/Madrid'],['Monaco di Baviera',48.14,11.58,'Europe/Berlin'],['Mosca',55.76,37.62,'Europe/Moscow'],
    ['Oslo',59.91,10.75,'Europe/Oslo'],['Parigi',48.86,2.35,'Europe/Paris'],['Praga',50.08,14.44,'Europe/Prague'],
    ['Stoccolma',59.33,18.07,'Europe/Stockholm'],['Varsavia',52.23,21.01,'Europe/Warsaw'],['Vienna',48.21,16.37,'Europe/Vienna'],
    ['Zagabria',45.81,15.98,'Europe/Zagreb'],['Zurigo',47.38,8.54,'Europe/Zurich'],
    ['Casablanca',33.57,-7.59,'Africa/Casablanca'],['Il Cairo',30.04,31.24,'Africa/Cairo'],['Johannesburg',-26.20,28.05,'Africa/Johannesburg'],
    ['Lagos',6.52,3.38,'Africa/Lagos'],['Nairobi',-1.29,36.82,'Africa/Nairobi'],['Tunisi',36.81,10.18,'Africa/Tunis'],
    ['Bangkok',13.76,100.50,'Asia/Bangkok'],['Dacca',23.81,90.41,'Asia/Dhaka'],['Dubai',25.20,55.27,'Asia/Dubai'],
    ['Giacarta',-6.21,106.85,'Asia/Jakarta'],['Hong Kong',22.32,114.17,'Asia/Hong_Kong'],['Manila',14.60,120.98,'Asia/Manila'],
    ['Mumbai',19.08,72.88,'Asia/Kolkata'],['Nuova Delhi',28.61,77.21,'Asia/Kolkata'],['Pechino',39.90,116.41,'Asia/Shanghai'],
    ['Seul',37.57,126.98,'Asia/Seoul'],['Shanghai',31.23,121.47,'Asia/Shanghai'],['Singapore',1.35,103.82,'Asia/Singapore'],
    ['Teheran',35.69,51.39,'Asia/Tehran'],['Tel Aviv',32.09,34.78,'Asia/Jerusalem'],['Tokyo',35.68,139.69,'Asia/Tokyo'],
    ['Auckland',-36.85,174.76,'Pacific/Auckland'],['Melbourne',-37.81,144.96,'Australia/Melbourne'],['Sydney',-33.87,151.21,'Australia/Sydney'],
    ['Bogotà',4.71,-74.07,'America/Bogota'],['Boston',42.36,-71.06,'America/New_York'],['Buenos Aires',-34.60,-58.38,'America/Argentina/Buenos_Aires'],
    ['Caracas',10.48,-66.90,'America/Caracas'],['Chicago',41.88,-87.63,'America/Chicago'],['Città del Messico',19.43,-99.13,'America/Mexico_City'],
    ['Denver',39.74,-104.99,'America/Denver'],['L\'Avana',23.11,-82.37,'America/Havana'],['Lima',-12.05,-77.04,'America/Lima'],
    ['Los Angeles',34.05,-118.24,'America/Los_Angeles'],['Miami',25.76,-80.19,'America/New_York'],['New York',40.71,-74.01,'America/New_York'],
    ['Rio de Janeiro',-22.91,-43.17,'America/Sao_Paulo'],['San Francisco',37.77,-122.42,'America/Los_Angeles'],['San Paolo',-23.55,-46.63,'America/Sao_Paulo'],
    ['Santiago del Cile',-33.45,-70.67,'America/Santiago'],['Toronto',43.65,-79.38,'America/Toronto'],['Vancouver',49.28,-123.12,'America/Vancouver'],
    ['Washington',38.91,-77.04,'America/New_York']
  ];
  var api = { italia: IT, mondo: WORLD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CittaNatale = api;
})(typeof window !== 'undefined' ? window : globalThis);
