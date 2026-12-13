'use strict';
// Fonctions du cours (Pascal Pares) - version modernisee (Buffer.from/alloc au lieu de new Buffer)
const crypto = require('crypto');
 
// SHA-256 d'un buffer
const hash = (buffer) => crypto.createHash('sha256').update(buffer).digest();
// Double SHA-256 (empreinte d'un bloc Bitcoin)
const hash2 = (buffer) => hash(hash(buffer));
 
// Nombre -> buffer 32 bits Little-Endian
const numberToInt32LE = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n, 0); return b; };
 
// Affichage "Bitcoin" : octets inverses (Little-Endian -> hexa lisible)
Buffer.prototype.toReverseHexaNotation = function () {
  let hexa = '';
  for (let i = this.length - 1; i >= 0; i--) hexa += ('0' + this[i].toString(16)).slice(-2);
  return hexa;
};
 
// Hexa lisible -> buffer 256 bits Little-Endian
const hexaNotationToInt256LE = (hexa) => {
  const bytes = new Array(32);
  for (let i = 0, j = 31; i < hexa.length; i += 2, j--) bytes[j] = parseInt(hexa[i] + hexa[i + 1], 16);
  return Buffer.from(bytes);
};
 
const dateToInt32LE = (date) => numberToInt32LE(Math.floor(date.getTime() / 1000));
 
// Preuve de travail "historique" du cours : prefixe de caracteres '0' hexadecimaux
const calculateProofOfWork = (proof, message) => {
  const len = proof.length;
  for (let nonce = 0; ; nonce++) {
    const nonceLE = numberToInt32LE(nonce);
    const result = hash(Buffer.concat([message, nonceLE])).toReverseHexaNotation();
    if (result.substr(0, len) === proof) return nonceLE;
  }
};
 
// En-tete de bloc -> 80 octets
const serializeHeader = (h) => Buffer.concat([
  numberToInt32LE(h.version),
  hexaNotationToInt256LE(h.previousBlockHash),
  hexaNotationToInt256LE(h.merkleRootHash),
  dateToInt32LE(h.time),
  numberToInt32LE(h.bits),
  numberToInt32LE(h.nonce),
]);
 
const blockHash = (h) => hash2(serializeHeader(h)).toReverseHexaNotation();
 
// Decodage de la cible compacte (bits) -> BigInt (version corrigee, 256 bits)
const bitsToTarget = (bits) => {
  const exponent = (bits >>> 24) & 0xff;
  const negative = (bits & 0x00800000) !== 0;     // bit 23
  const mantissa = BigInt(bits & 0x007fffff);
  let t = exponent <= 3 ? mantissa >> BigInt(8 * (3 - exponent)) : mantissa << BigInt(8 * (exponent - 3));
  return negative ? -t : t;
};
const MAX_TARGET = bitsToTarget(0x1d00ffff);
const difficulty = (bits) => Number(MAX_TARGET * 1000000n / bitsToTarget(bits)) / 1e6;
const hashToBigInt = (hexaReversed) => BigInt('0x' + hexaReversed);
 
module.exports = { hash, hash2, numberToInt32LE, hexaNotationToInt256LE, dateToInt32LE,
  calculateProofOfWork, serializeHeader, blockHash, bitsToTarget, MAX_TARGET, difficulty, hashToBigInt };
