import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correspondeRegiao, localidadesDasOrdens } from '../src/lib/regioes.ts';

test('filtra bairro ou cidade no local existente, sem exigir acentos ou maiúsculas', () => {
  assert.equal(correspondeRegiao('Rua A, São Cristóvão, Salvador - BA', 'sao cristovao'), true);
  assert.equal(correspondeRegiao('Rua A, São Cristóvão, Salvador - BA', ' SALVADOR '), true);
  assert.equal(correspondeRegiao('Rua A, Lauro de Freitas - BA', 'Lauro   de Freitas'), true);
  assert.equal(correspondeRegiao('Rua A, Salvador - BA', 'Camaçari'), false);
});

test('sem filtro preserva OS sem local; com filtro não inventa região para elas', () => {
  assert.equal(correspondeRegiao(null), true);
  assert.equal(correspondeRegiao(undefined, '  '), true);
  assert.equal(correspondeRegiao(null, 'Salvador'), false);
});

test('sugestões usam somente localidades cadastradas, sem vazios ou duplicatas', () => {
  assert.deepEqual(localidadesDasOrdens([{local:' São Cristóvão '}, {local:'sao cristovao'}, {local:null}, {local:''}, {local:'Camaçari'}]), ['Camaçari', 'São Cristóvão']);
});
