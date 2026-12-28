/* Startsidan: verktygen i verktyg.js som appikoner. Själva hemskärmen är gemensam och ligger i brand/hemskarm.js. */
(() => {
  const mal = document.getElementById('sida');
  /* I demoläget får länkarna ?demo, så att demot fungerar även om ett verktyg öppnas i en ny flik */
  const lank = adress => {
    const u = new URL(adress, location.href);
    if (Demo.pa && u.href.startsWith(new URL('./', location.href).href)) u.search = '?demo';
    return u.href;
  };

  Hemskarm({
    mal, ikoner: IKONER,
    grupper: GRUPPER.map(g => ({ ...g, verktyg: g.verktyg.filter(v => !(Demo.pa && v.ejDemo)).map(v => ({ ...v, lank: lank(v.lank) })) })),
    docka: ['Placering', 'Namnplockare', 'Klasstimer', 'Slumpa grupper'], nyckel: 'lv-docka', minne: Demo.minne,
    fot: '<p>Elevnamn sparas bara i den här webbläsaren.</p>' + (Demo.pa ? '' : '<a class="pt-knapp pt-knapp--sekundar" href="?demo">Prova med påhittade elever</a>')
  });

  // demo.js lägger sin rad under bannern. Här flyttas den ned ovanför ikonerna.
  document.addEventListener('DOMContentLoaded', () => { const d = document.querySelector('.demorad'); if (d) mal.prepend(d); });
})();
