# Fernkraft – site web

Site vitrine en allemand : le pont entre les talents au Cameroun et les entreprises en Allemagne.

## Voir le site sur son ordinateur
```
npm install
npm start
```
Puis ouvrir http://localhost:3000. En local, le formulaire n'envoie rien : le message s'affiche dans le terminal.

## Réglages dans Vercel (Settings → Environment Variables)
- `KONTAKT_EMAIL` : l'adresse affichée sur le site et qui reçoit les messages
- `GMAIL_USER` : l'adresse Gmail qui envoie
- `GMAIL_APP_PASSWORD` : un « mot de passe d'application » Google (16 lettres, demande la validation en deux étapes)

Ne jamais mettre ces valeurs dans le code. Après un changement, relancer un déploiement.

## Avant l'ouverture au public, dans `config.json`
- remplir `strasse` et `registernummer` (Impressum)
- remplir `domain`, par exemple `fernkraft.de`
- mettre `beiGoogleSichtbar` à `true`. Tant que c'est `false`, le site demande à Google de ne pas l'afficher.

Faire relire l'Impressum et la Datenschutzerklärung par un juriste.

## Modifier le site
- Textes : `src/seiten/`
- Titres et descriptions Google : en haut de `build.mjs`
- Couleurs : au début de `src/assets/grund.css`
- Tests du formulaire : `npm test`
