// Hero que se recolhe ao rolar (o CSS está em styles.css, 5.2).
// Quando a página sai do topo, o hero ganha a classe is-collapsed: a mídia de
// fundo deixa de ir de borda a borda e vira um quadro com margem. De volta ao
// topo, a classe sai e a mídia abre de novo. A animação é do CSS: aqui só entra
// a classe. A referência do efeito é o hero de lassie.ai.
// Sem este arquivo, a mídia fica sempre de borda a borda.

{
  const hero = document.querySelector(".hero");

  if (hero) {
    const COLLAPSE_AT = 96; // px de rolagem a partir dos quais a mídia se recolhe

    const update = () => hero.classList.toggle("is-collapsed", window.scrollY > COLLAPSE_AT);

    window.addEventListener("scroll", update, { passive: true });
    update();
  }
}
