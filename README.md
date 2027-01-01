# Billes du quartier

Jeu de billes en 3D dans le navigateur : contre l'ordinateur, à deux sur un téléphone, ou jusqu'à cinq en ligne avec un QR code.

## Où est quoi

- `index.html` : le jeu en ligne. **Fabriqué**, ne pas le modifier à la main.
- `source/billes.html` : l'affichage, les menus, les textes et les langues.
- `moteur/moteur.js` : la physique, les règles et l'ordinateur. Aucun affichage, aucun réseau.
- `moteur/arbitre.js` : rejoue un tir et décide du résultat. Prévu pour le futur serveur, pas encore branché au jeu.
- `reseau.js` : la liaison entre les téléphones.
- `lib/` : images, et three.js r128, mqtt.js 5.18.1, qrcode-generator 1.4.4 (licences MIT).

## Travailler dessus

```
npm test            # essais des règles, de la physique et de l'arbitre
npm run construire  # refabrique index.html
```

Un changement de physique ou de règle demande d'augmenter `VERSION` dans `moteur/moteur.js`.

## Limites actuelles

Le mode en ligne passe par deux relais MQTT publics de test (EMQX et HiveMQ) : bien pour un prototype, à remplacer par un vrai serveur avant une sortie publique. Les prénoms et les coups y circulent sans protection, et le téléphone du tireur annonce encore lui-même le résultat.

## Le circuit

On dessine une piste avec le doigt, on va jusqu'aux fanions avec le moins de tirs possible, puis on envoie la piste à un ami.
La piste entière tient dans le lien (`#piste-<piste>-<tirs>-<prénom>`) : pas de serveur, pas besoin d'être connectés en même temps.
Le score du lien peut donc être modifié à la main : c'est un défi entre amis, pas un classement.
On y joue seulement en roulant la bille. Cinq obstacles (caillou, trou, bâton, boue, pont) et cinq temps (soleil, pluie, neige, sable, vent), qui changent vraiment la physique : voir `TEMPS` et `OBS`.
Dans le lien : `-w`, le numéro du temps, puis quatre lettres par obstacle.
Le code de la piste est dans `moteur/moteur.js` (`adoucir`, `coder`, `decoder`, `borde`), ses essais dans `moteur/tests/circuit.test.js`.
