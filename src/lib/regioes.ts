function normalizarLocal(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim().replace(/\s+/g, " ");
}

export function correspondeRegiao(local: string | null | undefined, regiao = "") {
  const termo = normalizarLocal(regiao);
  return !termo || normalizarLocal(local ?? "").includes(termo);
}

export function localidadesDasOrdens(ordens: { local?: string | null }[]) {
  const locais = new Map<string, string>();
  for (const ordem of ordens) {
    const local = ordem.local?.trim();
    if (local && !locais.has(normalizarLocal(local))) locais.set(normalizarLocal(local), local);
  }
  return [...locais.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}
