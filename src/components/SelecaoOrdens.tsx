"use client";

import { createContext, useContext, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Selection = {
  selected: string[];
  busy: boolean;
  toggle: (id: string) => void;
};
const Context = createContext<Selection | null>(null);

type OrderPreview = { id: string; name: string; vehicle: string };

export function SelecaoOrdens({ orders, children }: { orders: OrderPreview[]; children: React.ReactNode }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [review, setReview] = useState<OrderPreview[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const router = useRouter();
  const ids = orders.map(order => order.id);
  const selectedIds = new Set(selected);
  const active = ids.filter(id => selectedIds.has(id));
  const activeIds = new Set(active);
  const reviewedIds = review.filter(order => activeIds.has(order.id)).map(order => order.id);

  function toggle(id: string) {
    if (!lock.current) {
      setSelected(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
    }
  }

  function openReview() {
    if (lock.current || !active.length || !dialog.current) return;
    setReview(orders.filter(order => selectedIds.has(order.id)));
    dialog.current.showModal();
  }

  async function remove() {
    if (lock.current || !dialog.current?.open || !reviewedIds.length) return;
    lock.current = true;
    dialog.current.close();
    setBusy(true);
    setMessage("");
    const deleted: string[] = [];
    for (const id of reviewedIds) {
      try {
        const response = await fetch(`/api/os/${encodeURIComponent(id)}/atualizar`, { method: "DELETE" });
        const body = await response.json();
        if (response.ok && body.ok === true) deleted.push(id);
      } catch { /* Preserve the remaining selection for review, without retrying. */ }
    }
    setSelected(current => current.filter(id => !deleted.includes(id)));
    const failed = reviewedIds.length - deleted.length;
    setMessage(`${deleted.length} OS excluída(s).${failed ? ` ${failed} não tiveram a exclusão confirmada. Atualize e confira antes de tentar novamente.` : ""}`);
    router.refresh();
    setBusy(false);
    lock.current = false;
  }

  return <Context.Provider value={{ selected: active, busy, toggle }}>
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
      <button type="button" className="btn-secondary text-red-700" disabled={busy || !active.length} onClick={openReview}>
        {busy ? "Excluindo…" : `Excluir selecionadas (${active.length})`}
      </button>
      {message && <p className="w-full text-sm" role="status">{message}</p>}
    </div>
    {children}
    <dialog
      ref={dialog}
      onClose={() => setReview([])}
      aria-labelledby="excluir-ordens-titulo"
      aria-describedby="excluir-ordens-aviso"
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-base-border bg-white p-0 text-inherit shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[85dvh] flex-col p-5">
        <h2 id="excluir-ordens-titulo" className="text-lg font-bold">Confira as OS antes de excluir</h2>
        <p id="excluir-ordens-aviso" className="mt-1 text-sm text-ink-muted" aria-live="polite">
          {reviewedIds.length === 0 ? "Nenhuma OS selecionada para exclusão."
            : reviewedIds.length === 1 ? "1 OS será excluída definitivamente."
            : `${reviewedIds.length} OS serão excluídas definitivamente.`}
        </p>
        <ul aria-label="Ordens em revisão" className="my-4 min-h-0 divide-y divide-base-border overflow-y-auto rounded-lg border border-base-border">
          {review.map(order => (
            <li key={order.id}>
              <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0"
                  checked={activeIds.has(order.id)}
                  disabled={busy}
                  onChange={() => toggle(order.id)}
                />
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <strong className="min-w-0 break-words">{order.name?.trim() || "Cliente não informado"}</strong>
                  <span className="break-all font-mono text-xs text-ink-muted">{order.vehicle?.trim() || "Sem placa ou chassi"}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-secondary" autoFocus onClick={() => dialog.current?.close()}>Cancelar</button>
          <button type="button" className="btn-secondary text-red-700" disabled={busy || !reviewedIds.length} onClick={remove}>Confirmar exclusão</button>
        </div>
      </div>
    </dialog>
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
