'use strict';
// Petit utilitaire : affiche dans la console ET enregistre la sortie dans ../resultats/<nom>.txt
const fs = require('fs');
const path = require('path');

module.exports = (nom) => {
  const dossier = path.join(__dirname, '..', 'resultats');
  fs.mkdirSync(dossier, { recursive: true });
  const fichier = path.join(dossier, nom + '.txt');
  fs.writeFileSync(fichier, '');
  const log = (...args) => {
    const ligne = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
    console.log(ligne);
    fs.appendFileSync(fichier, ligne + '\n');
  };
  log.fichier = fichier;
  return log;
};
