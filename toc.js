// Índice lateral da página de estudo de caso (o layout está em styles.css, 5.5d).
// O índice é o <nav> marcado com data-toc: cada link dele aponta para uma seção
// da página (#client, #approach, #outcomes). Este arquivo marca com
// aria-current="location" o link da seção que está sendo lida, e o CSS o
// destaca. A seção lida é a que cruza uma linha a 35% da altura da janela;
// depois da última, o link dela continua marcado.
// Sem este arquivo, os links do índice funcionam como âncoras comuns e nenhum
// fica destacado.

{
  // ---- Ajustes ---------------------------------------------------------------
  const SETTINGS = {
    readLine: 35, // altura da linha de leitura, em % da altura da janela, a partir do topo
  };

  const toc = document.querySelector("[data-toc]");

  if (toc && "IntersectionObserver" in window) {
    const links = [...toc.querySelectorAll('a[href^="#"]')];
    const linkOf = new Map();

    for (const link of links) {
      const section = document.getElementById(link.hash.slice(1));
      if (section) linkOf.set(section, link);
    }

    const setCurrent = (current) => {
      for (const link of links) {
        if (link === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    };

    // A área observada é só a linha de leitura: uma seção "entra" quando a cruza
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(linkOf.get(entry.target));
        }
      },
      { rootMargin: `-${SETTINGS.readLine}% 0px -${100 - SETTINGS.readLine}% 0px` },
    );

    for (const section of linkOf.keys()) observer.observe(section);
  }
}
