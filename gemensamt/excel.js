/* Klasslistor som Excel-fil (.xlsx).

   Excel.skapa(klasser)        ger en Excel-fil (Blob) med kolumnerna Klass, Namn och Flicka/pojke.
                                Har eleverna grupp och par kommer även Bordsgrupp och Bänkpar med
   await Excel.las(fil)        ger [{ namn, elever: [{ namn, kon, grupp, par }] }] från en fil som läraren har valt

   En xlsx-fil är en zip-fil med XML-filer i. Allt packas och packas upp här i webbläsaren, inget skickas någonstans.
   Bara kolumnerna för klass, namn, flicka/pojke, bordsgrupp och bänkpar används. Andra kolumner, till exempel personnummer, sparas aldrig. */
const Excel = (() => {
  const RUBRIK = ['Klass', 'Namn', 'Flicka/pojke'], IHOP = ['Bordsgrupp', 'Bänkpar'];
  const HJALP = ['Så här fyller du i listan', '', '1. Skriv en elev per rad på bladet Klasslistor: klass och namn.', '2. Kolumnen Flicka/pojke är frivillig. Välj i listan eller lämna tomt.', '3. Spara filen på din dator och läs in den under Klasslistor i Lärarverktyg.', '',
    'Har du redan en lista? Det går också bra med ett blad per klass, eller med kolumnerna Förnamn och Efternamn.', 'Kolumnerna Bordsgrupp och Bänkpar är frivilliga. Elever med samma värde sitter ihop, till exempel grupp 1 och par 1a. De blir ett förslag som går att använda i vilken sal som helst.', 'Skriv inte personnummer eller andra uppgifter här. De behövs inte och läses inte in.', 'Filen innehåller elevnamn. Förvara den säkert.'];

  /* ---------- Skapa en fil ---------- */
  const xml = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const HUVUD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', M = `xmlns="${NS}spreadsheetml/2006/main"`;
  const cell = (kol, rad, text, stil = 0) => text ? `<c r="${kol}${rad}" t="inlineStr" s="${stil}"><is><t xml:space="preserve">${xml(text)}</t></is></c>` : '';

  function skapa(klasser) {
    const ihop = klasser.some(k => k.elever.some(e => e.par)), slut = ihop ? 'E' : 'C';
    const rader = klasser.flatMap(k => k.elever.map(e => [k.namn, e.namn, e.kon ? Klasser.KON[e.kon] : '', ...(ihop ? [e.grupp || '', e.par || ''] : [])]));
    const sista = Math.max(rader.length + 1, 2), lista = [[...RUBRIK, ...(ihop ? IHOP : [])], ...rader].map((r, i) => `<row r="${i + 1}">${r.map((t, j) => cell('ABCDE'[j], i + 1, t, i ? 0 : 1)).join('')}</row>`).join('');
    const typ = (del, t) => `<Override PartName="/xl/${del}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${t}+xml"/>`;
    const lank = (nr, t, mal) => `<Relationship Id="rId${nr}" Type="${NS}officeDocument/2006/relationships/${t}" Target="${mal}"/>`;
    const lankar = l => `${HUVUD}<Relationships xmlns="${NS}package/2006/relationships">${l}</Relationships>`;
    return zip({
      '[Content_Types].xml': `${HUVUD}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${typ('workbook', 'sheet.main')}${typ('worksheets/sheet1', 'worksheet')}${typ('worksheets/sheet2', 'worksheet')}${typ('styles', 'styles')}</Types>`,
      '_rels/.rels': lankar(lank(1, 'officeDocument', 'xl/workbook.xml')),
      'xl/_rels/workbook.xml.rels': lankar(lank(1, 'worksheet', 'worksheets/sheet1.xml') + lank(2, 'worksheet', 'worksheets/sheet2.xml') + lank(3, 'styles', 'styles.xml')),
      'xl/workbook.xml': `${HUVUD}<workbook ${M} xmlns:r="${NS}officeDocument/2006/relationships"><sheets><sheet name="Klasslistor" sheetId="1" r:id="rId1"/><sheet name="Så här gör du" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Klasslistor!$A$1:$${slut}$${sista}</definedName></definedNames></workbook>`,
      'xl/styles.xml': `${HUVUD}<styleSheet ${M}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF3D3A4B"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
      'xl/worksheets/sheet1.xml': `${HUVUD}<worksheet ${M}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="14" style="0" customWidth="1"/><col min="2" max="2" width="32" style="0" customWidth="1"/><col min="3" max="5" width="16" style="0" customWidth="1"/></cols><sheetData>${lista}</sheetData><autoFilter ref="A1:${slut}${sista}"/><dataValidations count="1"><dataValidation type="list" allowBlank="1" sqref="C2:C2000"><formula1>"Flicka,Pojke,Annat"</formula1></dataValidation></dataValidations></worksheet>`,
      'xl/worksheets/sheet2.xml': `${HUVUD}<worksheet ${M}><cols><col min="1" max="1" width="110" customWidth="1"/></cols><sheetData>${HJALP.map((t, i) => `<row r="${i + 1}">${cell('A', i + 1, t, i ? 0 : 1)}</row>`).join('')}</sheetData></worksheet>`
    });
  }

  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  function zip(filer) {                        // zip utan komprimering, filerna är små
    const delar = [], register = []; let plats = 0, antal = 0;
    for (const [namn, text] of Object.entries(filer)) {
      const n = new TextEncoder().encode(namn), d = new TextEncoder().encode(text);
      const info = new DataView(new ArrayBuffer(26)); info.setUint16(0, 20, true); info.setUint16(2, 0x800, true); info.setUint16(8, 0x21, true);
      info.setUint32(10, crc(d), true); info.setUint32(14, d.length, true); info.setUint32(18, d.length, true); info.setUint16(22, n.length, true);
      const post = new DataView(new ArrayBuffer(16)); post.setUint32(12, plats, true);
      delar.push(new Uint8Array([0x50, 0x4B, 3, 4]), info, n, d);
      register.push(new Uint8Array([0x50, 0x4B, 1, 2, 20, 0]), info, new Uint8Array(post.buffer, 2), n);
      plats += 30 + n.length + d.length; antal++;
    }
    const langd = register.reduce((s, x) => s + x.byteLength, 0), slut = new DataView(new ArrayBuffer(22));
    slut.setUint32(0, 0x06054B50, true); slut.setUint16(8, antal, true); slut.setUint16(10, antal, true); slut.setUint32(12, langd, true); slut.setUint32(16, plats, true);
    return new Blob([...delar, ...register, slut], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* ---------- Läsa en fil ---------- */
  const fel = text => Object.assign(new Error(text), { visa: true });
  const MAX = 20e6;                            // så stor får en uppackad del vara

  async function packaUpp(buffer) {            // ger en funktion som hämtar texten i en av filerna
    const v = new DataView(buffer); let s = buffer.byteLength - 22;
    if (s < 0 || v.getUint32(0, true) !== 0x04034B50) throw fel('Filen är inte en vanlig Excel-fil (.xlsx). Har den lösenord eller är den i ett äldre format? Öppna den i Excel och spara den som Excel-arbetsbok utan lösenord.');
    while (s >= 0 && v.getUint32(s, true) !== 0x06054B50) s--;
    if (s < 0) throw fel('Excel-filen verkar vara skadad.');
    const poster = {}; let p = v.getUint32(s + 16, true);
    for (let i = v.getUint16(s + 10, true); i > 0; i--) {
      const n = v.getUint16(p + 28, true), namn = new TextDecoder().decode(new Uint8Array(buffer, p + 46, n));
      poster[namn] = { metod: v.getUint16(p + 10, true), langd: v.getUint32(p + 20, true), start: v.getUint32(p + 42, true) };
      p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return async namn => {
      const q = poster[namn]; if (!q) return null;
      const data = new Uint8Array(buffer, q.start + 30 + v.getUint16(q.start + 26, true) + v.getUint16(q.start + 28, true), q.langd);
      if (q.metod === 0) return new TextDecoder().decode(data);
      const las = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), delar = []; let storlek = 0;
      for (let r; !(r = await las.read()).done;) { storlek += r.value.length; if (storlek > MAX) { las.cancel(); throw fel('Excel-filen är för stor.'); } delar.push(r.value); }
      return new Blob(delar).text();
    };
  }

  const dela = text => new DOMParser().parseFromString(text || '<x/>', 'text/xml'), alla = (nod, namn) => [...nod.getElementsByTagNameNS('*', namn)];
  const textI = nod => alla(nod, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const kolumn = ref => [...ref.replace(/\d/g, '')].reduce((s, c) => s * 26 + c.charCodeAt(0) - 64, 0) - 1;

  async function blad(buffer) {                // alla synliga blad som [{ namn, rader: [[text]] }]
    const hamta = await packaUpp(buffer), bok = await hamta('xl/workbook.xml');
    if (!bok) throw fel('Filen är inte en Excel-fil (.xlsx).');
    const mal = Object.fromEntries(alla(dela(await hamta('xl/_rels/workbook.xml.rels')), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
    const texter = alla(dela(await hamta('xl/sharedStrings.xml')), 'si').map(textI), ut = [];
    for (const b of alla(dela(bok), 'sheet')) {
      if ((b.getAttribute('state') || 'visible') !== 'visible') continue;
      const m = mal[[...b.attributes].find(a => a.localName === 'id' && a.prefix)?.value] || '';
      const rader = alla(dela(await hamta(m[0] === '/' ? m.slice(1) : 'xl/' + m)), 'row').slice(0, 5000).map(r => {
        const rad = []; alla(r, 'c').forEach((c, i) => {
          const typ = c.getAttribute('t'), ref = c.getAttribute('r'), varde = alla(c, 'v')[0]?.textContent ?? '';
          rad[ref ? kolumn(ref) : i] = (typ === 's' ? texter[+varde] ?? '' : typ === 'inlineStr' ? textI(c) : varde).replace(/\s+/g, ' ').trim();
        });
        return Array.from(rad, t => t || '');
      });
      ut.push({ namn: b.getAttribute('name') || '', rader });
    }
    return ut;
  }

  /* Rubrikerna avgör vad kolumnerna betyder. Finns ingen kolumn för klass är bladets namn klassen. */
  const KOLUMN = {
    klass: /^(klass|klasser|grupp|undervisningsgrupp)$/i, namn: /^(namn|elev|elever|elevnamn|elevens namn|för- och efternamn)$/i,
    fornamn: /^(förnamn|tilltalsnamn)$/i, efternamn: /^efternamn$/i, grupp: /^(bordsgrupp|samarbetsgrupp)$/i, par: /^(bänkpar|par)$/i,
    kon: /^(kön|flicka ?\/ ?pojke|flicka eller pojke|f\/p)$/i
  };
  async function las(fil) {
    if (fil.size > MAX) throw fel('Excel-filen är för stor.');
    const klasser = new Map(); let rubriker = false;
    for (const { namn: bladnamn, rader } of await blad(await fil.arrayBuffer())) {
      const hitta = rad => Object.fromEntries(Object.entries(KOLUMN).map(([n, r]) => [n, rad.findIndex(t => r.test(t))]));
      const start = rader.slice(0, 15).findIndex(r => { const k = hitta(r); return k.namn >= 0 || k.fornamn >= 0; }); if (start < 0) continue;
      rubriker = true; const k = hitta(rader[start]);
      let klass = /^(blad|sheet|klasslist)/i.test(bladnamn) ? fil.name.replace(/\.[^.]*$/, '') : bladnamn;
      for (const rad of rader.slice(start + 1)) {
        let namn = k.fornamn >= 0 ? [rad[k.fornamn], rad[k.efternamn]].filter(Boolean).join(' ') : rad[k.namn] || '';
        if (k.fornamn < 0) namn = namn.replace(/^([^,]+), ([^,]+)$/, '$2 $1');   // "Lind, Ella" blir "Ella Lind"
        if (k.klass >= 0 && rad[k.klass]) klass = rad[k.klass];                    // tom klass betyder samma som raden ovanför
        if (!namn) continue;
        const nyckel = klass.toLowerCase(); if (!klasser.has(nyckel)) klasser.set(nyckel, { namn: klass.slice(0, 40), elever: [] });
        klasser.get(nyckel).elever.push({ namn: namn.slice(0, 80), kon: Klasser.konAv(rad[k.kon]), grupp: rad[k.grupp] || '', par: rad[k.par] || '' });
      }
    }
    if (!rubriker) throw fel('Hittar ingen kolumn med rubriken Namn. Använd den tomma mallen, eller skriv Klass och Namn överst i kolumnerna.');
    if (!klasser.size) throw fel('Listan är tom. Inget har ändrats.');
    return [...klasser.values()];
  }
  return { skapa, las };
})();
