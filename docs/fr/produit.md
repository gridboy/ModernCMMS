# Présentation de ModernCMMS

ModernCMMS aide les équipes de maintenance à retrouver la fiche d’un équipement, planifier une intervention et conserver la trace des opérations réalisées. Le responsable maintenance utilise l’interface web. Le technicien utilise le web ou l’application mobile selon son activité.

| Besoin | Fonctionnalités |
| --- | --- |
| Organiser le parc | Sites, emplacements, fiches équipements, documents et historique des interventions |
| Planifier les travaux | Demandes, ordres de travail, affectation, statuts et maintenance préventive |
| Exécuter une intervention | Liste de tâches, notes, relevés, photos selon les droits et clôture |
| Suivre les pièces | Catalogue, stocks et pièces associées aux interventions |
| Travailler avec un réseau intermittent | Préparation par intervention, stockage local des saisies et synchronisation quand l’API répond |

## Exemple chez un exploitant d’eau potable

1. Créer une station de pompage et ses équipements dans le parc. Identifier chaque pompe, moteur ou armoire avec une référence stable.
2. Planifier le contrôle de la pompe et l’affecter à un technicien. Prévoir une checklist avec le relevé des heures de marche et les points d’inspection.
3. Depuis le mobile, ouvrir l’ordre de travail et sélectionner **Préparer pour le hors-ligne**. Le technicien saisit ensuite les résultats sur site, ajoute une photo si les droits le permettent et demande la clôture.
4. Après le retour du réseau, vérifier la synchronisation dans l’application mobile et retrouver l’intervention clôturée dans l’interface web. En cas de conflit, la saisie locale est conservée pour vérification.

## Périmètre du pilote

La préparation hors ligne s’effectue intervention par intervention. Elle nécessite une première connexion, une session encore valide et un téléchargement réussi. La synchronisation fonctionne quand l’application est au premier plan. Le [guide mobile](mobile.md) décrit le test à effectuer sur appareil réel.

Le raccordement à QGIS reste à réaliser. Pour un premier échange, un identifiant partagé peut permettre d’ouvrir une fiche ou une intervention depuis un objet cartographique. Si le besoin inclut une synchronisation, vérifier les données disponibles dans l’API, les droits et le sens des mises à jour avant de développer le connecteur.

Voir aussi [l’architecture](architecture.md) et [l’installation serveur](serveur.md).
