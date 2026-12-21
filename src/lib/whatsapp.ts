export function criarIntentWhatsApp(urlWeb: string, pacote: string) {
  const url = new URL(urlWeb);
  const numero = url.pathname.split("/").filter(Boolean).at(-1) ?? "";
  const texto = url.searchParams.get("text") ?? "";
  const destinatario = numero ? `phone=${encodeURIComponent(numero)}&` : "";
  return `intent://send?${destinatario}text=${encodeURIComponent(texto)}#Intent;scheme=whatsapp;package=${pacote};S.browser_fallback_url=${encodeURIComponent(urlWeb)};end`;
}
