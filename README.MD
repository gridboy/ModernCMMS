# ModernCMMS

ModernCMMS est une GMAO auto-hébergeable issue d’Atlas CMMS. Elle centralise les équipements, les interventions, le préventif, les pièces de rechange et l’historique de maintenance. Elle convient notamment aux équipes qui entretiennent des usines de traitement d’eau, des stations de pompage et des réservoirs.

L’interface web sert à gérer le parc et à planifier le travail. L’application Android et iOS permet aux techniciens de préparer une intervention avant leur départ, de saisir des relevés et des observations sur site, puis de transmettre les saisies quand l’API redevient joignable.

## Documentation en français

| Guide | Contenu |
| --- | --- |
| [Présentation du produit](docs/fr/produit.md) | Fonctionnalités, parcours métier et périmètre du pilote eau |
| [Architecture](docs/fr/architecture.md) | Composants, données, API et synchronisation hors ligne |
| [Installation et déploiement serveur](docs/fr/serveur.md) | Docker Compose, compilation depuis Git, réseau, stockage et sauvegardes |
| [Déploiement mobile Android et iOS](docs/fr/mobile.md) | Configuration, builds, signature, distribution et recette hors ligne |

Le code de cette version est distribué sous [AGPL-3.0](LICENSE). ModernCMMS est dérivé d’[Atlas CMMS](https://github.com/8deline/atlas-cmms). Pour les commandes et références historiques propres au projet amont, voir ci-dessous.

<details>
<summary>Documentation historique d’Atlas CMMS en anglais</summary>

**Example industries**

- Facilities Managers (buildings, property, real estate)
- Manufacturing/Production Teams (machinery and equipment)
- Healthcare Facilities (medical equipment maintenance)
- Hospitality Managers (hotels and resorts)
- Public Sector (infrastructure and public buildings)
- Educational Institutions (campus maintenance)
- Utility Companies (power, water, and energy systems)

**Demo website**

- https://atlas-cmms.com

**Screenshots**:
<div align="center">

![work_orders_screenshot.png](images/work_orders_screenshot.png)

![](https://i.ibb.co/7tGYCtv/Screenshot-502.png)

<img src="https://i.ibb.co/B39dVjC/Screenshot-20230320-110652.jpg" width="300"/>
</div>

## ⚡ **Features**

### Work Orders & Maintenance

- 📝 Create, assign, and track work orders.
- ⏱️ Log time, set priorities, and track history.
- 🤖 Automate work orders with triggers.
- 📊 Export reports and view analytics.

### Analytics & Reporting

- 💼 Work order compliance and cost analysis.
- 🛠️ Equipment downtime and reliability insights.
- 💵 Cost trends and labor tracking.

### Equipment & Inventory

- ⚙️ Track equipment, downtime, and maintenance costs.
- 📦 Manage inventory with stock alerts.
- 🛒 Automate purchase orders and approvals.

### User & Workflow Management

- 👥 Assign tasks to teams or service providers.
- 🧑‍💼 Customizable user roles and permissions.
- 🔄 Define workflows with automation logic.

### Locations & Requests

- 📍 Manage locations with Google Maps integration.
- 📑 Create and track service requests.

You can check out the [complete list of features](api/Current%20features.pdf).

We'd love to have **new contributors**, so feel free to join us!  
⭐ **Star this repo to support us!**

## Self-Host / Run locally
### ⚡ Quick Start (2 minutes)
1. Download:
  - [docker-compose.yml](./docker-compose.yml)
  - [.env.example](.env.example) → rename to `.env` 
2. Run:
   ```bash
   docker-compose up -d
   ```
Go to http://localhost:3000 to access Atlas CMMS. 

Need customization or production setup? Continue reading below ↓
### Set environment variables
| Name                        | Required | Description                                                                                                                                                                                                                                                                                                 | Default Value         |
|-----------------------------|----------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------|
| POSTGRES_USER               | Yes      | Postgres user                                                                                                                                                                                                                                                                                               | rootUser              |
| POSTGRES_PWD                | Yes      | Postgres password                                                                                                                                                                                                                                                                                           | mypassword            |
| MINIO_USER                  | Yes      | MiniO user                                                                                                                                                                                                                                                                                                  | minio                 |
| MINIO_PWD                   | Yes      | MiniO password                                                                                                                                                                                                                                                                                              | minio123              |
| JWT_SECRET_KEY              | Yes      | JWT secret key. Generate with `openssl rand -base64 32`                                                                                                                                                                                                                                                     | your_jwt_secret       |
| ENABLE_EMAIL_NOTIFICATIONS  | No       | Enables or disables email notifications (`true` or `false`). Requires SMTP if enabled.                                                                                                                                                                                                                      | false                 |
| INVITATION_VIA_EMAIL        | No       | Enables or disables user invitations via email (`true` or `false`). Requires SMTP and ENABLE_EMAIL_NOTIFICATIONS if enabled.                                                                                                                                                                                | false                 |
| MAIL_TYPE                   | No       | Mail type: `SMTP` or `SENDGRID`                                                                                                                                                                                                                                                                             | smtp                  |
| SMTP_HOST                   | No       | The SMTP host                                                                                                                                                                                                                                                                                               | smtp.gmail.com        |
| SMTP_PORT                   | No       | The SMTP port                                                                                                                                                                                                                                                                                               | 587                   |
| SMTP_USER                   | No       | The SMTP username. If using Gmail, [Learn how to create an app password](https://support.google.com/accounts/answer/185833?hl=en)                                                                                                                                                                           | (empty)               |
| SMTP_PWD                    | No       | The SMTP password. If using Gmail, [Learn how to create an app password](https://support.google.com/accounts/answer/185833?hl=en)                                                                                                                                                                           | (empty)               |
| SENDGRID_API_KEY            | No       | The Sendgrid API key                                                                                                                                                                                                                                                                                        | (empty)               |
| SENDGRID_FROM_EMAIL         | No       | The Sendgrid sender email                                                                                                                                                                                                                                                                                   | (empty)               |
| ENABLE_CORS                 | No       | Enables or disables CORS security feature. Recommended to enable it                                                                                                                                                                                                                                         | false                 |
| ALLOWED_ORGANIZATION_ADMINS | No       | Comma separated email addresses allowed to sign up without being invited, hence allowed to create organizations. Empty means everyone can create an organization                                                                                                                                            | (empty)               |
| GOOGLE_KEY                  | No       | Google Maps API key                                                                                                                                                                                                                                                                                         | (empty)               |
| GOOGLE_TRACKING_ID          | No       | Google Analytics tracking ID                                                                                                                                                                                                                                                                                | (empty)               |
| PUBLIC_FRONT_URL            | No       | Frontend URL in this format `http://your.public.ip:3000` . Multiple addresses may open the website but only this one will work with the backend because of CORS.                                                                                                                                            | http://localhost:3000 |
| PUBLIC_API_URL              | No       | Public API URL in this format `http://your.public.ip:8080`                                                                                                                                                                                                                                                  | http://localhost:8080 |
| STORAGE_TYPE                | No       | Type of storage either local MinIO or Google Cloud Storage `gcp` or `minio`                                                                                                                                                                                                                                 | minio                 |
| PUBLIC_MINIO_ENDPOINT       | No       | Public Mini endpoint in format `http://public.ip:9000`                                                                                                                                                                                                                                                      | http://localhost:9000 |
| GCP_JSON                    | No       | The Google Cloud JSON key after following [these instructions](./GCP-setup.md).                                                                                                                                                                                                                             | (empty)               |
| GCP_PROJECT_ID              | No       | The Google Cloud project ID, also found in the `GCP_JSON` file.                                                                                                                                                                                                                                             | (empty)               |
| GCP_BUCKET_NAME             | No       | GCP Bucket Name                                                                                                                                                                                                                                                                                             | (empty)               |
| MAIL_RECIPIENTS             | No       | Comma-separated email addresses of the super admins where to send information emails like new signups. You can provide your email address.                                                                                                                                                                  | (empty)               |
| LICENSE_KEY                 | No       | [Atlas CMMS license key](https://atlas-cmms.com/pricing?type=selfhosted) to get access to advanced features.                                                                                                                                                                                                | (empty)               |
| MUI_X_LICENSE               | No       | [Mui Pro](https://mui.com/store/items/mui-x-pro) license key. 1 dev and 1 year license is perpetual in production                                                                                                                                                                                           | (empty)               |
| ENABLE_SSO                  | No       | Enables or disables SSO. (`true` or `false` ) Requires `OAUTH2_PROVIDER`, `OAUTH2_CLIENT_ID` and `OAUTH2_CLIENT_SECRET`. Make sure to add `PUBLIC_FRONT_URL` as authorized origin and `${PUBLIC_API_URL}/oauth2/callback/${OAUTH2_PROVIDER}` as authorized redirection URI in your Oauth2 provider settings | false                 |
| OAUTH2_PROVIDER             | No       | Oauth2 provider `google` or `microsoft`                                                                                                                                                                                                                                                                     | (empty)               |
| OAUTH2_CLIENT_ID            | No       | Oauth2 Client ID                                                                                                                                                                                                                                                                                            | (empty)               |
| OAUTH2_CLIENT_SECRET        | No       | Oauth2 client secret                                                                                                                                                                                                                                                                                        | (empty)               |
| LOGO_PATHS                  | No       | Logo names in this format. `{"dark": "dark.png","white": "white.png", }`. Add 2 logos in a folder named `logo` in the same folder as the `docker-compose.yml`.  Needs a license.                                                                                                                            | (empty)               |
| CUSTOM_COLORS               | No       | Custom colors in JSON format. All colors should be in hexadecimal format. `{"emailColors":"#00A0E3","primary":"#EE4B2B","secondary":"#6E759F","success":"#57CA22","warning":"#FFA319","error":"#FF1943","info":"#33C2FF","black":"#223354","white":"#ffffff","primaryAlt":"#000C57"}`                       | (empty)               |
| BRAND_CONFIG                | No       | Brand config for white labeling. Requires license. In format `{ "name": "Quantum Labs", "shortName": "QL", "website": "https://example.io", mail: "contact@example.io" }`                                                                                                                                   | (empty)               |

For production deployments, it’s strongly recommended to use unique credentials and not rely on defaults.

#### For remote servers

- You need to update every env variable starting with `PUBLIC_`.

- Open ports if necessary: make sure to open `PUBLIC_API_URL`, `PUBLIC_FRONT_URL` ports numbers by default
  8080, and 3000. Same for `PUBLIC_MINIO_ENDPOINT` port 9000 if you use Minio.
- Make sure the backend and frontend use the same protocol: https or http
- Open your configured `PUBLIC_FRONT_URL` in the browser to access Atlas CMMS.

### Mobile app

You can use the [Android app](https://play.google.com/store/apps/details?id=com.atlas.cmms)
or [iOS App](https://apps.apple.com/fr/app/atlas-cmms/id6751547284) and configure it with
your custom backend server url

## Getting help

### Docs

[Usage guide](https://docs.atlas-cmms.com)

[Super admin docs](./dev-docs)

[Join our Discord server](https://discord.gg/cHqyVRYpkA)

If you still have questions after reading the docs, concerns, bug reports, etc, please file an issue in this
repository's Issue Tracker or send an
email at [contact@atlas-cmms.com](mailto:contact@atlas-cmms.com).

## Supported languages

- English
- Spanish
- French
- German
- Turkish
- Polish
- Portuguese (Brazil)
- Arabic
- Swedish
- Italian
- Russian
- Dutch
- Chinese
- Hungarian

## 🏗️ **Tech Stack**

- [Api](api) with java Spring Boot
- [Website](frontend) with React/Typescript
- [Mobile](mobile) with React Native.

## Need Professional Help?

Don't want to handle the maintenance and management yourself? We offer a complete done-for-you
service. [Please reach out to us](mailto:contact@atlas-cmms.com)

## 🤝 Looking to contribute?

We welcome contributions! You can help by:

- ✅ Reporting bugs
- ✅ Suggesting new features
- ✅ Improving documentation
- ✅ Submitting pull requests

Check CONTRIBUTING.md inside each subproject for details.

You can also join our [Discord server](https://discord.gg/cHqyVRYpkA)

## Open source licensing info

Atlas CMMS is dual-licensed:

- [AGPLv3 License](./LICENSE) — Free and open source.
- [Commercial License](./COMMERCIAL_LICENSE.MD) — Required for white labeling, custom branding, and advanced features.

To enable commercial features, you must set a valid `LICENSE_KEY`.  
For commercial licenses, visit [atlas-cmms.com/pricing?type=selfhosted](https://atlas-cmms.com/pricing?type=selfhosted)
or email us at [contact@atlas-cmms.com](mailto:contact@atlas-cmms.com).

<img src="https://api.star-history.com/svg?repos=grashjs/cmms&type=Date"/>

</details>
