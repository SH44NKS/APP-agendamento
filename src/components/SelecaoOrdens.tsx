"use client";

import { createContext, useContext, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Selection = {
  selected: string[];
  busy: boolean;
  toggle: (id: string) => void;
};
const Context = createContext<Selection | null>(null);

export function SelecaoOrdens({ ids, children }: { ids: string[]; children: React.ReactNode }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const router = useRouter();
  const active = selected.filter(id => ids.includes(id));

  async function remove() {
    if (lock.current || !active.length) return;
    if (!window.confirm(`Excluir definitivamente ${active.length} OS selecionada(s)? Elas deixarão de aparecer para os técnicos. Esta ação não pode ser desfeita.`)) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    const deleted: string[] = [];
    for (const id of active) {
      try {
        const response = await fetch(`/api/os/${encodeURIComponent(id)}/atualizar`, { method: "DELETE" });
        const body = await response.json();
        if (response.ok && body.ok === true) deleted.push(id);
      } catch { /* Preserve the remaining selection for review, without retrying. */ }
    }
    setSelected(current => current.filter(id => !deleted.includes(id)));
    const failed = active.length - deleted.length;
    setMessage(`${deleted.length} OS excluída(s).${failed ? ` ${failed} não tiveram a exclusão confirmada. Atualize e confira antes de tentar novamente.` : ""}`);
    router.refresh();
    setBusy(false);
    lock.current = false;
  }

  return <Context.Provider value={{ selected: active, busy, toggle: id => {
    if (!lock.current) setSelected(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  } }}>
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-base-border bg-white p-4" role="group" aria-label="Excluir várias ordens de serviço">
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="h-5 w-5" disabled={busy || !ids.length}
          ref={node => { if (node) node.indeterminate = active.length > 0 && active.length < ids.length; }}
          checked={ids.length > 0 && active.length === ids.length}
          onChange={event => setSelected(event.target.checked ? ids : [])} />
        Selecionar todas as OS filtradas ({ids.length})
      </label>
      <span className="text-sm" role="status">{active.length} selecionada(s)</span>
      <button type="button" className="btn-secondary" disabled={busy || !active.length} onClick={() => setSelected([])}>Limpar seleção</button>
      <button type="button" className="btn-secondary text-red-700" disabled={busy || !active.length} onClick={remove}>
        {busy ? "Excluindo…" : `Excluir selecionadas (${active.length})`}
      </button>
      {message && <p className="w-full text-sm" role="status">{message}</p>}
    </div>
    {children}
  </Context.Provider>;
}

export function OrdemSelecionavel({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  const selection = useContext(Context);
  return <div className="min-w-0">
    {selection && <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
      <input type="checkbox" className="h-5 w-5" checked={selection.selected.includes(id)} disabled={selection.busy}
        onChange={() => selection.toggle(id)} aria-label={`Selecionar OS de ${label}`} />
      Selecionar OS
    </label>}
    {children}
  </div>;
}
