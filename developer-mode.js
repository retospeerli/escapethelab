// ENTWICKLERMODUS – vor Veröffentlichung für Schülerinnen und Schüler deaktivieren.
// Zum Ausschalten: true durch false ersetzen. Alternativ die markierte Zeile
// in isMasterPassword auskommentieren; dann liefert die Funktion immer false.
// GitHub Pages liefert den Quellcode öffentlich aus. Das ist KEIN echter Passwortschutz.
export const DEV_MODE_ENABLED = true;
const MASTER_PASSWORD = 'ASTROMASTER';
export function isMasterPassword(input) {
  // MASTERPASSWORT-FUNKTION: folgende Zeile zum Deaktivieren auskommentieren.
  if (DEV_MODE_ENABLED && String(input ?? '').trim().toUpperCase() === MASTER_PASSWORD) return true;
  return false;
}
