/* Alla verktyg på startsidan. Ett nytt verktyg = ett nytt block i listan.
   Adresser till andra repon står på ETT ställe, så att ett byte av domän bara ändras här.
   larare är tom, eftersom de verktygen ligger i mapparna bredvid den här sidan. */
const SIDOR = {
  larare:  '',
  matte:   'https://patricktegnefur.github.io/matteverktyg/',
  begrepp: 'https://patricktegnefur.github.io/pluggad/',
  kartor:  'https://patricktegnefur.github.io/adlas/'
};

const GRUPPER = [
  { id: 'klassen', namn: 'Klassen', farg: 'bla', elever: true, verktyg: [
    { namn: 'Klasslistor', ikon: 'lista', lank: SIDOR.larare + 'klasser/', kort: 'Lägg in klassen en gång' },
    { namn: 'Placering', ikon: 'bankar', lank: SIDOR.larare + 'placering/', kort: 'Sal, regler och utskrift',
      genvag: { namn: 'Närvaro i dag', lank: SIDOR.larare + 'placering/?narvaro' } },
    { namn: 'Namnplockare', ikon: 'burk', lank: SIDOR.larare + 'namn/', kort: 'Även i ett litet fönster' },
    { namn: 'Slumpa grupper', ikon: 'grupper', lank: SIDOR.larare + 'grupper/', kort: 'Blandade nivåer, liknande nivåer eller ren slump' }
  ] },
  { id: 'undervisning', namn: 'Undervisning', farg: 'lila', verktyg: [
    { namn: 'Klasstimer', ikon: 'timer', lank: SIDOR.larare + 'klasstimer/', kort: 'En tid eller flera delar, även i litet fönster' },
    { namn: 'Brain break', ikon: 'paus', lank: SIDOR.larare + 'paus/', kort: 'Tre korta tävlingar på 2 till 4 minuter' },
    { namn: 'Miniräknare', ikon: 'raknare', lank: SIDOR.larare + 'miniraknare/', kort: 'Stor för tavlan' },
    { namn: 'Trippmätaren', ikon: 'matare', lank: SIDOR.larare + 'trippmatare/', kort: 'Gånger och delat med 10, 100 och 1 000' },
    { namn: 'Matteverktyg', ikon: 'matte', lank: SIDOR.matte, kort: 'Uppgifter, arbetsblad och block till tavlan' },
    { namn: 'ADlas', ikon: 'karta', lank: SIDOR.kartor, kort: 'Kartövningar i geografi' },
    { namn: 'pluggAD', ikon: 'korsord', lank: SIDOR.begrepp, kort: 'Flashcards, quiz och korsord' }
  ] }
];

/* Ikonerna följer figurreglerna: bläcklinjer och en ljus fyllning (klassen y).
   Delen med klassen r rör sig när man pekar på raden, och --till säger hur. */
const IKONER = {
  lista: '<rect class="y" x="9" y="6" width="30" height="36" rx="4"/><path class="r" style="--till: translateX(3px)" d="M22 16h10M22 24h10M22 32h10"/><path d="M15 16h1M15 24h1M15 32h1"/>',
  bankar: '<path d="M14 7h20"/><rect class="y r" style="--till: translateY(17px)" x="5" y="15" width="17" height="10" rx="2"/><rect class="y" x="26" y="15" width="17" height="10" rx="2"/><rect class="y r" style="--till: translateY(-17px)" x="5" y="32" width="17" height="10" rx="2"/><rect class="y" x="26" y="32" width="17" height="10" rx="2"/>',
  burk: '<path d="M19 18L15 5M30 18l5-11"/><path class="r" style="--till: translateY(-6px)" d="M25 22V4"/><path class="y" d="M11 18h26v20a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5z"/><path d="M18 30h12"/>',
  grupper: '<rect x="5" y="7" width="17" height="34" rx="4"/><rect x="26" y="7" width="17" height="34" rx="4"/><circle class="y r" style="--till: translateX(21px)" cx="13.5" cy="17" r="4.5"/><circle class="y" cx="13.5" cy="31" r="4.5"/><circle class="y r" style="--till: translateX(-21px)" cx="34.5" cy="31" r="4.5"/><circle class="y" cx="34.5" cy="17" r="4.5"/>',
  paus: '<circle class="y" cx="24" cy="24" r="18"/><path class="r" style="--till: scale(1.2)" d="M19 17v14M29 17v14"/>',
  raknare: '<rect x="9" y="5" width="30" height="38" rx="5"/><rect class="y" x="15" y="11" width="18" height="8" rx="2"/><path class="r" style="--till: scale(1.12)" d="M16 27h1M24 27h1M32 27h1M16 35h1M24 35h1M32 35h1"/>',
  timer: '<path d="M19 4h10M24 4v6"/><circle class="y" cx="24" cy="27" r="16"/><path class="r" style="--till: rotate(60deg); transform-origin: 50% 100%" d="M24 17v10"/>',
  matare: '<rect x="4" y="13" width="40" height="22" rx="4"/><path class="y" d="M31 13h9a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-9z"/><path d="M17.5 13v22M31 13v22"/><path class="r" style="--till: translateY(-3px)" d="M11 20v8M24 20v8M37.5 20v8"/>',
  matte: '<rect class="y" x="14" y="4" width="20" height="14" rx="3"/><path d="M7 24h34"/><rect class="r" style="--till: translateY(-2px)" x="14" y="30" width="20" height="14" rx="3"/>',
  karta: '<g class="r" style="--till: scaleX(1.12)"><path class="y" d="M5 13l12-5 14 5 12-5v28l-12 5-14-5-12 5z"/><path d="M17 8v28M31 13v28"/></g>',
  korsord: '<g class="r" style="--till: rotate(90deg)"><path class="y" d="M17 5h14v38H17z"/><path class="y" d="M5 17h38v14H5z"/><path d="M17 17h14v14H17z"/></g>'
};
