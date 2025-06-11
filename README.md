# Wymagania projektowe

## Opracowanie modelu pojęciowego (E-R)
![Model pojęciowy](docs/Diagram_logiczny_projekt.png)
## Opracowanie relacyjnego modelu logicznego na podstawie modelu pojęciowego
![Model relacyjny](docs/E-R_diagram.png)
## Zaprojektowanie funkcjonalności aplikacji:  
### Сzęści operacyjnej (transakcyjnej):  
- Pobieranie listy aktywnych czujników i ich lokalizacji.  
- Wstawianie nowych typów zanieczyszczenia powietrza.  
- Obsługa alertów w razie przekroczenia progów.  
- Możliwość aktywacji/dezaktywacji czujników.  
### Сzęści analityczno-raportowej: 
- Generowanie dziennych agregatów pomiarów (średnie, maksymalne, minimalne wartości).
- Raportowanie przekroczeń progów zanieczyszczeń.
- Wizualizacja danych w postaci wykresów.

## Optymalizacja modelu logicznego (denormalizacja dla wydajności)
### Optymalizacja modelu logicznego

- **Stworzenie indeksów:**
  - `idx_measurements_timestamp` — przyspiesza wyszukiwanie danych pomiarowych w funkcji czasu.
  - `idx_measurements_sensor_id` — pozwala na szybkie filtrowanie wyników według czujnika.
  - `idx_measurements_pollutant_id` — ułatwia filtrowanie i agregowanie wyników wg rodzaju zanieczyszczenia.
  - Indeks złożony `(sensor_id, pollutant_id, timestamp)` — pozwala na efektywne wykonywanie zapytań dotyczących konkretnych pomiarów.

- **Dodanie rozszerzenia PostGIS:**  
  - Pole `geom` w tabeli `locations` ma typ `GEOGRAPHY(POINT, 4326)`, co umożliwia przechowywanie współrzędnych geograficznych.  
  Dzięki temu możliwe jest wykonywanie zapytań przestrzennych, takich jak wyszukiwanie punktów w promieniu określonego obszaru.

- **Trigger check_pollutant_threshold** — sprawdza przekroczenia progów i automatycznie tworzy alerty.
- **Trigger prevent_duplicate_measurement** — zapobiega wstawianiu zduplikowanych pomiarów.
- **Trigger prevent_low_alerts** — blokuje alerty o niskich wartościach.

- **Ograniczenie powielania danych:**  
  Klucze obce zapewniają spójność i eliminują redundancję (np. `pollutant_id` w `measurements`).  
  Ograniczenie `UNIQUE (sensor_id, pollutant_id, date)` w `daily_aggregates` — zapobiega duplikatom agregatów dziennych.

- **Optymalizacja typów danych:**  
  - `REAL` — dla wartości liczbowych pomiarów i progów.  
  - `TIMESTAMPTZ` — obsługuje strefy czasowe i precyzyjne oznaczenia czasowe.

---

### Denormalizacja dla wydajności

- **Trigger `fill_measurement_denorm`**  
  Automatycznie uzupełnia dane z innych tabel (np. kod zanieczyszczenia, dane czujnika) w tabeli `measurements`.  
  Dzięki temu zapytania SELECT nie wymagają kosztownych `JOIN`.

- **Tabela `daily_aggregates`**  
  Zawiera wcześniej obliczone dane statystyczne (min, max, avg) dla każdego dnia.  
  Pozwala to uniknąć ich dynamicznego przeliczania przy każdym zapytaniu.

- **Kopiowanie nazw miast i ulic w danych pomiarowych**  
  W ramach triggera `fill_measurement_denorm` dane lokalizacyjne (`city`, `street`) są kopiowane do tabeli `measurements` na podstawie powiązanej lokalizacji czujnika.  
  Choć dane te znajdują się już w tabeli `locations`, ich zdenormalizowanie upraszcza generowanie statystyk, rankingów oraz eksport danych bez konieczności stosowania `JOIN`.

- **Powielanie jednostek (`unit`) w tabeli `measurements`**  
  Jednostki pomiarowe (np. µg/m³) teoretycznie mogą być przechowywane w tabeli `pollutant_types`, ale zapisanie ich bezpośrednio przy każdym pomiarze pozwala na większą niezależność danych historycznych — nawet jeśli definicja jednostki w typie zanieczyszczenia ulegnie zmianie.

## Opracowanie funkcjonalności na poziomie bazy danych (triggery, procedury składowane)
  [Funkcjonalność bazy danych](data_base/triggers_functions.sql)  
  Skrypt zawiera triggery i funkcje SQL odpowiadające za automatyzację logiki biznesowej w bazie danych — m.in. tworzenie alertów, agregację danych oraz zapobieganie duplikatom pomiarów.
## Dobór technologii bazodanowej, instalacja i konfiguracja środowiska
    Bazy danych: PostGIS  
    Back-end (serwer): Node.js + PostgreSQL  
Ze względu na konieczność przetwarzania danych przestrzennych wybrano rozszerzenie PostGIS dla PostgreSQL. Środowisko uruchomiono lokalnie z użyciem Node.js i skonfigurowano połączenie aplikacji z bazą danych.  
PostgreSQL i rozszerzenie PostGIS zainstalowano lokalnie za pomocą instalatora systemowego. Użytkownik „admin” został utworzony z pełnymi uprawnieniami. Połączenie do bazy skonfigurowano w pliku `.env` aplikacji. Port 5432 otwarty dla komunikacji z backendem.

## Dobór technologii aplikacji, instalacja i konfiguracja środowiska rozwojowego
    Język: TypeScript
    Framework: React
    Back-end (serwer): Express.js 
    Kompilacja front-endu: Vite
    Wizualizacja danych: Recharts
    Integracje: Google Maps API
Zastosowane technologie zapewniają wysoką wydajność, modularność i łatwość integracji. React i Vite umożliwiają szybki rozwój interfejsu, Express.js odpowiada za komunikację z bazą, a Recharts i Google Maps API służą do wizualizacji danych środowiskowych.
Środowisko uruchomiono lokalnie. Użyto Node.js oraz menedżera pakietów `npm`. Wszystkie zależności zainstalowano komendą `npm install`. Frontend kompilowany za pomocą Vite (`npm run dev`). Backend uruchamiany komendą `ts-node index.ts`.

## Opracowanie, wdrożenie i optymalizacja modelu fizycznego
  [Opracowanie i optymalizacja modelu fizycznego](data_base/create_tables.sql)  
  [Wdrożenie](data_base/insertions.py)  
  Model fizyczny został opracowany w języku SQL i zawiera definicje tabel, kluczy głównych oraz obcych, a także indeksów dla optymalizacji zapytań. Wdrożenie bazy realizowane jest za pomocą skryptu w Pythonie, który automatycznie wypełnia ją przykładowymi danymi.
## Opracowanie scenariuszy i danych testowych
- [Testy dla bazy danych](data_base/__tests__)  
Celem testów jest weryfikacja poprawności działania funkcji SQL, wyzwalaczy oraz zachowania spójności danych w bazie. 
- [Testy dla komponentów frontendu](air-quality-monitor/coverage)  
Obejmują one wizualizację pokrycia testami komponentów interfejsu użytkownika (takich jak mapa cieplna przekroczeń).
- [Testy dla backendu](air-quality-monitor/server/coverage)  
Służą do analizy pokrycia testami backendu (Express.js) — pokazują, które ścieżki kodu (np. middleware, walidacje) zostały przetestowane, a które nie.
- [Testy jednostkowe tras API](air-quality-monitor/server/routes/__tests__)  
Testy jednostkowe tras REST API, zapewniające poprawną odpowiedź serwera na zapytania klientów. Obejmują obsługę sensorów, lokalizacji, progów, statystyk, alertów i innych danych środowiskowych.
## Opracowanie dokumentacji analityczno-projektowej (w tym diagramy i opisy modeli danych)
[Dokumentacja analityczno-projektowa](docs/Dokumentacja_analityczno_projektowa_zespól20.pdf)  
Zawiera modele danych, diagramy, opisy funkcjonalności oraz strukturę systemu.
## Opracowanie dokumentacji użytkowej aplikacji
[Dokumentacja użytkowej aplikacji](docs/Dokumentacja_użytkowej_aplikacji_zespół2data_base)  
Podręcznik użytkownika prezentujący sposób korzystania z aplikacji — interfejs, funkcje i instrukcje.