# Installer et distribuer ModernCMMS sur Android et iOS

Le client mobile se trouve dans `mobile/`. Le dépôt utilise React Native 0.79 et Expo SDK 53. Le projet natif Android cible l’API 35 et la configuration iOS fixe une version minimale à iOS 15.1. Pour publier sur les boutiques, vérifiez les exigences en vigueur avant la livraison. Une mise à niveau du SDK ou des paramètres de compilation peut être nécessaire. [Compatibilité Expo](https://docs.expo.dev/versions/latest/) · [Distribution sur les boutiques](https://docs.expo.dev/deploy/submit-to-app-stores/).

## 1. Préparer l’API et le projet mobile

1. Déployez le [serveur](serveur.md) avec une URL d’API accessible depuis les appareils. Vérifiez `/health-check` depuis le navigateur du téléphone et créez un compte de recette. Utilisez HTTPS pour une diffusion en dehors du réseau local de développement.
2. Depuis le dépôt, exécutez `cd mobile && npm ci`. Le bundle Android a été exporté avec Node.js 22 sur le poste de développement.
3. Définissez `API_URL` dans `mobile/.env` pour le développement local. Cette URL est intégrée à la configuration de l’application. Pour un build EAS, configurez la même variable dans l’environnement EAS associé au profil utilisé.
4. Si nécessaire, utilisez **Serveur personnalisé** sur l’écran de connexion pour sélectionner l’URL de votre API sur l’appareil.

```dotenv
API_URL=https://api.gmao.example.com
```

### Personnaliser une distribution ModernCMMS

Le nom visible est ModernCMMS. Le dépôt contient encore les identifiants d’application et le projet Expo hérités d’Atlas. Avant de produire un build destiné à d’autres utilisateurs, configurez :

- **Android** — Choisissez un `applicationId` que vous contrôlez. Alignez `mobile/app.config.ts` (`android.package`) et `mobile/android/app/build.gradle` (`applicationId`). Vérifiez également les schémas de liens dans le manifeste. Le `namespace` Kotlin peut rester distinct tant que les classes natives restent cohérentes.
- **iOS** — Choisissez un Bundle ID que vous contrôlez. Alignez `ios.bundleIdentifier` dans Expo et `PRODUCT_BUNDLE_IDENTIFIER` dans la cible Xcode. Enregistrez l’identifiant auprès d’Apple et configurez l’équipe de signature.
- **Firebase** — Créez vos applications dans votre propre projet Firebase. Sur Android, placez le `google-services.json` correspondant à l’`applicationId` dans `mobile/android/app/` pour compiler le projet Gradle local. Pour une compilation EAS, fournissez ce fichier dans l’environnement de build. La variable Expo `GOOGLE_SERVICES_JSON` renseigne la configuration Expo. Si EAS compile le répertoire natif déjà versionné, assurez-vous que le fichier est aussi disponible au chemin attendu par Gradle. Sur iOS, ajoutez le `GoogleService-Info.plist` correspondant au Bundle ID à la cible Xcode si les modules Firebase sont conservés.
- **Expo/EAS** — Reliez l’application à un projet Expo qui vous appartient. Choisissez vos canaux de build dans `eas.json`. La configuration Expo et le manifeste Android contiennent encore l’URL de mise à jour amont. Remplacez-la par celle de votre projet ou désactivez les mises à jour à distance pour le pilote. Sur iOS, les mises à jour sont désactivées dans [Expo.plist](../../mobile/ios/AtlasCMMS/Supporting/Expo.plist). Conservez cette configuration si vous ne distribuez pas de mises à jour à distance. Les répertoires natifs sont versionnés, donc modifier uniquement le fichier Expo peut laisser des valeurs héritées dans les builds.
- **Signature** — Utilisez vos propres identifiants et clés de distribution. La clé de débogage du dépôt sert aux compilations de développement. Gardez les clés de signature et les configurations locales hors de Git.

Pour EAS, connectez-vous et reliez le projet depuis `mobile/`, après avoir remplacé l’identifiant Expo hérité.

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx expo config --type public
```

[Configurer EAS Build](https://docs.expo.dev/build/setup/) · [Configurer les environnements EAS](https://docs.expo.dev/eas/environment-variables/) · [Configuration Firebase Android et iOS](https://firebase.google.com/docs/android/setup).

## 2. Android

### Développement sur émulateur ou téléphone USB

Installez Android Studio, un JDK 17 et les composants Android SDK API 35. Utilisez la version NDK indiquée dans [android/build.gradle](../../mobile/android/build.gradle). Configurez `ANDROID_HOME` et vérifiez que `adb devices` voit l’émulateur ou le téléphone.

```bash
# Depuis mobile/
npm run android
```

Un émulateur Android Studio peut joindre l’API du poste avec `http://10.0.2.2:8080`. Un téléphone réel utilise l’adresse LAN ou HTTPS du serveur. L’application utilise des modules natifs et nécessite un build de développement pour ce parcours.

### APK de test interne

```bash
npx eas-cli@latest build --platform android --profile previewAndroid
```

Le profil existant demande un APK. Téléchargez l’artefact produit par votre projet EAS et installez-le sur un appareil autorisé à installer un APK, ou utilisez `adb install chemin/vers/ModernCMMS.apk`. Pour un test hors ligne, utilisez un APK qui inclut son bundle JavaScript, afin de pouvoir fermer l’application et la rouvrir sans Metro. [Générer un APK](https://docs.expo.dev/build-reference/apk/).

### Google Play

Utilisez un **AAB signé avec votre clé de distribution**. Vérifiez que le profil de production produit un AAB et que la configuration Gradle ou EAS utilise votre clé de publication, car le projet natif contient une référence à la signature de debug.

```bash
npx eas-cli@latest build --platform android --profile production
```

Importez l’AAB dans Google Play Console, commencez par une piste de test interne et validez l’installation avant de promouvoir la version. [Publication Google Play avec Expo](https://docs.expo.dev/deploy/submit-to-app-stores/).

## 3. iOS

### Développement local

Le build natif local nécessite macOS, une version de Xcode compatible avec le SDK Expo utilisé et CocoaPods. Pour un iPhone réel, configurez la signature avec l’équipe Apple dans Xcode.

```bash
# Depuis mobile/
npx pod-install
npm run ios
```

Pour sélectionner un appareil connecté, utilisez `npx expo run:ios --device`. Depuis Linux, utilisez EAS Build pour compiler iOS à distance.

### TestFlight et App Store

Préparez un compte Apple Developer, une fiche App Store Connect correspondant à votre Bundle ID et la configuration de signature. Construisez puis transmettez la version iOS à TestFlight.

```bash
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile production
```

Sélectionnez le build ModernCMMS à soumettre. Après traitement dans App Store Connect, ajoutez-le à un groupe TestFlight. La publication App Store passe ensuite par la procédure de revue Apple. Pour une diffusion directe sur quelques appareils enregistrés, le profil `preview` peut servir à une distribution Ad Hoc. [TestFlight](https://docs.expo.dev/submit/testflight/) · [Distribution interne iOS](https://docs.expo.dev/build/internal-distribution/).

## 4. Recette sur appareil réel

Réalisez le test sur les systèmes que vous comptez distribuer.

1. Connectez-vous avec un compte habilité et ouvrez une intervention sur une pompe. Appuyez sur **Préparer pour le hors-ligne** et attendez la confirmation.
2. Passez en mode avion. Renseignez une tâche, un relevé, une note et une photo si les droits le permettent. Demandez la clôture et attendez le message d’enregistrement local.
3. Fermez complètement l’application, rouvrez-la en mode avion et vérifiez que les saisies sont encore présentes.
4. Rétablissez le réseau puis coupez-le de nouveau durant l’envoi. Laissez l’application au premier plan lors de la reconnexion. Vérifiez dans le web que les données et le fichier sont présents une seule fois.
5. Avec une seconde intervention, modifiez le même champ depuis le web pendant que le téléphone est hors ligne. Vérifiez que le mobile signale le conflit et conserve la saisie.

État de validation du pilote. Le bundle JavaScript Android a été généré et les [tests de synchronisation](../../mobile/utils/offlineWorkOrders.test.ts) passent. Les builds natifs signés, l’installation sur appareils et le parcours complet Android/iOS restent à valider avec les configurations de l’organisation.
