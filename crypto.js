// Das verrückte Optik-Labor – Zugangssystem (ES-Modul).
// Achtung: Clientseitige Spielcodes, keine echte Authentifizierung.
export const LEVEL_WORDS = Object.freeze({
  1: 'SCHATTEN',
  2: 'REFLEXION',
  3: 'SPEKTRUM',
  4: 'BRECHUNG',
  5: 'PHOTONEN',
  6: 'LOCHKAMERA',
  7: 'BIOPHOTON',
  8: 'STRAHLEN',
  9: 'WELLENFELD',
  10: 'LICHTQUANT'
});
export const LEVEL_COUNT = 7;

export function normalizeName(value) {
  return String(value ?? '').normalize('NFC')
    .replace(/ä/gi, 'AE').replace(/ö/gi, 'OE').replace(/ü/gi, 'UE')
    .replace(/[a-z]/g, c => c.toUpperCase());
}

export function validateName(value) {
  const name = normalizeName(value);
  if (!/^[A-Z]{6,}$/.test(name)) {
    throw new Error('Der Name muss mindestens 6 Buchstaben (A–Z) enthalten. Keine Leerzeichen, Zahlen oder Sonderzeichen.');
  }
  return name;
}

function transform(text, key, direction) {
  if (typeof text !== 'string' || !/^[A-Z]+$/.test(text) ||
      typeof key !== 'string' || !/^[A-Z]+$/.test(key)) {
    throw new Error('Vigenère benötigt ausschliesslich Grossbuchstaben A–Z.');
  }
  return Array.from(text, (letter, i) => {
    const p = letter.charCodeAt(0) - 65;
    const k = key.charCodeAt(i % key.length) - 65;
    return String.fromCharCode(65 + (p + direction * k + 26) % 26);
  }).join('');
}

export const encrypt = (text, key) => transform(text, key, 1);
export const decrypt = (text, key) => transform(text, key, -1);

export function codeForLevel(level, playerName) {
  const key = validateName(playerName);
  const word = LEVEL_WORDS[level];
  if (!word) throw new Error('Für dieses Level gibt es keinen Zugangscode.');
  return encrypt(word, key);
}

export function levelFromCode(code, playerName) {
  const key = validateName(playerName);
  const input = String(code ?? '').trim().replace(/[a-z]/g, c => c.toUpperCase());
  if (!/^[A-Z]{8,10}$/.test(input)) return null;
  const word = decrypt(input, key);
  return Number(Object.keys(LEVEL_WORDS).find(n => LEVEL_WORDS[n] === word)) || null;
}
