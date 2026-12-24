/**
 * formular.js — Absenden der Formulare auf den Infoseiten
 * (Kontakt, Retouren, Widerruf, Datenanfrage)
 *
 * Zustände nach DESIGN.md: Feldfehler mit Rand, Symbol und Satz, Knopf mit
 * Kreisel, Meldung unter dem Formular. Klappt das Senden nicht, bietet die
 * Meldung dieselbe Nachricht als fertige E-Mail an.
 *
 *   maiosFormular('contactForm', {
 *     adresse: '/api/contact',
 *     daten:   (f) => ({ … }),                  f = FormData
 *     erfolg:  'Nachricht gesendet.',           oder (antwort) => Satz
 *     mail:    (d) => ({ betreff, text }),      weglassen, wenn es keinen Ersatzweg gibt
 *     danach:  () => { … }                      nach dem Leeren des Formulars
 *   });
 */
'use strict';

window.maiosFormular = function (id, { adresse, daten, erfolg, mail, danach }) {
  const form = document.getElementById(id);
  const knopf = form.querySelector('[type="submit"]');
  form.noValidate = true;   // ohne dieses Skript prüft der Browser selbst
  const [fehlerfeld, statusfeld] = ['alert', 'status'].map((rolle) => {
    const feld = document.createElement('div');
    feld.className = 'info-breit';
    feld.setAttribute('role', rolle);
    return form.appendChild(feld);
  });

  function zeile(klasse, symbol, text) {
    const p = document.createElement('p');
    p.className = klasse;
    const i = document.createElement('i');
    i.className = 'bi bi-' + symbol;
    i.setAttribute('aria-hidden', 'true');
    const satz = document.createElement('span');
    satz.textContent = text;
    p.append(i, satz);
    return p;
  }

  function fehlersatz(feld) {
    if (feld.validity.typeMismatch) return 'Bitte eine E-Mail-Adresse mit @ eingeben.';
    if (feld.validity.badInput) return 'Bitte das Datum ganz eintragen oder leeren.';
    return 'Bitte ausfüllen.';
  }

  function pruefe(feld) {
    const alt = document.getElementById(feld.id + '-fehler');
    if (alt) alt.remove();
    // Ein Hilfesatz unter dem Feld bleibt auch neben der Fehlermeldung mit ihm verbunden
    const hilfe = (feld.getAttribute('aria-describedby') || '').split(' ').filter((id) => id && id !== feld.id + '-fehler');
    if (feld.validity.valid) {
      feld.removeAttribute('aria-invalid');
      if (hilfe.length) feld.setAttribute('aria-describedby', hilfe.join(' '));
      else feld.removeAttribute('aria-describedby');
      return true;
    }
    const p = zeile('m-feld-fehler', 'exclamation-circle', fehlersatz(feld));
    p.id = feld.id + '-fehler';
    feld.after(p);
    feld.setAttribute('aria-invalid', 'true');
    feld.setAttribute('aria-describedby', [p.id, ...hilfe].join(' '));
    return false;
  }

  // Wer einen Fehler behebt, sieht es beim Tippen, nicht erst beim nächsten Absenden
  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid')) pruefe(e.target);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (knopf.getAttribute('aria-busy')) return;   // schon unterwegs
    const falsch = [...form.elements].filter((f) => f.willValidate && f.type !== 'radio' && f.tagName !== 'BUTTON' && !pruefe(f));
    if (falsch.length) { falsch[0].focus(); return; }

    fehlerfeld.textContent = statusfeld.textContent = '';
    knopf.setAttribute('aria-busy', 'true');
    const werte = daten(new FormData(form));
    let status = 0;
    let antwort = {};
    try {
      const r = await fetch(adresse, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(werte)
      });
      status = r.status;
      antwort = await r.json();
    } catch (fehler) {
      console.error('Formular ' + id + ':', fehler);
    }
    knopf.removeAttribute('aria-busy');

    if (status === 200 && antwort.success) {
      statusfeld.append(zeile('m-meldung m-meldung-ok', 'check-lg', typeof erfolg === 'function' ? erfolg(antwort) : erfolg));
      form.reset();
      if (danach) danach();
      return;
    }
    // 4xx: Der Server sagt, was nicht stimmt. Sonst liegt es an uns oder am Netz.
    const p = zeile('m-meldung m-meldung-fehler', 'exclamation-circle',
      (status >= 400 && status < 500 && antwort.error) || 'Das Senden hat nicht geklappt.' + (mail ? '' : ' Bitte versuch es später noch einmal.'));
    if (mail) {
      const m = mail(werte);
      const a = document.createElement('a');
      a.href = 'mailto:maioscorporation@gmail.com?subject=' + encodeURIComponent(m.betreff) + '&body=' + encodeURIComponent(m.text);
      a.textContent = 'Stattdessen per E-Mail schicken';
      p.lastChild.append(' ', a);
    }
    fehlerfeld.append(p);
  });
};
