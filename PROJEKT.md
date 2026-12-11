# Fotomat — dokumentacja projektu i plan podziału na strony

Dokument roboczy. Opisuje, czym projekt jest dzisiaj, co już działa, oraz proponuje
podział z jednej długiej strony na osiem stron — z designem każdej z nich.

Stan na: 11 grudnia 2026.

---

## Spis treści

1. [Czym to jest](#1-czym-to-jest)
2. [Stan obecny — co już działa](#2-stan-obecny--co-już-działa)
3. [Architektura techniczna](#3-architektura-techniczna)
4. [System projektowy](#4-system-projektowy)
5. [Mapa stron](#5-mapa-stron)
6. [Design każdej strony](#6-design-każdej-strony)
7. [Jak strony się ze sobą komunikują](#7-jak-strony-się-ze-sobą-komunikują)
8. [Generator podstron katalogu](#8-generator-podstron-katalogu)
9. [Plan wdrożenia](#9-plan-wdrożenia)
10. [Ryzyka i decyzje do podjęcia](#10-ryzyka-i-decyzje-do-podjęcia)
11. [Źródła](#11-źródła)

---

## 1. Czym to jest

Strona, która ze zwykłego zdjęcia robi gotowy plik do wydrukowania w fotokiosku —
kilka zdjęć do dokumentów ułożonych na jednej odbitce, w dokładnych milimetrach,
do wycięcia nożyczkami.

**Problem, który rozwiązuje.** Komplet zdjęć do dowodu w studiu kosztuje 40–60 zł.
Odbitka 10 × 15 cm w fotokiosku kosztuje około złotówki i mieści osiem zdjęć 35 × 45 mm.
Różnica bierze się wyłącznie z tego, że ktoś musi te zdjęcia poprawnie skadrować
i rozmieścić. To jest praca, którą komputer wykonuje w ułamku sekundy.

**Dla kogo.** Rodzic wyrabiający legitymację dziecku. Student przed wymianą legitymacji.
Ktoś, kto składa wniosek o wizę i potrzebuje zdjęć w nietypowym formacie. Osoba,
która ma już dobre zdjęcie z telefonu i nie chce płacić za ponowne pozowanie.

**Zasada naczelna.** Zdjęcie nie opuszcza urządzenia. Nie ma serwera, nie ma uploadu,
nie ma logów, nie ma zapytań do zewnętrznych domen — łącznie z fontami, które są
hostowane lokalnie. To nie jest deklaracja marketingowa, tylko konsekwencja architektury:
cała obróbka dzieje się w `<canvas>` w przeglądarce.

**Hosting.** Statyczne pliki, zero kroku budowania, zero zależności. Działa na GitHub Pages,
Netlify, Cloudflare Pages albo wprost z dysku przez `file://`.

---

## 2. Stan obecny — co już działa

### 2.1 Wgrywanie zdjęcia

- Wybór pliku albo przeciągnięcie na dowolne miejsce strony.
- JPG, PNG, WEBP. HEIC tylko w Safari (inne przeglądarki go nie dekodują).
- Orientacja EXIF jest respektowana — zdjęcia z telefonu nie kładą się na bok.
- Obróbka oryginału: obrót o 90° w lewo i w prawo, odbicie lustrzane (dla selfie).

### 2.2 Katalog — 69 dokumentów z 51 krajów

Wybór jest dwustopniowy: **najpierw kraj** (z flagą), **potem jego dokumenty**.
Regiony: Polska, Europa, Ameryki, Azja, Afryka, Oceania oraz „Moje" na własne rozmiary.

| Region | Krajów | Uwagi |
|---|---|---|
| Polska | 1 | 11 osobnych dokumentów — od dowodu po książeczkę żeglarską |
| Europa | 16 | w tym Strefa Schengen jako osobna pozycja z flagą UE |
| Ameryki | 10 | USA ma paszport, wizę i DV Lottery; Kanada paszport, pobyt stały i wizę |
| Azja | 17 | Japonia rozróżnia paszport 35 × 45 i wizę 45 × 45 |
| Afryka | 5 | |
| Oceania | 2 | |

Każda pozycja ma trzy dane: **wymiar** (mm), **wysokość głowy** (zakres w mm, od czubka
do brody) i **kolor tła**. Wysokość głowy jest kluczowa — to na niej opiera się kontrola
zgodności i prowadnice w kadrze. Trzymamy milimetry z przepisów, a nie zgadywane procenty.

Po wyborze dokumentu pod listą pojawia się **kafelek wymagań**: kolor tła, zakres
wysokości głowy oraz dwie stałe reguły — twarz 70–80% kadru i zdjęcie nie starsze
niż pół roku.

**Wyszukiwarka** znajduje po nazwie kraju, nazwie dokumentu, kodzie kraju (`us`, `de`)
i wymiarach (`51x51`), ignorując znaki diakrytyczne.

**Własne rozmiary** — wpisujesz milimetry, nadajesz nazwę, zapisujesz. Lądują w zakładce
„Moje", trzymane w `localStorage` tej przeglądarki. Można je usunąć krzyżykiem.

### 2.2a Cztery języki

Polski, angielski, niemiecki i hiszpański. Przełącznik siedzi w pasku górnym, wybór
zostaje w `localStorage` i w adresie (`?lang=de`).

Nazwy krajów nie są tłumaczone ręcznie — bierze je **`Intl.DisplayNames`**, czyli
wbudowana w przeglądarkę baza nazw regionów. Dzięki temu 51 krajów × 4 języki
to zero stringów do napisania i zero miejsc na literówkę. W słownikach siedzą tylko
teksty interfejsu, nazwy typów dokumentów i kolory tła.

### 2.3 Kontrola zgodności — najważniejsza funkcja

Urzędy odrzucają zdjęcia nie za zły format pliku, tylko za **złą wielkość głowy w kadrze**.
To jest problem, którego nie widać gołym okiem.

- Na zdjęciu są dwa przeciągalne uchwyty: **czubek głowy** i **broda**.
- Strona liczy, ile milimetrów będzie miała głowa na gotowym wydruku.
- Porównuje to z wymaganiem wybranego dokumentu i pokazuje wskaźnik:
  niebieski, gdy mieści się w zakresie, bursztynowy gdy nie.
- Przycisk **„Dopasuj głowę"** sam ustawia powiększenie i położenie kadru tak,
  żeby trafić w środek dozwolonego zakresu.

Przykład z testów: zdjęcie dające 16,8 mm przy wymaganiu 32–36 mm zostaje poprawione
do 34,0 mm jednym kliknięciem.

Drugi wskaźnik pokazuje **efektywne DPI** — ile faktycznej rozdzielczości ma zdjęcie
na wydruku przy obecnym kadrze. Próg to 300 DPI.

### 2.4 Kadrowanie i korekta

- Przeciąganie kadru myszą albo palcem, powiększenie kółkiem myszy lub suwakiem (1×–4×).
- Strzałki na klawiaturze dosuwają kadr o piksel, z Shiftem o dziesięć.
- Prowadnice twarzy: linia czubka głowy i dwie linie zakresu brody, liczone z wymagań dokumentu.
- Jasność i kontrast.
- **Wybielanie tła** — zalewa tło bielą od krawędzi zdjęcia, licząc spójność obszaru,
  więc jasna koszula w środku kadru zostaje nietknięta. Działa na jednolitej, jasnej ścianie.
  Suwak czułości. Domyślnie wyłączone.

### 2.5 Arkusz

- Dziewięć formatów odbitek: 9 × 13, 10 × 15, 13 × 18, 15 × 21, 20 × 30, A4, A3,
  10 × 10 (kwadrat), 10 × 30 (panorama). Plus własny rozmiar papieru.
- Każdy kafelek papieru pokazuje, **ile zdjęć się na nim zmieści** przy obecnych ustawieniach.
  Wybór formatu przestaje być zgadywaniem.
- Program sprawdza oba ustawienia arkusza (pionowo/poziomo) i oba obroty zdjęcia,
  wybiera wariant mieszczący najwięcej. Na 10 × 15 przy 35 × 45 mm wychodzi **8 sztuk**
  (szablon Rossmanna daje 4).
- Liczbę zdjęć ustawiasz **klikając pole na arkuszu** albo przyciskami − / +.
  Najechanie na puste pole pokazuje, które sztuki dojdą.
- Odstęp między zdjęciami, margines arkusza, linie cięcia.
- **Linijka kontrolna 50 mm** drukowana w wolnym miejscu — po wydruku przykładasz
  zwykłą linijkę i wiesz, czy kiosk niczego nie przeskalował.

### 2.6 Plik wyjściowy

- **JPG** — na pendrive albo do wysłania do fotokiosku.
- **PDF** — niesie fizyczny rozmiar w milimetrach, więc nadaje się do drukarki domowej.
- **Drukuj** — otwiera arkusz w dokładnych milimetrach i wywołuje okno druku.
- Rozdzielczość 300 albo 600 DPI.
- Nazwa pliku opisuje zawartość: `pl-id_35x45mm_10x15_8x_600dpi.jpg`.

### 2.7 Odporność

- Bez JavaScriptu treść strony jest widoczna (animacja wejścia włącza się tylko wtedy,
  gdy skrypty działają i mogą ją cofnąć).
- Bezpiecznik czasowy odsłania treść po 1,5 s, nawet gdy start się wywróci.
- Błąd startu pokazuje pasek z konkretnym komunikatem zamiast białej kartki.

---

## 3. Architektura techniczna

### 3.1 Pliki

```
index.html        strona główna
kreator.html      narzędzie
css/{tokens,landing,kreator}.css  style
fonts/            Inter i IBM Plex Mono (woff2, subsety latin + latin-ext)
js/i18n.js        silnik tłumaczeń, nazwy krajów z Intl.DisplayNames
i18n/{pl,en,de,es}.js  teksty interfejsu
js/data.js        kraje, dokumenty, papiery, wyszukiwarka, własne rozmiary
js/imaging.js     wczytanie pliku (EXIF), kadrowanie, skalowanie etapowe, korekta, tło
js/layout.js      dobór siatki na arkuszu i rysowanie arkusza do pliku
js/pdf.js         minimalny generator PDF z osadzonym JPEG-iem
js/app.js         spięcie całości
```

Skrypty ładowane klasycznymi tagami `<script>`, bez modułów ES — dzięki temu `index.html`
otwiera się też wprost z dysku.

### 3.2 Potok obrazu — dwa etapy

```
oryginał (ImageBitmap)
    │  obrót, lustro, jasność, kontrast, wybielanie tła
    ▼
płótno robocze (canvas, maks. 3000 px)
    │  kadrowanie: wycinek o proporcjach dokumentu
    ▼
kafelek (canvas w docelowym DPI)
    │  powielenie na siatce
    ▼
arkusz → JPG / PDF / druk
```

Oryginał nigdy nie jest nadpisywany. Każdy suwak można cofnąć bez utraty jakości,
bo korekty składają się na osobne płótno, odtwarzane od zera przy każdej zmianie.

### 3.3 Decyzje warte zapamiętania

**Milimetry rzeczywiste, nie nominalne.** Laby fotograficzne pracują na calach:
„10 × 15 cm" to 4 × 6″, czyli 102 × 152 mm. Przy nominalnych 100 × 150 kiosk przeskalowałby
plik o 1,6% i zdjęcie wyszłoby 35,6 × 45,7 mm — za duże na wniosek. Cały katalog papierów
trzyma wymiary rzeczywiste.

**Podgląd to DOM, wyjście to canvas.** Arkusz na ekranie jest zbudowany z elementów HTML,
żeby dało się klikać pojedyncze pola i animować je w CSS. Plik rysuje osobno canvas.
Oba czytają tę samą funkcję `slotPositions()`, więc podgląd nie może się rozjechać z wydrukiem.

**Skalowanie etapowe.** Przy mocnym pomniejszeniu obraz jest zmniejszany po połowie,
aż zbliży się do docelowego rozmiaru. Jedno duże `drawImage` gubi szczegóły.

**Fonty lokalnie.** Strona obiecuje, że zdjęcie nie opuszcza urządzenia — byłoby niespójne,
gdyby sama meldowała Google każdą wizytę. IBM Plex jest na licencji SIL OFL 1.1.

**Memoizacja miniatury.** Podgląd arkusza przebudowywał się kilkadziesiąt razy na sekundę
przy przeciąganiu suwaka. Miniatura jest cache'owana po kluczu (wymiary, kadr, korekty),
a siatka przebudowuje się tylko wtedy, gdy zmieni się jej sygnatura.

---

## 4. System projektowy

Wspólny dla wszystkich stron. Nic się tu nie zmienia przy podziale — zmienia się
tylko to, co na którym ekranie leży.

### 4.1 Kierunek

**Przyrząd pomiarowy.** Cała wartość tego narzędzia to „dokładnie 35 × 45 mm,
a nie 35,6 × 45,7". Język wizualny idzie za tym: grafit na papierze, liczby pisane
monospace'em, arkusz opisany liniami wymiarowymi jak na rysunku technicznym.
Żadnych gradientów, świecenia ani kolorowych ikon.

### 4.2 Paleta

| Token | Hex | Zastosowanie |
|---|---|---|
| `--paper` | `#FBFAF7` | tło strony |
| `--card` | `#FFFFFF` | panele, pola formularzy |
| `--ink` | `#15171A` | tekst główny, stan wybrany |
| `--graphite` | `#6E7278` | tekst drugorzędny, linie wymiarowe |
| `--rule` | `#E3E1DB` | obramowania |
| `--rule-soft` | `#EDEBE5` | linie wewnątrz list |
| `--blueprint` | `#2E4A7D` | linki, zaznaczenie, prowadnice, stan „zgodne" |
| `--amber` | `#8A5A00` | ostrzeżenia, stan „niezgodne" |

Jedyny mocny kolor na stronie to zdjęcie użytkownika. Interfejs jest monochromatyczny,
a akcent pojawia się wyłącznie tam, gdzie niesie informację.

### 4.3 Typografia

- **IBM Plex Mono** — nagłówki, wszystkie liczby, etykiety sekcji, przyciski.
  Głos liczb i pomiarów.
- **IBM Plex Sans** — proza, opisy, treść poradników.
- Etykiety sekcji: 11 px, `letter-spacing: .16em`, wersaliki, z linią ciągnącą się w prawo.
- Nagłówek strony: Plex Mono 600, `clamp(38px, 7vw, 76px)`, `letter-spacing: -.045em`.

### 4.4 Komponenty wielokrotnego użytku

| Komponent | Gdzie używany |
|---|---|
| Pasek górny z nawigacją | wszystkie strony |
| Etykieta sekcji z linią | wszystkie strony |
| Kafelek formatu (proporcjonalny prostokąt + nazwa + licznik) | kreator, katalog, druk |
| Wiersz dokumentu (glif proporcji + nazwa + wymiar) | kreator, katalog |
| Wskaźnik z paskiem i progiem | kreator, strona dokumentu |
| Arkusz z liniami wymiarowymi | kreator, strona główna (statyczny), druk |
| Tabela danych ze sticky nagłówkiem | katalog, druk |
| Pasek ostrzeżenia | wszystkie strony |
| Stopka | wszystkie strony |

### 4.5 Ruch

Wejście strony: delikatne wyłonienie z przesunięciem o 10 px, kaskada 50 ms.
Kafelki arkusza pojawiają się po kolei. Poza tym nic się nie rusza.
`prefers-reduced-motion` wyłącza wszystko.

### 4.6 Dostępność

Widoczny focus, kontrast powyżej 4.5:1, nawigacja klawiaturą, `aria-selected`
na listach wyboru, pola arkusza wyjęte z kolejności tabulacji (bo byłoby ich 30),
a ich funkcję dubluje stepper.

---

## 5. Mapa stron

```
/                       Strona główna
/kreator                Kreator — narzędzie
/katalog                Katalog formatów (58 pozycji, wyszukiwarka)
/katalog/<dokument>     Strona pojedynczego dokumentu  ×58, generowana
/druk                   Gdzie i jak wydrukować
/poradnik               Jak zrobić dobre zdjęcie
/faq                    Pytania
/o-projekcie            O projekcie, prywatność, źródła
```

**Nawigacja w pasku górnym:** Kreator · Katalog · Druk · Poradnik
(FAQ i O projekcie w stopce — to strony docelowe, nie przeglądane z ciekawości).

**Logika podziału.** Kreator jest produktem. Katalog jest bazą wiedzy i drogą wejścia
z wyszukiwarki. Druk i Poradnik odpowiadają na dwa pytania, które pojawiają się
przed i po skorzystaniu z narzędzia. Reszta to zaplecze.

---

## 6. Design każdej strony

Legenda wireframe'ów: `▣` kafelek/miniatura · `▭` pole · `──` linia · `[ ]` przycisk.

---

### 6.1 Strona główna — `/`

**Cel:** w dziesięć sekund wyjaśnić, co to jest i ile oszczędza, i wepchnąć do kreatora.
**Title:** Fotomat — zdjęcia do dokumentów do druku w fotokiosku
**Description:** Przygotuj zdjęcie do dowodu, paszportu czy wizy i wydrukuj kilka sztuk
na jednej odbitce za złotówkę. Wszystko liczy się w przeglądarce.

```
┌──────────────────────────────────────────────────────────────┐
│ ▦ Fotomat          Kreator  Katalog  Druk  Poradnik   58 form.│
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ARKUSZ DO FOTOKIOSKU · LICZONE W PRZEGLĄDARCE               │
│                                                              │
│  35 × 45 mm                        ┌───────────────┐         │
│  8 sztuk na odbitce 10 × 15 cm     │ ▣ ▣           │         │
│                                    │ ▣ ▣   ← żywy  │         │
│  Zdjęcia do dokumentów kosztują    │ ▣ ▣     arkusz│         │
│  w studiu tyle, co komplet na rok. │ ▣ ▣           │         │
│  Tutaj robisz je sam.              └───────────────┘         │
│                                      ←── 102 mm ──→          │
│  [ Otwórz kreator ]  [ Zobacz katalog ]                      │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  ILE TO KOSZTUJE                                             │
│                                                              │
│   Studio fotograficzne        Fotokiosk z tą stroną          │
│   40–60 zł za komplet         ok. 1 zł za odbitkę            │
│   wizyta, pozowanie           twoje zdjęcie z telefonu       │
│   jeden format                58 formatów do wyboru          │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  JAK TO DZIAŁA                                               │
│                                                              │
│  ①  Wgrywasz    ②  Wybierasz   ③  Dopasowujesz  ④  Drukujesz│
│     zdjęcie        dokument       głowę             w kiosku │
│     ▭              ▭              ▭                 ▭        │
│     (miniatura)    (miniatura)    (miniatura)       (mini.)  │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  CO TO POTRAFI                        (3 kolumny)            │
│  Kontrola głowy    Katalog 58      Dokładne milimetry        │
│  Uchwyt na czubku  formatów —      „10 × 15" to 4 × 6″,      │
│  i brodzie, reszta wizy, paszporty czyli 102 × 152 mm.       │
│  liczy się sama.   dokumenty PL.   Dlatego wychodzi równo.   │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  NAJCZĘŚCIEJ SZUKANE                                         │
│  [Dowód 35×45] [Paszport 35×45] [Legitymacja 30×42]          │
│  [Wiza USA 51×51] [Schengen 35×45] [Kanada 50×70]  → katalog │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  TWOJE ZDJĘCIE NIE WYCHODZI Z TELEFONU                       │
│  Nie ma serwera, nie ma uploadu, nie ma logów. Cała obróbka  │
│  dzieje się w przeglądarce. Nawet fonty są lokalne.          │
│                                     [ Jak to sprawdzić → ]   │
├──────────────────────────────────────────────────────────────┤
│  Stopka: FAQ · O projekcie · Prywatność · Źródła · GitHub    │
└──────────────────────────────────────────────────────────────┘
```

**Notatki.**
Hero zawiera **żywy arkusz**, nie obrazek — ten sam komponent co w kreatorze,
wypełniony przykładową sylwetką. To od razu pokazuje, co dostajesz.

Sekcja „Ile to kosztuje" to zestawienie dwóch kolumn, bez tabeli i bez ikon.
Liczby w Plex Mono, duże.

„Najczęściej szukane" to linki prowadzące prosto do `/katalog/<dokument>`,
a nie do kreatora — bo ktoś, kto szuka „zdjęcie do wizy USA", najpierw chce
potwierdzić wymiary.

---

### 6.2 Kreator — `/kreator`

**Cel:** doprowadzić od zdjęcia do pliku bez tarcia.
**Title:** Kreator — ułóż zdjęcia do dokumentów na arkuszu
**Układ: hybrydowy** — warsztat na dużym ekranie, kroki na telefonie.

#### Desktop ≥ 1080 px — warsztat (bez zmian wobec obecnego)

```
┌──────────────────────────────────────────────────────────────┐
│ ▦ Fotomat          Kreator  Katalog  Druk  Poradnik           │
├─────────────────┬────────────────────────────────────────────┤
│ ZDJĘCIE         │  KADR            [Dopasuj głowę][Wyśrodkuj]│
│ ┌─────────────┐ │  ┌──────────────────────┐ ┌──────────────┐ │
│ │ przeciągnij │ │  │                      │ │ ARKUSZ  −8z8+│ │
│ └─────────────┘ │  │   zdjęcie z ramką    │ │ ←─ 102 mm ─→ │ │
│ [⟲][⟳][⇄]      │  │   i uchwytami        │ │ ┌──────────┐ │ │
│                 │  │   ● czubek           │ │ │ ▣  ▣     │ │ │
│ DOKUMENT        │  │   ● broda            │ │ │ ▣  ▣     │ │ │
│ ▭ szukaj…       │  └──────────────────────┘ │ │ ▣  ▣     │ │ │
│ [Pop][PL][EU]   │  1× ──●────────── 4×      │ │ ▣  ▣     │ │ │
│ ▣ Dowód   35×45 │  GŁOWA   34 mm  ███ 32–36 │ │ └──────────┘ │ │
│ ▣ Paszport      │  JAKOŚĆ  344 DPI ██ min300│ └──────────────┘ │
│ ▣ Prawo jazdy   │  ☑ Prowadnice  ☑ Uchwyty  │                  │
│ + Własny rozmiar│                           │                  │
│                 ├───────────────────────────┴──────────────────┤
│ PAPIER          │  KOREKTA              [Wyzeruj]              │
│ ▣9×13 ▣10×15 ▣A4│  Jasność  ──●──  0   Kontrast ──●──  0       │
│   4×    8×   30×│  ☐ Wybiel tło                                │
│                 ├──────────────────────────────────────────────┤
│ UKŁAD           │  PLIK                      [300 DPI][600 DPI]│
│ Odstęp  Margines│  2409 × 3591 px · 102 × 152 mm · 600 DPI     │
│ ☑ Obracaj       │  [ Pobierz JPG ] [ Pobierz PDF ] [ Drukuj ]  │
└─────────────────┴──────────────────────────────────────────────┘
```

Lewa szyna to ustawienia, prawa to podgląd na żywo. Panel arkusza przykleja się
przy przewijaniu, żeby zawsze było widać efekt. **Pętla zwrotna kadr ↔ arkusz
jest najcenniejszą rzeczą w tym narzędziu i na dużym ekranie nie wolno jej przerywać.**

#### Telefon < 760 px — kroki

```
┌─────────────────────┐   ┌─────────────────────┐
│ ▦ Fotomat        ☰   │   │ ●──●──○──○──○       │
├─────────────────────┤   │ Krok 3 z 5 · KADR   │
│ ●──○──○──○──○       │   ├─────────────────────┤
│ Krok 1 z 5 · ZDJĘCIE│   │ ┌─────────────────┐ │
├─────────────────────┤   │ │  zdjęcie        │ │
│                     │   │ │  ● czubek       │ │
│   ┌───────────────┐ │   │ │  ● broda        │ │
│   │  przeciągnij  │ │   │ └─────────────────┘ │
│   │  albo wybierz │ │   │ 1× ──●──────── 4×   │
│   └───────────────┘ │   │ GŁOWA  34 mm ███ ok │
│                     │   │ [ Dopasuj głowę ]   │
│   [⟲] [⟳] [⇄]      │   │                     │
│                     │   ├─────────────────────┤
├─────────────────────┤   │ [← Wstecz] [Dalej →]│
│       [ Dalej → ]   │   └─────────────────────┘
└─────────────────────┘
```

**Kroki:** ① Zdjęcie → ② Dokument → ③ Kadr → ④ Arkusz → ⑤ Pobierz.

Pasek postępu jest klikalny — można skakać do kroków już odwiedzonych.
Krok ④ pokazuje arkusz na pełną szerokość z klikalnymi polami.
Krok ⑤ to podsumowanie: miniatura arkusza, specyfikacja pliku i trzy przyciski.

**Koszt tej decyzji:** dwa układy do utrzymania. Ograniczam go tak, że **kroki to wyłącznie
warstwa nawigacyjna nad tymi samymi sekcjami** — ten sam HTML, inne reguły CSS
i jeden przełącznik widoczności. Żadnej duplikacji komponentów.

---

### 6.3 Katalog — `/katalog`

**Cel:** znaleźć swój dokument i poznać jego wymagania. Druga po stronie głównej
brama wejścia z wyszukiwarki.
**Title:** Katalog wymiarów zdjęć do dokumentów — 58 formatów

```
┌──────────────────────────────────────────────────────────────┐
│ ▦ Fotomat          Kreator  Katalog  Druk  Poradnik           │
├──────────────────────────────────────────────────────────────┤
│  KATALOG                                                     │
│  Wymiary zdjęć do dokumentów                                 │
│  58 formatów — dokumenty polskie, wizy i paszporty świata.   │
│  Każdy z wysokością głowy i kolorem tła.                     │
│                                                              │
│  ▭ Szukaj: paszport, Kanada, 35×45…                          │
│  [Wszystkie 58][Popularne 10][Polska 8][Europa 17][Świat 34] │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐             │
│  │   ▭         │ │   ▭         │ │   ▯         │             │
│  │ Dowód       │ │ Paszport    │ │ Legitymacja │             │
│  │ osobisty    │ │             │ │ szkolna     │             │
│  │ 35 × 45 mm  │ │ 35 × 45 mm  │ │ 30 × 42 mm  │             │
│  │ głowa 32–36 │ │ głowa 32–36 │ │ głowa 28–33 │             │
│  │ tło białe   │ │ tło białe   │ │ tło jasne   │             │
│  │ 8 na 10×15  │ │ 8 na 10×15  │ │ 9 na 10×15  │             │
│  └─────────────┘ └─────────────┘ └─────────────┘             │
│       …siatka kafelków, 3–4 kolumny…                         │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  Nie ma Twojego formatu?                                     │
│  W kreatorze wpiszesz dowolne wymiary i zapiszesz je pod     │
│  własną nazwą.                      [ Otwórz kreator → ]     │
└──────────────────────────────────────────────────────────────┘
```

**Kafelek dokumentu** zawiera proporcjonalny prostokąt (prawdziwe proporcje formatu),
nazwę, wymiar, zakres wysokości głowy, kolor tła i — to jest smaczek — **ile sztuk
zmieści się na odbitce 10 × 15 cm**. Cały kafelek jest linkiem do `/katalog/<dokument>`.

Wyszukiwarka i filtry działają bez przeładowania strony.
Widok alternatywny „tabela" dla kogoś, kto chce porównać wszystko naraz.

---

### 6.4 Strona dokumentu — `/katalog/<dokument>` ×58

**Cel:** odpowiedzieć na konkretne pytanie z wyszukiwarki i przekierować do kreatora
z już wybranym formatem.
**Title:** Zdjęcie do dowodu osobistego — wymiary 35 × 45 mm
**Description:** Dowód osobisty wymaga zdjęcia 35 × 45 mm, głowa 32–36 mm, tło białe.
Przygotuj i wydrukuj 8 sztuk na odbitce 10 × 15 cm.

```
┌──────────────────────────────────────────────────────────────┐
│ ▦ Fotomat          Kreator  Katalog  Druk  Poradnik           │
├──────────────────────────────────────────────────────────────┤
│  Katalog › Polska › Dowód osobisty                           │
│                                                              │
│  Zdjęcie do dowodu osobistego          ┌─────────────┐       │
│                                        │             │       │
│  35 × 45 mm                            │  ┌───────┐  │       │
│                                        │  │       │  │ 45 mm │
│  WYMIAR        35 × 45 mm              │  │ ▭ ▭▭ │  │       │
│  GŁOWA         32–36 mm                │  │  sylw.│  │       │
│  TŁO           białe, jednolite        │  └───────┘  │       │
│  NA 10 × 15    8 sztuk                 └─────────────┘       │
│  ROZDZIELCZOŚĆ 600 DPI                    ←─ 35 mm ─→        │
│                                                              │
│  [ Przygotuj takie zdjęcie → ]   (otwiera kreator z tym      │
│                                   formatem już wybranym)     │
├──────────────────────────────────────────────────────────────┤
│  WYMAGANIA                                                   │
│  • Twarz zajmuje 70–80% kadru — głowa od czubka do brody     │
│    ma 32–36 mm.                                              │
│  • Tło białe, jednolite, bez cieni.                          │
│  • Patrzysz prosto w obiektyw, bez nakrycia głowy.           │
│  • Zdjęcie nie starsze niż 6 miesięcy w dniu wniosku.        │
│  • Wydruk na papierze fotograficznym.                        │
├──────────────────────────────────────────────────────────────┤
│  ILE SZTUK NA JAKIM PAPIERZE                                 │
│  ┌────────┬────────┬────────┬────────┬────────┐              │
│  │ 9 × 13 │10 × 15 │13 × 18 │15 × 21 │   A4   │              │
│  │   4×   │   8×   │   9×   │  16×   │  30×   │              │
│  └────────┴────────┴────────┴────────┴────────┘              │
├──────────────────────────────────────────────────────────────┤
│  TEN SAM FORMAT PASUJE DO                                    │
│  [Paszport] [Prawo jazdy] [mLegitymacja] [Karta pobytu]      │
│  [Wiza Schengen] [Wielka Brytania]                           │
├──────────────────────────────────────────────────────────────┤
│  Źródło wymagań + data sprawdzenia                           │
└──────────────────────────────────────────────────────────────┘
```

**Notatki.**
Blok specyfikacji to lista definicyjna w Plex Mono — ma wyglądać jak karta katalogowa.

Po prawej **rysunek techniczny formatu**: prostokąt w proporcjach dokumentu,
z liniami wymiarowymi i zaznaczoną strefą głowy. Generowany jako SVG z danych,
więc jest poprawny dla każdego z 58 formatów bez rysowania ręką.

Sekcja „Ten sam format pasuje do" buduje wewnętrzne linkowanie między 58 stronami
i realnie pomaga — wiele osób nie wie, że jedna odbitka starcza na dowód i paszport.

---

### 6.5 Gdzie wydrukować — `/druk`

**Cel:** zdjąć ostatnią niepewność — „mam plik, i co dalej".
**Title:** Jak wydrukować zdjęcia do dokumentów w fotokiosku

```
┌──────────────────────────────────────────────────────────────┐
│  DRUK                                                        │
│  Masz plik. Teraz pięć kroków w drogerii.                    │
├──────────────────────────────────────────────────────────────┤
│  ① Wgraj plik   ② Wybierz    ③ Wyłącz      ④ Odbierz        │
│    na pendrive     format        kadrowanie    i wytnij      │
│    albo wyślij     10 × 15       „bez ramki"   po liniach    │
│    z aplikacji                                               │
│                                                              │
│  ⑤ Sprawdź linijką — na arkuszu jest odcinek 50 mm.          │
│     Zgadza się? Zdjęcia mają dokładny rozmiar.               │
├──────────────────────────────────────────────────────────────┤
│  FORMATY ODBITEK                                             │
│  ┌──────────────┬──────────────┬─────────────────────────┐   │
│  │ Format       │ Wymiar pliku │ Gdzie wydrukujesz       │   │
│  ├──────────────┼──────────────┼─────────────────────────┤   │
│  │ 9 × 13 cm    │  89 × 127 mm │ fotokiosk               │   │
│  │ 10 × 15 cm   │ 102 × 152 mm │ fotokiosk + aplikacja   │   │
│  │ …9 wierszy…                                           │   │
│  └──────────────┴──────────────┴─────────────────────────┘   │
│                                                              │
│  Dlaczego 102 × 152, a nie 100 × 150?                        │
│  Laby pracują na calach. „10 × 15 cm" to 4 × 6″. Przy        │
│  nominalnych 100 × 150 kiosk przeskalowałby plik o 1,6%      │
│  i zdjęcie wyszłoby 35,6 × 45,7 mm — za duże na wniosek.     │
├──────────────────────────────────────────────────────────────┤
│  DRUKARKA DOMOWA                                             │
│  Pobierz PDF, nie JPG. PDF niesie fizyczny rozmiar.          │
│  W oknie druku ustaw skalowanie na 100% / „rozmiar           │
│  rzeczywisty". Papier fotograficzny, najwyższa jakość.       │
└──────────────────────────────────────────────────────────────┘
```

---

### 6.6 Poradnik — `/poradnik`

**Cel:** pomóc zrobić zdjęcie, które przejdzie. Krótko i konkretnie, ~400 słów.
**Title:** Jak zrobić zdjęcie do dokumentów telefonem

```
┌──────────────────────────────────────────────────────────────┐
│  PORADNIK                                                    │
│  Jak zrobić zdjęcie, które urząd przyjmie                    │
├──────────────────────────────────────────────────────────────┤
│  USTAWIENIE                        ┌──────────────────────┐  │
│  Biała ściana, bez wzoru.          │   schemat ustawienia │  │
│  Stań metr od niej — inaczej       │                      │  │
│  rzucisz na nią cień.              │   ☀  →  ☺  ·1m· ▏   │  │
│  Światło z przodu, nie z góry      │  okno   osoba  ściana│  │
│  i nie z tyłu. Okno w dzień        │                      │  │
│  jest lepsze niż lampa.            └──────────────────────┘  │
│  Telefon na wysokości oczu,                                  │
│  aparat tylny, poproś kogoś.                                 │
├──────────────────────────────────────────────────────────────┤
│  7 POWODÓW ODRZUCENIA                                        │
│  ① Głowa za mała lub za duża  ← to sprawdza kreator          │
│  ② Cień na tle                                               │
│  ③ Uśmiech z odsłoniętymi zębami                             │
│  ④ Okulary z odblaskiem lub przyciemniane                    │
│  ⑤ Włosy zasłaniające twarz                                  │
│  ⑥ Zdjęcie starsze niż 6 miesięcy                            │
│  ⑦ Nakrycie głowy bez zaświadczenia                          │
├──────────────────────────────────────────────────────────────┤
│  CZEGO TA STRONA NIE ZROBI                                   │
│  Nie wykryje twarzy automatycznie — uchwyty ustawiasz sam.   │
│  Nie orzeknie zgodności biometrycznej.                       │
│  Nie uratuje nieostrego zdjęcia.                             │
├──────────────────────────────────────────────────────────────┤
│                        [ Mam zdjęcie, otwórz kreator → ]     │
└──────────────────────────────────────────────────────────────┘
```

Schemat ustawienia to prosty SVG w kolorach interfejsu — nie zdjęcie stockowe.

---

### 6.7 FAQ — `/faq`

Lista pytań z odpowiedziami po 2–4 zdania. Bez akordeonu — wszystko otwarte,
żeby `Ctrl+F` działało.

Pytania do pokrycia:
- Czy moje zdjęcie gdzieś się wysyła?
- Czy urząd przyjmie zdjęcie wydrukowane w drogerii?
- Czemu moje zdjęcia wyszły minimalnie za duże?
- Skąd wiem, że głowa ma dobrą wielkość?
- Czy mogę użyć selfie?
- Czemu nie ma automatycznego usuwania tła?
- Co z HEIC z iPhone'a?
- Czy mogę wydrukować na zwykłej drukarce?
- Czy to jest powiązane z Rossmannem?
- Czy mogę użyć tego komercyjnie?

---

### 6.8 O projekcie — `/o-projekcie`

Czym jest i dlaczego powstał. Jak działa technicznie (potok obrazu, dlaczego
milimetry rzeczywiste). Prywatność — konkretnie, z zachętą do sprawdzenia
w zakładce „Sieć" w narzędziach deweloperskich. Źródła wymiarów z datami.
Licencje (IBM Plex SIL OFL 1.1). Link do repozytorium. Zastrzeżenie, że projekt
nie jest powiązany z Rossmannem, a wymagania wizowe bywają zmieniane.

---

## 7. Jak strony się ze sobą komunikują

**Wybór dokumentu przez URL.** `/kreator?doc=dowod` otwiera kreator z wybranym formatem.
Tak działają wszystkie przyciski „Przygotuj takie zdjęcie" z 58 podstron katalogu
oraz kafelki na stronie głównej. Dodatkowo `?paper=10x15` i `?n=8` dla pełnego presetu.

**Wspólny stan.** `js/data.js` jest ładowany na każdej stronie — katalog, wyszukiwarka
i własne rozmiary są wszędzie te same. Strona główna i katalog liczą pojemność arkusza
tą samą funkcją co kreator, więc „8 sztuk" na kafelku nie może się rozminąć z rzeczywistością.

**Własne rozmiary** w `localStorage` są widoczne na każdej stronie — zapisany format
pojawia się także w katalogu, w sekcji „Moje".

**Zdjęcie przez IndexedDB.** Plik wgrany na stronie głównej jedzie do kreatora w bazie
IndexedDB, nie w adresie URL ani w `sessionStorage`. Zostaje na urządzeniu, nie ma limitu
kilku megabajtów, a kreator kasuje wpis natychmiast po odebraniu — po przeładowaniu
kreatora zdjęcie nie wraca. Poza tym jednym przekazaniem stan nie wędruje między stronami,
i dlatego kreator zostaje jedną stroną, a nie łańcuchem przeładowań.

---

## 8. Generator podstron katalogu

58 stron pisanych ręcznie to 58 miejsc na rozjazd z danymi. Zamiast tego:

```
tools/
  build-katalog.js      skrypt Node, uruchamiany ręcznie
  szablon-dokumentu.html  jeden szablon z placeholderami
```

```bash
node tools/build-katalog.js      # czyta js/data.js, pisze katalog/*.html
```

Skrypt dla każdego dokumentu podstawia nazwę, wymiary, wysokość głowy, tło,
wyliczoną pojemność każdego formatu papieru, rysunek SVG formatu, listę
dokumentów o tym samym wymiarze oraz znaczniki `<title>`, `<meta>` i JSON-LD.

Node jest potrzebny tylko do generowania — gotowe pliki są statyczne,
a GitHub Pages nadal nie wykonuje żadnego budowania. Wygenerowane pliki
trafiają do repozytorium.

**Konwencja adresów:** `/katalog/dowod-osobisty`, `/katalog/wiza-usa`, `/katalog/kanada`
— slug z nazwy, bez polskich znaków.

---

## 9. Plan wdrożenia

| Etap | Zakres | Efekt | Stan |
|---|---|---|---|
| 1 | Wyciągnięcie wspólnych części: pasek górny, stopka, tokeny CSS, `data.js` | Fundament pod wiele stron | **zrobione** |
| 2 | `/kreator` — przeniesienie narzędzia + obsługa `?doc=` | Narzędzie działa pod własnym adresem | **zrobione** |
| 3 | `/` — strona główna wg projektu z Figmy | Jest co pokazać | **zrobione** |
| 3b | Nazwa **Fotomat**, wybór kraj → dokument z flagami, cztery języki | Produkt ma tożsamość i zasięg | **zrobione** |
| 4 | `/katalog` z kafelkami i wyszukiwarką | Druga brama wejścia | do zrobienia |
| 5 | Generator + 58 podstron | Ruch z wyszukiwarki | do zrobienia |
| 6 | `/druk`, `/poradnik` | Domknięcie ścieżki użytkownika | do zrobienia |
| 7 | `/faq`, `/o-projekcie` | Zaplecze | częściowo — FAQ jest sekcją na stronie głównej |
| 8 | Kroki na telefonie w kreatorze | Wygoda na małym ekranie | do zrobienia |

Etap 3 dołożył jedną rzecz spoza pierwotnego planu: **przekazywanie zdjęcia** ze strony
głównej do kreatora przez IndexedDB. W planie było napisane, że zdjęcia nie przenosimy —
ale skoro na stronie głównej stoi pole wgrywania, kazanie użytkownikowi wskazać ten sam
plik drugi raz byłoby po prostu wadą. IndexedDB nie łamie obietnicy prywatności:
plik zostaje na urządzeniu, a kreator kasuje wpis zaraz po odebraniu.

Etapy 1–2 nie zmieniają niczego dla użytkownika, ale bez nich reszta jest dublowaniem kodu.
Etap 8 jest ostatni celowo — to jedyna rzecz z listy, która dokłada drugi układ
do utrzymania, więc warto ją robić, gdy reszta już stoi.

---

## 10. Ryzyka i decyzje do podjęcia

**Dwa układy kreatora.** Hybryda kosztuje najwięcej pracy z trzech rozważanych wariantów.
Ograniczam to, trzymając wspólny HTML i przełączając tylko CSS, ale testować trzeba oba.
Jeśli po etapie 8 okaże się to uciążliwe, awaryjnym wyjściem jest zwykłe układanie
sekcji jedna pod drugą na telefonie, bez kroków.

**Aktualność wymagań wizowych.** 50 pozycji katalogu pochodzi z jednej zbiorczej tabeli.
Kraje zmieniają wymagania. Proponuję na każdej podstronie datę ostatniego sprawdzenia
i widoczne zdanie, że przed wizytą w urzędzie warto potwierdzić u źródła.
Jedna pomyłka źródła jest już poprawiona: Hiszpania podana jako „32 × 26 mm" to
przestawione wymiary, w katalogu jest 26 × 32 mm.

**Wybielanie tła działa tylko na jednolitej ścianie.** To uczciwie opisane w interfejsie,
ale ktoś spróbuje na tle regału i uzna, że narzędzie jest zepsute. Do rozważenia:
podgląd „przed / po" z suwakiem, żeby efekt był od razu widoczny.

**Brak wykrywania twarzy.** Uchwyty ustawia się ręcznie. Automat wymagałby modelu
w przeglądarce — kilka megabajtów i wolniejszy start. Przeglądarkowe API `FaceDetector`
jest dostępne tylko w Chrome i tylko za flagą, więc nie nadaje się jako podstawa.

**Do ustalenia z Tobą.**
1. Czy chcesz jakąkolwiek analitykę? Każda zewnętrzna analityka łamie obietnicę
   „zero zapytań na zewnątrz" — jeśli tak, to tylko self-hosted i trzeba to napisać wprost.

---

## 11. Źródła

- [rossmann.photoaid.com](https://rossmann.photoaid.com/) — obsługiwane dokumenty,
  35 × 45 mm w 600 DPI, szablon 4 zdjęć na odbitce 10 × 15 cm, wymagania do zdjęcia.
- [rozmiar.com/zdjec.php](https://www.rozmiar.com/zdjec.php) — wymiary zdjęć do dokumentów polskich.
- [timestampcamera.net](https://timestampcamera.net/passport-photo-size-chart) — zbiorcza
  tabela wymiarów, wysokości głowy i kolorów tła dla kilkudziesięciu krajów.
  Stąd pochodzi większość katalogu wiz i paszportów.
- Rozporządzenie MEN z 29.12.2014 — legitymacja szkolna 30 × 42 mm.
- Formaty odbitek i ich dostępność — oferta fotokiosków i aplikacji Rossmann Foto,
  stan na grudzień 2026.

Projekt nie jest powiązany z Rossmannem.
