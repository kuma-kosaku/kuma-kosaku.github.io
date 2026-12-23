'use strict';
{
  document.addEventListener("DOMContentLoaded", () => {
    const target = document.getElementById("header");
    if (!target) return;

    // 現在のページの階層に応じて相対パスを決める
    const isSubPage =
      window.location.pathname.includes("/tool/") ||
      window.location.pathname.includes("/sandbox/") ||
      window.location.pathname.includes("/work/");
    const assetsPath = isSubPage ? "../assets/" : "./assets/";
    const headerPath = `${assetsPath}header.html`;

    fetch(headerPath)
      .then(res => res.text())
      .then(html => {
        target.innerHTML = html;

        // ホームリンク設定
        const homeLink = document.getElementById('home-link');
        if (homeLink) {
          homeLink.href = isSubPage
            ? "../index.html"
            : "./index.html";
        }

        const bearImage = document.getElementById("header-bear");
        if (bearImage) {
          const bearImages = ["bear_01.png", "bear_02.png", "bear_03.png"];
          let currentIndex = Math.floor(Math.random() * bearImages.length);
          const showBear = () => {
            bearImage.src = `${assetsPath}img/${bearImages[currentIndex]}`;
          };

          showBear();
          window.setInterval(() => {
            let nextIndex;
            do {
              nextIndex = Math.floor(Math.random() * bearImages.length);
            } while (nextIndex === currentIndex);
            currentIndex = nextIndex;
            showBear();
          }, 1000);
        }
      })
      .catch(err => console.error("ヘッダー読み込み失敗", err));
  });
}
