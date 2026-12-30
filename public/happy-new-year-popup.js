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
      #tk777NewYearOverlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:22px 14px;background:radial-gradient(ellipse at 50% 45%,rgba(210,166,72,.12),transparent 68%),rgba(3,8,7,.30);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);opacity:0;overflow:hidden} #tk777NewYearOverlay:before{content:"";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(3px 3px at 8% 18%,#fff9d7 45%,transparent 100%),radial-gradient(2px 2px at 82% 13%,#ffe7a0 45%,transparent 100%),radial-gradient(2px 2px at 68% 78%,#fff 45%,transparent 100%),radial-gradient(3px 3px at 21% 82%,#f8d47b 45%,transparent 100%),radial-gradient(2px 2px at 91% 57%,#fff4c2 45%,transparent 100%),radial-gradient(ellipse at 50% 50%,#f4c95b20,transparent 55%);background-size:100% 100%;animation:tk777NYStars 2.2s ease-in-out infinite alternate;opacity:.85}
      #tk777NewYearOverlay.show{animation:tk777NYFade .48s ease-out forwards}
      #tk777NewYearScroll{position:relative;width:min(78vw,330px);height:min(82dvh,600px);min-height:360px;max-height:82dvh;box-sizing:border-box;display:flex;flex-direction:column;align-items:stretch;filter:drop-shadow(0 16px 28px #0009) drop-shadow(0 0 10px #f6d77a) drop-shadow(0 0 26px #e8b94c99);transform:perspective(900px) rotateX(-18deg) scale(.82);transform-origin:center top;opacity:0}
      #tk777NewYearOverlay.show #tk777NewYearScroll{animation:tk777NYUnroll .95s cubic-bezier(.16,1,.3,1) forwards}
      #tk777NewYearOverlay.show .tk777-ny-rod{animation:tk777NYRodGlow 2.4s ease-in-out .8s infinite alternate}
      #tk777NewYearOverlay.show #tk777NewYearTitle{animation:tk777NYTitle .8s ease-out .45s both}
      #tk777NewYearOverlay.show #tk777NewYearSeal{animation:tk777NYSeal .7s cubic-bezier(.2,1.5,.4,1) 1s both}
      .tk777-ny-rod{position:relative;z-index:2;flex:0 0 22px;margin:0 7px;border:2px solid #7c4314;border-radius:12px;background:linear-gradient(180deg,#4b260d,#d69a43 23%,#f8d88a 48%,#a96820 72%,#48240d);box-shadow:inset 0 2px 3px #fff8,inset 0 -3px 4px #321300,0 0 0 2px #e9c16d,0 0 16px #f4ce75aa}
      .tk777-ny-rod:before,.tk777-ny-rod:after{content:"";position:absolute;top:50%;width:30px;height:30px;transform:translateY(-50%);border:2px solid #f3d28a;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff0b2,#b87827 48%,#4c260d 80%);box-shadow:0 2px 8px #321500,0 0 12px #f8d88a}
      .tk777-ny-rod:before{left:-13px}.tk777-ny-rod:after{right:-13px}
      #tk777NewYearPaper{position:relative;flex:1 1 auto;min-width:0;min-height:0;box-sizing:border-box;overflow:auto;padding:62px 17px 30px;text-align:center;color:#542c13;background:radial-gradient(ellipse at 50% 10%,#fff9e8 0,#f7e4bd 48%,#e8c98f 100%),repeating-linear-gradient(0deg,#f8ebcf 0,#f8ebcf 3px,#f1dfb8 4px,#f8ebcf 7px);border:5px double #bd8736;border-radius:18px 9px 18px 9px;outline:0;box-shadow:inset 0 0 0 2px #fff8df,inset 0 0 0 6px #1d5368,inset 0 0 0 9px #e6c477,inset 0 0 0 12px #fff1d1,inset 0 0 34px #8a542b55,0 0 0 2px #69401e,0 0 0 5px #e7c477,0 0 18px 5px #f5d98b,0 0 38px 8px #d5a64aaa}
      #tk777NewYearPaper:before{content:"";position:absolute;inset:10px;border:2px solid transparent;border-image:linear-gradient(135deg,#a72f35,#d6aa4c,#245b77,#d6aa4c,#28734e,#d6aa4c,#713b83) 1;box-shadow:inset 0 0 0 3px #fff0d0,inset 0 0 0 4px #bd8736;pointer-events:none;opacity:.98} #tk777NewYearPaper:after{content:"✦　◆　✧　◆　✦";position:absolute;top:13px;left:0;right:0;color:#a77a32;font:700 13px Georgia;letter-spacing:5px;text-shadow:0 0 7px #fff0a8,0 1px 2px #6d421c;pointer-events:none;animation:tk777NYTwinkle 1.8s ease-in-out infinite alternate}
      .tk777-ny-corner{position:absolute;z-index:2;width:32px;height:32px;display:grid;place-items:center;color:#d4a64b;font:700 29px/1 Georgia,serif;text-shadow:0 0 2px #fff8dc,0 0 7px currentColor,0 0 13px #c99a42;pointer-events:none;filter:drop-shadow(0 1px 1px #4a2b16)}.tk777-ny-corner.tl{top:7px;left:7px;color:#a52d39;transform:rotate(0deg)}.tk777-ny-corner.tr{top:7px;right:7px;color:#245b86;transform:rotate(90deg)}.tk777-ny-corner.br{bottom:7px;right:7px;color:#28734e;transform:rotate(180deg)}.tk777-ny-corner.bl{bottom:7px;left:7px;color:#71418b;transform:rotate(270deg)}
      #tk777NewYearTitle{position:relative;margin:0 0 20px;font:900 clamp(32px,8vw,46px)/1.05 Georgia,serif;letter-spacing:1.5px;color:#74252a;text-shadow:1px 2px 0 #fff0b6,0 0 8px #fff0a8,0 0 18px #d5a14d,0 0 28px #e8b94c}
      #tk777NewYearDivider{height:2px;width:72%;margin:0 auto 17px;background:linear-gradient(90deg,transparent,#a66b2a,#e3bd6c,#a66b2a,transparent)}
      #tk777NewYearMessage{position:relative;white-space:pre-wrap;overflow-wrap:anywhere;font:600 16px/1.8 Georgia,"Noto Serif Bengali",serif;color:#4d2b17}
      #tk777NewYearSeal{margin:19px auto 0;width:58px;height:58px;display:grid;place-items:center;border:0;border-radius:50%;background:radial-gradient(circle,#fff8d8 0,#e9bd61 38%,#9a5d19 70%,transparent 72%);color:#fff2ae;font:700 42px Georgia;text-shadow:0 0 5px #fff,0 0 12px #ffd65e,0 0 24px #e0a52e;filter:drop-shadow(0 0 8px #f3c85b)}
      #tk777NewYearClose{position:absolute;z-index:6;right:12px;top:12px;width:38px;height:38px;display:grid;place-items:center;padding:0;border:2px solid #f5d98e;border-radius:50%;background:radial-gradient(circle at 32% 25%,#a83a2b,#681810 72%);color:#fff8e8;font:400 25px/1 Arial,sans-serif;text-align:center;transform:none;box-shadow:0 0 0 3px #8b5a2380,0 0 14px #e5ba60aa,0 3px 8px #321000;cursor:pointer;-webkit-tap-highlight-color:transparent} #tk777NewYearClose:active{transform:scale(.94)}
      @keyframes tk777NYFade{to{opacity:1}} @keyframes tk777NYStars{0%{opacity:.28;filter:brightness(.85)}100%{opacity:1;filter:brightness(2.1) drop-shadow(0 0 5px #ffe9a1)}} @keyframes tk777NYTwinkle{0%{opacity:.45;text-shadow:0 0 3px #f5d58a}100%{opacity:1;text-shadow:0 0 12px #fff1a8,0 0 20px #e7b74f}}
      @keyframes tk777NYUnroll{0%{opacity:0;transform:perspective(900px) rotateX(-38deg) scaleY(.055);transform-origin:top center}28%{opacity:1;transform:perspective(900px) rotateX(-12deg) scaleY(.34);transform-origin:top center}72%{opacity:1;transform:perspective(900px) rotateX(4deg) scaleY(1.025);transform-origin:top center}88%{transform:perspective(900px) rotateX(-2deg) scaleY(.985);transform-origin:top center}100%{opacity:1;transform:perspective(900px) rotateX(0) scaleY(1);transform-origin:top center}}
      @keyframes tk777NYRodGlow{from{filter:brightness(1)}to{filter:brightness(1.28) drop-shadow(0 0 5px #f6d58a)}}
      @keyframes tk777NYTitle{0%{opacity:0;transform:translateY(12px) scale(.88)}100%{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes tk777NYSeal{0%{opacity:0;transform:rotate(-35deg) scale(.3)}100%{opacity:1;transform:rotate(0) scale(1)}}
      @media(max-width:380px){#tk777NewYearScroll{width:min(78vw,330px);height:min(82dvh,560px);min-height:330px}#tk777NewYearPaper{padding:58px 12px 24px}#tk777NewYearMessage{font-size:14px}.tk777-ny-rod{flex-basis:18px}}
      `;
      document.head.appendChild(style);
      const overlay=document.createElement('div');overlay.id='tk777NewYearOverlay';
      overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Happy New Year 2027');
      overlay.innerHTML='<div id="tk777NewYearScroll"><div class="tk777-ny-rod" aria-hidden="true"></div><section id="tk777NewYearPaper"><i class="tk777-ny-corner tl" aria-hidden="true">❧</i><i class="tk777-ny-corner tr" aria-hidden="true">❧</i><i class="tk777-ny-corner br" aria-hidden="true">❧</i><i class="tk777-ny-corner bl" aria-hidden="true">❧</i><button id="tk777NewYearClose" type="button" aria-label="Close">×</button><h2 id="tk777NewYearTitle">JOIN 2027</h2><div id="tk777NewYearDivider"></div><div id="tk777NewYearMessage"></div><div id="tk777NewYearSeal" aria-hidden="true">✦</div></section><div class="tk777-ny-rod" aria-hidden="true"></div></div>';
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