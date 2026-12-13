'use strict';
// 04_simulations.js - Statistiques de la preuve de travail, vitesse de la machine,
// ajustement de difficulte, double depense (formule de Nakamoto + simulation)
const { hash2, numberToInt32LE, difficulty, MAX_TARGET } = require('./lib');
const log = require('./journal')('04_simulations');

// Generateur pseudo-aleatoire a graine fixe (mulberry32) : resultats reproductibles
const prng = (graine) => () => {
  graine |= 0; graine = (graine + 0x6d2b79f5) | 0;
  let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Nombre de bits a zero en tete d'un buffer
const zerosEnTete = (buf) => {
  let n = 0;
  for (const octet of buf) {
    if (octet === 0) { n += 8; continue; }
    return n + Math.clz32(octet) - 24;
  }
  return n;
};

// ---------------------------------------------------------------- A
log('=== A. Essais necessaires pour obtenir N bits a zero (double SHA-256) ===');
log('N  | theorie 2^N | moyenne | mediane | maximum | tirages');
const plan = [[4, 200], [8, 200], [12, 100], [14, 60], [16, 40], [18, 16]];
for (const [N, tirages] of plan) {
  const essais = [];
  for (let t = 0; t < tirages; t++) {
    const message = Buffer.from(`message N=${N} tirage=${t}`);
    for (let nonce = 0; ; nonce++) {
      if (zerosEnTete(hash2(Buffer.concat([message, numberToInt32LE(nonce)]))) >= N) { essais.push(nonce + 1); break; }
    }
  }
  essais.sort((a, b) => a - b);
  const moy = Math.round(essais.reduce((s, x) => s + x, 0) / tirages);
  const med = essais[Math.floor(tirages / 2)];
  log(`${String(N).padEnd(2)} | ${String(2 ** N).padEnd(11)} | ${String(moy).padEnd(7)} | ${String(med).padEnd(7)} | ${String(essais[tirages - 1]).padEnd(7)} | ${tirages}`);
}

// ---------------------------------------------------------------- B
log('');
log('=== B. Vitesse de cette machine (un seul coeur) ===');
const entete = Buffer.alloc(80, 7);
let n = 0;
const debut = Date.now();
while (Date.now() - debut < 3000) {
  for (let i = 0; i < 1000; i++) { entete.writeUInt32LE(n++, 76); hash2(entete); }
}
const parSeconde = Math.round(n / ((Date.now() - debut) / 1000));
log(`${parSeconde} double-SHA-256 par seconde`);
const essaisDiff1 = Number(2n ** 256n / (MAX_TARGET + 1n));
const diff125552 = difficulty(440711666);
const minutes = essaisDiff1 / parSeconde / 60;
const ans = (essaisDiff1 * diff125552) / parSeconde / 3600 / 24 / 365.25;
log(`difficulte 1      : ~${essaisDiff1.toExponential(2)} essais -> ~${Math.round(minutes)} min`);
log(`bloc 125552 (difficulte ${diff125552.toFixed(0)}) : ~${(essaisDiff1 * diff125552).toExponential(2)} essais -> ~${Math.round(ans)} ans`);

// ---------------------------------------------------------------- C
log('');
log('=== C. Ajustement de la difficulte (simulation, 2016 blocs par periode, objectif 10 min) ===');
log('periode | puissance | difficulte | bloc moyen (min) | duree (jours)');
const alea = prng(2016);
const puissances = [1, 1, 1, 2, 2, 2, 2, 2, 1, 1, 1, 1.5, 1.5];
let diff = 1;
puissances.forEach((p, i) => {
  let duree = 0;
  for (let b = 0; b < 2016; b++) duree += -Math.log(1 - alea()) * 10 * diff / p; // loi exponentielle
  const moyen = duree / 2016;
  log(`${String(i + 1).padEnd(7)} | x${String(p).padEnd(8)} | ${diff.toFixed(3).padEnd(10)} | ${moyen.toFixed(2).padEnd(16)} | ${(duree / 1440).toFixed(1)}`);
  const facteur = Math.min(4, Math.max(0.25, (14 * 1440) / duree)); // facteur borne a 4
  diff *= facteur;
});

// ---------------------------------------------------------------- D
log('');
log('=== D. Double depense : probabilite de succes de l\'attaquant (formule de Nakamoto, loi de Poisson) ===');
const nakamoto = (q, z) => {
  const p = 1 - q;
  if (q >= p) return 1;
  const lambda = z * (q / p);
  let somme = 1, poisson = Math.exp(-lambda);
  for (let k = 0; k <= z; k++) {
    if (k > 0) poisson *= lambda / k;
    somme -= poisson * (1 - Math.pow(q / p, z - k));
  }
  return Math.max(0, somme);
};
const zs = [0, 1, 2, 3, 5, 6, 10];
log('q    | ' + zs.map((z) => `z=${z}`.padEnd(7)).join(' '));
for (const q of [0.1, 0.3, 0.45]) log(`${q.toFixed(2)} | ` + zs.map((z) => nakamoto(q, z).toFixed(4).padEnd(7)).join(' '));

// Simulation : course bloc par bloc entre la chaine honnete et l'attaquant
const alea2 = prng(42);
const simuler = (q, z, essais) => {
  let succes = 0;
  for (let e = 0; e < essais; e++) {
    let honnete = 0, attaquant = 0;
    while (honnete < z) { if (alea2() < q) attaquant++; else honnete++; }
    let retard = honnete - attaquant;
    while (retard > 0 && retard < 60) { if (alea2() < q) retard--; else retard++; }
    if (retard <= 0) succes++;
  }
  return succes / essais;
};
log('');
log('Verification par simulation (200 000 courses) :');
for (const [q, z] of [[0.1, 3], [0.1, 6], [0.3, 6], [0.45, 6]]) {
  log(`q=${q.toFixed(2)} z=${z} | formule ${nakamoto(q, z).toFixed(5)} | simulation ${simuler(q, z, 200000).toFixed(5)}`);
}

log('');
log('Nombre de confirmations z pour que P < 0,1 % :');
for (const q of [0.1, 0.2, 0.3, 0.4, 0.45]) {
  let z = 0;
  while (nakamoto(q, z) >= 0.001) z++;
  log(`  q=${q.toFixed(2)} -> z=${z}`);
}
log('  q>=0.50 -> 100 % (l\'attaquant finit toujours par rattraper)');
