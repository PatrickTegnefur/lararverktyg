/* Alla verktyg på startsidan. Ett nytt verktyg = ett nytt block i listan.
   Adresser till andra repon står på ETT ställe, så att ett byte av domän bara ändras här.
   larare är tom, eftersom de verktygen ligger i mapparna bredvid den här sidan.
   kortnamn (får utelämnas) står under ikonen när namnet är för långt. \u00AD är ett osynligt ställe där ordet får delas. */
const SIDOR = {
  larare:  '',
  matte:   'https://patricktegnefur.github.io/matteverktyg/',
  begrepp: 'https://patricktegnefur.github.io/pluggad/',
  kartor:  'https://patricktegnefur.github.io/adlas/'
};

const GRUPPER = [
  { id: 'klassen', namn: 'Klassen', farg: 'bla', verktyg: [
    { namn: 'Klasslistor', ikon: 'lista', lank: SIDOR.larare + 'klasser/', kort: 'Lägg in klassen en gång' },
    { namn: 'Placering', ikon: 'bankar', lank: SIDOR.larare + 'placering/', kort: 'Sal, regler och utskrift' },
    { namn: 'Närvaro i dag', ikon: 'narvaro', lank: SIDOR.larare + 'placering/?narvaro', kort: 'Direkt till dagens närvaro', ejDemo: true },
    { namn: 'Namnplockare', kortnamn: 'Namn\u00ADplockare', ikon: 'burk', lank: SIDOR.larare + 'namn/', kort: 'Även i ett litet fönster' },
    { namn: 'Slumpa grupper', ikon: 'grupper', lank: SIDOR.larare + 'grupper/', kort: 'Blandade nivåer, liknande nivåer eller ren slump' }
  ] },
  { id: 'undervisning', namn: 'Undervisning', farg: 'lila', verktyg: [
    { namn: 'Klasstimer', ikon: 'timer', lank: SIDOR.larare + 'klasstimer/', kort: 'En tid eller flera delar, även i litet fönster' },
    { namn: 'Brain break', ikon: 'paus', lank: SIDOR.larare + 'paus/', kort: 'Fyra korta aktiviteter på 2 till 4 minuter' },
    { namn: 'Vilken ska bort?', ikon: 'bort', lank: SIDOR.larare + 'paus/#vilken-ska-bort', kort: 'Fyra saker att diskutera på tavlan' },
    { namn: 'Miniräknare', ikon: 'raknare', lank: SIDOR.larare + 'miniraknare/', kort: 'Stor för tavlan' },
    { namn: 'Matteverktyg', kortnamn: 'Matte\u00ADverktyg', ikon: 'matte', lank: SIDOR.matte, kort: 'Uppgifter, arbetsblad och block till tavlan' },
    { namn: 'ADlas', ikon: 'karta', lank: SIDOR.kartor, kort: 'Kartövningar i geografi' },
    { namn: 'pluggAD', ikon: 'kort', lank: SIDOR.begrepp, kort: 'Flashcards, quiz och korsord' }
  ] }
];

/* Ikonerna följer figurreglerna: bläcklinjer och en vit fyllning (klassen y).
   Delen med klassen r rör sig när man pekar på ikonen, och --till säger hur. */
const IKONER = {
  narvaro: '<circle class="y" cx="19" cy="14" r="8"/><path class="y" d="M4 41a15 15 0 0 1 30 0z"/><path class="r" style="--till: scale(1.2)" d="M33 20l4 4 7-9"/>',
  lista: '<rect class="y" x="9" y="6" width="30" height="36" rx="4"/><path class="r" style="--till: translateX(3px)" d="M22 16h10M22 24h10M22 32h10"/><path d="M15 16h1M15 24h1M15 32h1"/>',
  bankar: '<path d="M14 7h20"/><rect class="y r" style="--till: translateY(17px)" x="5" y="15" width="17" height="10" rx="2"/><rect class="y" x="26" y="15" width="17" height="10" rx="2"/><rect class="y r" style="--till: translateY(-17px)" x="5" y="32" width="17" height="10" rx="2"/><rect class="y" x="26" y="32" width="17" height="10" rx="2"/>',
  burk: '<path d="M19 18L15 5M30 18l5-11"/><path class="r" style="--till: translateY(-6px)" d="M25 22V4"/><path class="y" d="M11 18h26v20a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5z"/><path d="M18 30h12"/>',
  grupper: '<rect x="5" y="7" width="17" height="34" rx="4"/><rect x="26" y="7" width="17" height="34" rx="4"/><circle class="y r" style="--till: translateX(21px)" cx="13.5" cy="17" r="4.5"/><circle class="y" cx="13.5" cy="31" r="4.5"/><circle class="y r" style="--till: translateX(-21px)" cx="34.5" cy="31" r="4.5"/><circle class="y" cx="34.5" cy="17" r="4.5"/>',
  paus: '<circle class="y" cx="24" cy="24" r="18"/><path class="r" style="--till: scale(1.2)" d="M19 17v14M29 17v14"/>',
  bort: '<rect class="y" x="6" y="6" width="16" height="16" rx="3"/><rect class="y" x="26" y="6" width="16" height="16" rx="3"/><rect class="y" x="6" y="26" width="16" height="16" rx="3"/><path class="r" style="--till: translate(3px, 3px)" d="M28 28l12 12M40 28L28 40"/>',
  raknare: '<rect x="9" y="5" width="30" height="38" rx="5"/><rect class="y" x="15" y="11" width="18" height="8" rx="2"/><path class="r" style="--till: scale(1.12)" d="M16 27h1M24 27h1M32 27h1M16 35h1M24 35h1M32 35h1"/>',
  timer: '<path d="M19 4h10M24 4v6"/><circle class="y" cx="24" cy="27" r="16"/><path class="r" style="--till: rotate(60deg); transform-origin: 50% 100%" d="M24 17v10"/>',
  matte: '<rect class="y" x="14" y="4" width="20" height="14" rx="3"/><path d="M7 24h34"/><rect class="r" style="--till: translateY(-2px)" x="14" y="30" width="20" height="14" rx="3"/>',
  karta: '<g class="r" style="--till: scaleX(1.12)"><path class="y" d="M5 13l12-5 14 5 12-5v28l-12 5-14-5-12 5z"/><path d="M17 8v28M31 13v28"/></g>',
  kort: '<rect class="r" style="--till: rotate(10deg)" x="14" y="6" width="28" height="22" rx="4"/><rect class="y" x="5" y="18" width="30" height="23" rx="4"/><path d="M13 30h14"/>'
};
