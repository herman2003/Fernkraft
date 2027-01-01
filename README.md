# Fernkraft – site web

Site vitrine en allemand : le pont entre les talents au Cameroun et les entreprises en Allemagne.

## Voir le site sur son ordinateur
```
npm install
npm start
```
Puis ouvrir http://localhost:3000. En local, la base de données est seulement un test en mémoire. L'identifiant de test pour /admin s'affiche dans le terminal.

## Formulaire et espace admin
Les demandes du formulaire sont enregistrées dans une base Neon (tables créées automatiquement). On les lit sur `/admin`.

Réglages dans Vercel :
1. **Storage → Create Database → Neon**, région Frankfurt, puis relier la base au projet. Vercel ajoute `DATABASE_URL` tout seul.
2. **Settings → Environment Variables** :
   - `ADMIN_BENUTZER` : l'identifiant de connexion
   - `ADMIN_PASSWORT` : un mot de passe d'au moins 10 caractères
   - `KONTAKT_EMAIL` : l'adresse affichée sur le site

Ne jamais mettre ces valeurs dans le code. Après un changement, relancer un déploiement. Changer le mot de passe déconnecte tout le monde.

## Avant l'ouverture au public, dans `config.json`
- remplir `strasse` et `registernummer` (Impressum)
- remplir `domain`, par exemple `fernkraft.de`
- mettre `beiGoogleSichtbar` à `true`. Tant que c'est `false`, le site demande à Google de ne pas l'afficher.

Faire relire l'Impressum et la Datenschutzerklärung par un juriste.

## Modifier le site
- Textes : `src/seiten/`
- Titres et descriptions Google : en haut de `build.mjs`
- Couleurs : au début de `src/assets/grund.css`
- Tests du formulaire et de l'admin : `npm test`
