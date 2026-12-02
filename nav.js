// Navegação fixa (o layout está em styles.css, 5.1).
// 1. Marca a barra com is-scrolled quando a página sai do topo: é o que faz ela
//    se recolher no bloco escuro flutuante. De volta ao topo, a classe sai e a
//    barra abre de novo, sem fundo, sobre o hero. Com data-nav-solid no HTML
//    (página de estudo de caso, que não tem hero), a classe fica sempre.
// 2. Abre e fecha o menu nas telas com menos de 1024px, onde os links ficam
//    recolhidos atrás do botão de menu. O menu fecha ao escolher um link, com
//    Esc, ao clicar fora da barra e quando a janela passa para a largura em que
//    os links cabem na barra.
// A barra é sempre escura (.surface-dark no HTML). Até 02/12/2026 este arquivo
// trocava a superfície dela conforme a seção por baixo; com o bloco escuro
// flutuante isso deixou de existir.
// Sem este arquivo, a barra fica o tempo todo no bloco escuro, e nas telas com
// menos de 1024px ela não fica fixa e os links aparecem todos.

{
  const bar = document.querySelector("[data-nav]");

  if (bar) {
    const SCROLLED_PX = 8; // no topo a barra fica aberta e sem fundo, sobre o vídeo do hero

    // Numa página sem hero por trás da barra (a de estudo de caso), o HTML traz
    // data-nav-solid e a barra fica no bloco escuro o tempo todo
    const solid = bar.hasAttribute("data-nav-solid");

    const update = () => {
      bar.classList.toggle("is-scrolled", solid || window.scrollY > SCROLLED_PX);
    };

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("load", update);
    update();

    const toggle = bar.querySelector("[data-nav-toggle]");

    if (toggle) {
      const wide = window.matchMedia("(min-width: 1024px)");
      const isOpen = () => bar.classList.contains("is-open");

      const setOpen = (open) => {
        bar.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      };

      toggle.addEventListener("click", () => setOpen(!isOpen()));

      bar.addEventListener("click", (event) => {
        if (event.target.closest("a")) setOpen(false);
      });

      document.addEventListener("click", (event) => {
        if (isOpen() && !bar.contains(event.target)) setOpen(false);
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && isOpen()) {
          setOpen(false);
          toggle.focus();
        }
      });

      wide.addEventListener("change", () => setOpen(false));
    }
  }
}
