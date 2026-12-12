'use strict';

const story = {
  arrival: { speaker:'Hilda', line:'Podívejte se na tabuli. Vlak ve 23:57. U cíle není ani písmeno.', next:'entry' },
  entry: { speaker:'Zdeněk', line:'V jízdním řádu taky není. A na rubu té jízdenky je malé číslo. Sedmnáct.', next:'beer' },
  beer: { speaker:'Adam', line:'Jestli tam mají výčep, klidně se dozvím, kam to jede, až po cestě.', next:'ticket' },
  ticket: { speaker:'Držitel jízdenky', line:'Jeden lístek. Jedno místo. Když ho podržím pod světlem, je tam ještě jedna věta. „Cestující se vrátí na stejné nástupiště.“', next:'board' },
  board: { speaker:'Nádražní rozhlas', line:'Poslední spoj ve 23:57. Držiteli jízdenky, nastoupíte?', yes:['car','Nastoupit'], no:['departure','Zůstat na nástupišti'] },
  car: { scene:'carriage', speaker:'Držitel jízdenky', line:'Uvnitř svítí jediné kupé. Na dveřích je sedmnáctka. Na stole stojí dvě sklenice.', next:'voice' },
  voice: { scene:'carriage', speaker:'Hlas z kupé', line:'Máš čas do příští zastávky. Otevřeš dveře?', yes:['meeting','Otevřít kupé'], no:['return','Nechat dveře zavřené'] },
  meeting: { scene:'carriage', speaker:'Držitel jízdenky', line:'Za dveřmi sedím já sám, o rok starší. Přisune mi druhou sklenici. „Příště si vezmi někoho s sebou.“', next:'endReturn' },
  endReturn: { scene:'returned', speaker:'Hilda · Návrat', line:'To bylo rychlé. Vystoupil jsi stejnými dveřmi, kterými jsi nastoupil. Jen ta jízdenka má teď dvě místa.', end:true },
  return: { scene:'returned', speaker:'Zdeněk · Návrat', line:'Vlak odjel a za minutu Tě tu vysadil. Až si prohlédneš lístek, všimni si data. Je na něm zítřek.', end:true },
  departure: { scene:'departure', speaker:'Adam', line:'Tak dobrá. Zůstaneme. Hele… za tím vlakem jsou dveře. Když tu stál, vůbec nebyly vidět.', next:'exit' },
  exit: { scene:'revealed', speaker:'Hilda', line:'Na těch dveřích svítí 17. A zevnitř někdo právě zaklepal. Otevřeme?', yes:['archive','Otevřít dveře'], no:['wait','Počkat na další spoj'] },
  archive: { scene:'revealed', speaker:'Zdeněk · Záznam', line:'Na stole leží deník. V kolonce „odjezd“ jsme zapsaní všichni čtyři. V kolonce „návrat“ zatím nikdo.', end:true },
  wait: { scene:'revealed', speaker:'Adam · Čekání', line:'Na tabuli se objevil další odjezd. Zase 23:57. Ale datum je přesně za rok. Tak to máme čas dát si tu jednu.', end:true }
};
