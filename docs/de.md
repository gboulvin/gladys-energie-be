# Energie.be

Dynamische Stundenpreise für Strom in Belgien, in Gladys.

Die Integration liest die belgischen Day-Ahead-Spotpreise (kostenlose öffentliche Energy-Charts-API, ohne Konto) und berechnet daraus **Ihren** Preis pro kWh mit der Formel Ihres dynamischen Vertrags. Es ist kein offizieller Energie.be-Dienst: Prüfen Sie die Formel anhand Ihres Vertrags.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen.
2. Suchen Sie **Energie.be** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist, und öffnen Sie dann den Tab **Konfiguration**.

## Konfiguration

- **Spot-Faktor**, **Fester Aufschlag (c€/kWh)** und **MwSt. (%)**: Preis = (Spot × Faktor + Aufschlag) × (1 + MwSt.).
- **Günstig-Schwelle (€/kWh)**: Eine Stunde bis zu diesem Preis gilt als „günstig“.
- **Aktualisierungsintervall**: mindestens eine Minute. Die Schaltfläche **Preisdienst testen** prüft die Verbindung.

Öffnen Sie danach den Tab **Erkennung** und fügen Sie das Gerät **Energie.be dynamic price** hinzu.

## Nutzung

Das Gerät liefert den aktuellen Preis pro kWh, eine Anzeige „günstige Stunde“ sowie den niedrigsten, höchsten und durchschnittlichen Preis des Tages. Die Preise des nächsten Tages erscheinen nach ihrer Veröffentlichung (meist am frühen Nachmittag).

## Szenen und Dashboards

- Auslöser: **Preis wird günstig** (einmal, wenn die Stunde günstig wird) und **Neue Preise veröffentlicht**.
- Aktionen: **Preise aktualisieren** und **Günstigste Stunden finden** (günstigste Folge von N Stunden, mit Startstunde, Wartezeit und Durchschnittspreis als Ausgabe).
- Widget **Strompreis**: aktueller Preis, günstige oder normale Stunde, Tagesspanne, nächste günstigste Stunde und Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-energie-be/issues).
