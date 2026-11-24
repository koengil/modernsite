// Vídeo de fundo do hero.
// O <video> não tem autoplay no HTML: é este arquivo que dá o play. Assim fica só
// o poster (o primeiro quadro do vídeo):
// - para quem pede movimento reduzido ou economia de dados;
// - se o navegador recusar o play (modo de economia de bateria, por exemplo);
// - sem este arquivo.
// O vídeo pausa fora da tela e com a aba escondida.

{
  const video = document.querySelector("[data-hero-video]");

  if (video) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    let onScreen = true;

    const sync = () => {
      if (reduced.matches || saveData || !onScreen || document.hidden) {
        video.pause();
        return;
      }
      video.muted = true; // os navegadores só tocam sozinhos um vídeo sem som
      video.play().catch(() => {});
    };

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        sync();
      }).observe(video);
    }

    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    sync();
  }
}
