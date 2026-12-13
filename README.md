# DS2 · Blockchain et Bitcoin : exécution du code

Mariem Barhoumi · Groupe 1 · 3 BI · IHEC Carthage · Sécurité des systèmes d'information · 2026-2027

Ce dépôt contient le code du DS2 (partie Blockchain du livre interactif) et les sorties de son exécution.
Le code reprend les extraits du cours de Pascal Pares (2016). Ils sont regroupés dans `src/lib.js` (annexe A du rapport), puis appelés par quatre scripts.

| Script | Contenu | Sortie |
|---|---|---|
| `src/01_cours.js` | SHA-256, effet avalanche, nonce Little-Endian, coût de la preuve de travail | [`resultats/01_cours.txt`](resultats/01_cours.txt) |
| `src/02_blocs.js` | Décodage de `bits`, difficulté, bloc 125552, bloc genesis | [`resultats/02_blocs.txt`](resultats/02_blocs.txt) |
| `src/03_mini_blockchain.js` | Chaîne de 6 blocs, validation, 3 attaques, fourche | [`resultats/03_mini_blockchain.txt`](resultats/03_mini_blockchain.txt) |
| `src/04_simulations.js` | Statistiques de la preuve de travail, vitesse, ajustement de difficulté, double dépense | [`resultats/04_simulations.txt`](resultats/04_simulations.txt) |

`src/journal.js` affiche chaque ligne dans la console et l'écrit dans `resultats/`.

## Reproduire

```bash
node --version          # Node.js 14 ou plus
cd src
node 01_cours.js
node 02_blocs.js
node 03_mini_blockchain.js
node 04_simulations.js  # environ une minute
```

Seuls les modules natifs `crypto` et `fs` sont utilisés.
Les dates des blocs et les graines des générateurs aléatoires sont fixes : deux exécutions donnent les mêmes nonces, essais et empreintes. Seuls les temps en millisecondes et la vitesse de la machine changent.

## Ce que montre l'exécution

- `SHA256("hello world")` = `b94d27b9…efcde9`. Un seul caractère changé modifie 132 ou 131 bits sur 256.
- Le nonce 1000 s'écrit `e8030000` en Little-Endian. Le préfixe `00` est atteint au nonce 14.
- Le double SHA-256 de l'en-tête du bloc 125552 redonne `00000000000000001e8d…98bd1d`, et celui du genesis redonne `000000000019d668…8ce26f`. Avec le nonce du genesis + 1, le bloc devient invalide.
- La version du cours du décodage de `bits` déborde pour `0x1d00ffff` (`-10000`), parce que `<<` travaille sur 32 bits. La version `BigInt` donne la bonne cible.
- Dans la mini-chaîne, modifier une transaction est détecté par la racine de Merkle, et re-miner un seul bloc casse le chaînage. Il faut re-miner toute la suite pour que la chaîne redevienne valide.
- Lors de la fourche, la chaîne la plus longue l'emporte et la transaction « Eve -> Gina 2 » est annulée.
- Pour la double dépense, la formule de Nakamoto est comparée à une simulation de 200 000 courses.

## Notes

- Les scripts 01 à 04 ont été reconstruits à partir de `lib.js` (annexe A), du code du cours et de la méthode décrite dans le rapport. Les valeurs déterministes (hash, nonces du cours, difficultés, blocs réels) sont identiques au rapport. Les nonces de la mini-chaîne et les statistiques aléatoires viennent de cette nouvelle exécution.
- Correction : pour un attaquant à 45 %, la formule de Nakamoto ne descend sous 0,1 % qu'à **z = 340** confirmations. À z = 148, le risque vaut encore environ 4 %.
- Mini-chaîne : la racine de Merkle est simplifiée (double SHA-256 de la concaténation des transactions) et `bits = 0x1f00ffff` (environ 2^16 essais par bloc).
- Exécution réalisée le 13 décembre 2026 sous Windows, dans VS Code (menu Terminal > Run Task, une tâche `node xx.js` par script). Les fichiers `resultats/` sont les sorties de cette exécution ; les temps et la vitesse (209 667 double-SHA-256 par seconde) sont ceux de cet ordinateur.

Support du cours : https://leansolve.github.io/Cours/securite-si/
