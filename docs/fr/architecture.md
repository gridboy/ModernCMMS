# Architecture de ModernCMMS

```mermaid
flowchart LR
    W["Navigateur<br/>React et TypeScript"] -->|"API REST"| A["API<br/>Java et Spring Boot"]
    M["Téléphone<br/>React Native et Expo"] -->|"API REST après reconnexion"| A
    M --- L["Cache local, file d’attente<br/>et fichiers en attente"]
    A --> P["PostgreSQL<br/>Données métier et comptes"]
    A --> S["Stockage S3<br/>Photos et documents"]
```

| Composant | Responsabilité | Repère dans le dépôt |
| --- | --- | --- |
| Web | Parc, planification, stocks et administration | [frontend/](../../frontend/) |
| API | Authentification JWT, règles métier, permissions, persistance et interfaces REST | [api/](../../api/) |
| Mobile | Écrans technicien, stockage local, synchronisation au premier plan | [mobile/](../../mobile/) |
| PostgreSQL | Comptes, sociétés, équipements, interventions et métadonnées des fichiers. Les migrations sont gérées par Liquibase. | [Configuration Spring](../../api/src/main/resources/application.yml) |
| Stockage objet | Contenu des pièces jointes. Le service nommé `minio` dans Compose peut utiliser le stockage compatible S3 présenté dans le guide serveur. | [Docker Compose](../../docker-compose.yml) |

Le navigateur et le téléphone joignent l’API. Les liens de lecture des pièces jointes doivent également être joignables depuis ces clients. PostgreSQL reste sur le réseau interne. Les URL publiques de l’API, du web et du stockage sont configurées séparément.

## Parcours d’une intervention hors ligne

1. Le mobile charge le détail de l’intervention, les tâches et la fiche équipement si le rôle permet de la lire. L’application conserve ces informations via Redux Persist et AsyncStorage.
2. Une modification de tâche, une photo ou une demande de clôture est enregistrée dans la file locale. Les photos à transmettre sont copiées dans le répertoire de documents de l’application. La file est cloisonnée par URL de serveur, société et compte.
3. Lorsque l’application est au premier plan, la synchronisation est déclenchée notamment après un changement de connectivité et par une vérification périodique. Les modifications d’une intervention sont traitées dans l’ordre de saisie.
4. Avant l’écriture, le client vérifie l’état serveur. Si la donnée attendue est déjà présente, il retire l’opération de la file. Une photo est reconnue à son nom généré par le mobile. En cas de conflit ou de refus de l’API, les saisies restent sur l’appareil et la synchronisation de cette intervention est bloquée.
5. Le serveur applique ses règles habituelles et fournit l’état de référence aux utilisateurs connectés.

Le mécanisme actuel compare les données au niveau du client. Une modification concurrente entre la lecture et l’écriture reste possible. L’API actuelle ne fournit pas de clé d’idempotence pour cette file. Une demande encore en cours de traitement côté serveur au moment d’une nouvelle tentative reste donc un cas à valider avant généralisation.

La reconnexion hors ligne dépend d’une session connue de l’application et d’un jeton encore valide. Une nouvelle authentification ou un changement de société nécessite d’avoir accès à l’API. Ne réinstallez pas l’application tant que des saisies terrain restent sur l’appareil.

Le code de la file est dans [offlineWorkOrders.ts](../../mobile/utils/offlineWorkOrders.ts). Les scénarios automatisés sont dans [offlineWorkOrders.test.ts](../../mobile/utils/offlineWorkOrders.test.ts).

## Points de contrôle d’exploitation

- Sauvegarder la base et le stockage objet. Tester la restauration avec une version compatible de l’API.
- Surveiller la disponibilité de `/health-check`, la capacité des volumes et les erreurs d’accès aux pièces jointes.
- Gérer l’accès des techniciens via leurs rôles et vérifier leurs permissions de modification et d’ajout de fichiers en recette.
- En cas d’intégration QGIS, tester sur un serveur de recette avec les identifiants stables des équipements et des droits d’accès adaptés.
