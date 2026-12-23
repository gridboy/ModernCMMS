# Installation et déploiement serveur

Ce guide démarre le web et l’API **à partir du code du dépôt ModernCMMS**. L’application mobile se compile séparément, selon le [guide Android et iOS](mobile.md).

## Prérequis

- Git et un accès au dépôt GitHub. Avec GitHub CLI, utilisez `gh repo clone gridboy/ModernCMMS`.
- Docker Engine ou Docker Desktop et Docker Compose **2.24.4 ou plus récent** pour les balises `!override` et `!reset`.
- De l’espace pour les images de compilation et les données, et un accès réseau aux registres Docker, Maven et npm lors du premier build. La compilation du web peut demander plusieurs gigaoctets de mémoire.

## 1. Configurer l’instance

Depuis la racine du dépôt, initialisez le fichier local s’il n’existe pas.

```bash
test -f .env || (umask 077 && cp .env.example .env)
```

Éditez `.env` et remplacez les valeurs de démonstration. Générez une valeur différente pour chaque mot de passe, par exemple avec `openssl rand -hex 24`. Pour le secret JWT, utilisez `openssl rand -base64 48`. Gardez ce fichier hors de Git.

| Variable | Exemple local ou rôle |
| --- | --- |
| `POSTGRES_USER` et `POSTGRES_PWD` | Identifiants PostgreSQL. Pour un volume déjà initialisé, garder les identifiants en vigueur ou les migrer. |
| `MINIO_USER` et `MINIO_PASSWORD` | Identifiants S3 internes. Le nom des variables reste identique avec RustFS. |
| `JWT_SECRET_KEY` | Secret JWT encodé en Base64 standard. |
| `PUBLIC_FRONT_URL` | `http://localhost:3000` |
| `PUBLIC_API_URL` | `http://localhost:8080` |
| `PUBLIC_MINIO_ENDPOINT` | `http://localhost:9000`. URL utilisée pour les liens de fichiers. |
| `STORAGE_TYPE` | `MINIO` pour le pilote S3 utilisé ici, y compris si le service est RustFS. |
| `ENABLE_CORS` | `true` pour autoriser l’origine web déclarée à contacter l’API sur un port ou domaine différent. Utilisez l’URL exacte du web, sans barre finale. |
| `FASTSPRING_USER`, `FASTSPRING_PWD`, `SPRING_PROFILES_ACTIVE` | Laissez ces variables vides pour le montage de test si elles ne sont pas utilisées. |

Pour un pilote sans serveur de messagerie, gardez `ENABLE_EMAIL_NOTIFICATIONS=false` et `INVITATION_VIA_EMAIL=false`. Pour un déploiement réservé à des utilisateurs connus, définissez la liste `ALLOWED_ORGANIZATION_ADMINS` conformément au modèle de création des organisations de l’instance.

## 2. Définir la surcharge Docker Compose

Créez à la racine un fichier local `docker-compose-dev.yml`, ignoré par Git, avec le contenu suivant. Cette surcharge compile l’API et le web depuis la copie du dépôt. Elle utilise RustFS pour le stockage S3, car l’image MinIO du fichier amont n’était pas récupérable lors du montage local.

```yaml
services:
  postgres:
    ports: !reset []
  api:
    image: moderncmms-api:local
    build: ./api
    ports: !override
      - "${MODERNCMMS_BIND_IP:-127.0.0.1}:8080:8080"
  frontend:
    image: moderncmms-web:local
    build: ./frontend
    environment:
      HOME_URL: "${PUBLIC_FRONT_URL}"
      RECAPTCHA_SITE_KEY: " "
      LDAP_ENABLED: "false"
      CLARITY_ID: " "
      SENTRY_DSN: " "
      SENTRY_ENVIRONMENT: local
      SENTRY_RELEASE: " "
    ports: !override
      - "${MODERNCMMS_BIND_IP:-127.0.0.1}:3000:3000"
  minio:
    image: rustfs/rustfs@sha256:69bd3c4d8d79b74723bfd68c9fbd9085155d4d4b44a5a136d87502f3075cc68c
    command: !reset null
    environment:
      RUSTFS_ACCESS_KEY: "${MINIO_USER}"
      RUSTFS_SECRET_KEY: "${MINIO_PASSWORD}"
      RUSTFS_CONSOLE_ENABLE: "false"
    ports: !override
      - "${MODERNCMMS_BIND_IP:-127.0.0.1}:9000:9000"
```

Le nom de projet Compose `moderncmms` crée ses propres volumes. Les noms de conteneurs du fichier de base sont fixes. Arrêtez une ancienne instance qui les utilise avant le démarrage.

## 3. Construire, démarrer et vérifier

```bash
docker compose -p moderncmms -f docker-compose.yml -f docker-compose-dev.yml config --quiet
docker compose -p moderncmms -f docker-compose.yml -f docker-compose-dev.yml up -d --build
docker compose -p moderncmms -f docker-compose.yml -f docker-compose-dev.yml ps
curl -fsS http://localhost:8080/health-check
```

Au premier démarrage, attendez que l’API termine les migrations PostgreSQL. Si le test échoue, consultez les journaux avec `docker compose -p moderncmms -f docker-compose.yml -f docker-compose-dev.yml logs --tail=100 api frontend minio`. Ouvrez ensuite [l’inscription locale](http://localhost:3000/account/register), créez l’organisation de test et vérifiez la création d’un équipement et d’une intervention. Testez aussi le dépôt et la relecture d’une photo avec un compte habilité.

Pour arrêter l’instance, remplacez `up -d --build` par `down`. Les données restent dans les volumes. Réservez `down -v` à la réinitialisation volontaire d’un environnement jetable.

## Déploiement sur un réseau de test ou en production

**Téléphone sur le Wi-Fi de test.** Définissez `MODERNCMMS_BIND_IP` avec l’adresse LAN du serveur et remplacez les trois URL publiques par les URL correspondantes. Par exemple, avec une machine d’adresse `192.168.1.20`, utilisez `http://192.168.1.20:3000`, `http://192.168.1.20:8080` et `http://192.168.1.20:9000`. Recréez les services avec Compose et vérifiez l’API depuis le téléphone. `localhost` sur le téléphone désigne le téléphone. Pour un test iOS, privilégiez une URL HTTPS valide afin de respecter App Transport Security.

**Serveur de production.** Gardez les ports internes sur l’interface de boucle locale si le reverse proxy tourne sur le même hôte. Configurez par exemple trois noms DNS HTTPS pour le web, l’API et les fichiers, puis alignez les trois variables publiques. Pour l’API, transmettez les mises à niveau WebSocket pour `/ws`. Pour les fichiers, évitez de réécrire les chemins ou les paramètres des URL signées et autorisez la taille d’envoi nécessaire aux photos. Gardez PostgreSQL et la console du stockage privés.

**Données et mises à jour.** Sauvegardez la base PostgreSQL, le stockage objet et la configuration séparément. Testez une restauration sur une instance isolée. Validez les migrations et le parcours mobile en recette avant de reconstruire les images depuis un commit identifié. Les volumes de l’ancienne installation Atlas sont séparés. Pour reprendre des données existantes, utilisez une sauvegarde et une procédure de restauration vérifiée.

Références complémentaires. [Syntaxe Compose pour les surcharges](https://docs.docker.com/reference/compose-file/merge/) · [Guide amont sur les sauvegardes](../../dev-docs/Backup.md).
