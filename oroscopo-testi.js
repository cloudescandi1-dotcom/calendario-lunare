/*
 * oroscopo-testi.js - frasi dell'oroscopo, scritte per questo sito. Le regole che le scelgono sono in oroscopo.js.
 * Stati della Luna, nell'ordine: 0 Luna nuova, 1 primo quarto, 2 Luna piena, 3 ultimo quarto, 4 settimana senza fasi principali.
 * Regole di scrittura: niente salute, soldi, morte, gravidanza, decisioni importanti; niente promesse; forme valide per tutti.
 */
(function (root) {
  'use strict';
  // TEMI: riga = quanti segni dopo il tuo cade la fase (0-12)
  var temi = [
    // 0 - essere come si e'
    ['Puoi ripartire da qualcosa di piccolo che ti assomiglia, senza doverlo spiegare.',
     'La spinta è a farti avanti con naturalezza: di\' la tua, anche a voce bassa.',
     'La luce cade su di te, e può far piacere mostrarti nel modo più semplice.',
     'È il momento di posare qualche ruolo che ti va stretto e tornare a un passo tuo.',
     'Senza scadenze dal cielo, il ritmo lo dai tu: ascolta che cosa ti va davvero.'],
    // 1 - piccole cose care
    ['Si riparte dalle cose semplici: un oggetto caro, un angolo in ordine, un\'abitudine buona.',
     'Le piccole abitudini chiedono un ritocco: basta spostarne una per sentire aria nuova.',
     'Si vede bene che cosa ti mette a tuo agio, e spesso è già a portata di mano.',
     'Fai spazio: anche un solo cassetto vuoto può alleggerire la giornata.',
     'È una settimana da gustare piano, un piacere semplice alla volta.'],
    // 2 - parole
    ['Le parole cercano un inizio: una domanda gentile può aprire una bella conversazione.',
     'Un discorso lasciato a metà può ripartire, se trovi il tono giusto.',
     'Una chiacchierata può chiarire più di tante supposizioni: lascia parlare anche i silenzi.',
     'Non tutto va commentato: qualche parola in meno, questa volta, dice di più.',
     'I messaggi brevi e sinceri sono quelli che arrivano meglio.'],
    // 3 - casa e radici
    ['La casa è il punto di partenza: un dettaglio cambiato può farla sentire più tua.',
     'Tra le mura di casa c\'è voglia di muovere qualcosa: comincia da una stanza sola.',
     'Le radici si fanno sentire: una ricetta, una foto o un racconto possono scaldare la serata.',
     'Qualcosa in casa ha finito il suo compito: salutalo con un grazie e lascialo andare.',
     'Il posto che senti più tuo merita un po\' di tempo in più.'],
    // 4 - gioco e fantasia
    ['La fantasia riparte da un foglio bianco: gioca, senza pensare al risultato.',
     'Un\'idea divertente chiede di uscire dalla testa: provala in piccolo.',
     'C\'è voglia di festa anche nelle cose di ogni giorno: condividi una risata.',
     'Riprendi un gioco o un hobby lasciato da parte e guarda che cosa ti dice ancora.',
     'Lascia un\'ora senza programma: è lì che nascono le idee più leggere.'],
    // 5 - cura delle cose quotidiane
    ['Un nuovo ordine nasce da una lista corta: tre cose, non di più.',
     'I dettagli fanno resistenza: con calma e un po\' di metodo si sciolgono.',
     'Si nota il lavoro fatto bene, anche quello che di solito non si vede.',
     'Togli un passaggio inutile da ciò che fai ogni giorno e senti se cambia qualcosa.',
     'La cura sta nelle ripetizioni: fare bene una cosa piccola basta.'],
    // 6 - chi hai di fronte
    ['Un incontro può cominciare da un ascolto più attento del solito.',
     'Con chi hai di fronte può servire un passo a metà strada: prova a fare tu la prima mossa.',
     'Gli altri ti fanno da specchio: quello che ammiri in loro parla un po\' anche di te.',
     'Una vecchia incomprensione può perdere peso, se nessuno cerca di avere ragione.',
     'La buona compagnia, questa settimana, può voler dire anche non fare niente insieme.'],
    // 7 - curiosita'
    ['Qualcosa che non conosci ti incuriosisce: comincia da una domanda, non da una risposta.',
     'Una curiosità chiede di andare più a fondo: scava un poco, senza fretta.',
     'Quello che sembrava complicato può mostrarsi più semplice, visto da un altro lato.',
     'Puoi lasciare andare una convinzione vecchia e tenere la curiosità.',
     'I misteri piccoli fanno buona compagnia: non tutto va capito subito.'],
    // 8 - orizzonti
    ['L\'orizzonte si allarga: anche una strada mai fatta sotto casa può sembrare un viaggio.',
     'La voglia di altrove spinge: un libro o una mappa possono bastare per partire.',
     'Da lontano si vede meglio: guarda la tua settimana come un paesaggio.',
     'Di un viaggio passato resta l\'essenziale: ripensaci e scegli un ricordo da tenere.',
     'Fatti portare da una storia che viene da lontano, vera o inventata.'],
    // 9 - impegni
    ['Un impegno può ricominciare con un passo più leggero: scegli il primo gesto, solo quello.',
     'Quello che hai promesso chiede un po\' di costanza: un pezzetto al giorno va bene.',
     'Si vede la strada fatta: prima di guardare la prossima salita, voltati un momento.',
     'Una cosa portata a termine vale più di tre lasciate a metà: chiudine una.',
     'Tra un impegno e l\'altro, tieni libero un margine: ci sta bene anche il niente.'],
    // 10 - amici
    ['Un\'amicizia può prendere aria nuova con un invito semplice.',
     'Nel gruppo c\'è voglia di fare: porta una proposta e ascolta quelle degli altri.',
     'Le persone con cui passi volentieri il tempo si riconoscono subito: cerca la loro compagnia.',
     'Non serve esserci sempre e per tutti: scegli con chi dividere il tempo.',
     'Un saluto a chi non senti da un po\' può rallegrare due giornate, la tua e la sua.'],
    // 11 - calma
    ['L\'inizio, stavolta, è silenzioso: un\'idea può crescere prima di essere raccontata.',
     'Il rumore intorno aumenta: cerca un momento di calma e tienilo per te.',
     'Quello che di solito resta in ombra si lascia guardare con dolcezza.',
     'Il tempo rallenta: seguilo, almeno per una sera.',
     'La calma non è tempo perso: è lo spazio in cui le cose si posano.'],
    // 12 - ricordi e passaggi
    ['Un ciclo si chiude e un altro si affaccia: puoi restare un attimo sulla soglia.',
     'Un ricordo torna a bussare: ascoltalo, poi riprendi il cammino.',
     'Una storia del passato può mostrare un lato che non avevi notato.',
     'Ringrazia quello che è stato e viaggia con uno zaino più leggero.',
     'Tra ieri e domani c\'è una pausa: usala per guardarti intorno.']
  ];

  // GESTI: riga = quanti segni dopo il tuo si trova il Sole (0-12)
  var gesti = [
    ['scrivi una frase da tenere come motto fino alla prossima Luna nuova.', 'scegli tu la musica, almeno per una sera.', 'fatti una foto in un posto che ti piace.', 'togli dal calendario una cosa che non ti va.', 'dedica dieci minuti a non fare nulla.'],
    ['cambia posto a un oggetto che vedi tutti i giorni.', 'prepara con calma il tuo piatto preferito.', 'apparecchia bene anche se non aspetti nessuno.', 'regala un libro che hai già letto.', 'scegli un profumo di casa e fermati a sentirlo.'],
    ['impara una parola nuova e usala.', 'telefona invece di scrivere un messaggio.', 'racconta a qualcuno una cosa bella della giornata.', 'rileggi un vecchio messaggio gentile.', 'ascolta una canzone facendo caso solo alle parole.'],
    ['accendi una luce calda e spegni quella grande.', 'sistema una mensola, una sola.', 'fatti raccontare una storia da chi ha più anni di te.', 'riguarda tre fotografie di famiglia.', 'porta in casa un ramo, una foglia o un fiore.'],
    ['disegna qualcosa senza cancellare.', 'inventa una regola nuova per un vecchio gioco.', 'canta mentre fai altro.', 'riguarda un film che ti faceva ridere.', 'costruisci qualcosa con quello che hai in casa.'],
    ['scrivi a mano la lista di domani.', 'ripara una cosa piccola rimandata da tempo.', 'fai notare a qualcuno un lavoro ben fatto.', 'svuota le tasche e la borsa.', 'riordina un tavolo ascoltando la radio.'],
    ['chiedi «come va?» e aspetta la risposta.', 'lascia scegliere agli altri che cosa fare insieme.', 'fai un complimento sincero.', 'fai la prima mossa per una piccola pace.', 'fai una passeggiata in due, senza una meta.'],
    ['cerca il nome di una stella che vedi dalla finestra.', 'leggi tre pagine su un argomento mai toccato.', 'prendi un\'idea complicata e raccontala in due righe.', 'tieni una domanda senza cercare subito la risposta.', 'osserva una nuvola o un albero per qualche minuto.'],
    ['fai una strada diversa dal solito.', 'cerca sulla mappa un paese dal nome buffo.', 'trova un punto in alto e guarda lontano.', 'riascolta la musica di un viaggio.', 'prova una ricetta di un altro Paese.'],
    ['scegli una cosa da cominciare e dedicale un quarto d\'ora.', 'usa venti minuti per una cosa rimandata.', 'festeggia un piccolo traguardo già raggiunto.', 'cancella dalla lista quello che non serve più.', 'metti una pausa vera in mezzo alla giornata.'],
    ['proponi una merenda a chi abita vicino.', 'cerca qualcuno con cui condividere un hobby.', 'guarda la Luna in compagnia.', 'rispondi a quel messaggio rimasto in sospeso.', 'manda un saluto senza un motivo preciso.'],
    ['guarda il cielo per cinque minuti, senza telefono.', 'spegni le notifiche per un\'ora.', 'scrivi un pensiero e chiudilo in un cassetto.', 'lascia vuota una sera.', 'cammina piano, facendo caso ai rumori.'],
    ['annota un\'immagine appena apri gli occhi, al mattino.', 'ritrova un luogo della tua infanzia, anche solo su una mappa.', 'ringrazia qualcuno per una cosa di tanto tempo fa.', 'metti in una scatola i ricordi sparsi.', 'leggi una poesia ad alta voce.']
  ];

  // LUNA nel segno: [quando arriva durante la settimana, quando c'e' gia' il lunedi']
  var luna = {
    Ariete: ['ore di slancio, buone per cominciare una cosa semplice.', 'porta un po\' di quello slancio anche nei giorni dopo.'],
    Toro: ['ore da prendere con calma, un gesto dopo l\'altro.', 'il passo tranquillo dei primi giorni può fare da guida.'],
    Gemelli: ['ore vivaci, adatte a scambiare idee.', 'le chiacchiere dell\'inizio lasciano qualche spunto.'],
    Cancro: ['ore morbide, da passare con chi ti è caro.', 'la dolcezza dei primi giorni merita di durare un po\'.'],
    Leone: ['ore calde, in cui viene facile farsi notare con un sorriso.', 'il calore dell\'inizio si può dividere con gli altri.'],
    Vergine: ['ore buone per mettere cura nei particolari.', 'l\'ordine dei primi giorni rende più lieve il resto.'],
    Bilancia: ['ore in cui si cerca un punto d\'incontro, e un po\' di bellezza.', 'l\'equilibrio dell\'inizio è una buona misura per il resto.'],
    Scorpione: ['ore intense, da vivere senza alzare la voce.', 'quello che senti all\'inizio può restare un segreto tuo.'],
    Ofiuco: ['ore curiose, in cui si collegano cose che sembravano lontane.', 'le scoperte dei primi giorni chiedono tempo per posarsi.'],
    Sagittario: ['ore ariose, con lo sguardo che va lontano.', 'l\'allegria dell\'inizio può indicare una direzione.'],
    Capricorno: ['ore serie ma serene, un passo sicuro alla volta.', 'la costanza dei primi giorni è un buon appoggio.'],
    Acquario: ['ore originali, in cui un\'idea strana può far sorridere.', 'tieni da parte le idee insolite nate all\'inizio.'],
    Pesci: ['ore sognanti, da accompagnare con un po\' di musica.', 'l\'aria sognante dell\'inizio può seguirti ancora un poco.']
  };

  // SOLE E PIANETI nel segno, uno stato della Luna per colonna
  var pianeti = {
    Sole: ['Il Sole è da te: è il tuo periodo dell\'anno, e comincia un mese lunare nuovo.', 'Con il Sole nel tuo segno puoi fare un passo in piena luce.', 'Il Sole è nel tuo segno e la Luna gli sta di fronte: chiarezza e sentimento si parlano.', 'Il Sole è ancora dalla tua parte, anche mentre la Luna si assottiglia.', 'Il Sole attraversa il tuo segno e illumina anche i giorni più ordinari.'],
    Marte: ['Marte nel tuo segno accende la voglia di fare: usala poco alla volta.', 'Marte è da te e ha fretta: conta fino a tre prima di rispondere.', 'Marte nel tuo segno alza il volume: scegli tu quando abbassarlo.', 'Marte è da te, ma non serve correre: anche lo slancio sa aspettare.', 'Marte nel tuo segno fa buona compagnia a chi ha voglia di muoversi.'],
    Venere: ['Venere nel tuo segno invita a cercare il lato gentile delle cose.', 'Venere è da te: una cortesia può sciogliere un momento ruvido.', 'Venere nel tuo segno fa notare la bellezza dove di solito si passa in fretta.', 'Venere è da te e suggerisce di trattarti con garbo.', 'Venere nel tuo segno rende piacevoli anche le cose fatte senza un perché.'],
    Mercurio: ['Mercurio nel tuo segno porta parole fresche: annotale.', 'Mercurio è da te: pensieri veloci, da mettere in fila uno per uno.', 'Mercurio nel tuo segno aiuta a dare un nome a quello che senti.', 'Mercurio è da te e invita a rileggere prima di inviare.', 'Mercurio nel tuo segno ama le domande: fanne una in più.'],
    Giove: ['Giove nel tuo segno guarda in grande: lascia spazio a un\'idea ampia.', 'Giove è da te e ama l\'abbondanza: un po\' di misura non guasta.', 'Giove nel tuo segno invita alla generosità, anche con il proprio tempo.', 'Giove è da te: distingui ciò che è grande da ciò che è solo troppo.', 'Giove nel tuo segno tiene aperta una finestra: guarda fuori.'],
    Saturno: ['Saturno nel tuo segno ama gli inizi lenti: va bene anche un passo minuscolo.', 'Saturno è da te e ha pazienza: quello che resiste si può aggirare.', 'Saturno nel tuo segno riconosce il lavoro lungo: dagli il giusto valore.', 'Saturno è da te: tieni l\'essenziale e lascia il resto.', 'Saturno nel tuo segno dà un ritmo regolare a cui appoggiarsi.']
  };

  var api = { temi: temi, gesti: gesti, luna: luna, pianeti: pianeti };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OroscopoTesti = api;
})(typeof window !== 'undefined' ? window : globalThis);
