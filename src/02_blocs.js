'use strict';
// 02_blocs.js - Decodage de bits, difficulte, en-tete du bloc 125552, bloc genesis
const { serializeHeader, hash2, blockHash, bitsToTarget, MAX_TARGET, difficulty, hashToBigInt } = require('./lib');
const log = require('./journal')('02_blocs');

const hex64 = (big) => big.toString(16).padStart(64, '0');

// Version du cours (2016) : operateurs binaires 32 bits
const bitsToTargetCours = (bits) => {
  const sign = (bits & 0x00800000) >> 24;
  const exponent = (bits & 0xff000000) >> 24;
  const mantissa = bits & 0x007fffff;
  return (Math.pow(-1, sign) * mantissa) << (8 * (exponent - 3));
};

log('=== 1. Decodage du champ bits ===');
log('exemple du cours 0x04012345 -> version du cours :', '0x' + bitsToTargetCours(0x04012345).toString(16),
  '| version BigInt :', '0x' + bitsToTarget(0x04012345).toString(16));
log('cible maximale 0x1d00ffff -> version du cours :', bitsToTargetCours(0x1d00ffff).toString(16), '(faux : << travaille sur 32 bits, 208 mod 32 = 16)');
log('cible maximale 0x1d00ffff -> version BigInt   : 0x' + hex64(MAX_TARGET));

log('');
log('=== 2. Difficulte = cible max / cible ===');
log('difficulte(0x1d00ffff) =', difficulty(0x1d00ffff));
log('difficulte(0x1b0404cb) =', difficulty(0x1b0404cb));
log('bloc 125552 : bits = 440711666 = 0x' + (440711666).toString(16), '-> difficulte =', difficulty(440711666));

const verifier = (nom, header, attendu) => {
  log('');
  log(`=== ${nom} ===`);
  const octets = serializeHeader(header);
  log('en-tete serialise :', octets.length, 'octets');
  const h = blockHash(header);
  const cible = bitsToTarget(header.bits);
  log('SHA256(SHA256(en-tete)) =', h);
  log('identique a la valeur publiee :', h === attendu);
  log('hash <= cible :', hashToBigInt(h) <= cible, '| zeros hexadecimaux en tete :', h.match(/^0*/)[0].length);
  return h;
};

const bloc125552 = {
  version: 1,
  previousBlockHash: '00000000000008a3a41b85b8b29ad444def299fee21793cd8b9e567eab02cd81',
  merkleRootHash: '2b12fcf1b09288fcaff797d71e950e71ae42b91e8bdb2304758dfcffc2b620e3',
  time: new Date('2011-05-21T17:26:31Z'),
  bits: 440711666,
  nonce: 2504433986,
};
verifier('3. Bloc 125552 (mai 2011)', bloc125552, '00000000000000001e8d6829a8a21adc5d38d0a473b144b6765798e61f98bd1d');

const genesis = {
  version: 1,
  previousBlockHash: '0'.repeat(64),
  merkleRootHash: '4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b',
  time: new Date('2009-01-03T18:15:05Z'),
  bits: 0x1d00ffff,
  nonce: 2083236893,
};
verifier('4. Bloc genesis (3 janvier 2009)', genesis, '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f');

log('');
log('=== 5. Contre-test : nonce du genesis + 1 ===');
const faux = Object.assign({}, genesis, { nonce: 2083236894 });
const hf = blockHash(faux);
log('nonce 2083236894 -> empreinte', hf);
log('hash <= cible :', hashToBigInt(hf) <= bitsToTarget(faux.bits), '-> preuve de travail invalide');
