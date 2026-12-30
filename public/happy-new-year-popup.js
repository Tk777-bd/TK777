(() => {
  let opened=false, initialHomeHandled=false, pendingShow=false;
  let lastToken=localStorage.getItem('tk777_token')||'', timer=null, homeObserver=null;
  function scheduleAfterHomeIsRendered(){
    pendingShow=true;
    const startDelay=()=>{
      if(!pendingShow||!document.getElementById('homeAnnouncementBar'))return false;
      if(homeObserver){homeObserver.disconnect();homeObserver=null;}
      if(timer)clearTimeout(timer);
      // Start the 2.05-second countdown only after the home page marker is in the DOM and painted.
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(!pendingShow||!document.getElementById('homeAnnouncementBar'))return;
        timer=setTimeout(()=>{timer=null;pendingShow=false;showPopup();},2050);
      }));
      return true;
    };
    if(startDelay())return;
    if(homeObserver)homeObserver.disconnect();
    homeObserver=new MutationObserver(()=>startDelay());
    homeObserver.observe(document.body,{childList:true,subtree:true});
  }
  async function showPopup(){
    if(!document.getElementById('homeAnnouncementBar')||opened||document.getElementById('tk777NewYearOverlay'))return;
    try{
      const response=await fetch('/api/happy-new-year-settings',{cache:'no-store'});
      if(!response.ok)return;
      const settings=await response.json();
      if(!settings.enabled||!document.getElementById('homeAnnouncementBar')||opened)return;
      opened=true;
      const style=document.createElement('style');
      style.id='tk777NewYearStyle';
      style.textContent=`
      #tk777NewYearOverlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:22px 14px;background:rgba(3,8,7,.16);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);opacity:0;overflow:hidden} #tk777NewYearOverlay:before{display:none!important;content:none!important}
      #tk777NewYearOverlay.show{animation:tk777NYFade .48s ease-out forwards}
      #tk777NewYearScroll{position:relative;width:min(78vw,330px);height:min(70dvh,500px);min-height:320px;max-height:82dvh;box-sizing:border-box;display:flex;flex-direction:column;align-items:stretch;filter:drop-shadow(0 16px 28px #0009) drop-shadow(0 0 10px #f6d77a) drop-shadow(0 0 26px #e8b94c99);transform:perspective(900px) rotateX(-18deg) scale(.82);transform-origin:center top;opacity:0}
      #tk777NewYearOverlay.show #tk777NewYearScroll{animation:tk777NYUnroll .95s cubic-bezier(.16,1,.3,1) forwards}
      #tk777NewYearOverlay.show .tk777-ny-rod{animation:tk777NYRodGlow 2.4s ease-in-out .8s infinite alternate}
      #tk777NewYearOverlay.show #tk777NewYearTitle{animation:tk777NYTitle .8s ease-out .45s both}
      #tk777NewYearOverlay.show #tk777NewYearSeal{animation:tk777NYSeal .7s cubic-bezier(.2,1.5,.4,1) 1s both}
      .tk777-ny-rod{position:relative;z-index:2;flex:0 0 22px;margin:0 7px;border:2px solid #7c4314;border-radius:12px;background:linear-gradient(180deg,#4b260d,#d69a43 23%,#f8d88a 48%,#a96820 72%,#48240d);box-shadow:inset 0 2px 3px #fff8,inset 0 -3px 4px #321300,0 0 0 2px #e9c16d,0 0 16px #f4ce75aa}
      .tk777-ny-rod:before,.tk777-ny-rod:after{content:"";position:absolute;top:50%;width:34px;height:34px;transform:translateY(-50%);border:2px solid #f3d28a;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff4c9 0 12%,#e7c477 22%,#a96820 48%,#4c260d 80%);box-shadow:inset 0 0 0 3px #d8b36b,0 2px 8px #321500,0 0 12px #f8d88a}
      .tk777-ny-rod:before{left:-13px}.tk777-ny-rod:after{right:-13px}
      #tk777NewYearPaper{position:relative;flex:1 1 auto;min-width:0;min-height:0;box-sizing:border-box;overflow:auto;padding:62px 17px 30px;text-align:center;color:#542c13;background:linear-gradient(135deg,#fff6df 0%,#f2dfb8 28%,#f8edcf 52%,#e8d1a2 78%,#f7e8c7 100%),repeating-linear-gradient(0deg,#f8edcf 0,#f8edcf 4px,#f0dfbd 5px,#f8edcf 9px);border:5px double #9b692d;border-radius:18px 9px 18px 9px;outline:0;box-shadow:inset 0 0 0 2px #fff8df,inset 0 0 0 6px #8b3d35,inset 0 0 0 9px #d8b66d,inset 0 0 0 12px #fff1d1,inset 0 0 34px #8a542b33,0 0 0 2px #69401e,0 0 0 5px #d8b66d,0 0 12px 3px #c8a35e}
      #tk777NewYearPaper:before{content:"";position:absolute;inset:10px;border:2px solid #b88a45;border-radius:10px;box-shadow:inset 0 0 0 3px #fff0d0,inset 0 0 0 4px #8b3d35;pointer-events:none;opacity:.98} #tk777NewYearPaper:after{content:"";position:absolute;top:24px;left:22%;right:22%;height:1px;background:linear-gradient(90deg,transparent,#9b692d 18%,#c6a15e 50%,#9b692d 82%,transparent);pointer-events:none} #tk777NewYearPaper:after{box-shadow:0 0 0 transparent}
      .tk777-ny-corner{position:absolute;z-index:3;width:76px;height:76px;pointer-events:none;opacity:1;filter:drop-shadow(0 1px 1px #fff0c8)}.tk777-ny-corner svg{display:block;width:100%;height:100%;overflow:visible}.tk777-ny-corner path{fill:none;stroke:#966326;stroke-width:1.45;stroke-linecap:round;stroke-linejoin:round}.tk777-ny-corner circle{fill:#d9b66c;stroke:#80501f;stroke-width:1.1}.tk777-ny-corner ellipse{fill:none;stroke:#a77a38;stroke-width:1.55}.tk777-ny-corner .leaf{fill:#c7a05b;stroke:#855b2b;stroke-width:.8}.tk777-ny-corner.tl{top:5px;left:5px}.tk777-ny-corner.tr{top:5px;right:5px;transform:scaleX(-1)}.tk777-ny-corner.br{bottom:5px;right:5px;transform:scale(-1)}.tk777-ny-corner.bl{bottom:5px;left:5px;transform:scaleY(-1)}
      #tk777NewYearTitle{position:relative;margin:0 0 20px;font:900 clamp(32px,8vw,46px)/1.05 Georgia,serif;letter-spacing:1.5px;color:#702b2b;text-shadow:1px 2px 0 #fff0cf,0 1px 2px #b98b4c}
      #tk777NewYearDivider{height:2px;width:72%;margin:0 auto 17px;background:linear-gradient(90deg,transparent,#a66b2a,#e3bd6c,#a66b2a,transparent)}
      #tk777NewYearMessage{position:relative;white-space:pre-wrap;overflow-wrap:anywhere;font:600 16px/1.8 Georgia,"Noto Serif Bengali",serif;color:#4d2b17}
      #tk777NewYearSeal{margin:19px auto 0;width:46px;height:46px;display:block;border:2px solid #a77a38;border-radius:50%;background:radial-gradient(circle,#f9edce 0 42%,#d5b16e 44% 49%,#8e5c2b 51% 55%,#ead5a6 57% 100%);box-shadow:inset 0 0 0 3px #fff3d6,0 0 0 2px #d1ad69,0 2px 5px #70431e}
      #tk777NewYearClose{position:absolute;z-index:6;right:-5px;top:-43px;width:34px;height:34px;display:grid;place-items:center;padding:0;border:0;border-radius:0;background:transparent;color:#fff;font:400 36px/34px Arial,sans-serif;text-align:center;transform:none;text-shadow:0 1px 5px #000;box-shadow:none;cursor:pointer;-webkit-tap-highlight-color:transparent} #tk777NewYearClose:active{transform:scale(.94)}
      @keyframes tk777NYFade{to{opacity:1}} @keyframes tk777NYStars{0%{opacity:0}100%{opacity:0}} @keyframes tk777NYTwinkle{0%{opacity:.45;text-shadow:0 0 3px #f5d58a}100%{opacity:1;text-shadow:0 0 12px #fff1a8,0 0 20px #e7b74f}}
      @keyframes tk777NYUnroll{0%{opacity:0;transform:perspective(900px) rotateX(-38deg) scaleY(.055);transform-origin:top center}28%{opacity:1;transform:perspective(900px) rotateX(-12deg) scaleY(.34);transform-origin:top center}72%{opacity:1;transform:perspective(900px) rotateX(4deg) scaleY(1.025);transform-origin:top center}88%{transform:perspective(900px) rotateX(-2deg) scaleY(.985);transform-origin:top center}100%{opacity:1;transform:perspective(900px) rotateX(0) scaleY(1);transform-origin:top center}}
      @keyframes tk777NYRodGlow{from{filter:brightness(1)}to{filter:brightness(1.28) drop-shadow(0 0 5px #f6d58a)}}
      @keyframes tk777NYTitle{0%{opacity:0;transform:translateY(12px) scale(.88)}100%{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes tk777NYSeal{0%{opacity:0;transform:rotate(-35deg) scale(.3)}100%{opacity:1;transform:rotate(0) scale(1)}}
      @media(max-width:380px){#tk777NewYearScroll{width:min(78vw,330px);height:min(68dvh,470px);min-height:300px}#tk777NewYearPaper{padding:58px 12px 24px}#tk777NewYearMessage{font-size:14px}.tk777-ny-rod{flex-basis:18px}}
      `;
      document.head.appendChild(style);
      const overlay=document.createElement('div');overlay.id='tk777NewYearOverlay';
      overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Happy New Year 2027');
      overlay.innerHTML='<div id="tk777NewYearScroll"><button id="tk777NewYearClose" type="button" aria-label="Close">×</button><div class="tk777-ny-rod" aria-hidden="true"></div><section id="tk777NewYearPaper"><i class="tk777-ny-corner tl" aria-hidden="true"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M5 49 C4 25 20 5 48 5 C60 5 68 10 74 18 M5 36 C16 35 24 26 25 12 M5 25 C15 23 19 16 18 7 M15 5 C16 18 25 25 38 25 M25 5 C27 16 36 21 48 20 M5 60 C22 60 31 48 37 35 C42 24 52 18 68 20 M15 72 C30 65 38 54 43 41 C48 29 58 25 75 29 M31 77 C42 67 47 55 51 45 C56 34 64 33 77 37 M8 15 C19 13 27 8 31 3 M12 43 C22 42 29 36 33 27"/><path class="leaf" d="M18 16 C9 11 8 6 10 3 C19 5 23 10 18 16Z M30 25 C22 20 21 15 24 12 C33 15 36 20 30 25Z M40 35 C32 30 32 25 35 22 C44 25 47 30 40 35Z M20 43 C12 38 12 33 15 30 C24 33 27 38 20 43Z M49 48 C42 42 43 37 47 34 C55 38 57 43 49 48Z M33 59 C25 54 25 49 29 46 C37 50 40 55 33 59Z M61 18 C57 10 60 6 64 5 C70 12 69 17 61 18Z"/><path d="M5 5 C10 8 12 12 12 17 M5 5 C9 4 13 4 17 5 M5 5 C4 9 4 13 5 17 M7 7 L13 13 M3 3 L8 3 M3 3 L3 8" /><circle cx="5" cy="5" r="2.3"/><circle cx="5" cy="5" r="4.5"/></svg></i><i class="tk777-ny-corner tr" aria-hidden="true"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M5 49 C4 25 20 5 48 5 C60 5 68 10 74 18 M5 36 C16 35 24 26 25 12 M5 25 C15 23 19 16 18 7 M15 5 C16 18 25 25 38 25 M25 5 C27 16 36 21 48 20 M5 60 C22 60 31 48 37 35 C42 24 52 18 68 20 M15 72 C30 65 38 54 43 41 C48 29 58 25 75 29 M31 77 C42 67 47 55 51 45 C56 34 64 33 77 37 M8 15 C19 13 27 8 31 3 M12 43 C22 42 29 36 33 27"/><path class="leaf" d="M18 16 C9 11 8 6 10 3 C19 5 23 10 18 16Z M30 25 C22 20 21 15 24 12 C33 15 36 20 30 25Z M40 35 C32 30 32 25 35 22 C44 25 47 30 40 35Z M20 43 C12 38 12 33 15 30 C24 33 27 38 20 43Z M49 48 C42 42 43 37 47 34 C55 38 57 43 49 48Z M33 59 C25 54 25 49 29 46 C37 50 40 55 33 59Z M61 18 C57 10 60 6 64 5 C70 12 69 17 61 18Z"/><path d="M5 5 C10 8 12 12 12 17 M5 5 C9 4 13 4 17 5 M5 5 C4 9 4 13 5 17 M7 7 L13 13 M3 3 L8 3 M3 3 L3 8" /><circle cx="5" cy="5" r="2.3"/><circle cx="5" cy="5" r="4.5"/></svg></i><i class="tk777-ny-corner br" aria-hidden="true"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M5 49 C4 25 20 5 48 5 C60 5 68 10 74 18 M5 36 C16 35 24 26 25 12 M5 25 C15 23 19 16 18 7 M15 5 C16 18 25 25 38 25 M25 5 C27 16 36 21 48 20 M5 60 C22 60 31 48 37 35 C42 24 52 18 68 20 M15 72 C30 65 38 54 43 41 C48 29 58 25 75 29 M31 77 C42 67 47 55 51 45 C56 34 64 33 77 37 M8 15 C19 13 27 8 31 3 M12 43 C22 42 29 36 33 27"/><path class="leaf" d="M18 16 C9 11 8 6 10 3 C19 5 23 10 18 16Z M30 25 C22 20 21 15 24 12 C33 15 36 20 30 25Z M40 35 C32 30 32 25 35 22 C44 25 47 30 40 35Z M20 43 C12 38 12 33 15 30 C24 33 27 38 20 43Z M49 48 C42 42 43 37 47 34 C55 38 57 43 49 48Z M33 59 C25 54 25 49 29 46 C37 50 40 55 33 59Z M61 18 C57 10 60 6 64 5 C70 12 69 17 61 18Z"/><path d="M5 5 C10 8 12 12 12 17 M5 5 C9 4 13 4 17 5 M5 5 C4 9 4 13 5 17 M7 7 L13 13 M3 3 L8 3 M3 3 L3 8" /><circle cx="5" cy="5" r="2.3"/><circle cx="5" cy="5" r="4.5"/></svg></i><i class="tk777-ny-corner bl" aria-hidden="true"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M5 49 C4 25 20 5 48 5 C60 5 68 10 74 18 M5 36 C16 35 24 26 25 12 M5 25 C15 23 19 16 18 7 M15 5 C16 18 25 25 38 25 M25 5 C27 16 36 21 48 20 M5 60 C22 60 31 48 37 35 C42 24 52 18 68 20 M15 72 C30 65 38 54 43 41 C48 29 58 25 75 29 M31 77 C42 67 47 55 51 45 C56 34 64 33 77 37 M8 15 C19 13 27 8 31 3 M12 43 C22 42 29 36 33 27"/><path class="leaf" d="M18 16 C9 11 8 6 10 3 C19 5 23 10 18 16Z M30 25 C22 20 21 15 24 12 C33 15 36 20 30 25Z M40 35 C32 30 32 25 35 22 C44 25 47 30 40 35Z M20 43 C12 38 12 33 15 30 C24 33 27 38 20 43Z M49 48 C42 42 43 37 47 34 C55 38 57 43 49 48Z M33 59 C25 54 25 49 29 46 C37 50 40 55 33 59Z M61 18 C57 10 60 6 64 5 C70 12 69 17 61 18Z"/><path d="M5 5 C10 8 12 12 12 17 M5 5 C9 4 13 4 17 5 M5 5 C4 9 4 13 5 17 M7 7 L13 13 M3 3 L8 3 M3 3 L3 8" /><circle cx="5" cy="5" r="2.3"/><circle cx="5" cy="5" r="4.5"/></svg></i><h2 id="tk777NewYearTitle">JOIN 2027</h2><div id="tk777NewYearDivider"></div><div id="tk777NewYearMessage"></div><div id="tk777NewYearSeal" aria-hidden="true"></div></section><div class="tk777-ny-rod" aria-hidden="true"></div></div>';
      overlay.querySelector('#tk777NewYearMessage').textContent=String(settings.message||'');
      overlay.querySelector('#tk777NewYearClose').addEventListener('click',closePopup);
      document.body.appendChild(overlay);
      requestAnimationFrame(()=>requestAnimationFrame(()=>overlay.classList.add('show')));
    }catch(_){opened=false;}
  }
  function closePopup(){document.getElementById('tk777NewYearOverlay')?.remove();opened=false;}
  const originalHome=window.home;
  if(typeof originalHome==='function'){
    window.home=function(...args){
      const result=originalHome.apply(this,args);
      const currentToken=localStorage.getItem('tk777_token')||'';
      const firstHome=!initialHomeHandled,successfulLogin=Boolean(currentToken&&currentToken!==lastToken);
      initialHomeHandled=true;lastToken=currentToken;
      if(firstHome||successfulLogin){
        pendingShow=true;
        if(timer){clearTimeout(timer);timer=null;}
        if(homeObserver){homeObserver.disconnect();homeObserver=null;}
        scheduleAfterHomeIsRendered();
      }
      return result;
    };
  }
})();