(() => {
  let opened = false;
  let initialHomeHandled = false;
  let lastToken = localStorage.getItem('tk777_token') || '';
  let welcomeTimer = null;

  function showTk777WelcomePopup() {
    // Never display the welcome popup on member, game, or other inner pages.
    if (!document.getElementById('homeAnnouncementBar')) return;
    if (opened || document.getElementById('tk777WelcomeOverlay')) return;
    opened = true;

    const image = new Image();
    image.onload = () => {
      if (!document.getElementById('homeAnnouncementBar') ||
          document.getElementById('tk777WelcomeOverlay')) {
        opened = false;
        return;
      }

      const style = document.createElement('style');
      style.textContent = `
        #tk777WelcomeOverlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:34px;background:rgba(0,0,0,.28);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);opacity:0}
        #tk777WelcomeOverlay.tk777-welcome-show{animation:tk777WelcomeFade .45s ease-out forwards}
        #tk777WelcomeFrame{position:relative;width:min(78vw,330px);max-height:82dvh;border:3px solid #f4c542;background:#090909;box-shadow:0 0 18px #f6c94b88,0 12px 45px #000b;line-height:0;transform:scale(.12);opacity:0;transform-origin:center;will-change:transform,opacity}
        #tk777WelcomeOverlay.tk777-welcome-show #tk777WelcomeFrame{animation:tk777WelcomePop 1.15s cubic-bezier(.16,1,.3,1) forwards}
        #tk777WelcomeImage{display:block;width:100%;height:auto;max-height:calc(82dvh - 6px);object-fit:contain}
        #tk777WelcomeDepositHotspot{position:absolute;left:4%;bottom:3.5%;width:92%;height:13%;border:0;background:transparent;padding:0;cursor:pointer;z-index:1}
        #tk777WelcomeClose{position:absolute;right:-5px;top:-43px;width:34px;height:34px;border:0;border-radius:0;background:transparent;color:#fff;font:400 36px/34px Arial,sans-serif;display:grid;place-items:center;text-shadow:0 1px 5px #000;cursor:pointer;z-index:2;padding:0;box-shadow:none}
        @keyframes tk777WelcomeFade{from{opacity:0}to{opacity:1}}
        @keyframes tk777WelcomePop{0%{opacity:0;transform:scale(.12)}58%{opacity:1;transform:scale(1.07)}78%{transform:scale(.97)}100%{opacity:1;transform:scale(1)}}
      `;
      document.head.appendChild(style);

      const overlay = document.createElement('div');
      overlay.id = 'tk777WelcomeOverlay';
      overlay.setAttribute('role','dialog');
      overlay.setAttribute('aria-modal','true');
      overlay.setAttribute('aria-label','TK777 Welcome Bonus');
      overlay.innerHTML = '<div id="tk777WelcomeFrame"><button id="tk777WelcomeClose" type="button" aria-label="Close">×</button><img id="tk777WelcomeImage" alt="TK777 Welcome Bonus" /><button id="tk777WelcomeDepositHotspot" type="button" aria-label="Deposit"></button></div>';
      overlay.querySelector('#tk777WelcomeImage').src = image.src;
      document.body.appendChild(overlay);

      const frame = document.getElementById('tk777WelcomeFrame');
      frame.addEventListener('click', event => {
        if (!event.target.closest('#tk777WelcomeDepositHotspot, #tk777WelcomeClose')) {
          event.preventDefault();
          event.stopPropagation();
        }
      });
      overlay.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
      });

      document.getElementById('tk777WelcomeDepositHotspot').addEventListener('click', () => {
        closeTk777WelcomePopup();
        if (typeof window.depositPage === 'function') window.depositPage();
        else if (typeof window.showAuth === 'function') window.showAuth();
      });
      document.getElementById('tk777WelcomeClose').addEventListener('click', closeTk777WelcomePopup);

      requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add('tk777-welcome-show')));
    };
    image.onerror = () => { opened = false; };
    image.src = '/file_00000000f2fc81f490d89f7a43bc5221.png';
  }

  window.closeTk777WelcomePopup = function() {
    const overlay = document.getElementById('tk777WelcomeOverlay');
    if (overlay) overlay.remove();
    opened = false;
  };

  // Show once on the first home render after a full page load, and once again
  // only when a guest successfully logs in. Ordinary SPA navigation is ignored.
  const originalHome = window.home;
  if (typeof originalHome === 'function') {
    window.home = function(...args) {
      const result = originalHome.apply(this,args);
      const currentToken = localStorage.getItem('tk777_token') || '';
      const firstHomeAfterLoad = !initialHomeHandled;
      const successfulLogin = Boolean(currentToken && currentToken !== lastToken);
      initialHomeHandled = true;
      lastToken = currentToken;

      if (firstHomeAfterLoad || successfulLogin) {
        if (welcomeTimer) window.clearTimeout(welcomeTimer);
        welcomeTimer = window.setTimeout(() => {
          welcomeTimer = null;
          showTk777WelcomePopup();
        }, 1500);
      }
      return result;
    };
  }
})();