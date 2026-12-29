# 418_i_m_a_teapot_TdA
<h2>Decision log Phase 1:</h2>

V první fázi jsme se zaměřili na vytvoření spolehlivého a rozšiřitelného základu, kterému rozumíme a orientujeme se v něm.

Tech stack: Rozhodli jsme se použít Tour de App template s pure JavaScriptem, python Flaskem a MySQL. Vybrali jsme tak na základě minulých zkušeností, jednoduchosti a bohaté dokumentace.

CI/CD: Nevyhovovalo nám automatické spouštění GitHub Actions Workflow při každém commitu na main branch, tak jsme uvažovali o vytvoření sekundární dev branch, na které bychom pracovali dokud bychom neměli výsledek, který jsme připraveni deploynout, ale nakonec jsme nechali pouze původní main branch, a místo on push triggeru jsme použili workflow_dispatch, takže když jsme připraveni deploynout další verzi, spustíme workflow manuálně. Pro naše použití zatím ideální.

Databáze: Dle zadání jsme vytvořili tabulku skrz Flask, uživatele, atd. Oveřili jsme funkce a zabezpečení.

API: Vytvořili jsme dva API endpointy, team a health. API endpointy jsme otestovali, ověřili správné chování a vracení správných informací.

Ostatní: Zaměřili jsme se i na detaily jako např. přidání MIT licence nebo zápis hesel a citlivých údajů v repozitáři přes Github secrets/proměnné místo hardcoded stringů.

<h2>Decision log Phase 2:</h2>

Úvodní stránka slouží k rychlému představení firmy hned při prvním kontaktu s návštěvníkem a upoutání pozornosti pomocí maskota propojeného s úvodní animací. Vizuální styl vychází z brand manuálu a využívá výrazný kontrast, kdy hlavní plocha staví hlavně na odstínech modré barvy. Stánka /stops/ potom přehledně zobrazuje veškeré zastávky uložené v databázi ve formě dlaždic, jednotlivé položky u zastávek jsou barevně rozlišeny, zelené jsou aktivní/platné a šedé jsou neaktivní/neplatné. Detail /stops/:id načítá data z REST API a zobrazuje informace o zastávce. Při chybě API nebo neexistující zastávce stránka vrátí srozumitelnou chybovou hlášku. Ve footeru jsou pak přehledně uvedeni autoři projektu spolu s aktuálním stavem webu.

Po vytvoření přehledného UI jsme rozšířili Flask API o vyhledávání, filtrování a ošetření API requestů. Při vytváření zastávek a úpravě zastávek API kontroluje povinná pole, jejich typy a limity, platnost URL a nepovinná pole. Neplatné požadavky a ID vracejí 400 a platné ID bez odpovídající zastávky vrací 404. Chyby jsou ve sjednoceném JSON formátu. Čtení zůstává veřejné, ale vytváření, úprava a mazání vyžadují administrátorský bearer API  klíč, který není v repozitáži uložen v otevřené podobě.

<img width="474" height="316" alt="image" src="https://github.com/user-attachments/assets/34b1deae-31f2-4e05-b0fa-3e1e0746c2e8" />
