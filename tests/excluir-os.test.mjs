import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(file, imports = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInNewContext(code, { exports, URL, require: name => {
    if (!(name in imports)) throw Error(`Unexpected import: ${name}`);
    return imports[name];
  } });
  return exports;
}
const auth = load('../src/lib/auth.ts');

for (const scenario of [
  { name: 'rejeita origem diferente antes de acessar o banco', origin: 'https://other.test', user: true, role: 'admin', status: 403, writes: 0 },
  { name: 'rejeita sessão ausente', user: false, role: 'admin', status: 401, writes: 0 },
  { name: 'técnico não pode excluir OS', user: true, role: 'tecnico', status: 403, writes: 0 },
  { name: 'não confirma exclusão quando RLS ou registro ausente retorna zero linhas', user: true, role: 'admin', rows: [], status: 404, writes: 1 },
  { name: 'erro no banco não é informado como sucesso', user: true, role: 'admin', error: true, status: 400, writes: 1 },
  { name: 'confirma OS efetivamente excluída pelo administrador', user: true, role: 'admin', rows: [{ id: 'os-1' }], status: 200, writes: 1 },
]) test(scenario.name, async () => {
  let writes = 0;
  const db = { from: table => {
    if (table === 'profiles') return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { papel: scenario.role } }) }) }) };
    assert.equal(table, 'ordens_servico');
    return { delete: () => {
      writes++;
      return { eq: (key, id) => {
        assert.equal(key, 'id'); assert.equal(id, 'os-1');
        return { select: async () => ({ data: scenario.rows ?? [], error: scenario.error ? { message: 'private detail' } : null }) };
      } };
    } };
  } };
  const route = load('../src/app/api/os/[id]/atualizar/route.ts', {
    '@/lib/supabase/server': { createClient: () => db, getAuthUser: async () => ({ data: { user: scenario.user ? { id: 'admin', email: 'user@example.test' } : null } }) },
    '@/lib/auth': auth,
    'next/server': { NextResponse: { json: (body, options) => Response.json(body, options) } },
  });
  const response = await route.DELETE(new Request('https://app.test/api/os/os-1/atualizar', { method: 'DELETE', headers: { origin: scenario.origin ?? 'https://app.test' } }), { params: { id: 'os-1' } });
  assert.equal(response.status, scenario.status);
  assert.equal(writes, scenario.writes);
  const body = await response.json();
  assert.equal(body.ok === true, scenario.status === 200);
  assert.ok(!JSON.stringify(body).includes('private detail'));
});
