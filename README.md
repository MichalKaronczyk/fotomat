# Fotomat — zdjęcia do dokumentów na jednym arkuszu

Statyczna strona, która przygotowuje gotowy plik do wydruku w fotokiosku (np. Rossmann):
użytkownik wgrywa swoje zdjęcie, wybiera typ dokumentu albo własny rozmiar, format papieru
i liczbę sztuk — strona kadruje, skaluje i układa zdjęcia na arkuszu, a potem oddaje JPG lub PDF.

Wszystko dzieje się w przeglądarce. Nie ma backendu, nie ma uploadu, zdjęcie nie opuszcza urządzenia.

**Na żywo: <https://michalkaronczyk.github.io/fotomat/>**

## Uruchomienie lokalne

```bash
cd photo_printer
python3 -m http.server 8777
# http://localhost:8777
```

Plik `index.html` można też otworzyć bezpośrednio z dysku — skrypty są ładowane klasycznymi
tagami `<script>` (bez modułów ES), więc działa też przez `file://`.

## Gdzie to postawić za darmo

Strona jest w całości statyczna, bez kroku budowania i bez backendu, więc mieści się
w darmowym planie każdej z poniższych platform. Pliki konfiguracyjne dla wszystkich
czterech są już w repozytorium.

| Platforma | Transfer | Ograniczenia | Plik w repo |
|---|---|---|---|
| **Cloudflare Pages** | bez limitu | 500 wdrożeń / mies., 25 MiB na plik | `_headers` |
| GitHub Pages | 100 GB / mies. (miękki) | repo do 1 GB, nie dla stron komercyjnych | `.github/workflows/pages.yml` |
| Netlify | 100 GB / mies. | 300 kredytów, 15 na wdrożenie | `netlify.toml` |
| Vercel | 100 GB / mies. | plan Hobby tylko do użytku niekomercyjnego | `vercel.json` |

**Rekomendacja: Cloudflare Pages.** Jako jedyna daje nielimitowany transfer, nie zabrania
użytku komercyjnego i ma najkrótszy czas odpowiedzi w Europie. Dla narzędzia, które
może trafić na listę „darmowe zdjęcia do dokumentów", limit transferu jest jedyną rzeczą,
o którą naprawdę warto się martwić.

### Cloudflare Pages — przez GitHub

Wdrożenie przy każdym `git push`, bez niczego do zainstalowania.

1. [dash.cloudflare.com](https://dash.cloudflare.com) → **Compute (Workers & Pages)** → **Create** → zakładka **Pages** → **Connect to Git**.
2. Autoryzuj GitHuba i wybierz repozytorium `fotomat`.
3. Ustawienia budowania:
   - Framework preset: **None**
   - Build command: **zostaw puste**
   - Build output directory: **`/`**
4. **Save and Deploy**. Po minucie strona stoi pod `fotomat.pages.dev`.

### Cloudflare Pages — wprost z dysku, bez GitHuba

```bash
npx wrangler login                                        # jednorazowo
npx wrangler pages deploy . --project-name=fotomat
```

Ważne: **`pages deploy`, nie `deploy`**. To drugie wdraża Workera i wywraca się
na „Missing entry-point to Worker script".

W repozytorium celowo nie ma `wrangler.toml`. Jego obecność sprawia, że system
budowania Cloudflare rozpoznaje projekt jako Workera i sam podstawia polecenie
`npx wrangler deploy` — a to nie jest to, czym jest ta strona.

### GitHub Pages

```bash
git init && git add . && git commit -m "Fotomat"
git branch -M main
git remote add origin git@github.com:UZYTKOWNIK/fotomat.git
git push -u origin main
```

Settings → Pages → Source: **GitHub Actions**. Workflow jest już w repozytorium,
więc pierwszy push od razu publikuje stronę.

### Netlify i Vercel

Obie wykrywają swoje pliki konfiguracyjne same. Wystarczy wskazać repozytorium
i zostawić polecenie budowania puste.

## Co strona potrafi

- **Katalog 69 dokumentów z 51 krajów** — wybierasz najpierw kraj (z flagą), potem jego
  dokumenty. Kanada rozróżnia paszport 50 × 70 i wizę 35 × 45, Japonia paszport 35 × 45
  i wizę 45 × 45, Polska ma jedenaście osobnych pozycji. Wyszukiwarka szuka po nazwie kraju,
  nazwie dokumentu, kodzie kraju i wymiarach, ignorując znaki diakrytyczne.
- **Cztery języki** — polski, angielski, niemiecki i hiszpański. Nazwy krajów bierze
  `Intl.DisplayNames`, więc tłumaczą się same i nie da się ich przekręcić.
- **Wymagania pod ręką** — po wyborze dokumentu pokazuje się kafelek z kolorem tła,
  zakresem wysokości głowy i dwoma stałymi regułami (twarz 70–80% kadru, zdjęcie
  nie starsze niż pół roku).
- **Własne rozmiary** — wpisujesz milimetry, zapisujesz pod nazwą, trafiają do zakładki „Moje”
  w `localStorage` tej przeglądarki.
- **Kontrola wysokości głowy** — przeciągasz dwa uchwyty na czubek głowy i brodę, a strona
  liczy, ile milimetrów ma głowa na wydruku i porównuje z wymaganiem dla wybranego dokumentu.
  Przycisk „Dopasuj głowę” sam ustawia powiększenie i kadr tak, żeby trafić w środek zakresu.
- **Wskaźniki zgodności** — wysokość głowy i efektywne DPI, oba z progiem i kolorem.
- **Korekta zdjęcia** — obrót, lustro, jasność, kontrast i wybielanie tła.
- **Arkusz** — klikasz pole, żeby ustawić liczbę zdjęć; każdy kafelek papieru pokazuje,
  ile sztuk się na nim zmieści.
- **Wyjście** — JPG, PDF w dokładnych milimetrach albo bezpośredni druk.

## Struktura

```
index.html        strona główna
kreator.html      narzędzie

css/tokens.css    warstwa wspólna: palety, fonty, pasek górny, stopka, przyciski
css/landing.css   strona główna
css/kreator.css   warsztat

fonts/            Inter i IBM Plex Mono (woff2, subsety latin + latin-ext)

js/i18n.js        silnik tłumaczeń, przełącznik języka, nazwy krajów z Intl.DisplayNames
i18n/pl.js        teksty interfejsu — polski
i18n/en.js        angielski
i18n/de.js        niemiecki
i18n/es.js        hiszpański

js/data.js        kraje, dokumenty, formaty odbitek, wyszukiwarka, własne rozmiary
js/imaging.js     wczytanie pliku (z EXIF), kadrowanie, skalowanie etapowe, korekta, wybielanie tła
js/layout.js      dobór siatki na arkuszu i rysowanie arkusza do pliku
js/pdf.js         minimalny generator PDF z osadzonym JPEG-iem
js/handoff.js     przekazanie zdjęcia ze strony głównej do kreatora
js/landing.js     strona główna: menu, rozwijane sekcje, lista formatów, wgrywanie
js/app.js         kreator: katalog, kadr, pomiar głowy, podgląd arkusza, pobieranie
```

Strona główna ładuje `data.js` i `layout.js`, więc liczby na liście formatów („8 szt. na 10 × 15”)
są liczone tą samą funkcją co w kreatorze. Nie da się ich rozminąć z rzeczywistością —
i od razu to wyszło: projekt graficzny zakładał dla wizy USA 4 sztuki, a mieszczą się 2.

### Adresy i przekazywanie stanu

- `kreator.html?doc=ca-passport` otwiera kreator z wybranym dokumentem, `&paper=a4` i `&n=8`
  dokładają resztę, `&lang=de` ustawia język.
- Zdjęcie wgrane na stronie głównej jedzie do kreatora przez **IndexedDB**, a nie przez adres URL
  czy `sessionStorage`: zostaje na urządzeniu, nie ma limitu kilku megabajtów, a kreator kasuje
  wpis natychmiast po odebraniu.

Zdjęcie przechodzi przez dwa etapy. Oryginał nigdy nie jest nadpisywany, a korekty składają się
na „płótno robocze”, na którym działa kadrowanie — dzięki temu każdy suwak można cofnąć
bez utraty jakości.

Podgląd arkusza jest zbudowany z elementów DOM, żeby dało się klikać pojedyncze pola
i żeby pojawianie się zdjęć dało się animować w CSS. Plik wyjściowy rysuje osobno canvas
w `layout.js`. Oba czytają tę samą funkcję `slotPositions()`, więc podgląd nie może się
rozjechać z wydrukiem.

## Design

Język wizualny: przyrząd pomiarowy. Grafit na papierze, jeden chłodny akcent (`#2E4A7D`),
liczby pisane monospace'em. Arkusz jest opisany liniami wymiarowymi jak na rysunku
technicznym — bo cała wartość tego narzędzia to „dokładnie 35 × 45 mm, nie 35,6 × 45,7”.

Strona główna jest przeniesiona z projektu w Figmie. Zachowane są wszystkie wymiary,
odstępy i rozwiązania z oryginału: hero w podziale 54/46 z siatką pod spodem, odbitka
obrócona o 1,5° jak odłożona na blat, diagramy kroków rysowane samym CSS-em, granatowy
pas prywatności i ciemne CTA na końcu.

Fonty są hostowane lokalnie, nie z Google Fonts. Strona obiecuje, że zdjęcie nie opuszcza
urządzenia — byłoby niespójne, gdyby sama wysyłała do Google informację o każdej wizycie.
Inter i IBM Plex są na licencji SIL OFL 1.1, więc można je redystrybuować razem z projektem.

Jedno odstępstwo od projektu: zamiast `ui-monospace` (czyli SF Mono na Macu, ale Consolas
na Windowsie — zupełnie inny rysunek litery) używamy **IBM Plex Mono**. Font jest wtedy
ten sam na każdym systemie, a że to krój z tej samej rodziny technicznych grotesków,
różnicy wobec makiety praktycznie nie widać.

## Jak liczone są wymiary

- Wymiary papieru podane są w **rzeczywistych milimetrach**, nie nominalnych: laby fotograficzne
  pracują na calach, więc „10 × 15 cm” to 4 × 6″ = 102 × 152 mm. Gdyby przyjąć 100 × 150 mm,
  kiosk przeskalowałby plik o ~1,6% i zdjęcie 35 × 45 mm wyszłoby 35,6 × 45,7 mm.
- Program sprawdza oba ustawienia arkusza (pionowo/poziomo) i oba obroty zdjęcia, po czym
  wybiera wariant, w którym mieści się najwięcej sztuk. Na 10 × 15 cm przy zdjęciu 35 × 45 mm
  wychodzi **8 sztuk** (szablon Rossmanna daje 4).
- Każdy kafelek papieru pokazuje, ile zdjęć się na nim zmieści przy obecnych ustawieniach.
  Liczba przelicza się na bieżąco, więc wybór formatu nie jest zgadywaniem.
- Liczbę zdjęć ustawiasz klikając pole na podglądzie arkusza albo przyciskami − / +.
- Opcjonalna **linijka kontrolna 50 mm** drukuje się w wolnym miejscu arkusza — po wydruku
  wystarczy przyłożyć zwykłą linijkę, żeby sprawdzić, czy kiosk niczego nie przeskalował.
- Skalowanie zdjęcia idzie etapami (po połowie), żeby mocne pomniejszenie nie gubiło ostrości.
- Strona ostrzega, gdy przy obecnym kadrze efektywna rozdzielczość spada poniżej 300 DPI.

## Źródła specyfikacji

- [rossmann.photoaid.com](https://rossmann.photoaid.com/) — obsługiwane dokumenty,
  wymiar 35 × 45 mm w 600 DPI, szablon 4 zdjęć na odbitce 10 × 15 cm, wymagania
  (białe tło, twarz 70–80% kadru, zdjęcie nie starsze niż 6 miesięcy).
- [rozmiar.com/zdjec.php](https://www.rozmiar.com/zdjec.php) — wymiary zdjęć do dokumentów polskich.
- [timestampcamera.net](https://timestampcamera.net/passport-photo-size-chart) — zbiorcza tabela
  wymiarów, wysokości głowy i kolorów tła dla kilkudziesięciu krajów. Stąd pochodzi większość
  katalogu wiz i paszportów; wartość „głowa” z tej tabeli napędza prowadnice i kontrolę zgodności.
- Rozporządzenie MEN z 29.12.2014 — legitymacja szkolna 30 × 42 mm.
- Formaty odbitek (9 × 13, 10 × 15, 13 × 18, 15 × 21, 20 × 30, A4, A3, 10 × 10, 10 × 30)
  i ich dostępność — oferta fotokiosków i aplikacji Rossmann Foto, stan na grudzień 2026.

Jedna poprawka wobec źródła: tabela podaje dla Hiszpanii „32 × 26 mm”, co jest przestawieniem
wymiarów — w katalogu jest 26 × 32 mm. Wymagania wizowe bywają zmieniane, więc przed wizytą
w urzędzie warto je sprawdzić u źródła.

Projekt nie jest powiązany z Rossmannem.
