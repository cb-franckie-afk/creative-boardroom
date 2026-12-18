# NOT.A.BOARD — homepage (Stap 05)

Status: Stap 07 (QA) afgerond op 16 december 2026. Klaar voor deployment, op voorwaarde dat de externe punten onder **Vóór livegang** ingevuld zijn.

Statische, productiegerichte implementatie van de goedgekeurde homepage.
HTML5, CSS3 en vanilla JavaScript. Geen frameworks, geen build-stap en geen externe bibliotheken. GSAP is niet nodig volgens de goedgekeurde motion-spec.

## Lokaal draaien

**Optie 1: dubbelklik.** Open `index.html` in een browser. Alles werkt, behalve de Cal.com-embed (die heeft een http(s)-origin nodig) en de 404-pagina (absolute paden).

**Optie 2: lokale server (aanbevolen):**

```bash
cd not-a-board-website
python3 -m http.server 8000
# open http://localhost:8000
```

of `npx serve .`

## Structuur

```
not-a-board-website/
├── index.html                 homepage (laadt css/site.css en js/site.js)
├── 404.html                   foutpagina (absolute paden, werkt op elke URL-diepte)
├── robots.txt
├── _headers                   cache- en security-headers (Netlify / Cloudflare Pages)
├── build.sh                   bundelt css/*.css → css/site.css en js/*.js → js/site.js
├── README.md
├── assets/
│   ├── fonts/                 self-hosted woff2 + licenses/ (SIL OFL)
│   ├── icons/                 logo-mark.svg (Orbitaal 01), favicon.svg
│   └── images/                leeg: komt na de fotoshoot (zie Beeldmateriaal)
├── css/
│   ├── site.css               GEBUNDELD, niet bewerken
│   ├── variables.css          design tokens + font-face + fallback-metrics
│   ├── reset.css
│   ├── typography.css
│   ├── layout.css
│   ├── components.css
│   ├── responsive.css         tablet (≥768) en desktop (≥1024)
│   └── motion.css             reveals en micro-interacties, alleen onder html.motion-ok
└── js/
    ├── site.js                GEBUNDELD, niet bewerken
    ├── navigation.js          sticky header, mobiel menu
    ├── interactions.js        accordeons, sticky CTA, carrousel-teller, Cal.com (lazy)
    ├── motion.js              één IntersectionObserver voor alle data-reveal-elementen
    └── main.js                start de modules, elk in een eigen try/catch
```

**Werken aan de code:** bewerk de bronbestanden in `css/` en `js/`, en draai daarna `sh build.sh`. Er zijn geen dependencies; het script plakt de bestanden alleen in de juiste volgorde aan elkaar. Bundelen haalt 7 render-blocking stylesheets terug naar 1.

**Afwijkingen van de voorgestelde structuur, met reden:**
- De iconen staan als inline SVG-sprite in `index.html`, zodat ze `currentColor` erven (licht/donker) zonder extra requests. Het logo staat daarnaast ook als los bestand in `assets/icons/`.
- Er zijn geen ES-modules, maar klassieke scripts met `defer`. Zo werkt de site ook wanneer `index.html` rechtstreeks geopend wordt (`file://`), wat bij modules geblokkeerd wordt.

## Breakpoints

| Naam | Breedte | Kolommen | Marge | Goot |
|---|---|---|---|---|
| Mobiel | < 768 | 4 | 20 → | 16 → |
| Tablet | 768–1023 | 8 | vloeiend | vloeiend |
| Desktop | ≥ 1024 | 12 | → 64 | → 24 |
| Groot | ≥ 1440 | inhoud max. 1440 | | |

Typografie en ruimte schalen vloeiend met `clamp()` (375 → 1440). Alleen de layout springt.

## Getest (Stap 07)

Zie het QA-rapport `stap-07-qa-rapport.md` in het project. Kort:
- **Breedtes:** 1440, 1280, 1024, 768, 390 en 375: geen horizontale overflow, geen JS-fouten, geen dode links.
- **Toegankelijkheid:** axe-core (WCAG 2.1 AA + best practices) op alle zes breedtes: 0 overtredingen.
- **Lighthouse:** mobiel Performance 97 · Accessibility 100 · Best Practices 100 · SEO 100. Desktop Performance 100. CLS 0.
- **Beweging:** reduced motion, zonder JS, sprong via ankers, CLS tijdens animaties (0).

**Niet getest:** Safari/iOS en Firefox, en de Cal.com-embed op een echt domein.

## Vóór livegang (extern aan te leveren)

| # | Wat | Waarom blokkerend | Waar |
|---|---|---|---|
| 1 | **Fotografie** (8 beelden, zie hieronder) | de richting steunt op beeld; nu staan er plaatshouders | `.media`-blokken |
| 2 | **Privacypagina** | wettelijk (GDPR), zeker met een booking-embed | footer: "Privacy" is nu tekst |
| 3 | **Cookietoestemming** als Cal.com cookies plaatst | GDPR/ePrivacy | `initCalEmbed()` pas na toestemming |
| 4 | **Domein** | canonical, `og:url`, `og:image` (1200×630) en sitemap hebben een absolute URL nodig | `<head>`, `robots.txt` |
| 5 | **Definitieve Cal.com-link** + test op het live domein | nu `accounti` (testlink) | `data-cal-link` in `#book` |
| 6 | **E-mailadres** | tweede contactweg naast de agenda | `#book`, footer |

**Aanbod en prijzen** zijn ingevuld op 16 december 2026: Collection Feasibility €950 (eenmalig, volledig verrekend bij doorgaan met The Monthly Board), The Monthly Board €750 per maand (inclusief de volledige Cashflow Board). Alle prijzen zijn excl. btw; dat staat bij de prijzen en in de FAQ.

**Niet blokkerend, wel open:** Instagram- en LinkedIn-URL's (nu tekst), de Insights-pagina's (links wijzen tijdelijk naar `#challenges`/`#services`), een vereenvoudigd logo voor de favicon en voor kleine formaten, en een test in Safari/iOS en Firefox.

## Deployment

De site is volledig statisch: geen server-code, geen database, geen build-tool nodig.

1. Na wijzigingen in `css/` of `js/`: `sh build.sh`.
2. Upload de map naar een statische host:
   - **Netlify / Cloudflare Pages:** sleep de map in het dashboard of koppel een Git-repo (geen build command, publish directory `/`). `_headers` en `404.html` werken daar automatisch.
   - **Vercel:** importeer als "Other" zonder build command. Headers zet je dan in `vercel.json`, met dezelfde regels als `_headers`.
   - **Klassieke webhosting (Apache/Nginx) via SFTP:** upload alles naar de webroot. Stel `ErrorDocument 404 /404.html` in (Apache) of `error_page 404 /404.html;` (Nginx), en neem de headers uit `_headers` over.
3. Zet HTTPS aan. Cal.com laadt alleen via https.
4. Vul na de domeinkeuze in: `<link rel="canonical">`, `og:url`, `og:image` en de `Sitemap:`-regel in `robots.txt`. Voeg dan ook een `sitemap.xml` toe.
5. Test op het live domein: de Cal.com-boeking (een testafspraak maken), het mobiele menu op iOS, en Lighthouse.

Geen backend nodig. De enige externe integratie is Cal.com, die volledig bij Cal.com draait. Er is geen wachtlijst, conform de beslissing in Stap 01.

## Beweging (Stap 06)

Een element beweegt door één attribuut in de HTML:

```html
<div data-reveal="up" data-delay="120">…</div>          <!-- fade + rise -->
<h2 data-reveal="lines"><span class="line"><span class="line__inner">Eerste regel.</span></span> …</h2>
<div class="media" data-reveal="image">…</div>          <!-- clip-reveal (image-left: van links) -->
<ul data-reveal-group data-stagger="80"><li data-reveal="draw">…</li></ul>  <!-- lijn + inhoud, gestaffeld -->
```

`html.motion-ok` wordt in `<head>` gezet (alleen zonder reduced motion). Zonder die klasse is alles gewoon zichtbaar. Er zijn geen bibliotheken. Details staan in `stap-06-motion-integratie.md` in het project.

## Beeldmateriaal: wat er nodig is

Alle beelden komen uit de fotoshoot. De huidige beelden in het ontwerp-canvas zijn te klein (6–11 kB) voor productie.

| ID | Sectie | Verhouding | Min. bron | Onderwerp | Uitsnede |
|---|---|---|---|---|---|
| `hero` | Hero | 16:9 desktop + **aparte** 4:5 mobiel | 2400 × 1350 / 1200 × 1500 | Founder in showroom of atelier, daglicht | onderwerp op een derde, rustig vlak rechts |
| `challenge-collections` | Index | 3:4 | 1200 × 1600 | Collectie aan een rek, detail | textuur boven context |
| `challenge-stock` | Index | 3:4 | 1200 × 1600 | Dozen, voorraad, paklijsten | |
| `challenge-growth` | Index | 3:4 | 1200 × 1600 | Productie, stalen, beweging | |
| `challenge-pricing` | Index | 3:4 | 1200 × 1600 | Product in close-up, label of prijskaartje | |
| `why` | Waarom wij | 4:5 | 1200 × 1500 | Franck/Jelle aan tafel met een founder | geen tekst over gezichten |
| `team-franck` | Team | 4:5 | 1200 × 1500 | Portret Franck | ooghoogte, zelfde licht als Jelle |
| `team-jelle` | Team | 4:5 | 1200 × 1500 | Portret Jelle | |

Richtlijnen: één kleurcorrectie (warme neutralen, verzadiging −10 à −15, zwarten licht opgetild), geen stock en geen AI-beelden. Zie Stap 02 §5.

**Beeld vervangen.** Vervang de plaatshouder door:

```html
<div class="media media--card">
  <picture>
    <source type="image/avif" srcset="assets/images/stock-600.avif 600w, assets/images/stock-1200.avif 1200w" sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 72vw">
    <img src="assets/images/stock-1200.jpg" srcset="assets/images/stock-600.jpg 600w, assets/images/stock-1200.jpg 1200w" sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 72vw" alt="[beschrijving]" width="1200" height="1600" loading="lazy" decoding="async">
  </picture>
</div>
```

Voor de hero geldt: geen `loading="lazy"`, maar `fetchpriority="high"`, en een `<source media="(max-width: 767px)">` met de 4:5-uitsnede.

## Fonts

Schibsted Grotesk (variabel), Newsreader (geïnstantieerd naar wght 400–500, optical size vast op 16; 38 kB in plaats van 132 kB; geen italic, want huisregel: geen cursieve tekst) en Necto Mono. Alle drie onder de SIL Open Font License (zie `assets/fonts/licenses/`). Ze zijn self-hosted, met de latin-subset en `font-display: swap`.
Fallback-fonts met aangepaste metrics (`size-adjust`, `ascent-override`) houden de tekst even groot terwijl de webfonts laden.
