/*
 * natale-testi.js - significati del tema natale, scritti per questo sito (tradizione e svago, nessuna previsione).
 * Ogni riga ha 12 testi, nell'ordine dei segni astrologici: Ariete, Toro, Gemelli, Cancro, Leone, Vergine, Bilancia,
 * Scorpione, Sagittario, Capricorno, Acquario, Pesci. "breve" serve al riassunto (solo Sole, Luna, Ascendente).
 * Regole di scrittura: niente salute, soldi, decisioni importanti o promesse; forme valide per tutti.
 */
(function (root) {
  'use strict';
  var ruolo = {
    sole: 'Nella tradizione: il carattere di fondo.',
    luna: 'Nella tradizione: le emozioni e ciò che ti fa sentire a casa.',
    mercurio: 'Nella tradizione: come pensi e come parli.',
    venere: 'Nella tradizione: gli affetti e i gusti.',
    marte: 'Nella tradizione: l\'energia e il modo di agire.',
    giove: 'Nella tradizione: l\'entusiasmo e la fiducia.',
    saturno: 'Nella tradizione: la pazienza e il senso del limite.',
    asc: 'È il segno che sorgeva a est nel momento della nascita. Nella tradizione: la prima impressione che dai.'
  };
  var testi = {
    sole: [
      'Ti accendi in fretta e ti piace cominciare. Aspettare il momento perfetto non fa per te: preferisci provare.',
      'Vai con calma e arrivi. Ami le cose concrete e quello che hai costruito un pezzo alla volta.',
      'Hai mille interessi e la battuta pronta. La noia è l\'unica compagnia che non sopporti.',
      'Proteggi chi ami e tieni da conto i ricordi. Sotto un guscio prudente c\'è molta tenerezza.',
      'Porti calore dove arrivi e ti piace che si veda. Dai il meglio quando qualcuno applaude, anche piano.',
      'Noti quello che agli altri sfugge. Per te voler bene è anche mettere a posto una cosa piccola.',
      'Cerchi l\'accordo e il bello. Prima di scegliere guardi i due lati, e a volte anche il terzo.',
      'Non ti fermi alla superficie. Parli poco di quello che senti, ma lo senti fino in fondo.',
      'Hai bisogno di spazio e di orizzonti larghi. Ridi volentieri e dici quello che pensi, a volte troppo presto.',
      'Hai passo lungo e testa sulle cose serie. Il tuo umorismo è asciutto e spesso sorprende.',
      'Ti piace pensare con la tua testa e stare in mezzo agli altri senza somigliare a nessuno.',
      'Assorbi gli umori intorno come una spugna. La fantasia è il tuo posto preferito.'
    ],
    luna: [
      'Le emozioni arrivano come una fiammata: forti, sincere e veloci a passare.',
      'Ti rassicurano le cose che restano: un posto, un sapore, una voce conosciuta.',
      'Per capire che cosa provi hai bisogno di raccontarlo. Parlarne ti alleggerisce.',
      'Senti tutto con intensità e ricordi ogni sfumatura. Un gesto affettuoso vale più di un discorso.',
      'Il tuo cuore ama la scena: quando vuoi bene lo fai in grande, e ti fa piacere essere al centro di un affetto.',
      'Provi a mettere in ordine anche le emozioni. Mostri affetto con attenzioni pratiche, più che con le parole.',
      'L\'armonia intorno a te conta molto. Un litigio in casa d\'altri ti pesa quasi quanto uno tuo.',
      'Le tue emozioni hanno radici profonde. Ti apri con pochi, ma con quei pochi del tutto.',
      'Il buonumore è il tuo rifugio. Quando l\'aria si fa pesante hai voglia di uscire e guardare lontano.',
      'Tieni i sentimenti sotto un cappotto ben chiuso. Chi ha pazienza scopre che dentro fa caldo.',
      'Guardi le tue emozioni da un passo di distanza, come se fossero curiose anche per te.',
      'Ti commuovono una musica, un film, lo sguardo di un passante. Ogni tanto cerchi un angolo di silenzio.'
    ],
    mercurio: [
      'Pensi veloce e vai dritto al punto. Le frasi lunghe le lasci agli altri.',
      'Ci metti un po\' a farti un\'idea, poi è difficile spostarla. Ti convincono più gli esempi che le teorie.',
      'Colleghi tutto con tutto e cambi argomento al volo. Con te una chiacchierata prende strade impreviste.',
      'Ricordi bene i toni, oltre alle parole. Spesso capisci una frase da come viene detta.',
      'Racconti con colore e ti piace tenere viva l\'attenzione. Una storia, detta da te, sembra più grande.',
      'Ami la precisione e le liste ben fatte. Se c\'è un errore in una pagina, l\'occhio ti cade lì.',
      'Pesi le parole e ascolti le ragioni di tutti. Il «dipende» è una delle tue risposte preferite.',
      'Fai domande che vanno a segno. Ti incuriosisce soprattutto quello che nessuno dice.',
      'Pensi in grande e salti qualche dettaglio. Le idee ti piacciono quando aprono una porta.',
      'Parli quando hai qualcosa da dire. I tuoi ragionamenti hanno fondamenta solide.',
      'Hai idee che arrivano di lato e spiazzano. Discutere, per te, è un gioco intelligente.',
      'Pensi per immagini più che per elenchi. A volte intuisci la risposta prima di saperla spiegare.'
    ],
    venere: [
      'In affetto fai spesso il primo passo. Ti piacciono i gesti spontanei e un pizzico di sfida.',
      'Ami le cose belle da toccare e gustare. Negli affetti cerchi presenza e tranquillità.',
      'Ti conquista chi sa farti ridere e parlare. La leggerezza è una forma di tenerezza.',
      'Vuoi bene prendendoti il tempo di esserci. Una cena in casa può valere una festa.',
      'Ti piace volere bene alla luce del sole, con sorprese e parole generose.',
      'Il tuo affetto sta nei particolari: ricordare come qualcuno prende il caffè, per esempio.',
      'Hai occhio per l\'eleganza e per i modi gentili. Stare in due ti viene naturale.',
      'I legami tiepidi ti dicono poco. Quando ti affezioni cerchi sincerità e intesa.',
      'Negli affetti cerchi compagnia di viaggio, risate e aria aperta. Le gabbie, anche dorate, ti stanno strette.',
      'Dai fiducia un poco alla volta. Apprezzi le cose ben fatte e gli affetti che reggono negli anni.',
      'Per te affetto e amicizia si somigliano molto. Ti attira chi ha un modo tutto suo di stare al mondo.',
      'Sei gentile fino a scioglierti. Ti toccano la poesia, le cose delicate e chi ha bisogno di ascolto.'
    ],
    marte: [
      'Parti subito e a tutta forza. Le cose semplici e veloci sono il tuo terreno.',
      'La tua energia è lenta a scaldarsi e difficile da fermare. Un passo, poi un altro.',
      'Fai tre cose insieme e ti diverti. La tua forza sta nella prontezza.',
      'Ti muovi di lato, come il granchio, e difendi con decisione chi ti sta a cuore.',
      'Ci metti passione e un certo stile. Se una cosa la fai tu, si deve vedere.',
      'Agisci con metodo: prima il piano, poi i gesti giusti, senza sprechi.',
      'Preferisci trattare che scontrarti. Quando c\'è da agire, lo fai volentieri in squadra.',
      'Hai una forza silenziosa e tenace. Sai aspettare senza perdere di vista la meta.',
      'Ti muove l\'entusiasmo. Se il traguardo è lontano, tanto meglio: c\'è più strada da vedere.',
      'Dosi le forze e non molli. Una salita ripida ti sembra solo una salita.',
      'Agisci a modo tuo e fuori orario. Le regole ti interessano soprattutto quando puoi ripensarle.',
      'Segui la corrente e l\'intuito. Dai il meglio quando una cosa ti tocca il cuore.'
    ],
    giove: [
      'La fiducia ti viene dal provare. Ogni inizio ti sembra una bella notizia.',
      'Trovi gioia nell\'abbondanza semplice: una tavola piena, un giardino, un pomeriggio lento.',
      'Il tuo entusiasmo cresce con le conoscenze: più persone, più libri, più domande.',
      'Ti allarga il cuore avere intorno i tuoi. La tua generosità sa di casa.',
      'Pensi in grande e contagi gli altri. La festa migliore è quella che organizzi tu.',
      'La fiducia, per te, nasce dalle cose fatte bene. Ti dà soddisfazione essere d\'aiuto.',
      'Credi negli incontri. Insieme, secondo te, quasi tutto viene meglio.',
      'Ti entusiasma andare a fondo. Un mistero vale più di dieci risposte facili.',
      'Hai sempre una valigia mezza pronta, almeno con la fantasia. Il mondo ti sembra un invito.',
      'Il tuo ottimismo è prudente: ti fidi di quello che cresce piano.',
      'Ti accendono le idee nuove e i progetti condivisi. Immagini volentieri un domani più gentile.',
      'La tua fiducia è fatta di sogni e di compassione. Vedi il buono anche dove è nascosto.'
    ],
    saturno: [
      'Impari a misurare lo slancio. Il freno, per te, è una conquista e non un difetto.',
      'Dai valore a ciò che dura. Cambiare ti costa, ma quando lo fai è per bene.',
      'Prendi sul serio le parole. Con il tempo scegli poche idee e le conosci a fondo.',
      'Hai un riserbo che protegge le emozioni. Mostrarle è un esercizio che si impara con dolcezza.',
      'Chiedi molto a te prima di farti avanti. Un applauso sincero ti mette quasi in imbarazzo.',
      'Hai un senso del dovere molto attento. Ogni tanto puoi lasciare una riga storta.',
      'Tieni alla parola data e alla giustizia. Prima di un accordo ci pensi a lungo.',
      'Custodisci i segreti, i tuoi e quelli degli altri. Allentare la presa è la tua lezione lenta.',
      'Cerchi un senso alle cose e non ti basta uno slogan. Le tue convinzioni sono passate al setaccio.',
      'Hai la stoffa di chi porta pesi senza raccontarlo. Ricordati che esiste anche la pausa.',
      'Unisci regole e libertà: ne accetti poche, ma con quelle sei di parola.',
      'Dai una forma ai sogni, con pazienza. Il confine tra te e gli altri lo disegni a matita.'
    ],
    asc: [
      'Entri in una stanza e si sente. Dai l\'idea di chi sa già dove andare.',
      'Trasmetti calma. Vicino a te viene voglia di rallentare e di sedersi.',
      'Sembri sempre sul punto di dire qualcosa di interessante. Rompi il ghiaccio con facilità.',
      'All\'inizio osservi da lontano. Poi basta un sorriso, e chi arriva si sente accolto.',
      'Hai una presenza che scalda. Anche quando non fai niente, gli occhi vengono dalla tua parte.',
      'Fai una prima impressione discreta e curata. Chi ti incontra pensa: di questa persona ci si può fidare.',
      'Metti gli altri a proprio agio. Hai modi gentili anche nelle giornate storte.',
      'Lo sguardo parla prima di te. Chi ti incontra intuisce che c\'è altro sotto.',
      'Porti aria fresca e una risata larga. Sembri di ritorno da un viaggio, o quasi in partenza.',
      'Al primo incontro hai un\'aria composta, quasi severa. Poi spunta l\'ironia, e cambia tutto.',
      'Hai qualcosa di insolito che resta in mente. Mescolarti alla folla non ti riesce del tutto.',
      'Dai un\'impressione morbida, un po\' sognante. Le persone finiscono per raccontarti le loro storie.'
    ]
  };
  var breve = {
    sole: ['slancio e voglia di cominciare', 'calma e concretezza', 'curiosità e parola facile', 'cura e memoria', 'calore e generosità', 'attenzione e precisione',
      'equilibrio e gusto', 'profondità e riserbo', 'spazio e buonumore', 'costanza e serietà', 'idee proprie e spirito libero', 'fantasia e sensibilità'],
    luna: ['emozioni pronte e schiette', 'bisogno di cose familiari', 'sentimenti da raccontare', 'affetti tenuti stretti', 'un cuore che ama mostrarsi', 'affetto nei gesti pratici',
      'desiderio di armonia', 'emozioni intense e private', 'allegria come rifugio', 'sentimenti protetti', 'un certo distacco curioso', 'grande empatia'],
    asc: ['un arrivo deciso', 'un\'aria tranquilla', 'un fare vivace', 'un inizio prudente e poi accogliente', 'una presenza che si nota', 'modi discreti',
      'modi cortesi', 'uno sguardo che incuriosisce', 'un\'aria aperta e allegra', 'un tono composto', 'un tocco originale', 'un\'aria sognante']
  };

  var api = { ruolo: ruolo, testi: testi, breve: breve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NataleTesti = api;
})(typeof window !== 'undefined' ? window : globalThis);
