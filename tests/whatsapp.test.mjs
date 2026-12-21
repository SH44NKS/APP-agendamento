import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { criarIntentWhatsApp } from '../src/lib/whatsapp.ts';

test('mensagem de lançamento permite escolher destinatário e preserva os dados da OS', () => {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(new URL('../src/lib/os.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(code, { exports, require: () => ({}), URL });
  const url = new URL(exports.mensagemWhatsappSetor({ tipo: 'instalacao', cliente_nome: 'João & Maria', veiculo_identificador: 'ABC1D23', veiculo_modelo: 'Modelo' }, 'Técnico'));
  assert.equal(url.pathname, '/');
  assert.ok(!url.searchParams.has('phone'));
  assert.match(url.searchParams.get('text'), /João & Maria/);
  assert.match(url.searchParams.get('text'), /ABC1D23/);
  for (const pacote of ['com.whatsapp', 'com.whatsapp.w4b']) {
    const intent = criarIntentWhatsApp(url.href, pacote);
    assert.ok(!intent.includes('phone='));
    assert.ok(intent.includes(`package=${pacote};`));
    assert.ok(intent.includes(`text=${encodeURIComponent(url.searchParams.get('text'))}`));
  }
});

test('conversa com cliente continua direcionada ao telefone do cliente', () => {
  const intent = criarIntentWhatsApp('https://wa.me/5571999999999?text=Olá', 'com.whatsapp');
  assert.match(intent, /phone=5571999999999&text=Ol%C3%A1/);
});
