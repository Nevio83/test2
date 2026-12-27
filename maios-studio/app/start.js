// Einstieg: Dieselbe Exe ist die App und, als eigener Prozess, ihre Werkbank oder ihr Fotograf.

const hat = (n) => process.argv.some((a) => a.startsWith(`--${n}=`));
require(hat('werkbank') ? './kern/werkbank.js' : hat('seitenfoto') ? './kern/seitenfoto.js' : './haupt.js');
