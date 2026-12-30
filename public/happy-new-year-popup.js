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
      #tk777NewYearOverlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:24px 18px;background:rgba(4,10,8,.68);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0}
      #tk777NewYearOverlay.show{animation:tk777NYFade .48s ease-out forwards}
      #tk777NewYearScroll{position:relative;width:min(90vw,430px);max-height:84dvh;display:flex;align-items:stretch;filter:drop-shadow(0 14px 26px #000b);transform:perspective(900px) rotateX(-18deg) scale(.82);transform-origin:center top;opacity:0}
      #tk777NewYearOverlay.show #tk777NewYearScroll{animation:tk777NYUnroll .95s cubic-bezier(.16,1,.3,1) forwards}
      #tk777NewYearOverlay.show .tk777-ny-rod{animation:tk777NYRodGlow 2.4s ease-in-out .8s infinite alternate}
      #tk777NewYearOverlay.show #tk777NewYearTitle{animation:tk777NYTitle .8s ease-out .45s both}
      #tk777NewYearOverlay.show #tk777NewYearSeal{animation:tk777NYSeal .7s cubic-bezier(.2,1.5,.4,1) 1s both}
      .tk777-ny-rod{position:relative;z-index:2;flex:0 0 22px;border:2px solid #7c4314;border-radius:12px;background:linear-gradient(90deg,#4b260d,#d69a43 23%,#f8d88a 48%,#a96820 72%,#48240d);box-shadow:inset 2px 0 3px #fff8,inset -3px 0 4px #321300,0 0 0 2px #e9c16d}
      .tk777-ny-rod:before,.tk777-ny-rod:after{content:"";position:absolute;left:50%;width:32px;height:32px;transform:translateX(-50%);border:2px solid #f3d28a;border-radius:50% 50% 42% 42%;background:radial-gradient(circle at 35% 30%,#fff0b2,#b87827 48%,#4c260d 80%);box-shadow:0 2px 5px #321500}
      .tk777-ny-rod:before{top:-12px}.tk777-ny-rod:after{bottom:-12px}
      #tk777NewYearPaper{position:relative;flex:1;min-width:0;max-height:84dvh;overflow:auto;padding:30px 20px 26px;text-align:center;color:#542c13;background:repeating-linear-gradient(0deg,#f8e7bd 0,#f8e7bd 3px,#f3dfad 4px,#f8e7bd 7px);border-top:3px solid #d6a34e;border-bottom:3px solid #d6a34e;box-shadow:inset 0 0 22px #a36a2d55,inset 0 0 0 5px #fff4d1}
      #tk777NewYearPaper:before{content:"";position:absolute;inset:9px;border:1px solid #b9853e;pointer-events:none}
      #tk777NewYearTitle{position:relative;margin:0 0 16px;font:900 clamp(31px,8vw,45px)/1.05 Georgia,serif;letter-spacing:1px;color:#8c1d16;text-shadow:1px 2px 0 #f6d78b,0 0 10px #d5a14d}
      #tk777NewYearDivider{height:2px;width:72%;margin:0 auto 17px;background:linear-gradient(90deg,transparent,#a66b2a,#e3bd6c,#a66b2a,transparent)}
      #tk777NewYearMessage{position:relative;white-space:pre-wrap;overflow-wrap:anywhere;font:600 16px/1.8 Georgia,"Noto Serif Bengali",serif;color:#4d2b17}
      #tk777NewYearSeal{margin:19px auto 0;width:48px;height:48px;display:grid;place-items:center;border:3px double #f6d68b;border-radius:50%;background:radial-gradient(circle,#c83926,#79140f);color:#ffe6a1;font:700 25px Georgia;box-shadow:0 2px 6px #61300b88}
      #tk777NewYearClose{position:absolute;z-index:5;right:-10px;top:-17px;width:34px;height:34px;border:2px solid #f4d58c;border-radius:50%;background:#641d16;color:#fff;font:700 25px/28px Arial;box-shadow:0 2px 8px #0008}
      @keyframes tk777NYFade{to{opacity:1}}
      @keyframes tk777NYUnroll{0%{opacity:0;transform:perspective(900px) rotateX(-24deg) scale(.82) translateY(-24px);clip-path:inset(0 0 48% 0)}65%{opacity:1;clip-path:inset(0 0 0 0);transform:perspective(900px) rotateX(3deg) scale(1.025) translateY(0)}100%{opacity:1;clip-path:inset(0 0 0 0);transform:perspective(900px) rotateX(0) scale(1)}}
      @keyframes tk777NYRodGlow{from{filter:brightness(1)}to{filter:brightness(1.28) drop-shadow(0 0 5px #f6d58a)}}
      @keyframes tk777NYTitle{0%{opacity:0;transform:translateY(12px) scale(.88)}100%{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes tk777NYSeal{0%{opacity:0;transform:rotate(-35deg) scale(.3)}100%{opacity:1;transform:rotate(0) scale(1)}}
      @media(max-width:380px){#tk777NewYearPaper{padding:25px 13px 20px}#tk777NewYearMessage{font-size:14px}.tk777-ny-rod{flex-basis:17px}}
      `;
      document.head.appendChild(style);
      const overlay=document.createElement('div');overlay.id='tk777NewYearOverlay';
      overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Happy New Year 2027');
      overlay.innerHTML='<div id="tk777NewYearScroll"><div class="tk777-ny-rod" aria-hidden="true"></div><section id="tk777NewYearPaper"><button id="tk777NewYearClose" type="button" aria-label="Close">×</button><h2 id="tk777NewYearTitle">JOIN 2027</h2><div id="tk777NewYearDivider"></div><div id="tk777NewYearMessage"></div><div id="tk777NewYearSeal" aria-hidden="true">♛</div></section><div class="tk777-ny-rod" aria-hidden="true"></div></div>';
      overlay.querySelector('#tk777NewYearMessage').textContent=String(settings.message||'');
      overlay.addEventListener('click',event=>{if(event.target===overlay)closePopup();});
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