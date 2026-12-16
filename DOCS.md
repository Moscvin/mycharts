# MyCharts — documentație completă

Site gratuit, public, ca TradingView: https://moscvin.github.io/mycharts/
Repo: https://github.com/Moscvin/mycharts (public), branch `main`.

## 1. Cum rulează

- **Totul e un singur fișier:** `public/index.html`, cu HTML, CSS și JS (~1400 de linii lungi). Nu există server și nici build.
- **Graficul** folosește biblioteca lightweight-charts v4.2.0, de pe unpkg. Pe scara de preț nu există `setVisibleRange`.
- **Publicarea:** la fiecare `git push` pe `main`, GitHub Pages publică folderul `public/` (prin `.github/workflows/pages.yml`). Durează de obicei 1–3 minute, uneori mai mult.
- **Funcționează cu calculatorul tău oprit:** toate datele vin direct din browserul vizitatorului, din API-urile publice ale burselor.
- **Salvarea:** totul se ține în `localStorage`, adică separat pe fiecare browser. Nu există conturi.

### Lucru local
```bash
cd public && python3 -m http.server 8787
```
Deschide http://localhost:8787.

### Fișierele aplicației
`public/index.html` are acum doar structura paginii (~70 de rânduri). Stilul și codul sunt separate:
- `public/css/app.css` — tot stilul.
- `public/js/`, încărcate în ordine, ca scripturi obișnuite (nu module). Constantele și funcțiile de nivel de sus sunt comune tuturor fișierelor:
  - `01-baza-burse.js` — baza: `$`, `store`, setări `CS`, `theme`, `state` și bursele (Bybit, OKX…);
  - `02-indicatori.js` — matematică, registrul `IND` și LongShort PRO;
  - `03-grafic.js` — graficul, tipurile de grafic, seriile și panourile indicatorilor;
  - `04-desene.js` — uneltele de desen și bara din stânga;
  - `05-legenda-date-ui.js` — legenda, încărcarea datelor, bara de sus, iconițele, panoul de detalii, watchlist-ul;
  - `06-watchlist-meniuri-alerte.js` — liste, șabloane, layout-uri, replay, alerte;
  - `07-panouri-multigrafic.js` — fereastra de date, arborele, mai multe grafice.
- **Atenție la ordine:** codul care rulează imediat la încărcare poate folosi doar ce e declarat în fișierele de dinainte. Funcțiile apelate mai târziu (la click, la tick) pot folosi orice. De aceea `var gInit` stă în `01` și nu în `07`.

### Verificare de sintaxă înainte de commit
```bash
for f in public/js/*.js; do node --check "$f" || echo "EROARE în $f"; done
```

### Publicare
```bash
git add -A && git commit -m "..." && git push
```

## 2. Date (burse)

| Bursă | Simbol în app | Lumânări | Live |
|---|---|---|---|
| Binance spot | `BTCUSDT` | api.binance.com | WebSocket stream.binance.com:9443 |
| Binance futures | `BTCUSDT.P` | fapi.binance.com | WebSocket fstream.binance.com |
| Bybit / OKX / Gate / Coinbase / Bitget | `BYBIT:CLUSDT.P`, `OKX:BTCUSDT`… | API REST al bursei | polling REST la 2 s |

Funcțiile cheie:
- **Pentru simboluri:**
  - `isF(x)`: perpetual (`.P`).
  - `rawS(x)`: simbolul fără prefix și fără `.P`.
  - `exOf(x)`: numele bursei.
  - `baseOf` și `quoteOf`: moneda de bază și cea de cotare.
- **Lumânări:**
  - `KLURL(sym)`: URL-ul de lumânări. Pentru alte burse dă `mckl:...`.
  - `window.fetch` e suprascris ca să trimită `mckl:` la `mcKl()`. Acolo `EXS[bursă].kl()` traduce răspunsul în formatul Binance.
- **Prețuri și liste:**
  - `EXS.{BYBIT,OKX,GATE,COINBASE,BITGET}` au fiecare `kl` (lumânări), `list` (simboluri) și `tick` (prețuri pe 24h).
  - `tickers(list)`: prețuri pe 24h pentru watchlist, de pe orice bursă.
  - `ALLSYM`: toate simbolurile, ~13.400 de perechi. Listele altor burse se încarcă la prima deschidere a căutării (`loadExchanges()`).
- **Nu merg:**
  - **MEXC și KuCoin:** nu permit cereri din browser (CORS). Ar avea nevoie de un server proxy.
  - **Indicii TradingView** (BTC.D, TOTAL): nu există pe nicio bursă.

## 3. Funcționalități (ce e făcut)

- **Graficul:**
  - Tipuri, ca în TradingView: bare, lumânări, lumânări goale, Heikin Ashi, linie, linie cu marcaje, linie în trepte, arie, linie de bază (nivelul de bază la 50% din prețurile vizibile, `baseMid`), coloane (scara pornește de la prețurile vizibile, nu de la 0), maxim-minim. Transformarea barelor e în `mpt(c, închiderea anterioară)`.
  - **Tipuri care nu depind de timp** (adăugate pe 15.12.2026): Renko, Line break (3 linii), Kagi, Point & Figure (inversare la 3 căsuțe), Range.
    - Se construiesc din barele bursei: `RAWD` sunt barele bursei, iar `data` e ce arată graficul (`xfD()`, `xform`).
    - Indicatorii se calculează pe cărămizi, ca în TradingView.
    - **Setări, ca în TradingView** (`xfDialog`, salvate pe fiecare grafic în `mc_xfs`, implicite în `XSD`). Se deschid din butonul ⚙ de lângă „Tip grafic”, vizibil doar la aceste tipuri, sau din click-dreapta pe grafic → „Setări Renko…”.
      - Renko: metoda mărimii căsuței (ATR / tradițională), lungimea ATR, mărimea căsuței, sursa (închidere / OHLC), fitil (implicit pornit; arată cât a mers prețul în sens opus până s-a format cărămida).
      - Line break: numărul de linii (1–10, implicit 3).
      - Kagi: inversare ATR, fixă sau procentuală.
      - Point & Figure: mărimea căsuței (ATR / tradițională), inversarea în căsuțe (implicit 3), sursa (maxim/minim, ca în TradingView, sau închidere).
      - Range: interval ATR sau fix.
      - Lungimea ATR implicită e 14. ATR e calculat pe barele încărcate, rotunjit la pasul de preț și ținut minte pentru simbol, interval și lungime (`xATR`, `XB`).
      - Când alegi „Tradițională”, câmpul pornește de la ATR-ul curent.
      - Ca pagina să nu se blocheze, căsuța e mărită automat dacă ar ieși peste 20.000 de căsuțe pe tot istoricul.
    - Fiecare cărămidă are ora barei care a format-o; cărămizile din aceeași bară primesc +1 s, ca timpul să crească.
    - Live: `onK` actualizează `RAWD`, iar `xfLive` reconstruiește cel mult o dată pe secundă.
    - Kagi e o linie în trepte, verde (yang) sau roșie (yin). Point & Figure apare ca lumânări (coloane X verzi, O roșii), nu cu simbolurile X/O.
    - Replay e oprit pentru aceste tipuri.
  - **Lumânări de volum și Arie HLC** (15.12.2026) sunt desenate de noi, prin seriile personalizate din lightweight-charts 4.1+ (`addCustomSeries`, clasele `VolCandles` și `HlcArea`).
    - Lumânări de volum: lățimea corpului e proporțională cu volumul, față de cel mai mare volum din zona vizibilă, cu un minim de 12%. Fitilul respectă setarea „Fitil”.
    - Arie HLC: linia maximului (verde), a minimului (roșu) și a închiderii (gri), cu umplere verde între maxim și închidere și roșie între închidere și minim.
    - Scara automată folosește maximul și minimul, iar eticheta de preț arată închiderea (`priceValueBuilder`).
  - Graficul are acum toate cele 18 tipuri din TradingView.
- **Culori la starea activă** (15.12.2026), luate din stilurile TradingView pentru tema întunecată:
  - Unealta de desen activă și butoanele active din bara din dreapta și din antet au fundal gri `#303030`, colțuri rotunjite de 6px, iar iconița își păstrează culoarea. Înainte erau albastre.
  - Comutatoarele pornite (magnet, „rămâi în desen”, blocare, ascundere) au fundal alb `#f2f2f2` și iconiță neagră.
  - Simbolul selectat din watchlist are fundal `#142e61`, ca în TradingView; acesta nu s-a schimbat.
- **Hover ca în TradingView** (15.12.2026). Iconița nu își schimbă culoarea, doar fundalul:
  - buton normal, rând din watchlist sau din lista de indicatori: `#222`;
  - buton activ (unealtă, bara din dreapta, antet): `#464646`;
  - comutator pornit (magnet etc.): `#dbdbdb`;
  - meniuri (context, unelte, meniul graficului): fundal `#131313`, iar elementul de sub mouse `#222`;
  - simbolul selectat din watchlist rămâne `#142e61` și la hover.
- **Prețul nou din watchlist** (15.12.2026), ca în TradingView, cu fundalul neschimbat:
  - tot numărul devine brusc, fără tranziție, verde `#22ab94` sau roșu `#f23645`, timp de 500 ms (în TradingView: `highlightUp` și `highlightDown`);
  - apoi numărul revine la gri, dar cifrele care s-au schimbat, de la prima cifră diferită până la capăt, rămân colorate până la următorul preț (în TradingView: `plus` și `minus`), de exemplu 44,9**38.95**;
  - starea fiecărui simbol e în `FLS`, iar animația continuă cu `animation-delay` negativ, așa că redesenarea listei nu o repornește.
- **Schimb și Schimb% din watchlist** (15.12.2026), ca în TradingView: textul e verde `#22ab94` sau roșu `#f23645`, fără fundal, iar valorile negative au minus tipografic (−). Verdele `#089981` al lumânărilor nu s-a schimbat.
- **Desene pe server și aplicație pe iPhone** (16.12.2026):
  - Desenele se salvează automat în worker (ruta `/draw`, tabelul D1 `draws`), la 2 s după orice schimbare. Câștigă versiunea cea mai nouă, după timpul `mc_draw_t`.
  - La pornire, la revenirea în pagină și la fiecare 30 s, pagina ia versiunea de pe server dacă e mai nouă.
  - Pe alt dispozitiv: Alerte → Alerte pe server → „Desene și alerte pe alt dispozitiv”, apoi linkul `#sync=<cod>`. Același cod înseamnă aceleași desene și alerte.
  - iPhone: în Safari, Partajare → „Adaugă pe ecranul principal” (`manifest.webmanifest`, `icons/`, meta `apple-mobile-web-app-*`).
  - Pe ecrane sub 600px, bara de sus și cea de jos se derulează orizontal.
- **Interfață de telefon** (16.12.2026): sub 600px (`body.mob`) graficul ocupă tot ecranul. Jos e o bară de navigare (`#mnav`): Watchlist, Grafic, Desene, Alerte, Mai mult. Panourile se deschid pe tot ecranul, iar bara de desen la cerere. Alegerea unui simbol din watchlist duce la grafic. „Mai mult” (`#msheet`) are: indicatori, tip grafic, comparare, replay, fereastra de date, arborele de obiecte, layout-uri, captură, setări.
- **Desenat cu degetul** (16.12.2026): cu o unealtă aleasă, atingi pentru fiecare punct sau tragi de la primul la al doilea. Fără unealtă: o atingere selectează desenul și doar un desen selectat se trage (ca în TradingView); altfel degetul mișcă și mărește graficul, chiar și peste zone sau linii importate, ții apăsat pentru meniu (care urcă de jos), atingi de două ori pentru setări. Atingerea unde nu e desen mișcă graficul. Pe ecran tactil, toleranța la atingere e de 2,4 ori mai mare (`HT`).
- **Lupă la desenat** (16.12.2026): pe telefon, cât timp desenezi sau muți un desen, deasupra degetului apare un cerc mărit de 2× (`#lupa`). Are o cruce în punctul exact și prețul dedesubt. Se desenează din canvas-urile graficului, cu desenele deasupra.
- **Zoom cu două degete pe iPhone** (16.12.2026): Safari folosea gestul ca să mărească toată pagina. Acum zoom-ul paginii e oprit (meta viewport `user-scalable=no`, `gesturestart` blocat, `touch-action:none` pe grafic), așa că gestul ajunge la grafic.
- **Axa timpului pe telefon** (16.12.2026): are 38px înălțime (`minimumHeight`, în `paneAxis`), ca s-o prinzi cu degetul și să tragi stânga/dreapta pentru zoom, la fel ca scara de preț.
- **Telefon: axa timpului vizibilă și două atingeri** (16.12.2026): axa timpului are fundal mai deschis și o linie deasupra (`.taxis`). Două atingeri pe un loc gol din grafic ascund toți indicatorii, cu panourile lor, iar graficul ocupă tot ecranul; etichetele LONG/SHORT rămân, ca în TradingView. Alte două îi arată din nou, doar pe cei ascunși așa (`it.th`). Pe un desen, două atingeri deschid setările.
- **Telefon ca aplicația TradingView** (16.12.2026): jos sunt două butoane plutitoare. Cel din stânga arată iconița, simbolul și intervalul și deschide căutarea. Cel din dreapta are ✏️ (bara de desen), indicatori și ⋯ (meniul cu Watchlist, Alerte, tip grafic, comparare, replay, fereastra de date, arborele de obiecte, layout-uri, captură, setări). Bara de desen plutește în stânga, rămâne deschisă până apeși din nou ✏️, are un mâner sus (o muți cu degetul, poziția rămâne în `mc_mtop`) și butonul Anulează jos.
- **Telefon fără bara de sus și fără 1D/5D** (16.12.2026): ca în aplicația TradingView. Atingi simbolul din butonul de jos pentru căutare, sau intervalul pentru lista de intervale (`#mtfs`). „Alertă nouă” e în meniul ⋯.
- **Desene între bare** (16.12.2026): biblioteca de grafice dă 0 pentru o poziție între două bare, așa că razele importate de pe TradingView (salvate la 02:00, fusul orar) porneau din marginea stângă. `lx()` interpolează între bare.
- **Dominanțe cu istoric** (16.12.2026): BTC.D, ETH.D, USDT.D, TOTAL, TOTAL2 și TOTAL3 au grafic și schimbare pe 24h.
  - Sursa e CoinMarketCap (`/data-api/v3/global-metrics/quotes/historical`), prin worker-ul nostru (rutele `/dom` și `/usdt`), pentru că CoinMarketCap nu permite cereri direct din browser.
  - Valorile sunt apropiate de TradingView. De exemplu, BTC.D 53.97 față de 54.42, iar CoinGecko dădea 52.81.
  - USDT.D se calculează ca USDT (DefiLlama, pe zile) / TOTAL.
  - Lumânările se construiesc din puncte de 5m / 15m / 1h / 4h / 1d. Intervalul minim e 5m. Pe 5m istoricul merge cam 7 zile, pe 1d până la 3 ani.
  - Dacă worker-ul nu răspunde, watchlist-ul arată valoarea curentă de la CoinGecko, fără grafic.
  - Punctele greșite cu 0 de la CoinMarketCap sunt ignorate (altfel graficul cădea la 0).
  - Watchlist: BTC.D, ETH.D și USDT.D sunt într-o secțiune proprie, „Dominanță” (migrarea `mc_dom1`).
  - Worker-ul cu rutele `/dom` și `/usdt` e publicat (16.12.2026). Ultima lumânare primește și punctele de 5m, ca să țină pasul cu valoarea din watchlist.
- **Alerte pe desene** (16.12.2026):
  - Merg pe linie de trend, rază, linie extinsă, linie orizontală, rază orizontală și **dreptunghi**.
  - Se pornesc din click-dreapta pe desen („Adaugă alertă pe desen…”) sau din clopoțelul de pe rândul desenului în arborele de obiecte (la hover).
  - Dreptunghiul are condițiile de zonă: intră, iese, în interior, în afară. Se verifică doar în intervalul de timp al dreptunghiului, sau și după el, dacă e extins spre dreapta.
  - Linia de trend (segmentul) se verifică doar între cele două capete ale ei. Raza și linia extinsă se verifică și dincolo de ele.
  - Alerta ține minte desenul după un id stabil (`d.id`, cu alerta în `a.did`), nu după poziția în listă. Reordonarea, gruparea sau ștergerea altor desene nu o mai mută pe alt desen. Alertele vechi primesc id-ul o singură dată, la încărcare.
  - Dacă desenul e șters, alerta se oprește și apare în jurnal.
  - Un desen cu alertă activă are un clopoțel portocaliu în arbore.
- **Grupuri de desene** (16.12.2026), în arborele de obiecte, ca în TradingView:
  - Ctrl+click sau Shift+click pe desene le selectează pe mai multe. Butonul „Grupează” le leagă: fiecare desen primește `d.g` (id) și `d.gn` (nume, „Grup 1”, „Grup 2”…).
  - Grupul apare ca un rând cu săgeată de pliere și iconiță de dosar, cu desenele dedesubt. Plierea se păstrează în `mc_otcol`. Dublu-click pe rândul grupului îl redenumește.
  - Pe rândul grupului: ascunde/arată, blochează, degrupează (✕) și șterge (cu confirmare). Butonul „Degrupează” din bara de sus desface grupurile desenelor selectate.
  - Clonarea unui grup face un grup nou, „(copie)”.
  - Pe grafic, tragerea unui desen din grup le mută pe toate desenele neblocate din grup.
- **Completări după comparația cu TradingView** (16.12.2026):
  - Rândul de alertă e acum ca în TradingView. L-am măsurat pe o alertă de probă creată în TradingView, cu acordul utilizatorului, și ștearsă imediat după.
    - Rândul are 55px. Sus e descrierea, de 14px („BTCUSDT Traversează 43,782.82”).
    - Dedesubt sunt iconița de 18px, simbolul de 12px și starea („Activă” în verde `#089981` sau „Oprită” în gri), urmate de ☁ pentru alertele pe server și de declanșare.
    - La hover apar iconițele pauză, setări, clonare și ștergere.
  - EMA nu s-a putut compara cu TradingView: contul Basic permite doar 2 indicatori (RSI și LongShort PRO).
  - Alerte: un buton de sortare (cele mai noi / cele mai vechi / după simbol / active întâi). Alegerea se păstrează în `mc_alsort`.
  - Arborele de obiecte are în stânga butoanele Clonează, Adu în față și Trimite în spate. Sunt inactive fără un desen selectat. Gruparea desenelor nu există în aplicație.
  - Meniurile de click-dreapta au iconițe pe rânduri, alese după text din `CTXI`. Rândurile fără iconiță păstrează un spațiu gol, ca textele să rămână aliniate.
  - Fereastra de date are nume de linii și pentru ADX (+DI, −DI, ADX), Pivot (P, R1, R2, S1, S2), Fractals, RVI, RCI, iar EMA Ribbon și GMMA arată „EMA 20”, „EMA 25”….
- **Fundalul și grila graficului** (16.12.2026), verificate pe pixelii graficului din TradingView:
  - Fundalul e `#0f0f0f`, identic.
  - În TradingView grila nu se vede, așa că acum e ascunsă și aici în mod implicit. Schimbarea se aplică o singură dată, prin marcajul `CS.g2`. Grila se poate porni din Setări grafic, cu culoarea `#1c1c1c`.
- **Meniurile de click-dreapta** (16.12.2026), ca în TradingView (măsurate în Chrome, meniul închis cu Escape):
  - Fundal de sticlă, același ca la ferestrele de setări, cu colțuri de 10px și cel puțin 246px lățime.
  - Rândurile au 32px și text de 14px. La hover, rândul primește un fundal `#303030` cu colțuri de 6px, retras 6px de la margini.
  - Scurtăturile sunt `#8c8c8c` 12px, separatoarele `#303030`, iar acțiunile de ștergere `#f7525f`.
- **Arborele de obiecte** (16.12.2026), ca în TradingView (măsurat în Chrome, apoi panoul pus înapoi pe Watchlist):
  - Nu mai are titlu. Sus e un rând de butoane-iconiță de 38px, cu coșul „Șterge toate desenele” în dreapta.
  - Primul rând e simbolul („BTCUSDT · 4h”, îngroșat, cu iconiță de lumânări). Sub el sunt indicatorii, cu iconiță de linie, apoi desenele, cu un punct în culoarea lor.
  - Rândurile au 38px, fără linii între ele, text `#b8b8b8` 14px, hover `#222`, iar desenul selectat are fundal `#303030`.
  - Butoanele (ascunde, setări, blochează, șterge) apar doar la hover. Un obiect ascuns are numele estompat.
- **Fereastra de date** (16.12.2026), ca în TradingView (măsurată în Chrome, apoi panoul pus înapoi pe Watchlist):
  - Nu mai are titlu. Sus sunt Data („Mi 16 dec '26”) și Ora.
  - Fiecare secțiune (simbolul, apoi fiecare indicator) începe cu o linie `#222` de 4px și un titlu de 14px îngroșat, cu iconiță de lumânări sau de linie.
  - Rândurile au 26px, fără linii între ele, text `#b8b8b8` 14px, cifre de lățime egală.
  - Valorile OHLC și volumul sunt colorate după lumânare. Schimbarea arată ca „−77.46 (−0.18%)”. O valoare lipsă e „∅”.
  - Se actualizează pe loc (`setHTML`), fără să clipească.
  - Titlul simbolului arată și bursa („BTCUSDT · 4h · Binance”). Liniile indicatorilor au nume ca în TradingView (RSI / RSI-based MA, MACD / Signal / Histogram, Basis / Upper / Lower…) din `DWLN`; un indicator cu o singură linie folosește numele lui scurt (EMA, Volume).
- **Panoul de alerte** (16.12.2026), ca în TradingView (măsurat în Chrome, apoi panoul pus înapoi pe Watchlist):
  - Nu mai are titlu. Sus e un comutator „Alerte | Jurnal”: fundal `#222`, colțuri de 8px, butonul activ `#464646` cu text alb.
  - Sub el e un rând de butoane-iconiță de 38px:
    - în stânga: ＋ (alertă nouă) și ☁ (server);
    - în dreapta: căutare, care deschide câmpul de căutare, și ⋯.
    - Filtrele Toate / Doar active / Doar oprite s-au mutat în meniul ⋯, alături de acțiunile pe toate alertele.
  - Fără alerte, panoul arată o iconiță mare de ceas, textul de 16px și butonul alb „Creează alertă”. Jurnalul gol arată „Nicio alertă declanșată încă!”.
  - Rândurile au linii `#222`, hover `#222`, iar butoanele ⏸ ✎ ⧉ ✕ apar doar la hover.
- **Căutarea de simboluri** (16.12.2026), ca în TradingView (măsurată în Chrome, apoi închisă cu Escape):
  - Fereastra are 840×680px, cu același fundal de sticlă ca ferestrele de setări.
  - Nu mai are titlu. Sus e rândul de căutare: lupă `#8c8c8c` de 28px, text de 16px cu majuscule, apoi „Șterge” și ✕. Textul din câmpul gol arată modul (căutare / comparare / adăugare în listă).
  - Filtrele sunt pastile de 28px cu colțuri de 14px: inactive `#222`, active albe `#f2f2f2` cu text negru.
  - Rândurile au 58px și margini de 20px:
    - iconiță de 36px;
    - simbol de 16px, cu partea găsită în albastru `#2962ff`;
    - descriere de 13px, urmată de eticheta „SPOT CRYPTO” / „PERPETUAL CRYPTO” (8px, majuscule, fundal `#b8b8b8` la 20%);
    - bursa în dreapta, 13px.
- **Ferestrele de setări** (16.12.2026), ca în TradingView (măsurat pe setările RSI, apoi închis cu Cancel fără salvare):
  - Fundal de sticlă întunecată, `rgba(19,19,19,.85)`, cu `backdrop-filter: blur(15px)`, colțuri de 20px și umbra lor. Nu mai are fundal negru peste pagină.
  - Titlul are 20px îngroșat, iar butonul ✕ are 34px.
  - Tab-urile au 16px îngroșat, subliniere albă `#f2f2f2` de 2px pe o linie `#303030`.
  - Titlurile secțiunilor au 11px, majuscule, gri `#8c8c8c`.
  - Câmpurile și listele au 34px, chenar `#303030` și colțuri de 8px.
  - Căsuțele de bifat au 18px, chenar `#b8b8b8`; bifate sunt albe cu semn negru.
  - Jos: Implicite (chenar `#303030`), apoi Anulează (chenar alb, buton nou care închide fără salvare) și OK (alb, text negru).
  - Escape închide fereastra deschisă, fără salvare.
  - Se aplică tuturor ferestrelor `.mwrap` și `#modal`: setări indicator, setări desen, setări grafic, indicatori.
- **`index.html` împărțit** (16.12.2026): stilul a trecut în `css/app.css`, iar codul în 7 fișiere din `js/` (vezi „Fișierele aplicației”). Codul e identic; s-a mutat doar declarația `var gInit` în primul fișier.
- **Panoul de detalii** (16.12.2026), ca în TradingView:
  - Separatorul de deasupra e `#222`, cu margini de 16px, iar textul e `#b8b8b8`.
  - Antetul: iconiță de 24px și simbol de 14px îngroșat. Sub el, „BTC / TetherUS” și bursa, iar pe rândul următor „Spot · Crypto” în gri `#8c8c8c`.
  - Prețul: 28px îngroșat, cu moneda mică alături. Schimbarea e pe rândul de sub, 16px îngroșat, în `#22ab94` / `#f7525f`, cu minus tipografic și zecimalele prețului.
  - „Piață deschisă” e verde `#089981`, cu iconiță de cerc.
  - Titlurile secțiunilor au 13px îngroșat `#b8b8b8`, iar valorile din statistici sunt îngroșate.
  - Căsuțele de performanță au 40px, colțuri de 4px, fundal la 20% opacitate, valoare de 13px îngroșată și perioada de 11px.
- **Axa timpului** (16.12.2026), ca în TradingView:
  - Erau deja la fel: înălțimea de 28px, textul `#b8b8b8` și eticheta crucii `#303030`.
  - Lunile se scriu cu majusculă pe axă („Dec”, „Ian”).
  - Eticheta crucii arată „02 Dec '26  12:00”: zi cu două cifre, fără ziua săptămânii. La intervale de o zi sau mai mari arată doar data.
- **Iconițele nu mai clipesc** (15.12.2026):
  - `morphKids` potrivește rândurile după simbol (`data-si|data-s`), nu după poziție. Înainte, când bursa nu trimitea un preț și un rând lipsea o clipă, toate rândurile de sub el își luau iconița vecinului și se reîncărcau.
  - BTC.D și USDT.D folosesc iconița monedei (Bitcoin, Tether), iar TOTAL / TOTAL2 / TOTAL3 iconița TradingView de capitalizare totală. Înainte aveau doar un cerc cu o literă.
  - Watchlist-ul, panoul de detalii și legendele indicatorilor nu mai înlocuiesc tot conținutul la fiecare tick. `setHTML` / `morph` schimbă doar nodurile care diferă, așa că iconițele `img` rămân aceleași.
  - `ICOK` ține minte sursa de iconiță care a mers pentru fiecare monedă (sau că niciuna n-a mers). Astfel o iconiță nouă nu mai reîncearcă toate sursele.
- **Legenda nu mai tremură** (15.12.2026):
  - Titlul, cu iconița monedei, se reface doar când se schimbă simbolul sau intervalul. Înainte se reconstruia la fiecare tick și iconița clipea.
  - La fiecare tick se actualizează doar rândul OHLC.
  - Valorile din legendă folosesc cifre de lățime egală (`tabular-nums`), ca să nu mai sară stânga-dreapta.
- **Scara de preț** (15.12.2026), ca în TradingView:
  - Prețurile au separator de mii (`45,348.84`), cu zecimalele simbolului (DOGE 5).
  - Scara are cel puțin 72px (înainte 80px). Graficul și panourile primesc la fiecare secundă aceeași lățime, ca axa timpului să rămână aliniată.
  - Numărătoarea până la închiderea barei e lipită sub eticheta prețului, ca o singură etichetă cu colțurile de jos rotunjite.
  - Ce era deja la fel: fontul de 12px, textul `#b8b8b8`, eticheta de 17px în culoarea lumânării, cu text alb.
- **Legenda graficului** (15.12.2026), ca în TradingView:
  - Rândurile au 24px; textul e `#dbdbdb`, iar parametrii indicatorilor `#8c8c8c`.
  - Titlul are 16px, sigla monedei 18px și forma „BTC / TetherUS · 4h · Binance”. Intervalul și bursa au aceeași mărime și culoare ca titlul.
  - Rândul OHLC: etichetele O, H, L, C sunt `#dbdbdb`, valorile sunt colorate după direcție, cu 6px între perechi.
  - La hover, indicatorii (pe grafic și în panouri) primesc un chenar `#303030` și 4 butoane-iconiță de 28×22, cu hover `#222`:
    - ochi (ascunde/arată, tăiat când e ascuns);
    - setări;
    - coș (elimină);
    - „Mai multe” (⋯) — un meniu cu Mută panoul sus/jos, Ascunde, Setări și Elimină. Săgețile ↑↓ s-au mutat aici, ca în TradingView.
- **Bara din dreapta și graficul** (15.12.2026), ca în TradingView:
  - Bara din dreapta are 45px, lipită de panoul Watchlist, fără margine proprie; butoanele de 38px stau în rânduri de 44px.
    - Iconițele au ~26px, culoarea `#b8b8b8`; butonul activ are `#303030`.
  - Spațiile dintre panouri sunt `#222` (înainte `#000`), iar panoul din dreapta are o linie `#222` în stânga.
  - Crucea (crosshair) are linii `#9c9c9c` și etichete `#303030`, iar textul scărilor e `#b8b8b8`.
    - Setările vechi cu `#b2b5be` se mută singure pe `#b8b8b8`.
  - Volumul are culorile `#26a69a` / `#ef5350` la 50% opacitate.
- **Bara de jos** (15.12.2026), ca în TradingView:
  - 38px înălțime, cu o linie `#222` deasupra;
  - textul are 14px și culoarea `#b8b8b8`, iar butoanele au 34px și colțuri de 6px (hover `#222`);
  - separatoarele de 1×22px `#303030` sunt înainte de „Mergi la dată”, ceas și butoanele de scară; ceasul are și el hover.
  - Ca în TradingView, bara de jos nu mai are butoanele %, log, auto și rotița de setări; ceasul e ultimul în dreapta.
    - Scara se schimbă din meniul de click-dreapta pe scara de preț (Scalare automată, Inversează, Normală, Procentuală, Logaritmică) sau cu Alt+P / Alt+L, iar setările din rotița din bara de sus.
    - `#axb` a rămas în pagină, ascuns, pentru scurtături.
- **Bara de sus** (15.12.2026), ca în TradingView:
  - 38px înălțime, plus 4px spațiu până la grafic;
  - spațiile dintre panouri sunt `#222` (fundalul paginii), ca în TradingView;
  - textul și iconițele sunt `#b8b8b8`, iar butoanele au 34px și colțuri de 6px;
  - câmpul de simbol are 28px, fundal `#303030` și colțuri de 14px;
  - separatoarele au 1×22px și culoarea `#303030`.
  - **Intervale** (ca în TradingView): în bară apar doar intervalul curent și intervalele favorite.
    - Meniul ▾ are toate intervalele, fiecare cu o stea ☆/★; un click pe stea adaugă sau scoate intervalul din bară, iar meniul rămâne deschis.
    - Favoritele sunt comune tuturor graficelor (`mc_tffav`). La început lista e goală, ca la un cont nou TradingView.
    - În multi-chart, intervalul ales merge direct la graficul activ (`gSetTf`).
  - **Tipul de grafic** (ca în TradingView): un buton cu iconița tipului curent deschide un meniu cu iconițe, pe grupuri (lumânări și bare / linii / arii / Renko și celelalte).
    - Iconițele sunt desenate de noi (`CTI`). `<select id="ctype">` a rămas ascuns, pentru stare și pentru multi-chart.
- **Bara de unelte din stânga** (15.12.2026), ca în TradingView:
  - 52px lățime, cu rânduri de 38px și buton de 34×34 centrat (margine 2px 9px);
  - iconițele sunt `#b8b8b8`;
  - grupurile sunt despărțite de linii `#303030` de 36px, la 8px de butoane;
  - coșul („Șterge desenele”) e într-un grup separat;
  - săgeata de submeniu (›) stă în spațiul din dreapta butonului și apare doar la hover.
- **Titlul panoului** (Watchlist, Alerte, Fereastră de date, Arbore obiecte; 15.12.2026), ca în TradingView:
  - gri `#b8b8b8`, grosime 600, 14px, ca un buton de 34px cu săgeata ▾/▸ după text și hover `#222` rotunjit;
  - antetul are 38px înălțime;
  - click pe titlu pliază sau desfășoară panoul, ca înainte.
- **Rândurile din watchlist** (15.12.2026): 31px înălțime, cu o linie de 1px `#222` dedesubt, ca în TradingView. Pe rândul selectat linia are culoarea selecției `#142e61`.
- **Antetul coloanelor din watchlist** (15.12.2026), ca în TradingView:
  - text gri `#8c8c8c`, 14px, înălțime 28px, cu o linie de separare `#303030` dedesubt;
  - la hover textul devine `#b8b8b8`;
  - coloana după care se sortează e albastră `#2962ff`, iar la hover `#1e53e5`.
- **Titlurile secțiunilor din watchlist** (15.12.2026), ca în TradingView:
  - text gri `#8c8c8c`, 11px, cu majuscule și fără spațiere suplimentară între litere;
  - săgeata e `#808080`, iar titlul e aliniat cu numele simbolurilor;
  - secțiunea curentă (unde se adaugă simbolurile noi) nu mai e evidențiată, pentru că TradingView nu are așa ceva.
- **Numele simbolurilor din watchlist** (15.12.2026): gri `#b8b8b8`, cu grosime normală (400), ca în TradingView, inclusiv pe rândul selectat. Înainte erau `#d1d4dc` și semi-îngroșate (500).
- **Ultim din watchlist** (15.12.2026): textul e gri `#b8b8b8`, cu grosime normală, ca în TradingView. La un preț nou devine verde sau roșu, apoi revine la gri.
  - Toate intervalele, scară log / %, autoscale.
  - Zoom cu rotița ținând fixă ultima bară. Tastele ←/→ derulează, Ctrl+↑/↓ face zoom.
  - Tragerea verticală a scării de preț. Alt+R sau dublu-click pe scară revine la autoscale (`PAN`, `panProv`).
  - Iconița monedei apare sus și ca iconiță a tab-ului (`symIcon`, `coinImg`, `coinErr`). Încearcă pe rând mai multe surse, inclusiv logo-urile TradingView pentru acțiuni și metale (`TVL`).
- **Indicatori:**
  - Sunt definiți în obiectul `IND` cu câmpurile: `name`, `cat`, `pane`, `p` (parametrii), `pn` (numele parametrilor), `cs` (culori), `lv` (niveluri), `range` și `calc`.
  - Calculul trece prin `icalc(it)`, care aplică sursa (`SRCK`), decalajul și tipul MA la RSI.
  - Setările sunt în `openIset`, cu tab-urile Intrări / Stil / Vizibilitate. Câmpurile pe indicator:
    - `it.x` = sursă, decalaj, tip MA, BB;
    - `cs`, `ws`, `lst`, `lh` = culoare, grosime, tip și vizibilitate pe linie;
    - `lvs` și `nolv` = niveluri;
    - `prec` = precizie;
    - `lbl` = etichete pe scară;
    - `tfv` = vizibilitate pe intervale.
  - RSI are banda și umplerea verde/roșie peste nivelurile alese.
  - **LongShort PRO** (`lsp`): indicatorul tău, cu panou propriu și tabel pe TF-uri (`LSP`, `refreshLSP`).
- **Desene:**
  - Peste 80 de unelte, organizate în `GROUPS`, `ICON`, `NPTS`, `geo` și `drawOne`.
  - Le poți trage, șterge, anula (undo) și bloca.
  - Magnet: slab sau puternic (`MG()`), Ctrl îl comută temporar.
- **Alerte:**
  - Datele sunt în `ALS`, iar verificarea se face în `alCheck`.
  - Linii pe grafic pe care le poți trage, butonul „+” de lângă scara de preț, comparare cu indicatori.
  - Condiții de canal, declanșare o dată pe minut.
  - Mesaj cu variabile `{{close}}`, sunete, webhook, plus listă de alerte cu căutare și filtre.
  - ⚠ Alertele rulează doar cât e pagina deschisă.
- **Replay:**
  - Datele sunt în `RP`, pasul în `rpStep`.
  - Viteze de la 10x la 0.1x, salt la o dată, sub-bare pe un TF mai mic.
  - Paper trading Buy/Sell cu P&L.
- **Watchlist:**
  - Secțiuni (`WLS`), drag & drop, culori (flags), sortare și coloane (`WCFG`).
  - Prețuri live prin WebSocket combinat (`liveWL`, `LIVE`) și panou de detalii (`detailCard`).
  - Import / export.
- **Căutare:** `openSearch` și `sfill`, cu filtre pe categorie și pe bursă, plus căutări recente.
- **Altele:** layout-uri, șabloane de indicatori, comparare simboluri (`CMP`).
- **Mai multe grafice în aceeași fereastră, ca în TradingView (15.12.2026):**
  - **Butonul** cu 4 pătrate din antet (`gridPop`) are 18 așezări, de la 1 la 8 grafice (`GLAY`), plus sincronizarea.
  - **Cum e făcut:** graficul 0 e pagina principală, mutată într-un `#grid` CSS. Celelalte sunt iframe-uri `?cell=N` ale aceleiași pagini (`CELL`, `EMBED`).
  - **Ce are fiecare grafic:** simbol, interval, tip de grafic, indicatori, desene, comparații, LongShort PRO și replay proprii. Cheile `mc_state`, `mc_ind2`, `mc_draw2`, `mc_cmp`, `mc_lsp` și `mc_rp` primesc sufixul `@N`; un grafic nou pornește cu setările graficului principal.
  - **O singură bară de sus, ca în TradingView:** butoanele ei lucrează pe graficul activ. În iframe-uri antetul e strâns la înălțime 0, iar pagina principală apasă butonul geamăn din iframe (același `id`, la intervale același `data-tf`). „Tip grafic” se trimite la fel. Antetul arată simbolul, intervalul și tipul graficului activ (`gridHdr`, `gState`). Căutarea de simbol (click pe simbol sau o literă tastată) merge tot la graficul activ (`gDo`). Butoanele de layout, ecran complet și setări rămân ale paginii principale.
  - **Dialogurile** deschise într-un grafic în plus (indicatori, căutare, comparare, setări indicator, meniul de intervale) îl întind pe toată zona graficelor cât sunt deschise. Iframe-ul trimite `{t:'full'}`, iar celula primește clasa `.gfull`. Meniurile de click-dreapta pe grafic nu întind graficul.
  - **Alerte din orice grafic:** în iframe, `addAlert` (butonul de sus, Alt+A, „+” de lângă scară) trimite `{t:'alert', sym, price}`. Dialogul se deschide în pagina principală cu simbolul și prețul graficului respectiv. Alertele sunt citite din nou în toate graficele la evenimentul `storage` pe `mc_alerts`, deci liniile apar peste tot. O schimbare în `mc_cs` (setări grafic) reîncarcă graficele în plus.
  - **Mai ușor:** un grafic în plus nu mai descarcă `exchangeInfo` spot și futures (câțiva MB) și nici `ticker/price`. Lista de simboluri o ia de la pagina principală (`gPull`, `gAllSym`). Graficele în plus se încarcă pe rând (`gLoadQ`): primul după 0,8 s, apoi fiecare la 0,7 s după încărcarea celui dinainte. Watchlist-ul live, verificarea alertelor și serverul de alerte rulează doar în pagina principală.
  - **Bara de desene din stânga e una singură:** `setTool` trimite unealta la graficul activ (`gTFwd`), iar bara arată starea lui (`gridTools`, `gTools`): unealta aleasă, magnetul, blocarea, ascunderea. Când graficul revine la cursor după un desen, iframe-ul anunță `{t:'tools'}`. În iframe-uri bara e ascunsă.
  - **Meniurile deschise din bara de sus** pentru un grafic în plus apar sub butonul apăsat (`gHdrPos`), după ce graficul s-a întins.
  - **Graficul activ** are chenar albastru și e cel pe care ai dat click ultima dată; click-ul în watchlist îi schimbă simbolul (`gridGo`).
  - **Sincronizarea** merge prin `BroadcastChannel('mc_grid')`, cu setările în `mc_grid`:
    - simbol și interval: fiecare `load()` anunță ce arată (`gridSt`);
    - cursor: linia verticală la aceeași oră, iar legendele arată bara de sub cursor (`gridX`);
    - timp: aceeași zonă vizibilă. Trimite doar graficul mișcat de tine (`gMine`), ca să nu se plimbe zona între grafice la nesfârșit.
  - **Layout-urile salvate** țin minte și așezarea graficelor.
  - **Verificat în browser:** așezarea 2×2, intervalul, simbolul, cursorul, timpul, watchlist-ul pe graficul activ și starea păstrată la reîncărcare. Consola nu a avut erori.

## 4. Chei localStorage
`mc_state` (simbol, TF, tip grafic, auto), `mc_ind2` (indicatori), `mc_draw2` (desene), `mc_wls` / `mc_wcfg` (watchlist), `mc_alerts` / `mc_alog` (alerte), `mc_rp` (replay), `mc_lay` / `mc_laycur` (layout-uri), `mc_tpl` (șabloane), `mc_mag` / `mc_magm` (magnet), `mc_recent` (căutări recente), `mc_cmp` (comparare), `mc_lsp` (LongShort PRO), `mc_ui`.

## 5. Probleme cunoscute / de reținut

- **Graficul gol:** apărea când `auto:false` rămânea de la simbolul anterior. E reparat în `load()` prin `state.auto=true` și `sanitizeState()`. În plus, `HEAL` reconstruiește graficul dacă scara de preț dispare.
- **Valori ușor diferite față de TradingView:** RSI și LSP diferă puțin când TradingView folosește altă bursă (de ex. Bybit) decât graficul nostru.
- **LongShort PRO, istoricul pe intervale superioare:** `fetchTf` merge înapoi pagină cu pagină până acoperă toate barele graficului, plus 300 de bare de încălzire, cel mult 12.000 de bare pe interval. Înainte aducea doar 1000 de bare (la 15m, adică 10 zile), așa că semnalele mai vechi lipseau. La reîmprospătare (o dată la 30 s) aduce doar ultimele 100 de bare și le îmbină cu ce avea. Verificat pe 14.12.2026 cu setarea „Базовый сетап”: semnalele și valorile K/D sunt identice cu TradingView (diferență maximă 0.0005) pe BTCUSDT 1h (15/15), BTCUSDT 15m (3/3), BTCUSDT 1D (9/9), ETHUSDT 1h (6/6), ETHUSDT 4h (1/1), BYBIT:SOLUSDT 1h (14/14), BYBIT:SOLUSDT 15m (5/5), BYBIT:SOLUSDT 4h (3/3), BYBIT:CLUSDT.P 1h (12/12), BTCUSDT 5m (1/1) și BTCUSDT 1m (0/0). Tot pe 14.12.2026, RSI 14 și media lui (SMA 14) sunt identice cu TradingView pe 1m, 5m, 1h și 4h (diferență maximă 0.0005).
  - Celelalte preseturi, pe BTCUSDT 1h (663 de bare), dau aceleași semnale LONG/SHORT ca TradingView. K și D nu depind de preset, doar semnalele. Rezultate:
    - BTC Лонг: 7/7
    - Золото Лонг: 11/11
    - BTC Лонг ⭐ PRO: 4/4
    - ETH Лонг ⭐ PRO: 4/4
    - ETH Лонг (4ч) ⭐ PRO: 7/7
    - BTC Шорт ⭐ PRO: 5/5
    - ETH Шорт ⭐ PRO: 5/5
    - Серебро Лонг ⭐ PRO: 11/11
    - Золото Лонг ⭐ PRO: 5/5
    - Серебро Лонг (V2) ⭐ PRO: 5/5
    - Альты Шорт ⭐ PRO: 5/5
    - Nasdaq 100 E-mini ⭐ PRO: 19/19
    
    „Альты Лонг ⭐ PRO” și „Альты Лонг (4ч) ⭐ PRO” au 0/0 semnale în acea perioadă, deci intervalele lor nu sunt confirmate. Pe TradingView, presetul a fost schimbat temporar, cu acordul utilizatorului, apoi readus la „Базовый сетап”; nu s-a salvat nimic.
- **Indicatori live:** `liveInd()` actualizează la fiecare tick (cel mult de 2 ori pe secundă) doar ultimul punct al fiecărui indicator. Reconstruirea completă (`renderAll`) are loc tot la închiderea barei.
- **Schimbarea din watchlist:** e calculată față de deschiderea zilei la 00:00 UTC (`dayChg`, `DOPEN`), ca în TradingView, nu pe 24 h glisante. Zecimalele țin cont de pasul de preț al simbolului (`tdp`).
- **Erori:** catch-urile nu mai sunt goale. `warn(tip, e)` scrie în consolă cu prefixul `[MyCharts]`, cel mult o dată la 10 s pentru fiecare tip. Dacă `localStorage` e plin, apare un mesaj pe ecran.
- **Ecrane HiDPI:** canvas-ul `#draw` are `width/height:100%`. Fără ele, la scalare 150% desenele apăreau mărite și deplasate.
- **Indicatori comparați cu TradingView (14.12.2026, BTCUSDT 1h, la ultima bară închisă și cu 58 de bare înainte):** 58 de indicatori dau aceleași valori: SMA, EMA, WMA, HMA, DEMA, TEMA, SMMA, LSMA, ALMA, McGinley, BB, Envelope, Keltner, Donchian, Supertrend, Ichimoku, Parabolic SAR, RSI, Stoch RSI, Stochastic, CCI, AO, MACD, ATR, ADX/DMI, Aroon, Vortex, Choppiness, BB %b, BB Width, HV, MFI, CMF, EOM, ROC, Momentum, TRIX, UO, CMO, TSI, PPO, DPO, Fisher, Coppock, Chaikin Osc., Klinger, Mass Index, RVI, RVGI, SMI Ergodic, BOP, Connors RSI, RCI, Bull Bear Power, KST, Trend Strength, Chande Kroll, Alligator. Reparate atunci:
  - HMA folosește `floor(n/2)`;
  - Keltner are benzile din ATR(10), cu parametru nou „Lungime ATR”;
  - Parabolic SAR urmează algoritmul `ta.sar` din Pine;
  - BB Width e în procente;
  - PPO are histogramă;
  - RVI și RCI au linia de medie SMA 14, iar RCI are implicit 10;
  - Ichimoku are norul decalat cu Kijun−1 (25) bare și linia Lagging Span.
  
  Mediile mobile noi pornesc cu lungimea 9, ca pe TradingView.
- **Diferențe rămase, cunoscute:**
  - Accumulation/Distribution e cumulativ, deci diferă printr-o constantă după de unde începe istoricul.
  - Net Volume din TradingView se calculează din bare de interval mai mic, deci nu e comparabil.
  - Norul Ichimoku și Alligator nu se desenează în viitor, după ultima bară (TradingView le prelungește 25, respectiv 8 bare).
  - OBV, PVT, Volume Osc., EFI, Std Dev, Williams %R, Fractals și MA Channel nu au fost comparați: widget-ul TradingView nu i-a găsit.
- **Axa timpului și panourile, ca în TradingView:**
  - Axa timpului e jos, sub ultimul panou (`paneAxis`); graficul principal nu mai are axă proprie când există panouri.
  - Pe ecran mic, panourile se micșorează proporțional (`flex:0 1 auto`, minim 40 px; graficul principal are minim 120 px), în loc să iasă din fereastră.
  - Cursorul arată linia verticală prin toate panourile și data pe axa de jos (`xFrom`, `setCrosshairPosition`). Linia orizontală apare doar în panoul de sub mouse. Toate legendele se actualizează și când mouse-ul e pe un panou.
- **Graficul principal** are cel puțin 45% din înălțime (`min-height:max(120px,45%)`); panourile se împart restul.
- **Ecran îngust (sub 900 px):** bara din dreapta rămâne vizibilă, iar panoul ei (watchlist, alerte, fereastră de date, arbore) se deschide peste grafic. Înainte, ambele erau ascunse complet.
- **Arborele de obiecte** arată numele uneltelor (`dname`), nu codurile interne („info”, „hray” …).
- **Meniul scării de preț** (click-dreapta pe scară), ca în TradingView: resetare scară, scalare automată, inversare (Alt+I), mod normal/procentual/logaritmic, alertă și linie orizontală la preț.
- **Scurtături Alt, ca în TradingView:**
  - R — resetează vizualizarea;
  - A — alertă;
  - H — linie orizontală;
  - T — linie de trend;
  - J — rază orizontală;
  - V — linie verticală;
  - C — cruce;
  - F — Fibonacci;
  - L — scară logaritmică;
  - P — scară procentuală;
  - I — inversează scara;
  - G — mergi la dată;
  - W — adaugă simbolul în watchlist.
  
  Fără Alt: `/` deschide indicatorii, iar orice literă pornește căutarea de simbol.
- **Verificat pe 14.12.2026, fără erori:**
  - toate cele 85 de unelte de desen (creare și dialogul de setări);
  - arborele de obiecte: ascundere, ștergere;
  - fereastra de date, panoul de alerte;
  - meniurile de click-dreapta: grafic, scară, panou;
  - captura PNG, șabloanele de indicatori, căutarea de simbol.
- **Lista intervalelor (▾ lângă bara de intervale), ca în TradingView:** arată toate intervalele grupate (minute, ore, zile/săptămână/lună), cu bifă la cel activ. Pe ecran îngust, D, 3D, W și M nu încap în bară, iar înainte nu se vedea că există. Intervalul activ e derulat automat în bară, iar rotița mouse-ului derulează bara orizontal. Săgeata e un chevron (SVG) cât celelalte butoane; prima variantă, „▾” mic și gri, abia se vedea.
- **Publicarea pe GitHub Pages (`.github/workflows/pages.yml`):** pasul `deploy-pages` a eșuat la commit-urile 2c69d12 și 1d94b5c cu eroarea „No artifacts named github-pages”, deci site-ul a rămas pe versiunea veche (butonul ▾ lipsea). Am trecut la `actions/upload-pages-artifact@v4` și `actions/checkout@v5`; publicarea merge din nou (commit 28f9862). Dacă o schimbare nu apare pe site, verifică întâi rularea din GitHub → Actions.
- **Ecran complet, ca în TradingView:**
  - se pornește cu butonul sau cu Shift+F;
  - Esc iese;
  - iconița și titlul butonului se schimbă cât timp e activ;
  - dacă browserul refuză, apare mesajul „Ecran complet indisponibil”; înainte eșua în tăcere.
  
  Ecranul complet real nu poate fi pornit prin automatizare, pentru că browserul cere un click real. Am verificat doar așezarea la 1920×1080 și comutarea iconiței.
- **`tsW()`:** lățimea zonei de bare, calculată din element. `chart.timeScale().width()` dă 0 când axa timpului a graficului principal e ascunsă, ceea ce muta butonul „+” de lângă scara de preț și strica umbrirea din Replay și cursorul pe liniile de alertă.
- **Ichimoku lent:** `mid()` calcula minimul pe toată lista pentru fiecare bară (12 s la 3000 de bare). Cu actualizările live, asta bloca pagina. Acum durează câteva ms.
- **Sincronizarea panourilor:** există un singur abonament pe graficul principal, iar zona se setează doar dacă diferă (`setR`). Panourile reconstruite nu mai suprascriu zona aleasă: butoanele 1M/3M/6M arată perioada întreagă.
- **Încărcări suprapuse:** `LOADTOK` ignoră o încărcare veche când utilizatorul schimbă repede intervalul. WebSocket-ul vechi e închis, iar mesajele pentru alt simbol sau interval sunt ignorate. Graficul apare înainte de istoricul LongShort PRO, care vine după.
- **Butoane verificate pe 14.12.2026:**
  - toate intervalele;
  - perioadele 1D–All;
  - tipurile de grafic;
  - fereastra de indicatori: căutare, adăugare, ascundere, setări, mutare, ștergere;
  - Replay: start, pas, ieșire;
  - alerte;
  - linia de trend, anulare/refacere, blocare, ascundere, magnet, ștergere;
  - scara %, log și auto;
  - „Mergi la dată”;
  - comparare simbol;
  - watchlist: click, săgeți, coloane, liste, adăugare;
  - layout-uri;
  - setări grafic.
- **Testare automată:** tragerea simulată în browserul de test nu mișcă graficul orizontal. E o limită a uneltei de test, nu un bug.

- **Alerte pe server (cu pagina închisă), adăugate pe 15.12.2026:**
  - **Unde rulează:** un Worker Cloudflare, `mycharts-alerts`, la https://mycharts-alerts.moscvin-2002.workers.dev. Codul e în `worker/alerts.js`, configurarea în `worker/wrangler.toml` (cron în fiecare minut).
  - **Stocare:** baza D1 `mycharts-alerts` (`e1052ff4-bed8-44e4-9cd8-b8d5c0032737`), cu tabelele din `worker/schema.sql`: `users`, `alerts`, `syms`, `log`, `meta`. KV-ul vechi (`7bd3ddb23878409184f7bd95bdc1f02e`) e folosit doar o dată, de `migrate()`; pe 15.12.2026 era gol.
  - **Publicare:** din `worker/` rulezi `npx wrangler@3 deploy`, cu contul Cloudflare logat. O schimbare de schemă: `npx wrangler@3 d1 execute mycharts-alerts --remote --file=schema.sql`.
  - **Test local:** `npx wrangler@3 d1 execute mycharts-alerts --local --file=schema.sql`, apoi `npx wrangler@3 dev --local --test-scheduled --var ADMIN:cheie`. `/run?key=cheie` rulează verificarea imediat.
  - **Ce verifică:** în fiecare minut ia bara de 1m tocmai închisă și testează condiția. La „traversează” folosește maximul și minimul barei, deci nu pierde atingerile din interiorul minutului.
    - **Condiții suportate:** cross, xup, xdn, gte, lte, enter, exit, inside, outside. Mișcările up/dn/mup/mdn se calculează pe intervalul alertei.
    - **Declanșare:** once, every, bar, close, min.
    - **Dacă o bursă refuză serverul:** Binance spot, Bitget și OKX răspund 403/429 de pe IP-urile Cloudflare. Atunci serverul ia aceeași monedă de pe Bybit, Gate etc.
  - **Notificări:**
    - **ntfy.sh:** aplicație gratuită pe telefon; te abonezi la un subiect, care e ca o parolă.
    - **Telegram:** token de bot și chat ID.
    - **Webhook.**
    - Mai multe alerte în același minut vin într-o singură notificare.
  - **În pagină:**
    - Butonul ☁ din panoul Alerte pornește serverul și setează notificările; „Trimite test” verifică livrarea.
    - Alertele de preț se sincronizează automat (`cloudSync`, cu `uid` aleator în `mc_uid`). Setările sunt în `mc_cloud`.
    - Cât timp serverul e pornit, browserul nu mai declanșează el aceste alerte. Întreabă serverul la 15 s (`cloudPoll`), pune evenimentele în Jurnal cu ☁, cântă sunetul și oprește alertele „o singură dată” declanșate.
    - Alertele pe indicatori, LongShort PRO, desene sau „față de un indicator” merg în continuare doar cu pagina deschisă.
  - **Limite gratuite Cloudflare și cum le respectă serverul (reparat pe 15.12.2026):**
    - **Scrieri:** prima versiune ținea totul în KV (1000 de scrieri pe zi). O singură alertă „De fiecare dată” care rămânea adevărată scria în fiecare minut (1440 pe zi). Acum starea e în D1 (100.000 de rânduri scrise pe zi): un rând pe simbol pe minut, plus declanșările. La sincronizare se scriu doar alertele schimbate.
    - **Cereri externe (50 pe rulare):** lumânările folosesc cel mult 34, restul rămân pentru notificări. Simbolurile care nu încap sunt verificate la rularea următoare; cele verificate cel mai demult au prioritate. Serverul aduce 16 bare de 1m și verifică toate barele închise de la ultima verificare (`syms.lb`), deci o atingere a prețului nu se pierde, doar întârzie. Ține minte bursa care a răspuns pentru fiecare simbol (`syms.ex`), ca să nu irosească cereri pe Binance când refuză. Verificat local cu 45 de simboluri: 34 într-o rulare, 11 la următoarea.
    - **Suprascrieri:** cron-ul modifică doar starea (`act`, `lf`, `fb`), iar `/sync` doar setările, fiecare prin instrucțiuni SQL separate, deci una nu mai șterge schimbările celeilalte.
    - **Declanșări duble:** D1 e consistent, iar starea se salvează înainte de trimiterea notificării. Pagina trimite `lastFire` la sincronizare: o alertă „o singură dată” oprită de server nu e repornită de o sincronizare a paginii care n-a aflat încă de declanșare.
    - **Protecție:** `/run` cere cheia de administrator (`npx wrangler@3 secret put ADMIN`; fără ea răspunde 404). `/test` merge o dată la 30 s pe utilizator. Webhook-urile trebuie să fie `https` spre un nume public (nu IP, localhost sau rețea internă), fără redirecționări. ntfy, Telegram, simbolul și textele sunt validate. Cel mult 300 de utilizatori și 200 de alerte pe utilizator.
    - **Intervale nesuportate de o bursă** (de ex. 2h pe Bitget și Gate, 3m pe Gate și Coinbase): bursa e sărită și se folosește următoarea.
- **Simbolurile TradingView adăugate în watchlist (migrarea `mc_tv_imp4`):**
  - `CRYPTOCAP:BTC.D`, `CRYPTOCAP:USDT.D`, `CRYPTOCAP:TOTAL2`;
  - `BITSTAMP:BTCUSD`, `BYBIT:MNTUSDT`;
  - `COPPERUSDT.P`, în locul HG1!.
  
  SILVER și XAUUSD erau deja acoperite de XAGUSDT.P și XAUUSDT.P.
- **Indicii de piață** (`CRYPTOCAP:` BTC.D, ETH.D, USDT.D, TOTAL, TOTAL2, TOTAL3):
  - **Sursa:** CoinGecko `/global`, cerut cel mult o dată pe minut; altfel CoinGecko blochează cererile.
  - **Doar valoarea curentă:** nu există istoric gratuit, deci graficul arată un mesaj. Schimbarea la dominanțe e 0.
- **Bitstamp:** bursă nouă (`BITSTAMP:`). Endpoint-ul ticker nu permite cereri din browser, așa că prețul vine din lumânarea zilnică.
- **Prețurile din watchlist** (`tcache`): dacă o sursă eșuează, rămâne ultima valoare bună, iar cererea se reîncearcă după 10 s.
- **Căutare după numele monedei:** „bitcoin”, „chainlink”, „hyperliquid” etc. folosesc CoinGecko `/search`. Numele apare lângă simbol și se ține minte în `mc_cgn`.
- **Ichimoku și Alligator în viitor:**
  - Norul Ichimoku (Senkou A/B) continuă 25 de bare după ultima bară, Alligator 8/5/3 bare, ca pe TradingView (`futL`, câmpul `fut` pe linie).
  - Alertele și „față de indicator” ignoră punctele din viitor.
  - Panourile rămân aliniate.
- **Cei 8 indicatori necomparați înainte** (OBV, PVT, Volume Osc., EFI, Std Dev, Williams %R, Fractals, MA Channel): formulele sunt verificate față de Pine (`ta.obv`, `ta.ema(change*volume)`, `ta.stdev` populațional etc.).
  - OBV și PVT sunt cumulative, ca A/D, deci diferă printr-o constantă.
  - Fractals folosește comparații stricte pe ambele părți, așa că la maxime egale poate da alt rezultat decât TradingView.

## 6. Ce urmează (idei)

- **Alerte pe server pentru indicatori și LongShort PRO:** ar trebui portate calculele în `worker/alerts.js`.
- **Istoric pentru dominanțe și TOTAL:** nu există gratuit; ar cere date plătite sau colectare proprie în timp (cron + KV/D1).
- **MEXC / KuCoin:** prin proxy. Worker-ul de alerte ar putea servi și ca proxy.
- **Valorile celor 8 indicatori** din lista de mai sus, comparate direct cu TradingView.

## 7. Reguli de lucru stabilite

- Totul trebuie să fie „ca pe TradingView” (logo-urile TradingView nu trebuie copiate).
- Implementez direct, fără multe întrebări.
- Contul TradingView se folosește doar pentru comparare. Nu se salvează și nu se schimbă nimic acolo.
- La fiecare schimbare: verificare de sintaxă, test local, commit, push.
