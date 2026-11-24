// Entrada ao rolar: cada elemento com data-reveal ganha a classe is-revealed
// quando entra na tela, uma vez só. A animação em si está em styles.css (5.4):
// aqui só entra a classe.
// Quem pede movimento reduzido não vê animação (a regra está no CSS).
// Sem este arquivo, os elementos com data-reveal não aparecem.

{
  const items = document.querySelectorAll("[data-reveal]");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Entrou na tela, ou já ficou para cima dela (página aberta no meio)
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      // Só dispara com o elemento um pouco dentro da tela, não na primeira linha
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
    );

    for (const item of items) observer.observe(item);
  } else {
    for (const item of items) item.classList.add("is-revealed");
  }
}
