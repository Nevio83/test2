/**
 * Der Warenkorb leert sich nur, wenn der Kunde es will oder bezahlt hat.
 *
 * Bis Dezember 2026 lief auf der Warenkorb-Seite eine Uhr („leert sich in 10:00
 * Minuten“) und loeschte danach alles. Wer in der Zeit seine Karte holte, stand
 * vor einem leeren Warenkorb, ohne Fehlermeldung im Protokoll.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const lies = (datei) => fs.readFileSync(path.join(__dirname, '..', datei), 'utf8');

/** Laufende Uhren (setInterval), die den Warenkorb loeschen. */
function uhrenLeeren(quelle) {
  const fund = [];
  for (const treffer of quelle.matchAll(/setInterval\(/g)) {
    let tiefe = 0;
    let ende = treffer.index;
    for (; ende < quelle.length; ende++) {
      if (quelle[ende] === '(') tiefe++;
      else if (quelle[ende] === ')' && --tiefe === 0) break;
    }
    const rumpf = quelle.slice(treffer.index, ende);
    if (/removeItem\(\s*['"]cart['"]\s*\)|setItem\(\s*['"]cart['"]\s*,\s*['"]\[\]['"]\s*\)|clearCart\(/.test(rumpf)) fund.push(rumpf.slice(0, 80));
  }
  return fund;
}

test('Keine Uhr leert den Warenkorb', () => {
  for (const datei of ['cart.js', 'app.js', 'home.js']) assert.deepStrictEqual(uhrenLeeren(lies(datei)), [], datei);
});

test('Kein Countdown auf der Warenkorb-Seite', () => {
  for (const datei of ['cart.js', 'cart.html']) assert.doesNotMatch(lies(datei), /leert sich in|cart-timer/i, datei);
});

test('Gegenprobe: Die alte Uhr wäre aufgefallen', () => {
  const alt = "timerInterval = setInterval(() => { timeLeft--; if (timeLeft <= 0) { clearInterval(timerInterval); localStorage.removeItem('cart'); updateCartPage(); } }, 1000);";
  assert.strictEqual(uhrenLeeren(alt).length, 1);
});
