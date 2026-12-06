# Saldolaskuri

Lenkki- ja punttisaldojen laskuri puhelimeen.

- **Lenkit**: katto 3 h, slideri 0–2 h minuutin tarkkuudella.
- **Puntit**: katto 1 h, slideri 0–1 h minuutin tarkkuudella.
- Saldot voivat mennä katon yli. Katon yläpuolinen osa näkyy palkissa tiivistyvällä asteikolla.
- **Lunasta** aukeaa, kun molemmat saldot ovat katossa. Lunastus vaatii 2,3 sekunnin yhtäjaksoisen painalluksen ja vähentää katot saldoista, joten ylijäämä jää talteen.
- Jokaisen lisäyksen, lunastuksen ja nollauksen voi kumota viiden sekunnin ajan.
- **Pikatreeni**-nappi kysyy vahvistuksen, arpoo neljä liikettä (19 liikkeen joukosta) ja avaa suoraan ensimmäisen liikkeen animaation. Valmis-nappi (vahvistetaan) vie seuraavaan liikkeeseen. Viimeisen jälkeen näytetään slideri, jolla kirjataan treenin todellinen kesto (1–60 min) Puntteihin. Slideri on valmiiksi neljän liikkeen suunniteltujen kestojen summassa (kesto on kirjattu jokaiselle liikkeelle `liikkeet.js`:ään, `min`).
- Arvottua treeniä ei voi vaihtaa, perua eikä liikenäkymää sulkea ennen keston kirjausta. Sen ajan kaikki saldomuutokset ovat lukossa. Kesken oleva treeni tallentuu saldojen mukana, joten suljettu sovellus avautuu suoraan kesken jääneeseen liikkeeseen.

## Käyttö puhelimessa

Avaa https://toppe333.github.io/saldolaskuri/

- **iPhone (Safari):** Jaa → Lisää Koti-valikkoon.
- **Android (Chrome):** ⋮ → Lisää aloitusnäytölle / Asenna sovellus.

Kotinäytöltä avattuna sovellus toimii koko näytön tilassa ja myös ilman verkkoyhteyttä.

Huom: iPhonella kotinäytön sovelluksella on oma tallennustilansa. Safarissa kerätyt saldot eivät siirry sinne, joten käytä sovellusta alusta asti kotinäytön kuvakkeesta.

## Haptiikka

- Android: Vibration API (eri värinäkuviot lisäykselle, katolle ja lunastukselle).
- iPhone (iOS 18+): kevyt napautus piilotetun `<input switch>` -kytkimen kautta. Värinäkuvioita ei voi säätää.

## Tiedostot

- `index.html` – sovellus (HTML, CSS ja JS samassa tiedostossa)
- `liikkeet.js` – pikatreenin liikkeet ja niiden animaatiot (hahmot piirretään koodilla SVG:nä)
- `manifest.webmanifest`, `icons/` – kotinäytön asennus
- `sw.js` – offline-tuki
