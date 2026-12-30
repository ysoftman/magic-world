// Puts the cards together in the page's order and numbers them (index.html
// reads window.SPRITE_CARDS). A card is written in its unit's file under
// cards/, and what a card asks for and the record of what came of it are in
// the head comment of cards/common.js.
// Load order: last, after common → came → walk → gaits/*, betweens/*, gaps, ways, people-ways → foe → bosses, monsters,
// variants → npcs (index.html's script tags). Plain scripts, not modules: the
// page is also opened from disk.
window.SPRITE_CARDS = (() => {
  const P = window.SPRITE_PACK;
  const cards = [
    P.hero,
    P.heroWalk,
    ...P.bosses,
    ...P.monsters,
    ...P.variants,
    ...P.npcs,
    ...P.villagers,
  ];
  // A card whose sheet came and is not in the game yet (cards/came.js) shows
  // that sheet and is not one to draw again; one the game has (`have`, and no
  // `redo`) stays as it is. `file`: the sheet's name in art-src/sheets. A card
  // whose sheet a script makes (P.MADE) shows that one and is not one to draw
  // either, in the game or not; `made` tells it from one that came. Nor is one
  // of P.COVERED, unless its sheet came or is in the game all the same: its note
  // says why (`covered`), and no longer where to keep the sheet.
  const KEEP =
    /받은 그림은 \S+ 로 저장합니다\. (?:(?:지금 게임이 쓰는 )?\S+(?: 와 \S+)? 는 덮어쓰지 않습니다\. )?/;
  // A made card whose unit's file does not say so in its note: an NPC's standing
  // sheet and its walk (npcs.js), whose own note begins with why it was asked for.
  const ASKED = /^지금은 걷는 그림이 없어 새로 뽑는 시트입니다\. /;
  const madeNote = (c) =>
    c.note.startsWith("뽑지 않습니다.")
      ? c.note
      : `뽑지 않습니다. ${P.MADE[c.id]} 가 받은 그림으로 ${P.madeSheet(c.id)} 를 만듭니다. ${c.note.replace(KEEP, "").replace(ASKED, "")}`;
  const kept = (c) => {
    const waits = !!c.redo || !c.have;
    if (P.MADE[c.id])
      return {
        have: P.SHEETS + P.madeSheet(c.id),
        haveLabel: "만든 시트(첨부하지 않음)",
        note: madeNote(c),
        file: undefined,
        made: true,
        waits,
        redo: false,
      };
    if (c.file && P.CAME.has(c.id) && waits)
      return {
        have: P.SHEETS + c.file,
        haveLabel: "받은 시트(첨부하지 않음)",
        waits,
        redo: false,
      };
    return P.COVERED[c.id] && waits
      ? {
          note: `뽑지 않습니다. ${P.COVERED[c.id]} ${c.note.replace(KEEP, "")}`,
          file: undefined,
          covered: true,
          redo: false,
        }
      : {};
  };
  // The pictures made for a card to attach (refs/) are not kept for one that is
  // not to draw: `unkept` tells which they were and `remake` is the command that
  // makes them again. A picture in art-src/sheets stays. One to draw shows them
  // as ever, and has the command for those that are not there yet.
  const MADE_FOR = /^refs\/(.+)\.png$/;
  const remakeOf = (names) =>
    `~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/sprite-prompt-refs.py --only ${names.join(",")}`;
  const unkept = (c) => {
    const own = [
      ["ref", "그림 1", c.refLabel],
      ["style", "그림 2", c.styleLabel],
    ].filter(([field]) => MADE_FOR.test(c[field] ?? ""));
    if (!own.length) return {};
    const remake =
      c.remake ?? remakeOf(own.map(([field]) => MADE_FOR.exec(c[field])[1]));
    if (!c.covered && (c.redo || !c.have)) return { remake };
    return {
      remake,
      unkept: own.map(([field, tag, label]) => ({ tag, src: c[field], label })),
      ...Object.fromEntries(own.map(([field]) => [field, undefined])),
    };
  };
  return cards.map((c, i) => {
    const card = { ...c, ...kept(c), n: i + 1 };
    return { ...card, ...unkept(card) };
  });
})();
