/**
 * A keydown's letter, lower case, read off its keyCode as Phaser's Keys read
 * theirs: e.key is the input source's, "ㅂ" for Q under a Korean one, so the
 * quests, :q and the title's letters went dead while the Keys (by keyCode)
 * still worked. The keyCode also keeps a layout's own letters (an AZERTY's A
 * is A, where e.code would say KeyQ), and sendKey sets it. Any other key is
 * its e.key, lower case ("arrowleft", "1", ":").
 */
export function keyLetter(e: KeyboardEvent): string {
  const code = e.keyCode;
  return code >= 65 && code <= 90 ? String.fromCharCode(code + 32) : e.key.toLowerCase();
}
