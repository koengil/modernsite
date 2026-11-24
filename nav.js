// Navegação fixa (o layout está em styles.css, 5.1).
// 1. Marca a barra com is-scrolled quando a página sai do topo: é o que faz
//    aparecer o fundo desfocado.
// 2. Troca a superfície da barra conforme a seção que está por baixo dela: se a
//    linha do meio da barra cai sobre uma seção escura (.surface-dark), a barra
//    fica com .surface-dark; senão perde a classe e usa as cores claras da página.
// 3. Abre e fecha o menu nas telas com menos de 1024px, onde os links ficam
//    recolhidos atrás do botão de menu. O menu fecha ao escolher um link, com
//    Esc, ao clicar fora da barra e quando a janela passa para a largura em que
//    os links cabem na barra.
// Sem este arquivo, a barra fica sempre escura, com o fundo desfocado à mostra,
// e nas telas com menos de 1024px ela não fica fixa e os links aparecem todos.

{
  const bar = document.querySelector("[data-nav]");

  if (bar) {
    const SCROLLED_PX = 8; // o vídeo do hero começa 8px abaixo da barra
    const row = bar.querySelector(".nav__brand") || bar; // dá o meio da barra mesmo com o menu aberto
    const darkAreas = [...document.querySelectorAll(".surface-dark")].filter((area) => !bar.contains(area)); // contains inclui a própria barra

    const update = () => {
      bar.classList.toggle("is-scrolled", window.scrollY > SCROLLED_PX);

      const rowBox = row.getBoundingClientRect();
      const middle = rowBox.top + rowBox.height / 2;
      const overDark = darkAreas.some((area) => {
        const box = area.getBoundingClientRect();
        return box.top <= middle && box.bottom > middle;
      });
      bar.classList.toggle("surface-dark", overDark);
    };

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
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
