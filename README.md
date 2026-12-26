# Billes du quartier

Jeu de billes en 3D dans le navigateur : à deux sur un téléphone, ou jusqu'à cinq en ligne avec un QR code.

- `index.html` : le jeu
- `reseau.js` : la liaison entre les téléphones
- `lib/` : three.js r128, mqtt.js 5.18.1, qrcode-generator 1.4.4 (licences MIT)

Le mode en ligne passe par deux relais MQTT publics de test (EMQX et HiveMQ) : bien pour un prototype, à remplacer par un vrai serveur avant une sortie publique. Les prénoms et les coups y circulent sans protection.
