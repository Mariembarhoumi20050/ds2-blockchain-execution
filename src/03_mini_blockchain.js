'use strict';
// 03_mini_blockchain.js - Minage d'une chaine de 6 blocs, validation, trois attaques de falsification, fourche
const { hash2, serializeHeader, blockHash, bitsToTarget, hashToBigInt } = require('./lib');
const log = require('./journal')('03_mini_blockchain');

const BITS = 0x1f00ffff;                 // difficulte volontairement faible (~2^16 essais par bloc)
const CIBLE = bitsToTarget(BITS);
const T0 = Date.UTC(2026, 11, 1, 9, 0, 0); // dates fixes : resultats reproductibles

// Racine "de Merkle" simplifiee : double SHA-256 de la concatenation des transactions
const racine = (transactions) => hash2(Buffer.from(transactions.join('|'))).toReverseHexaNotation();

const entete = (b) => ({
  version: 1, previousBlockHash: b.previousBlockHash, merkleRootHash: b.merkleRootHash,
  time: b.time, bits: b.bits, nonce: b.nonce,
});

// Minage : on essaie nonce = 0, 1, 2... jusqu'a obtenir une empreinte <= cible
const miner = (index, previousBlockHash, transactions) => {
  const b = { index, previousBlockHash, transactions, merkleRootHash: racine(transactions),
    time: new Date(T0 + index * 600000), bits: BITS, nonce: 0 };
  const t1 = Date.now();
  for (;;) {
    const h = blockHash(entete(b));
    if (hashToBigInt(h) <= CIBLE) { b.hash = h; break; }
    b.nonce++;
  }
  b.essais = b.nonce + 1;
  b.ms = Date.now() - t1;
  return b;
};

// Validation : contenu coherent avec l'en-tete, preuve de travail, chainage
const valider = (chaine) => {
  for (let i = 0; i < chaine.length; i++) {
    const b = chaine[i];
    if (racine(b.transactions) !== b.merkleRootHash) return { ok: false, index: i, raison: 'contenu (racine de Merkle) incoherent' };
    const h = blockHash(entete(b));
    if (h !== b.hash || hashToBigInt(h) > CIBLE) return { ok: false, index: i, raison: 'preuve de travail invalide' };
    if (i > 0 && b.previousBlockHash !== chaine[i - 1].hash) return { ok: false, index: i, raison: 'previousBlockHash ne pointe plus sur le bloc precedent' };
  }
  return { ok: true };
};

const TRANSACTIONS = [
  ['recompense -> Alice 50'],
  ['Alice -> Bob 10', 'recompense -> Bob 50'],
  ['Bob -> Carole 4', 'Alice -> Dan 5', 'recompense -> Carole 50'],
  ['Carole -> Dan 2', 'recompense -> Dan 50'],
  ['Dan -> Eve 7', 'recompense -> Alice 50'],
  ['Eve -> Alice 1', 'recompense -> Eve 50'],
];

log(`=== 1. Minage d'une chaine de 6 blocs (bits = 0x${BITS.toString(16)}, cible ~ 2^256 / 65537) ===`);
log('bloc | nonce   | essais  | temps (ms) | empreinte');
const chaine = [];
for (let i = 0; i < TRANSACTIONS.length; i++) {
  const b = miner(i, i === 0 ? '0'.repeat(64) : chaine[i - 1].hash, TRANSACTIONS[i]);
  chaine.push(b);
  log(`${String(i).padEnd(4)} | ${String(b.nonce).padEnd(7)} | ${String(b.essais).padEnd(7)} | ${String(b.ms).padEnd(10)} | ${b.hash.slice(0, 24)}...`);
}
const moyenne = Math.round(chaine.reduce((s, b) => s + b.essais, 0) / chaine.length);
log(`essais moyens par bloc : ${moyenne} (attendu : 2^256 / (cible + 1) = ${(2n ** 256n / (CIBLE + 1n)).toString()})`);
log('validation de la chaine :', valider(chaine));

const copie = (c) => c.map((b) => Object.assign({}, b, { transactions: b.transactions.slice() }));

log('');
log('=== 2. Attaque 1 : modifier une transaction du bloc 2 ("Bob -> Carole 4" devient 400) ===');
const a1 = copie(chaine);
a1[2].transactions[0] = 'Bob -> Carole 400';
log('validation :', valider(a1));

log('');
log('=== 3. Attaque 2 : modifier le bloc 2 et refaire sa preuve de travail ===');
const a2 = copie(chaine);
a2[2] = miner(2, a2[1].hash, ['Bob -> Carole 400'].concat(TRANSACTIONS[2].slice(1)));
log(`bloc 2 re-mine : nonce ${a2[2].nonce}, ${a2[2].essais} essais, ${a2[2].ms} ms`);
log('validation :', valider(a2));

log('');
log('=== 4. Attaque 3 : modifier le bloc 2 et re-miner tous les blocs suivants ===');
const a3 = copie(chaine);
let essais = 0, ms = 0;
for (let i = 2; i < a3.length; i++) {
  const tx = i === 2 ? ['Bob -> Carole 400'].concat(TRANSACTIONS[2].slice(1)) : TRANSACTIONS[i];
  a3[i] = miner(i, a3[i - 1].hash, tx);
  essais += a3[i].essais; ms += a3[i].ms;
}
log(`blocs 2 a 5 re-mines : ${essais} essais, ${ms} ms`);
log('validation :', valider(a3));

log('');
log('=== 5. Fourche : deux mineurs trouvent un bloc 6 en meme temps ===');
const chaineA = copie(chaine), chaineB = copie(chaine);
chaineA.push(miner(6, chaine[5].hash, ['Carole -> Bob 3', 'recompense -> MineurA 50']));
chaineB.push(miner(6, chaine[5].hash, ['Eve -> Gina 2', 'recompense -> MineurB 50']));
log(`candidat A : ${chaineA[6].hash.slice(0, 24)} ... (nonce ${chaineA[6].nonce})`);
log(`candidat B : ${chaineB[6].hash.slice(0, 24)} ... (nonce ${chaineB[6].nonce})`);
log(`longueur A = ${chaineA.length}  longueur B = ${chaineB.length} -> egalite : chaque noeud garde le premier recu`);
chaineA.push(miner(7, chaineA[6].hash, ['Dan -> Alice 1', 'recompense -> MineurA 50']));
log(`MineurA trouve le bloc 7 : longueur A = ${chaineA.length} > longueur B = ${chaineB.length}`);
log('-> regle de la plus longue chaine : B est abandonnee (bloc orphelin), la transaction "Eve -> Gina 2" est annulee.');
log('validation chaine A :', valider(chaineA));
