# Program Hacker Campu

Next.js appka pro účastníka campu: **kam dneska půjdu a co mi utíká vedle.**
Design, typografii i logo bere z [hackercamp.cz](https://www.hackercamp.cz/) (PT Mono, ostré rohy,
bílé karty s gradientním akcentem).

## Uživatelská stránka

- **Seznam** (výchozí) – po časech začátku, s anotacemi; **Timeline** – stage jako sloupce, čas svisle
- **Právě teď / Následuje** a červená linka „teď" v timeline; aktivní den se předvybere
- **★ Můj program** – naklikaný výběr pohromadě a odkaz k poslání ostatním
- **Stránka každé položky** (`/program/<id>`) – celá anotace, *ve stejnou dobu jinde*,
  *další od stejného člověka*, *zbytek dne na té stagi*, vlákno na Slacku
- Hledání bez ohledu na diakritiku a filtr stage; **všechno je v URL**, takže se dá poslat na Slack
- Odkazy na hackercamp.cz, FAQ, registraci a Slack workspace v patičce

Program se nikam nenahrává – čte se přímo z odkazu na soubor (viz níže). `/admin` ukazuje
aktivní zdroj a umí vynutit načtení hned.

## Přístupnost (slabý zrak)

- Ovládání v hlavičce: **velikost textu A / A+ / A++** (100/125/150 %) a **vysoký kontrast**;
  volba se pamatuje a platí i mezi taby. Rozměry jsou v `rem`, takže se zvětší celý layout včetně timeline.
- Barvy stage: brandový odstín jen na plochy a linky, pro text ztmavená varianta —
  všechny texty ≥ 6:1 na bílé (WCAG AA i pro malé písmo)
- Stage a stav „právě teď" jsou vždy i **slovem**, ne jen barvou
- Výrazný focus pro klávesnici, skip link, landmarky, `aria-pressed` / `aria-current`,
  ohlašování počtu výsledků, respekt k `prefers-reduced-motion` a `prefers-contrast`
- Kliknutelné plochy min. 3 rem (≈48 px), zoom prsty na mobilu není zablokovaný

## Mobil

Seznam jako výchozí pohled, dny vodorovně rolovatelné, filtry stage schované pod tlačítko,
hledání na celou šířku, žádné vodorovné posouvání stránky (timeline si roluje sama a říká to).

## Zdroj dat

Program se čte **za běhu** ze zdrojového XLSX – nic se negeneruje do buildu.

| Priorita | Zdroj | Nastavení |
| --- | --- | --- |
| 1 | Soubor na disku (lokální vývoj) | `PROGRAM_XLSX_PATH` |
| 2 | Odkaz na soubor – v produkci jediný zdroj | `PROGRAM_XLSX_URL` |

U Google Drivu stačí vložit odkaz ze „Sdílet" (soubor musí mít obecný přístup
**Kdokoli s odkazem**) – direct-download URL si appka dopočítá sama. Stažený soubor
se drží v cache `PROGRAM_CACHE_TTL` sekund (default 300); nová verze programu = přepsat
soubor na Drivu, tlačítko na `/admin` načte zdroj hned.

```bash
cp .env.example .env.local   # a doplň cestu k XLSX
npm run dev
```

`/admin` ukáže aktivní zdroj, počet položek a umí nahrát nový XLSX drag & dropem.
Nahrávaný soubor se **nejdřív naparsuje a až pak uloží**, takže rozbitý sešit program nepřepíše.
Výsledek se drží v paměti a znovu se načte, když se změní mtime/velikost zdroje.

> `/admin` není nijak chráněný — lokálně to stačí, na veřejné URL před něj dej basic auth nebo token.

### API

- `GET /api/program` – celý program jako JSON (mobil, panel v areálu…)

## Očekávaný formát XLSX

List `Více infa o přednáškách a works`, hlavička v prvním řádku:

```
Den | Čas | Stage | Téma | ID | slack link na info | Jméno hackera | Příjmení | slack handle | Název + Anotace
```

- řádky bez času nebo s neznámým dnem se ignorují (např. oddělovače `ČTVRTEK`)
- `Čas` snese varianty jako `10:15 - 12:00`, `18:40- 19:30`, `22:00 - 2:00` (přes midnight)
- názvy stagí se normalizují (`Login`, `Login / les`, `Login / jídelna` → `Login / areál`)
- `ID` slouží jako trvalá URL položky (`/program/main-pubquiz`) — když se ve zdroji změní,
  změní se i odkaz, takže ideálně neměnit
- neznámá stage se zobrazí jako vlastní sloupec v šedé

Mapování stagí a barvy: `src/lib/program.ts`. Parser: `src/lib/parseProgram.ts`.

## Datum campu

Zdrojový XLSX obsahuje jen názvy dnů, ne data. Čtvrtek campu se nastavuje přes
`NEXT_PUBLIC_CAMP_START=2026-08-27` (dle webu je camp 27.–30. srpna 2026) – ovlivňuje štítky
u dnů a detekci „právě teď".
