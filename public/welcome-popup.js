(() => {
  let opened = false;

  function showTk777WelcomePopup() {
    if (opened || document.getElementById('tk777WelcomeOverlay')) return;
    opened = true;

    fetch('/welcome-popup.jpg.b64', {cache:'force-cache'})
      .then(response => {
        if (!response.ok) throw new Error('Welcome image unavailable');
        return response.text();
      })
      .then(encoded => {
        const style = document.createElement('style');
        style.textContent = `
          #tk777WelcomeOverlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:22px;background:rgba(0,0,0,.82);animation:tk777WelcomeFade .22s ease-out}
          #tk777WelcomeFrame{position:relative;width:min(88vw,380px);max-height:88dvh;border:3px solid #f4c542;background:#090909;box-shadow:0 0 18px #f6c94b88,0 12px 45px #000b;line-height:0}
          #tk777WelcomeImage{display:block;width:100%;height:auto;max-height:calc(88dvh - 6px);object-fit:contain;cursor:pointer}
          #tk777WelcomeClose{position:absolute;right:-15px;top:-15px;width:36px;height:36px;border:2px solid #f6d66c;border-radius:50%;background:#17120a;color:#fff;font:700 27px/28px Arial,sans-serif;display:grid;place-items:center;box-shadow:0 2px 12px #000b;cursor:pointer;z-index:2;padding:0}
          @keyframes tk777WelcomeFade{from{opacity:0}to{opacity:1}}
        `;
        document.head.appendChild(style);

        const overlay = document.createElement('div');
        overlay.id = 'tk777WelcomeOverlay';
        overlay.setAttribute('role','dialog');
        overlay.setAttribute('aria-modal','true');
        overlay.setAttribute('aria-label','TK777 Welcome Bonus');
        overlay.innerHTML = '<div id="tk777WelcomeFrame"><button id="tk777WelcomeClose" type="button" aria-label="Close">×</button><img id="tk777WelcomeImage" alt="TK777 Welcome Bonus" /></div>';
        document.body.appendChild(overlay);

        const image = document.getElementById('tk777WelcomeImage');
        image.src = 'data:image/jpeg;base64,' + encoded.trim();
        image.addEventListener('click', () => {
          closeTk777WelcomePopup();
          if (typeof window.depositPage === 'function') window.depositPage();
          else if (typeof window.showAuth === 'function') window.showAuth();
        });
        document.getElementById('tk777WelcomeClose').addEventListener('click', closeTk777WelcomePopup);
        overlay.addEventListener('click', event => {
          if (event.target === overlay) closeTk777WelcomePopup();
        });
      })
      .catch(() => { opened = false; });
  }

  window.closeTk777WelcomePopup = function() {
    const overlay = document.getElementById('tk777WelcomeOverlay');
    if (overlay) overlay.remove();
  };

  ['home','showAuth'].forEach(name => {
    const original = window[name];
    if (typeof original !== 'function') return;
    window[name] = function(...args) {
      const result = original.apply(this,args);
      showTk777WelcomePopup();
      return result;
    };
  });
})();