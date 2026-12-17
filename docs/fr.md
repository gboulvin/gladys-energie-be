# Energie.be

Prix horaires de l'électricité dynamique en Belgique, dans Gladys.

L'intégration lit les prix spot belges du lendemain (API publique gratuite Energy-Charts, sans compte) et les transforme en **votre** prix au kWh avec la formule de votre contrat dynamique. Ce n'est pas un service officiel d'Energie.be : vérifiez la formule avec votre contrat.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique d'intégrations externes.
2. Cherchez **Energie.be** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur, puis ouvrez l'onglet **Configuration**.

## Configuration

- **Coefficient du prix spot**, **Supplément fixe (c€/kWh)** et **TVA (%)** : prix = (spot × coefficient + supplément) × (1 + TVA).
- **Seuil bon marché (€/kWh)** : une heure à ce prix ou moins est « bon marché ».
- **Intervalle de rafraîchissement** : une minute minimum. Le bouton **Tester le service de prix** vérifie la connexion.

Ouvrez ensuite l'onglet **Découverte** et ajoutez l'appareil **Energie.be dynamic price**.

## Utilisation

L'appareil expose le prix actuel au kWh, un indicateur « heure bon marché » et les prix min, max et moyen du jour. Les prix du lendemain apparaissent dès leur publication (en général en début d'après-midi).

## Scènes et tableaux de bord

- Déclencheurs : **Le prix devient bon marché** (une fois, quand l'heure devient bon marché) et **Nouveaux prix publiés**.
- Actions : **Actualiser les prix** et **Trouver les heures les moins chères** (la série de N heures consécutives la moins chère, avec heure de début, délai et prix moyen en sortie).
- Widget **Prix de l'électricité** : prix actuel, heure bon marché ou normale, min/max du jour, prochaine heure la moins chère et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-energie-be/issues).
