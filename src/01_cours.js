'use strict';
// 01_cours.js - Exemples du cours : SHA-256, effet avalanche, nonce Little-Endian, cout de la preuve de travail
const { hash, numberToInt32LE, calculateProofOfWork } = require('./lib');
const log = require('./journal')('01_cours');

const bitsDifferents = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    let x = a[i] ^ b[i];
    while (x) { n += x & 1; x >>= 1; }
  }
  return n;
};

log('=== 1. SHA-256 ===');
const message = Buffer.from('hello world');
const empreinte = hash(message);
log('SHA256("hello world") =', empreinte.toString('hex'));

log('');
log('=== 2. Effet avalanche (un seul caractere change) ===');
for (const variante of ['hello World', 'hello world!']) {
  const h = hash(Buffer.from(variante));
  log(`SHA256("${variante}") = ${h.toString('hex')}  -> ${bitsDifferents(empreinte, h)} bits sur 256 differents`);
}

log('');
log('=== 3. Nonce en Little-Endian ===');
const nonce = numberToInt32LE(1000);
log('nonce 1000 = 0x03e8 -> octets Little-Endian :', nonce.toString('hex'));
log('SHA256(message + nonce) =', hash(Buffer.concat([message, nonce])).toString('hex'));

log('');
log('=== 4. Preuve de travail (code du cours) : prefixe "00" ===');
const n00 = calculateProofOfWork('00', message);
log('nonce trouve :', n00.toString('hex'), '=', n00.readUInt32LE(0));
log('empreinte :', hash(Buffer.concat([message, n00])).toReverseHexaNotation());

log('');
log('=== 5. Cout de la preuve de travail : un zero hexadecimal de plus a chaque ligne ===');
log('zeros | nonce   | essais  | temps (ms) | essais attendus (16^n)');
let prefixe = '';
for (let n = 1; n <= 5; n++) {
  prefixe += '0';
  const t1 = Date.now();
  const nonceLE = calculateProofOfWork(prefixe, message);
  const t2 = Date.now();
  const v = nonceLE.readUInt32LE(0);
  log(`${String(n).padEnd(5)} | ${String(v).padEnd(7)} | ${String(v + 1).padEnd(7)} | ${String(t2 - t1).padEnd(10)} | ${16 ** n}`);
}
