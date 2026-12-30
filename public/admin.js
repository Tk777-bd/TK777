const $=s=>document.querySelector(s);let token=localStorage.getItem('tk777_admin_token')||'',admin=null,aviatorRefreshTimer=null;
const api=async(path,body=null,method=null)=>{const r=await fetch('/api'+path,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function frame(content){$('#admin').innerHTML=`<div class="admin-wrap"><header class="top" style="position:static;border-radius:10px"><div class="brand">TK777 <small>ADMIN PANEL</small></div><button onclick="location.href='/sms-receiver-admin.html'">SMS Receiver</button><button onclick="location.href='/'">User Site ↗</button></header>${content}</div>`}
function login(){frame(`<div class="card" style="max-width:480px;margin:40px auto"><h2>Admin Login</h2><p class="muted">Cloudflare ADMIN_EMAIL এবং ADMIN_PASSWORD secrets-এ সেট করা তথ্য দিয়ে প্রবেশ করুন।</p><form id="login"><input class="field" name="email" placeholder="Admin Email" type="email" required><input class="field" name="password" placeholder="Admin password" type="password" required><input class="field" name="username" placeholder="Admin display name"><button class="primary">Secure Login / Bootstrap</button></form><div id="msg"></div></div>`);$('#login').onsubmit=async e=>{e.preventDefault();try{await requestAdminNotificationPermission();const d=Object.fromEntries(new FormData(e.target));const r=await api('/admin/bootstrap',d);token=r.token;localStorage.setItem('tk777_admin_token',token);admin=r.user;dashboard()}catch(err){$('#msg').textContent=err.message}}}
async function dashboard(){try{admin=(await api('/me')).user;if(admin.role!=='admin')throw Error('Admin permission নেই');const d=await api('/admin/overview');startAdminNotifications();frame(`<h2>Dashboard</h2><button type="button" onclick="adminOpenSection(&quot;onlineUsers&quot;)" style="display:flex;justify-content:space-between;align-items:center;gap:14px;width:100%;margin:0 0 14px;padding:15px 18px;border:1px solid #42d6b0;border-radius:12px;background:linear-gradient(120deg,#104d45,#176c5c);color:#fff;font-weight:800;text-align:left"><span>🟢 Online Users <small style="display:block;font-weight:500;margin-top:4px">সাইটের মোট ইউজারসহ অনলাইন তালিকা</small></span><span style="text-align:right">অনলাইন: <b id="adminOnlineCount">লোড…</b><small style="display:block;margin-top:4px">মোট ইউজার: <b id="adminTotalUsers">লোড…</b></small></span></button><div class="support-admin-shortcuts" style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;margin-bottom:12px"><button class="support-admin-float-button" style="float:none" onclick="adminOpenSection('supportInbox')"><span>✉</span><small>Customer Service</small></button><button class="support-admin-float-button" style="float:none" onclick="adminOpenSection('supportSuggestionInbox')"><span>✦</span><small>Suggestion অভিযোগ</small></button></div><div class="admin-grid"><div class="stat">Users<b>${d.users}</b></div><div class="stat">Games<b>${d.games}</b></div><div class="stat">Categories<b>${d.categories}</b></div><div class="stat">Rounds<b>${d.rounds}</b></div></div><div class="admin-nav admin-nav-list"><button onclick="adminOpenSection('userManagement')">ইউজার ম্যানেজমেন্ট</button><button onclick="adminOpenSection('depositWithdrawalControl')">Deposit & Withdrawal Control</button><button onclick="adminOpenSection('users')">Users & Free Credits</button><button onclick="adminOpenSection('coinRequests')">Coin Requests</button><button onclick="adminOpenSection('referralSettings')">Referral System</button><button onclick="adminOpenSection('vipSettings')">VIP System</button><button onclick="adminOpenSection('missionControl')">Mission Control</button><button onclick="adminOpenSection('newPlayerRewardSettings')">New Player Reward Control</button><button onclick="adminOpenSection('signupBonusSettings')">Signup Bonus Control</button><button onclick="adminOpenSection('userSuspensionControl')">User Suspend Control</button><button class="admin-deposit-withdraw-highlight" style="background:linear-gradient(135deg,#ffe6b8,#ffd08a)!important;background-color:#ffd08a!important;color:#57380f!important;border:1px solid #efb85f!important;font-weight:800!important;box-shadow:inset 0 1px #ffffffa8,0 2px 7px #b8792522!important" onclick="adminOpenSection('demoDepositRequests')">Deposit Request NEW</button><button onclick="adminOpenSection('pageTextEditor')">Deposit & Withdrawal Page Editor</button><button onclick="adminOpenSection('depositSettingsNew')">ডিপজিট সেটিং নতুন</button><button onclick="adminOpenSection('depositBonusSettings')">Deposit Bonus Control</button><button onclick="adminOpenSection('depositBannerSettings')">Deposit Banner Image URL</button><button onclick="adminOpenSection('depositMethodImageSettings')">Deposit Method Image URLs</button><button class="admin-deposit-withdraw-highlight" style="background:linear-gradient(135deg,#ffe6b8,#ffd08a)!important;background-color:#ffd08a!important;color:#57380f!important;border:1px solid #efb85f!important;font-weight:800!important;box-shadow:inset 0 1px #ffffffa8,0 2px 7px #b8792522!important" onclick="adminOpenSection('withdrawRequests')">Withdrawal Requests</button><button onclick="adminOpenSection('withdrawalSettings')">Withdrawal Settings</button><button onclick="adminOpenSection('cats')">Categories</button><button onclick="adminOpenSection('games')">Games</button><button onclick="adminOpenSection('gameImageLinks')">Game Image Links</button><button onclick="adminOpenSection('gameNameEdit')">গেম নাম এডিট</button><button onclick="adminOpenSection('aviatorControl')">Aviator Control</button><button onclick="adminOpenSection('superAceControl')">Super Ace Control</button><button onclick="adminOpenSection('banners')">Home Banners</button><button onclick="adminOpenSection('announcementSettings')">Home Announcement Bar</button><button onclick="adminOpenSection('promotionSettings')">Promotion</button><button onclick="adminOpenSection('happyNewYearSettings')">Happy New Year</button><button style="background:#1769d2!important;color:#fff!important;border:1px solid #0f55b5!important;font-weight:800" onclick="adminOpenSection('firstDepositWithdrawGate')">First Deposit Withdrawal Gate</button><button style="background:#d92332!important;color:#fff!important;border:1px solid #b71927!important;font-weight:800" onclick="adminOpenSection('agentNumberNotice')">Agent Number Notice</button><button type="button" style="background:#fff!important;color:#222!important;border:1px solid #ddd!important;font-weight:800!important" onclick="adminOpenSection('userNotification')">User Notification</button><button onclick="adminOpenSection('settings')">Settings</button><button onclick="logout()">Logout</button></div><div class="card admin-control-intro"><h3>Admin Control Center</h3><p>সাইটের ক্যাটাগরি, গেম, ছবি, HTML গেম ফাইল এবং ইউজার অ্যাকাউন্ট এখান থেকে নিয়ন্ত্রণ করুন।</p></div><div id="view"></div>`);const pushBox=document.createElement('div');pushBox.style.cssText='display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0;padding:10px;background:#fff;border:1px solid #ddd;border-radius:10px';pushBox.innerHTML='<button id="tk777EnableAdminPush" type="button" style="background:#1769d2;color:#fff;border:0;border-radius:8px;padding:10px 14px;font-weight:700">🔔 নোটিফিকেশন চালু করুন</button><small id="tk777AdminPushStatus">ডিপোজিট নোটিফিকেশন পেতে একবার চালু করুন</small>';document.querySelector('.admin-wrap')?.prepend(pushBox);const adminPushButton=document.getElementById('tk777EnableAdminPush');if(adminPushButton)adminPushButton.onclick=()=>enableAdminPushFromButton();restoreAdminPushStatus()}catch(e){login()}}
async function adminOpenSection(name){
 const nav=document.querySelector('.admin-nav-list'),intro=document.querySelector('.admin-control-intro');
 if(nav)nav.hidden=true;if(intro)intro.hidden=true;
 const view=$('#view');if(!view)return;
 view.innerHTML='<div class="card">লোড হচ্ছে…</div>';
 let back=document.getElementById('adminGlobalBack');
 if(!back){
  back=document.createElement('button');
  back.id='adminGlobalBack';
  back.type='button';
  back.className='admin-back-button';
  back.textContent='‹ Back to Dashboard';
  back.onclick=adminBackToDashboard;
  document.body.appendChild(back);
 }
 back.hidden=false;
 back.style.cssText='display:block!important;visibility:visible!important;opacity:1!important;position:fixed!important;top:66px!important;left:12px!important;z-index:2147483000!important;width:auto!important;min-width:0!important;max-width:158px!important;min-height:34px!important;margin:0!important;padding:7px 10px!important;border:1px solid rgba(82,226,190,.55)!important;border-radius:8px!important;background:linear-gradient(110deg,#104d45,#176c5c)!important;color:#eafff7!important;font-size:12px!important;line-height:18px!important;font-weight:700!important;text-align:left!important;box-shadow:0 2px 8px #001b1a66!important;';
 try{
  const fn=window[name];if(typeof fn!=='function')throw Error('এই বিভাগটি পাওয়া যায়নি');
  await fn();
  view.querySelectorAll('.admin-back-button').forEach(button=>button.remove());
 }catch(e){
  view.innerHTML='<div class="card">'+esc(e.message)+'</div>';
 }
}
function adminBackToDashboard(){if(onlineUsersRefreshTimer){clearInterval(onlineUsersRefreshTimer);onlineUsersRefreshTimer=null;}stopSupportAdminRefresh();const nav=document.querySelector('.admin-nav-list'),intro=document.querySelector('.admin-control-intro');if(nav)nav.hidden=false;if(intro)intro.hidden=false;document.getElementById('adminGlobalBack')?.remove();if($('#view'))$('#view').innerHTML='';if(aviatorRefreshTimer){clearInterval(aviatorRefreshTimer);aviatorRefreshTimer=null;}}
let supportAdminRefreshTimer=null,supportAdminSelectedThread='';
function stopSupportAdminRefresh(){if(supportAdminRefreshTimer){clearInterval(supportAdminRefreshTimer);supportAdminRefreshTimer=null;}}
let supportAdminCategoryFilter="";
async function supportInbox(){supportAdminCategoryFilter="";return renderSupportInbox("Customer Service Inbox","ইউজারদের মেসেজ দেখুন এবং সরাসরি রিপ্লাই দিন");}
async function supportSuggestionInbox(){supportAdminCategoryFilter="suggestion";return renderSupportInbox("Suggestion অভিযোগ","ইউজার Suggestion থেকে পাঠানো অভিযোগ ও পরামর্শ এখানে দেখা যাবে");}
async function renderSupportInbox(title,description){stopSupportAdminRefresh();supportAdminSelectedThread="";const suggestionOnly=supportAdminCategoryFilter==="suggestion";$('#view').innerHTML='<section class="support-admin-page"><button type="button" class="admin-back-button" onclick="adminBackToDashboard()">‹ Back to Dashboard</button><div class="support-admin-heading"><div class="support-admin-heading-icon">✦</div><div><h2>'+esc(title)+'</h2><p>'+esc(description)+'</p></div></div>'+(suggestionOnly?'<div class="support-admin-list suggestion-admin-list"><div class="support-admin-list-title">জমা দেওয়া মন্তব্য <button onclick="loadSupportAdminThreads()">↻</button></div><div id="supportAdminThreads">লোড হচ্ছে…</div></div>':'<div class="support-admin-layout"><aside class="support-admin-list"><div class="support-admin-list-title">সকল মেসেজ <button onclick="loadSupportAdminThreads()">↻</button></div><div id="supportAdminThreads">লোড হচ্ছে…</div></aside><section class="support-admin-chat" id="supportAdminChat"><div class="support-admin-placeholder"><span>✉</span><b>একটি Chat নির্বাচন করুন</b><small>বাম পাশ থেকে ইউজারের মেসেজ খুলুন</small></div></section></div>')+'</section>';await loadSupportAdminThreads();supportAdminRefreshTimer=setInterval(()=>{loadSupportAdminThreads(true);if(!suggestionOnly&&supportAdminSelectedThread)loadSupportAdminChat();},3000);}
async function loadSupportAdminThreads(silent=false){const box=document.getElementById('supportAdminThreads');if(!box)return;try{const d=await api('/admin/support/threads'+(supportAdminCategoryFilter?'?type='+encodeURIComponent(supportAdminCategoryFilter):'')),rows=d.threads||[];box.innerHTML=supportAdminCategoryFilter==="suggestion"?rows.map(t=>'<article class="support-admin-thread suggestion-admin-entry"><span class="support-admin-thread-info"><b>'+esc(t.username||'User')+'</b><small>ধরন: '+esc(t.category||'Other')+'</small><p>'+esc(t.last_message||'')+'</p><em>'+esc(t.updated_at||t.created_at||'')+'</em></span></article>').join('')||'<div class="support-admin-empty">এখনো কোনো মন্তব্য জমা হয়নি।</div>':rows.map(t=>'<button class="support-admin-thread '+(t.id===supportAdminSelectedThread?'selected':'')+'" onclick="openSupportAdminThread(\''+esc(t.id)+'\')"><span class="support-admin-thread-avatar">✦</span><span class="support-admin-thread-info"><b>'+esc(t.username||'User')+'</b><small>'+esc(t.category||'Other')+' · '+esc(t.last_message||'No messages yet')+'</small><em>'+esc(t.updated_at||t.created_at||'')+'</em></span>'+(Number(t.unread_admin||0)>0?'<i>'+Number(t.unread_admin)+'</i>':'')+'</button>').join('')||'<div class="support-admin-empty">এখনো কোনো মেসেজ আসেনি।</div>';}catch(e){if(!silent)box.textContent=e.message;}}
async function openSupportAdminThread(id){supportAdminSelectedThread=id;await loadSupportAdminChat();await loadSupportAdminThreads(true);}
function supportAdminBackToThreads(){supportAdminSelectedThread='';const box=document.getElementById('supportAdminChat');if(box)box.innerHTML='<div class="support-admin-placeholder"><span>✉</span><b>একটি Chat নির্বাচন করুন</b><small>তালিকা থেকে ইউজারের মেসেজ খুলুন</small></div>';loadSupportAdminThreads(true);}
async function loadSupportAdminChat(){if(document.activeElement?.id==='supportAdminReplyInput')return;const id=supportAdminSelectedThread,box=document.getElementById('supportAdminChat');if(!id||!box)return;const oldList=document.getElementById('supportAdminMessageList');const oldTop=oldList?oldList.scrollTop:0;const wasNearBottom=oldList?(oldList.scrollHeight-oldList.clientHeight-oldList.scrollTop<100):true;try{const d=await api('/admin/support/threads/'+encodeURIComponent(id)),t=d.thread,rows=d.messages||[];box.innerHTML='<header class="support-admin-chat-head"><button type="button" class="support-admin-back" onclick="supportAdminBackToThreads()" aria-label="Back to chats">‹</button><span class="support-admin-chat-avatar" role="img" aria-label="Customer Care profile">👩🏻‍💼</span><div><b>'+esc(t.username||'User')+'</b><small>Chat ID: '+esc(t.id)+' · '+esc(t.category||'')+'</small></div><span class="support-status-pill">'+esc(t.status||'open')+'</span></header><div class="support-admin-message-list" id="supportAdminMessageList">'+(rows.map(m=>'<div class="support-message '+(m.sender_type==='admin'?'support-message-mine':'support-message-admin')+'"><small>'+(m.sender_type==='admin'?'You · Admin':esc(t.username||'User'))+'</small><p>'+esc(m.body)+'</p><time>'+esc(m.created_at||'')+'</time></div>').join('')||'<div class="support-chat-empty">এখনো কোনো মেসেজ নেই।</div>')+'</div><form class="support-admin-compose" onsubmit="replySupportAdmin(event)"><textarea id="supportAdminReplyInput" rows="2" maxlength="2000" placeholder="ইউজারকে রিপ্লাই লিখুন…" required></textarea><button type="submit" aria-label="রিপ্লাই পাঠান">➤</button></form>';const list=document.getElementById('supportAdminMessageList');if(list)list.scrollTop=wasNearBottom?list.scrollHeight:Math.min(oldTop,Math.max(0,list.scrollHeight-list.clientHeight));}catch(e){box.textContent=e.message;}}
async function replySupportAdmin(e){e.preventDefault();const input=document.getElementById('supportAdminReplyInput'),body=String(input?.value||'').trim();if(!body||!supportAdminSelectedThread)return;const b=document.querySelector('.support-admin-compose button');if(b)b.disabled=true;try{await api('/admin/support/threads/'+encodeURIComponent(supportAdminSelectedThread)+'/reply',{body});input?.blur();await loadSupportAdminChat();await loadSupportAdminThreads(true);}catch(err){alert(err.message||'রিপ্লাই পাঠানো যায়নি');}finally{if(b)b.disabled=false;}}
async function loadAviatorControl(){
  if(!$('#aviatorCurrent'))return;
  try{
    const d=await api('/admin/aviator-control');
    const current=d.currentRound;
    $('#aviatorCurrent').textContent=current?Number(current.crashMultiplier).toFixed(2)+'x':'—';
    $('#aviatorLive').textContent=current?Number(current.multiplier).toFixed(2)+'x':'—';
    $('#aviatorPhase').textContent=current?String(current.status).toUpperCase():'—';
    $('#aviatorNext').textContent=Number(d.nextCrashMultiplier).toFixed(2)+'x';
    const input=$('#aviatorNextInput');
    if(input&&document.activeElement!==input)input.value=Number(d.nextCrashMultiplier).toFixed(2);
    $('#aviatorControlMsg').textContent='';
  }catch(e){
    const msg=$('#aviatorControlMsg');if(msg)msg.textContent=e.message;
  }
}
async function aviatorControl(){
  if(aviatorRefreshTimer){clearInterval(aviatorRefreshTimer);aviatorRefreshTimer=null;}
  $('#view').innerHTML=`<div class="card">
    <h3>Aviator Round Control</h3>
    <p class="muted">সার্ভার নিজে প্রতিটি রাউন্ডের Crash Multiplier তৈরি করে। Admin চাইলে শুধু পরবর্তী রাউন্ডের মান পরিবর্তন করতে পারবেন। চলমান রাউন্ড পরিবর্তন হবে না।</p>
    <div class="admin-grid">
      <div class="stat">বর্তমান রাউন্ডের Crash Point<b id="aviatorCurrent">লোড হচ্ছে…</b></div>
      <div class="stat">চলতি Multiplier<b id="aviatorLive">—</b></div>
      <div class="stat">পরবর্তী রাউন্ড<b id="aviatorNext">লোড হচ্ছে…</b></div>
      <div class="stat">Round Status<b id="aviatorPhase">—</b></div>
    </div>
    <form id="aviatorNextForm" style="margin-top:18px">
      <label for="aviatorNextInput">পরবর্তী রাউন্ডের Crash Multiplier (x)</label>
      <input class="field" id="aviatorNextInput" name="multiplier" type="number" min="1.01" max="10000" step="0.01" value="2.00" required>
      <button class="primary">পরবর্তী রাউন্ড সেট করুন</button>
      <button type="button" onclick="loadAviatorControl()">Refresh</button>
    </form>
    <p class="muted">সীমা: 1.01x–10000.00x। সেটিংটি পরবর্তী তৈরি হওয়া রাউন্ডে কার্যকর হবে। সব ইউজার একই সার্ভার রাউন্ড পাবেন।</p>
    <div id="aviatorControlMsg" class="muted"></div>
  </div>`;
  $('#aviatorNextForm').onsubmit=async e=>{
    e.preventDefault();
    const multiplier=Number($('#aviatorNextInput').value);
    try{
      const d=await api('/admin/aviator-control',{multiplier});
      $('#aviatorControlMsg').textContent='পরবর্তী রাউন্ড '+Number(d.nextCrashMultiplier).toFixed(2)+'x সেট হয়েছে।';
      await loadAviatorControl();
    }catch(err){$('#aviatorControlMsg').textContent=err.message;}
  };
  await loadAviatorControl();
  aviatorRefreshTimer=setInterval(()=>{if($('#aviatorCurrent'))loadAviatorControl();},2000);
}
async function depositWithdrawalControl(){
 const groups = [
  {title:'Deposit Control',items:[
   ['Deposit Method ও Channel Settings','depositSettingsNew'],
   ['Deposit Banner Settings','depositBannerSettings'],
   ['Deposit Method Image Settings','depositMethodImageSettings'],
   ['Deposit Page Text & Categories','pageTextEditor'],
   ['Deposit Requests','demoDepositRequests']
  ]},
  {title:'Withdrawal Control',items:[
   ['Withdrawal Methods, Numbers & Limits','withdrawalSettings'],
   ['Withdrawal Button Images','settings'],
   ['Withdrawal Page Text','withdrawTextSettings'],
   ['Withdrawal Requests','withdrawRequests']
  ]}
 ];
 $('#view').innerHTML='<div class="card"><h3>Deposit & Withdrawal Control</h3><p class="muted">ইউজারদের Deposit ও Withdrawal পেজের সেটিংস, পেমেন্ট পদ্ধতি, নম্বর, সীমা, লেখা এবং Request—নিচের বিভাগগুলো থেকে নিয়ন্ত্রণ করুন। ইউজার পেজের বর্তমান ডিজাইন অপরিবর্তিত থাকবে।</p></div>'+groups.map(g=>'<div class="card"><h3>'+g.title+'</h3><div class="admin-nav">'+g.items.map(x=>'<button type="button" onclick="adminOpenSection(\''+x[1]+'\')">'+x[0]+'</button>').join('')+'</div></div>').join('');
}
async function userSuspensionControl(){
 $('#view').innerHTML=`<div class="card"><h3>User Suspend Control</h3><p class="muted">মোবাইল নম্বর বা ইউজারনেম দিয়ে খুঁজে Suspend / Unsuspend করুন।</p><label>ইউজার সার্চ</label><input class="field" id="suspendUserSearch" placeholder="মোবাইল নম্বর / ইউজারনেম"><button class="primary" onclick="searchSuspensionUsers()">সার্চ</button><div id="suspendUserResults"></div></div>`;
 await searchSuspensionUsers();
}
async function searchSuspensionUsers(){
 const box=$('#suspendUserResults');if(!box)return;const q=$('#suspendUserSearch')?.value.trim()||'';
 try{const d=await api('/admin/users'+(q?'?q='+encodeURIComponent(q):''));box.innerHTML=(d.users||[]).map(u=>`<div class="card"><b>${esc(u.username||'User')}</b><p>${esc(u.email||'')} · ID: ${esc(u.id)}</p><p>Status: <b>${Number(u.suspended)?'SUSPENDED':'Active'}</b></p>${Number(u.suspended)?'<p>কারণ: '+esc(u.suspension_message||'')+'</p>':''}<button class="secondary" onclick="openSuspensionEditor('${esc(u.id)}','${Number(u.suspended)?'1':'0'}','${esc(u.suspension_message||'')}')">Manage Suspend</button></div>`).join('')||'কোনো ইউজার পাওয়া যায়নি';}catch(e){box.textContent=e.message;}
}
function openSuspensionEditor(id,isSuspended,message){
 const box=document.getElementById('suspendUserResults');if(!box)return;
 const old=document.getElementById('suspensionEditor');if(old)old.remove();
 const el=document.createElement('div');el.id='suspensionEditor';el.className='card';
 el.innerHTML='<h4>ইউজার Suspend সেটিং</h4><label>Suspend করার কারণ / ইউজারকে দেখানো মেসেজ</label><textarea class="field" id="suspensionReason" rows="4" maxlength="500" placeholder="কারণ লিখুন">'+esc(message)+'</textarea><button class="primary" id="applySuspendBtn">'+(isSuspended==='1'?'Suspend মেসেজ আপডেট':'Suspend করুন')+'</button> <button class="secondary" id="removeSuspendBtn">Unsuspend করুন</button><div id="suspensionMsg" class="muted"></div>';
 box.prepend(el);
 document.getElementById('applySuspendBtn').onclick=()=>saveUserSuspension(id,true);
 document.getElementById('removeSuspendBtn').onclick=()=>saveUserSuspension(id,false);
}
async function saveUserSuspension(id,suspended){
 const msg=$('#suspensionMsg'),reason=$('#suspensionReason')?.value.trim()||'';
 try{const r=await api('/admin/user-suspension',{userId:id,suspended,message:reason});msg.textContent=suspended?'ইউজার Suspend করা হয়েছে।':'ইউজার Unsuspend করা হয়েছে।';await searchSuspensionUsers();}catch(e){if(msg)msg.textContent=e.message;}
}

let onlineUsersRefreshTimer=null;
async function onlineUsers(){
 const load=async()=>{
  const box=$('#onlineUsersPanel');if(!box)return;
  try{
   const d=await api('/admin/online-users');
   const count=$('#adminOnlineCount'),total=$('#adminTotalUsers');
   if(count)count.textContent=String(d.onlineCount??(d.onlineUsers||[]).length);
   if(total)total.textContent=String(d.totalUsers??0);
   const rows=(d.onlineUsers||[]).map(u=>'<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span><b>'+esc(u.username||'নাম নেই')+'</b><small style="display:block">'+esc(u.email||'')+'</small></span><button type="button" data-user-id="'+esc(u.id)+'" onclick="openManagedUser(this.dataset.userId)">ইতিহাস দেখুন</button></div>').join('');
   box.innerHTML='<div class="card"><h3>🟢 বর্তমানে অনলাইন: '+Number(d.onlineCount||0)+' জন</h3><p class="muted">সাইটের সর্বমোট ইউজার: '+Number(d.totalUsers||0)+' জন</p>'+(rows||'<p class="muted">এই মুহূর্তে কোনো ইউজার অনলাইন নেই।</p>')+'</div>';
  }catch(e){box.textContent=e.message;}
 };
 if(onlineUsersRefreshTimer)clearInterval(onlineUsersRefreshTimer);
 $('#view').innerHTML='<div id="onlineUsersPanel" class="card">অনলাইন ইউজার লোড হচ্ছে…</div><div id="managedUserDetail"></div>';
 await load();
 onlineUsersRefreshTimer=setInterval(load,15000);
}
async function userManagement(){
 $('#view').innerHTML=`<div class="card"><h3>ইউজার ম্যানেজমেন্ট</h3><div class="card" style="border:1px solid #d97706;background:#fff7ed"><h4>সব ইউজারের ব্যালেন্স রিসেট</h4><p class="muted">শুধু Admin ছাড়া সব ইউজারের ব্যালেন্স ০ হবে। অ্যাকাউন্ট, লেনদেনের ইতিহাস, গেম রেকর্ড ও অন্যান্য তথ্য অপরিবর্তিত থাকবে।</p><button class="primary" type="button" onclick="resetAllUserBalances()">সব ইউজারের ব্যালেন্স ০ করুন</button><div id="resetAllBalancesMsg" class="muted"></div></div><label>মোবাইল নম্বর দিয়ে সার্চ করুন</label><input class="field" id="userManageSearch" type="tel" inputmode="numeric" placeholder="01XXXXXXXXX"><button class="primary" onclick="searchManagedUsers()">সার্চ</button><div id="managedUserResults"></div></div><div id="managedUserDetail"></div>`;
 await searchManagedUsers();
}
async function resetAllUserBalances(){
 const msg=$('#resetAllBalancesMsg');
 if(!confirm('সতর্কতা: Admin ছাড়া সব ইউজারের বর্তমান ব্যালেন্স ০ হবে। ইউজার অ্যাকাউন্ট ও সব ইতিহাস থাকবে। আপনি কি নিশ্চিত?'))return;
 const confirmation=prompt('নিশ্চিত করতে ঠিক এই লেখাটি লিখুন: RESET');
 if(confirmation!=='RESET'){if(msg)msg.textContent='রিসেট বাতিল করা হয়েছে।';return;}
 try{
  if(msg)msg.textContent='সব ইউজারের ব্যালেন্স রিসেট হচ্ছে…';
  const result=await api('/admin/reset-all-user-balances',{confirmText:'RESET_ALL_USER_BALANCES'});
  if(msg)msg.textContent=Number(result.updatedUsers||0)+' জন ইউজারের ব্যালেন্স ০ করা হয়েছে। অন্য কোনো তথ্য পরিবর্তন করা হয়নি।';
 }catch(e){if(msg)msg.textContent=e.message;}
}
async function searchManagedUsers(){
 const box=$('#managedUserResults');if(!box)return;
 const q=$('#userManageSearch')?.value.trim()||'';
 try{
  const d=await api('/admin/users'+(q?'?q='+encodeURIComponent(q):''));
  box.innerHTML=(d.users||[]).map(u=>`<div class="card"><button type="button" onclick="openManagedUser('${esc(u.id)}')">${esc(u.username||'নাম নেই')} · ${esc(u.email||'')}</button><p>বর্তমান ব্যালেন্স: <b>${Number(u.balance)||0}</b> Virtual Coin</p></div>`).join('')||'কোনো ইউজার পাওয়া যায়নি';
 }catch(e){box.textContent=e.message;}
}
async function openManagedUser(id){
 const host=$('#managedUserDetail');if(!host)return;
 host.innerHTML='<div class="card">তথ্য লোড হচ্ছে…</div>';
 try{
  const d=await api('/admin/users/'+encodeURIComponent(id));const u=d.user,docs=d.documents||{},walletAccounts=d.walletAccounts||[];
  const rows=(items,cols)=>items?.length?`<div class="table-wrap"><table><tr>${cols.map(c=>'<th>'+esc(c.label)+'</th>').join('')}</tr>${items.map(x=>'<tr>'+cols.map(c=>'<td>'+esc(x[c.key]??'—')+'</td>').join('')+'</tr>').join('')}</table></div>`:'<p class="muted">কোনো রেকর্ড নেই</p>';
  host.innerHTML=`<div class="card"><h3>ইউজার প্রোফাইল</h3><p>নাম: <b>${esc(u.display_name||u.username)}</b></p><p>মোবাইল নম্বর: <b>${esc(u.email)}</b></p><p>WhatsApp: <b>${esc(u.whatsapp_number||"সেট করা হয়নি")}</b></p><p>Facebook: <b>${esc(u.facebook_url||"সেট করা হয়নি")}</b></p><p>Gmail: <b>${esc(u.gmail||"সেট করা হয়নি")}</b></p><p>Role: ${esc(u.role)}</p><p>অ্যাকাউন্ট খোলার সময়: ${esc(u.created_at)}</p><p>বর্তমান Virtual Coin: <b>${Number(u.balance)}</b></p><h4>সেভ করা ওয়ালেট নম্বর (${walletAccounts.length}/5)</h4>${walletAccounts.length?walletAccounts.map((wallet,i)=>'<div class="card" style="margin:8px 0"><b>ওয়ালেট '+(i+1)+' · '+esc(wallet.method)+'</b><input class="field" id="managedBankWallet'+esc(wallet.id)+'" type="tel" inputmode="numeric" maxlength="11" value="'+esc(wallet.number)+'" placeholder="01XXXXXXXXX"><button class="secondary" type="button" onclick="saveManagedBankWallet(\''+esc(wallet.id)+'\',\''+esc(u.id)+'\')">এই নম্বরটি এডিট করে সেভ করুন</button><div id="managedBankWalletMsg'+esc(wallet.id)+'" class="muted"></div></div>').join(''):'<p class="muted">ইউজার এখনো কোনো ওয়ালেট নম্বর সেট করেননি।</p>'}<p class="muted">ইউজার সর্বোচ্চ ৫টি নম্বর সেট করতে পারবেন। এডমিন প্রতিটি নম্বর আলাদাভাবে পরিবর্তন করতে পারবেন।</p><h4>পুরোনো ওয়ালেট নম্বর</h4><p>বর্তমান নম্বর: <b style="font-size:18px">${esc(u.wallet_number||'সেট করা হয়নি')}</b></p><label>পুরোনো ওয়ালেট নম্বর পরিবর্তন</label><input class="field" id="managedWalletNumber" type="tel" inputmode="numeric" maxlength="20" value="${esc(u.wallet_number||'')}" placeholder="01XXXXXXXXX"><button class="secondary" onclick="saveManagedWalletNumber('${esc(u.id)}')">পুরোনো ওয়ালেট নম্বর সংরক্ষণ</button><div id="managedWalletMsg" class="muted"></div><p class="muted">পুরোনো পাসওয়ার্ড দেখা যায় না। ভুলে গেলে নতুন পাসওয়ার্ড সেট করতে পারবেন।</p><label>নতুন পাসওয়ার্ড সেট করুন (কমপক্ষে ৬ অক্ষর)</label><input class="field" id="managedNewPassword" type="password" minlength="6" maxlength="128" autocomplete="new-password" placeholder="নতুন পাসওয়ার্ড"><input class="field" id="managedConfirmPassword" type="password" minlength="6" maxlength="128" autocomplete="new-password" placeholder="নতুন পাসওয়ার্ড আবার লিখুন"><button type="button" id="resetManagedPasswordBtn">পাসওয়ার্ড রিসেট করুন</button><div id="managedPasswordMsg" class="muted"></div><label>নতুন ব্যালেন্স (সরাসরি সেট করুন)</label><input class="field" id="setUserBalance" type="number" min="0" max="1000000000" step="1" value="${Number(u.balance)}"><label>পরিবর্তনের কারণ</label><input class="field" id="setUserBalanceNote" maxlength="160" placeholder="কারণ (ঐচ্ছিক)"><button class="primary" onclick="saveManagedUserBalance('${esc(u.id)}')">ব্যালেন্স সংরক্ষণ</button><div id="managedBalanceMsg" class="muted"></div></div>
  <div class="card"><h3>লেনদেনের ইতিহাস</h3>${rows(docs.transactions,[{key:'type',label:'ধরন'},{key:'amount',label:'পরিমাণ'},{key:'balance_after',label:'পরের ব্যালেন্স'},{key:'note',label:'বিবরণ'},{key:'created_at',label:'সময়'}])}</div>
  <div class="card"><h3>গেম খেলার রেকর্ড</h3>${rows(docs.gameRounds,[{key:'game_type',label:'গেম'},{key:'bet_amount',label:'খেলার কয়েন'},{key:'multiplier',label:'Multiplier'},{key:'payout',label:'ফেরত কয়েন'},{key:'created_at',label:'সময়'}])}</div>
  <div class="card"><h3>Aviator রেকর্ড</h3>${rows(docs.crashRounds,[{key:'game_id',label:'গেম'},{key:'bet_amount',label:'খেলার কয়েন'},{key:'crash_multiplier',label:'Crash'},{key:'status',label:'Status'},{key:'payout',label:'ফেরত কয়েন'},{key:'created_at',label:'সময়'}])}</div>
  <div class="card"><h3>Demo Deposit রেকর্ড</h3>${rows(docs.demoDeposits,[{key:'method',label:'পদ্ধতি'},{key:'amount',label:'পরিমাণ'},{key:'demo_reference',label:'Demo ID'},{key:'status',label:'Status'},{key:'created_at',label:'সময়'}])}</div>
  <div class="card"><h3>Withdrawal রেকর্ড</h3>${rows(docs.demoWithdrawals,[{key:'method',label:'পদ্ধতি'},{key:'amount',label:'পরিমাণ'},{key:'withdrawal_number',label:'Withdrawal number'},{key:'status',label:'Status'},{key:'created_at',label:'সময়'},{key:'reviewed_at',label:'Review সময়'}])}</div>
  <div class="card"><h3>Free Coin Request রেকর্ড</h3>${rows(docs.coinRequests,[{key:'amount',label:'কয়েন'},{key:'status',label:'Status'},{key:'created_at',label:'সময়'},{key:'reviewed_at',label:'Review সময়'}])}</div>`
  $('#resetManagedPasswordBtn').onclick=()=>resetManagedUserPassword(u.id);;
 }catch(e){host.innerHTML='<div class="card">'+esc(e.message)+'</div>';}
}
async function saveManagedBankWallet(walletId,userId){
 const input=$('#managedBankWallet'+walletId),msg=$('#managedBankWalletMsg'+walletId),number=String(input?.value||'').replace(/\\D/g,'');
 if(!/^01[3-9]\\d{8}$/.test(number)){if(msg)msg.textContent='সঠিক ১১ সংখ্যার বাংলাদেশি নম্বর দিন।';return;}
 if(!confirm('এই ওয়ালেট নম্বরটি পরিবর্তন করবেন?'))return;
 try{await api('/admin/user-bank-account',{id:walletId,userId,number});if(msg)msg.textContent='ওয়ালেট নম্বর সংরক্ষণ হয়েছে।';await openManagedUser(userId);}catch(e){if(msg)msg.textContent=e.message;}
}
async function saveManagedWalletNumber(id){
 const msg=$('#managedWalletMsg'),walletNumber=$('#managedWalletNumber').value.trim();
 if(!/^[0-9+ -]{8,20}$/.test(walletNumber)){msg.textContent='সঠিক ওয়ালেট নম্বর লিখুন।';return;}
 if(!confirm('এই ইউজারের ওয়ালেট নম্বর পরিবর্তন করবেন?'))return;
 try{await api('/admin/user-wallet-number',{userId:id,walletNumber});msg.textContent='ওয়ালেট নম্বর পরিবর্তন হয়েছে।';await openManagedUser(id);}catch(e){msg.textContent=e.message;}
}
async function resetManagedUserPassword(id){
 const msg=$('#managedPasswordMsg');const newPassword=$('#managedNewPassword').value;const confirmPassword=$('#managedConfirmPassword').value;
 if(newPassword.length<6||newPassword.length>128){msg.textContent='পাসওয়ার্ড ৬–১২৮ অক্ষরের হতে হবে।';return;}
 if(newPassword!==confirmPassword){msg.textContent='দুটি পাসওয়ার্ড মিলছে না।';return;}
 if(!confirm('এই ইউজারের পাসওয়ার্ড পরিবর্তন করবেন? পুরোনো সব লগইন সেশন বন্ধ হবে।'))return;
 try{const d=await api('/admin/user-password-reset',{userId:id,newPassword});msg.textContent=d.message||'পাসওয়ার্ড রিসেট হয়েছে।';$('#managedNewPassword').value='';$('#managedConfirmPassword').value='';}
 catch(e){msg.textContent=e.message;}
}
async function saveManagedUserBalance(id){
 const msg=$('#managedBalanceMsg');const balance=Number($('#setUserBalance').value);const note=$('#setUserBalanceNote').value.trim();
 if(!Number.isSafeInteger(balance)||balance<0||balance>1000000000){msg.textContent='০ বা তার বেশি সঠিক পূর্ণসংখ্যা দিন।';return;}
 if(!confirm('এই ইউজারের ব্যালেন্স সরাসরি '+balance+' Virtual Coin সেট করবেন?'))return;
 try{const d=await api('/admin/user-balance-set',{userId:id,balance,note});msg.textContent='নতুন ব্যালেন্স সংরক্ষণ হয়েছে: '+d.balance;await openManagedUser(id);}catch(e){msg.textContent=e.message;}
}

async function users(){const d=await api('/admin/users');$('#view').innerHTML=`<div class="card"><h3>Users & Free Credits</h3><div class="table-wrap"><table><tr><th>User</th><th>Email</th><th>Free Credits</th><th>Action</th></tr>${d.users.map(u=>`<tr><td>${esc(u.username)}</td><td>${esc(u.email)}</td><td>${u.balance}</td><td><button onclick="adjust('${u.id}')">Adjust</button></td></tr>`).join('')}</table></div></div>`}
async function adjust(id){const amount=prompt('ফ্রি ক্রেডিট যোগ করতে positive, কমাতে negative amount লিখুন');if(amount===null)return;const note=prompt('কারণ লিখুন')||'Admin adjustment';try{await api('/admin/balance',{userId:id,amount:Number(amount),note});users()}catch(e){alert(e.message)}}
async function cats(){const d=await api('/admin/categories');$('#view').innerHTML=`<div class="card"><h3>Add / Edit Category</h3><form id="cat"><input class="field" name="id" placeholder="ID (e.g. hot-games)"><input class="field" name="name" placeholder="Category name" required><input class="field" name="image_url" placeholder="Category image URL"><input class="field" name="sort_order" type="number" placeholder="Sort order"><button>Save Category</button></form></div><div class="card">${d.categories.map(c=>`<p>${esc(c.name)} · ${esc(c.image_url)} <button onclick="delCat('${c.id}')">Disable</button></p>`).join('')}</div>`;$('#cat').onsubmit=async e=>{e.preventDefault();const x=Object.fromEntries(new FormData(e.target));try{await api('/admin/categories',x);cats()}catch(err){alert(err.message)}}}
async function delCat(id){if(confirm('Disable category?')){await api('/admin/categories/'+id,null,'DELETE');cats()}}
async function games(){
 const [d,c]=await Promise.all([api('/admin/games'),api('/admin/categories')]);
 const existing=d.games.filter(g=>['aviator','superace'].includes(g.game_type));
 $('#view').innerHTML=`<div class="card"><h3>গেমের কার্ডের ছবি পরিবর্তন</h3>
 <p class="muted">Aviator বা Super Ace নির্বাচন করে ছবির সরাসরি URL দিন। Save Game করলে ইউজার সাইটে ছবিটি দেখা যাবে।</p>
 <form id="game">
 <label>আগের গেম নির্বাচন করুন</label>
 <select class="field" id="existingGame"><option value="">নতুন গেম / নিজে ID লিখুন</option>${d.games.map(g=>`<option value="${esc(g.id)}">${esc(g.name)} · ${esc(g.game_type)}</option>`).join('')}</select>
 <input class="field" name="id" id="gameId" placeholder="Game ID (e.g. aviator)" required>
 <input class="field" name="name" id="gameName" placeholder="Game name" required>
 <select class="field" name="category_id" id="gameCategory">${c.categories.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select>
 <label>কার্ডের ছবির লিংক (Image URL)</label>
 <input class="field" name="image_url" id="gameImageUrl" placeholder="https://example.com/aviator-image.jpg" type="url">
 <div id="gameImagePreview" class="muted" style="margin:4px 0 12px">ছবির লিংক দিলে এখানে প্রিভিউ দেখা যাবে।</div>
 <label>Game Type</label>
 <select class="field" name="game_type" id="gameType"><option value="aviator">Aviator</option><option value="superace">Super Ace</option><option value="html">Custom HTML</option></select>
 <label>Free-play HTML game upload (optional)</label><input class="field" id="htmlfile" type="file" accept=".html,.htm,text/html">
 <textarea class="field" id="htmlsource" name="html_content" placeholder="ফ্রি-প্লে HTML গেমের সোর্স (অথবা HTML ফাইল আপলোড করুন)"></textarea>
 <input class="field" name="sort_order" id="gameSort" type="number" placeholder="Sort order">
 <button class="primary">Save Game</button></form></div>
  <div class="card"><h3>আগের গেমগুলো — Delete Control</h3><p class="muted">Delete করলে গেমটি ইউজার সাইট থেকে লুকানো হবে; পুরোনো রাউন্ড/হিস্ট্রি অক্ষত থাকবে।</p>${d.games.map(g=>`<div class="row" style="justify-content:space-between;margin:8px 0"><span>${esc(g.name)} · ${esc(g.game_type)} · ${g.active ? 'চালু' : 'মুছে রাখা'}</span><span>${g.active ? `<button type="button" onclick="editGame('${esc(g.id)}')">Edit</button> <button type="button" onclick="delGame('${esc(g.id)}')">Delete</button>` : 'Deleted'}</span></div>`).join('')}</div>`;

  const preview=()=>{const url=$('#gameImageUrl').value.trim(),box=$('#gameImagePreview');box.innerHTML=url?`<img src="${esc(url)}" alt="Image preview" style="max-width:100%;max-height:150px;border-radius:8px" onerror="this.outerHTML='<span class=\\'muted\\'>ছবিটি লোড করা যায়নি। URL পরীক্ষা করুন।</span>'">`:'ছবির লিংক দিলে এখানে প্রিভিউ দেখা যাবে।';};
 $('#gameImageUrl').oninput=preview;
 $('#existingGame').onchange=()=>{const g=d.games.find(x=>x.id===$('#existingGame').value);if(!g)return;$('#gameId').value=g.id;$('#gameName').value=g.name;$('#gameCategory').value=g.category_id||'';$('#gameImageUrl').value=g.image_url||'';$('#gameType').value=g.game_type;$('#gameSort').value=g.sort_order??'';preview();};
 $('#htmlfile').onchange=async e=>{const f=e.target.files[0];if(f){if(f.size>500000)return alert('HTML ফাইল সর্বোচ্চ 500KB হতে পারবে');$('#htmlsource').value=await f.text();}};
 $('#game').onsubmit=async e=>{e.preventDefault();try{await api('/admin/games',Object.fromEntries(new FormData(e.target)));alert('গেমের তথ্য ও ছবির লিংক সেভ হয়েছে');games()}catch(err){alert(err.message)}};
}
function editGame(id){const s=$('#existingGame');if(s){s.value=id;s.dispatchEvent(new Event('change'));window.scrollTo({top:0,behavior:'smooth'});}}



const TK777_SLOT_IMAGE_ITEMS=[
 ['slot-display-super-elements','Super Elements'],['slot-display-azteca-legacy','Azteca Legacy'],['slot-display-flyx','FlyX'],
 ['slot-display-magic-ace','Magic Ace'],['slot-display-circus-joker','Circus Joker'],['slot-display-fortune-gems-3','Fortune Gems 3'],
 ['slot-display-super-ace-ii','Super Ace II'],['slot-display-boxing-king','Boxing King'],['slot-display-super-ace-deluxe','Super Ace Deluxe'],
 ['slot-display-dragon-gems','Dragon Gems'],['slot-display-treasures-of-aztec','Treasures of Aztec'],['slot-display-anubis-wrath','Anubis Wrath'],
 ['slot-display-golden-empire','Golden Empire'],['slot-display-money-coming','Money Coming'],['slot-display-fortune-gems','Fortune Gems'],
 ['slot-display-fortune-gems-2','Fortune Gems 2'],['slot-display-devil-fire-2','Devil Fire 2'],['slot-display-zeus','Zeus'],
 ['slot-display-wild-ace','Wild Ace'],['slot-display-golden-bank','Golden Bank'],['slot-display-party-night','Party Night'],
 ['slot-display-lucky-goldbricks','Lucky Goldbricks'],['slot-display-mahjong-ways','Mahjong Ways'],['slot-display-mahjong-ways-2','Mahjong Ways 2'],
 ['slot-display-fortune-tiger','Fortune Tiger'],['slot-display-fortune-ox','Fortune Ox'],['slot-display-fortune-rabbit','Fortune Rabbit'],
 ['slot-display-lucky-neko','Lucky Neko'],['slot-display-dragon-hatch','Dragon Hatch'],['slot-display-ganesha-fortune','Ganesha Fortune'],
 ['slot-display-wild-bandito','Wild Bandito'],['slot-display-ways-of-the-qilin','Ways of the Qilin']
];
async function gameImageLinks(){
 const [gameData,settingData]=await Promise.all([api('/admin/games'),api('/admin/settings')]);
 const gamesList=gameData.games||[];
 const values=Object.fromEntries((settingData.settings||[]).map(x=>[x.key,x.value]));
 let nameOverrides={};try{nameOverrides=JSON.parse(values.game_name_overrides||'{}');if(!nameOverrides||typeof nameOverrides!=='object')nameOverrides={};}catch{nameOverrides={};}
 const gameRows=gamesList.map(g=>({id:g.id,name:g.name,kind:'database',type:g.game_type||'',value:g.image_url||'',active:g.active}));
 const slotRows=TK777_SLOT_IMAGE_ITEMS.map(([id,name])=>({id,name:nameOverrides[id]||name,kind:'slot',type:'Slot',value:values['slot_display_image_'+id]||''}));
 const rowHtml=g=>'<div class="card" style="margin:10px 0;padding:12px"><label>'+esc(g.name)+' · '+esc(g.type)+' — Image URL</label><input class="field game-image-link-input" data-image-kind="'+g.kind+'" data-image-id="'+esc(g.id)+'" type="url" maxlength="1000" placeholder="https://example.com/game-image.webp" value="'+esc(g.value)+'"><img class="game-image-link-preview" data-preview-id="'+esc(g.kind+'-'+g.id)+'" src="'+esc(g.value)+'" alt="'+esc(g.name)+' preview" style="display:'+(g.value?'block':'none')+';max-width:130px;max-height:150px;object-fit:contain;margin:8px 0;border-radius:8px" onerror="this.style.display=\'none\'"><small class="muted">'+(g.active===0?'বর্তমানে সাইটে লুকানো':'')+'</small></div>';
 $('#view').innerHTML='<div class="card"><h3>Game Image Links</h3><p class="muted">প্রতিটি গেমের জন্য HTTPS ছবির সরাসরি লিংক দিন। Preview দেখে সবশেষে Save চাপুন। খালি রাখলে ওই গেমের নিজস্ব ডিফল্ট ছবি থাকলে সেটি দেখা যাবে।</p><h4>সাইটের ডাটাবেসের সব গেম ('+gameRows.length+')</h4>'+gameRows.map(rowHtml).join('')+'<h4>অতিরিক্ত Slot গেম ('+slotRows.length+')</h4>'+slotRows.map(rowHtml).join('')+'<button type="button" class="primary" id="saveAllGameImageLinks">সব গেমের Image URL সংরক্ষণ করুন</button><div id="gameImageLinksMsg" class="muted"></div></div>';
 document.querySelectorAll('.game-image-link-input').forEach(input=>input.addEventListener('input',()=>{
  const preview=document.querySelector('[data-preview-id="'+input.dataset.imageKind+'-'+input.dataset.imageId+'"]');
  if(preview){preview.src=input.value.trim();preview.style.display=input.value.trim()?'block':'none';}
 }));
 $('#saveAllGameImageLinks').onclick=async()=>{
  const button=$('#saveAllGameImageLinks'),msg=$('#gameImageLinksMsg');
  button.disabled=true;msg.textContent='ছবির লিংক সংরক্ষণ হচ্ছে…';
  try{
   const inputs=[...document.querySelectorAll('.game-image-link-input')];
   for(const input of inputs){
    const value=input.value.trim(),id=input.dataset.imageId,kind=input.dataset.imageKind;
    if(value&&!/^https:\/\//i.test(value))throw Error(id+': HTTPS Image URL দিন');
    if(kind==='database')await api('/admin/game-image',{id,image_url:value});
    else await api('/admin/settings',{key:'slot_display_image_'+id,value});
   }
   msg.textContent='সব '+inputs.length+'টি গেমের Image URL সংরক্ষণ হয়েছে। User Site রিফ্রেশ করলে আপডেট দেখা যাবে।';
  }catch(e){msg.textContent=e.message||'ছবির লিংক সংরক্ষণ করা যায়নি।';}
  finally{button.disabled=false;}
 };
}

async function gameNameEdit(){
 const [d,s]=await Promise.all([api('/admin/games'),api('/admin/settings')]);
 const settings=Object.fromEntries((s.settings||[]).map(x=>[x.key,x.value]));
 let overrides={};
 try{overrides=JSON.parse(settings.game_name_overrides||'{}');if(!overrides||typeof overrides!=='object')overrides={};}catch{overrides={};}
 const slotItems=[
  ['slot-display-super-elements','Super Elements'],['slot-display-azteca-legacy','Azteca Legacy'],['slot-display-flyx','FlyX'],
  ['slot-display-magic-ace','Magic Ace'],['slot-display-circus-joker','Circus Joker'],['slot-display-fortune-gems-3','Fortune Gems 3'],
  ['slot-display-super-ace-ii','Super Ace II'],['slot-display-boxing-king','Boxing King'],['slot-display-super-ace-deluxe','Super Ace Deluxe'],
  ['slot-display-dragon-gems','Dragon Gems'],['slot-display-treasures-of-aztec','Treasures of Aztec'],['slot-display-anubis-wrath','Anubis Wrath'],
  ['slot-display-golden-empire','Golden Empire'],['slot-display-money-coming','Money Coming'],['slot-display-fortune-gems','Fortune Gems'],
  ['slot-display-fortune-gems-2','Fortune Gems 2'],['slot-display-devil-fire-2','Devil Fire 2'],['slot-display-zeus','Zeus'],
  ['slot-display-wild-ace','Wild Ace'],['slot-display-golden-bank','Golden Bank'],['slot-display-party-night','Party Night'],
  ['slot-display-lucky-goldbricks','Lucky Goldbricks'],['slot-display-mahjong-ways','Mahjong Ways'],['slot-display-mahjong-ways-2','Mahjong Ways 2'],
  ['slot-display-fortune-tiger','Fortune Tiger'],['slot-display-fortune-ox','Fortune Ox'],['slot-display-fortune-rabbit','Fortune Rabbit'],
  ['slot-display-lucky-neko','Lucky Neko'],['slot-display-dragon-hatch','Dragon Hatch'],['slot-display-ganesha-fortune','Ganesha Fortune'],
  ['slot-display-wild-bandito','Wild Bandito'],['slot-display-ways-of-the-qilin','Ways of the Qilin']
 ];
 const rows=d.games.map(g=>({id:g.id,name:g.name,group:'গেম'})).concat(slotItems.map(([id,name])=>({id,name:overrides[id]||name,group:'Slot'})));
 $('#view').innerHTML='<div class="card"><h3>গেম নাম এডিট</h3><p class="muted">এখান থেকে প্রতিটি গেমের নাম পরিবর্তন করে Save Name চাপুন। পরিবর্তিত নাম User Site-এও দেখা যাবে। গেমের ID, ডিজাইন ও পুরোনো হিস্ট্রি অপরিবর্তিত থাকবে।</p>'+rows.map(g=>'<div class="row" style="gap:8px;align-items:center;margin:8px 0"><span style="width:54px;flex-shrink:0">'+esc(g.group)+'</span><input class="field game-name-edit" data-game-id="'+esc(g.id)+'" value="'+esc(g.name)+'" maxlength="80" style="flex:1;min-width:0"><button type="button" onclick="saveGameName(\''+esc(g.id)+'\')">Save Name</button></div>').join('')+'</div>';
}

async function saveGameName(id){
 const input=Array.from(document.querySelectorAll('.game-name-edit')).find(x=>x.dataset.gameId===id);
 const name=(input?.value||'').trim();
 if(!name)return alert('গেমের নাম লিখুন');
 try{await api('/admin/game-name',{id,name});alert('গেমের নাম পরিবর্তন হয়েছে');games();}
 catch(e){alert(e.message);}
}

async function delGame(id){if(confirm('এই গেমটি ইউজার সাইট থেকে মুছে ফেলবেন? পুরোনো হিস্ট্রি অক্ষত থাকবে।')){try{await api('/admin/games/'+id,null,'DELETE');games()}catch(e){alert(e.message)}}}

async function signupBonusSettings(){
 const d=await api('/admin/settings'),row=(d.settings||[]).find(x=>x.key==='signup_bonus_config');
 let cfg={amount:109,popupMessage:'নতুন প্লেয়ার বোনাস {amount} টাকা পেয়েছেন। গেম খেলুন ও জয়ী হন।'};
 try{if(row?.value)cfg={...cfg,...JSON.parse(row.value)};}catch{}
 $('#view').innerHTML='<div class="card"><h3>Signup Bonus Control</h3><p class="muted">নতুন অ্যাকাউন্ট রেজিস্ট্রেশনের সময় যে বোনাস দেওয়া হবে, তার পরিমাণ ও পপআপের লেখা নিয়ন্ত্রণ করুন। {amount} লিখলে সেখানে নির্ধারিত টাকার পরিমাণ দেখাবে।</p><label>প্রথম রেজিস্ট্রেশন বোনাস (BDT)</label><input class="field" id="signupBonusAmount" type="number" min="0" max="100000" step="1" value="'+Number(cfg.amount??109)+'"><label>পপআপের মেসেজ</label><textarea class="field" id="signupBonusPopupMessage" rows="4" maxlength="300">'+esc(cfg.popupMessage||'')+'</textarea><small class="muted">মেসেজে {amount} রাখুন, তাহলে বোনাসের পরিমাণ অটোমেটিক বসবে।</small><button class="primary" onclick="saveSignupBonusSettings()">Save Signup Bonus Settings</button><div id="signupBonusSaveMsg" class="muted"></div></div>';
}
async function saveSignupBonusSettings(){
 const msg=$('#signupBonusSaveMsg');
 try{const amount=Number($('#signupBonusAmount').value),popupMessage=$('#signupBonusPopupMessage').value.trim();if(!Number.isInteger(amount)||amount<0||amount>100000)throw Error('বোনাস ০ থেকে ১,০০,০০০ টাকার মধ্যে পূর্ণসংখ্যা দিন');if(!popupMessage||popupMessage.length>300)throw Error('পপআপের মেসেজ লিখুন (সর্বোচ্চ ৩০০ অক্ষর)');await api('/admin/settings',{key:'signup_bonus_config',value:JSON.stringify({amount,popupMessage})});msg.textContent='Signup Bonus Settings সংরক্ষণ হয়েছে। নতুন রেজিস্ট্রেশন থেকে কার্যকর হবে।';}catch(e){msg.textContent=e.message;}
}

async function newPlayerRewardSettings(){
 const d=await api('/admin/settings'),row=(d.settings||[]).find(x=>x.key==='new_player_reward_config');
 const defaults={days:7,cards:[{key:'welcome-2',amount:2,name:'নতুন সদস্যদের জন্য স্বাগত বোনাস',voucher:'WELCOME BONUS',voucherName:'Welcome Gift',description:'নতুন প্লেয়ার বোনাস',enabled:true},{key:'vip-5',amount:5,name:'VIP সদস্যদের বিশেষ পুরস্কার',voucher:'REWARD VOUCHER',voucherName:'VIP Bonus',description:'VIP Privilege Bonus',enabled:true},{key:'special-7',amount:7,name:'TK777-এর বিশেষ উপহার',voucher:'REWARD VOUCHER',voucherName:'Special Gift',description:'Special Gift Bonus',enabled:true}]};
 let cfg=defaults;try{if(row?.value)cfg={...defaults,...JSON.parse(row.value)};}catch{}
 const cards=defaults.cards.map(x=>({...x,...((cfg.cards||[]).find(y=>y.key===x.key)||{})}));
 $('#view').innerHTML='<div class="card"><h3>New Player Reward Control</h3><p class="muted">নতুন প্লেয়ারদের বোনাস কার্ড, পরিমাণ, লেখা, চালু/বন্ধ এবং রেজিস্ট্রেশনের পর ক্লেইমের সময়সীমা নিয়ন্ত্রণ করুন।</p><label>রেজিস্ট্রেশনের পর বোনাসের মেয়াদ (দিন)</label><input class="field" id="nprDays" type="number" min="1" max="30" value="'+Number(cfg.days||7)+'">'+cards.map((x,i)=>'<div class="card" style="margin-top:14px"><h4>বোনাস কার্ড '+(i+1)+'</h4><label>বোনাসের পরিমাণ (BDT)</label><input class="field" id="nprAmount'+i+'" type="number" min="0" max="100000" step="1" value="'+Number(x.amount||0)+'"><label>কার্ডের শিরোনাম</label><input class="field" id="nprName'+i+'" maxlength="100" value="'+esc(x.name)+'"><label>Voucher-এর উপরের লেখা</label><input class="field" id="nprVoucher'+i+'" maxlength="40" value="'+esc(x.voucher)+'"><label>Voucher-এর নাম</label><input class="field" id="nprVoucherName'+i+'" maxlength="50" value="'+esc(x.voucherName)+'"><label>Description</label><input class="field" id="nprDesc'+i+'" maxlength="120" value="'+esc(x.description)+'"><label><input id="nprEnabled'+i+'" type="checkbox" '+(x.enabled!==false?'checked':'')+'> এই বোনাস চালু রাখুন</label></div>').join('')+'<button class="primary" onclick="saveNewPlayerRewardSettings()">Save Reward Settings</button><div id="nprMsg" class="muted"></div></div>';
}
async function saveNewPlayerRewardSettings(){
 const msg=$('#nprMsg');
 try{
  const days=Number($('#nprDays').value);if(!Number.isInteger(days)||days<1||days>30)throw Error('মেয়াদ ১ থেকে ৩০ দিনের মধ্যে দিন');
  const keys=['welcome-2','vip-5','special-7'];
  const cards=keys.map((key,i)=>({key,amount:Number($('#nprAmount'+i).value),name:$('#nprName'+i).value.trim(),voucher:$('#nprVoucher'+i).value.trim(),voucherName:$('#nprVoucherName'+i).value.trim(),description:$('#nprDesc'+i).value.trim(),enabled:$('#nprEnabled'+i).checked,tone:['sky','rose','lime'][i]}));
  if(cards.some(x=>!Number.isInteger(x.amount)||x.amount<0||x.amount>100000||!x.name||!x.voucher||!x.voucherName||!x.description))throw Error('সব কার্ডের তথ্য সঠিকভাবে পূরণ করুন');
  await api('/admin/settings',{key:'new_player_reward_config',value:JSON.stringify({days,cards})});
  msg.textContent='Reward Settings সংরক্ষণ হয়েছে। নতুন সেটিংস এখন থেকে কার্যকর হবে।';
 }catch(e){msg.textContent=e.message;}
}

async function promotionSettings(){
 const d=await api('/admin/settings');
 const values=Object.fromEntries((d.settings||[]).map(x=>[x.key,x.value]));
 $('#view').innerHTML='<div class="card"><h3>Promotion Banners (সর্বোচ্চ ১০টি)</h3><p class="muted">প্রতিটি ঘরে HTTPS Image URL দিন। খালি রাখলে সেই ব্যানার মুছে যাবে।</p>'+Array.from({length:10},(_,n)=>n+1).map(i=>'<div class="banner-admin-row"><label>Promotion Banner '+i+' Image URL</label><input class="field promotion-banner-url" id="promotionBanner'+i+'" type="url" maxlength="1000" placeholder="https://example.com/banner.jpg" value="'+esc(values['promotion_banner_'+i]||'')+'"><img id="promotionBannerPreview'+i+'" class="banner-admin-preview" src="'+esc(values['promotion_banner_'+i]||'')+'" '+(values['promotion_banner_'+i]?'':'hidden')+'></div>').join('')+'<button class="primary" onclick="savePromotionBanners()">Save Promotion Banners</button><div id="promotionSaveMsg" class="muted"></div></div>';
 for(let i=1;i<=10;i++){const input=$('#promotionBanner'+i),img=$('#promotionBannerPreview'+i);input.addEventListener('input',()=>{img.src=input.value;img.hidden=!input.value;});}
}
async function savePromotionBanners(){
 const msg=$('#promotionSaveMsg');msg.textContent='Saving…';
 try{for(let i=1;i<=10;i++){const value=$('#promotionBanner'+i).value.trim();if(value&&!/^https:\/\//i.test(value))throw Error('Promotion Banner '+i+': HTTPS Image URL দিন');await api('/admin/settings',{key:'promotion_banner_'+i,value});}msg.textContent='১০টি Promotion Banner URL সংরক্ষণ হয়েছে। User Site রিফ্রেশ করলে দেখা যাবে।';}
 catch(e){msg.textContent=e.message;}
}
async function banners(){
 const d=await api('/admin/settings');
 const values=Object.fromEntries(d.settings.map(x=>[x.key,x.value]));
 $('#view').innerHTML='<div class="card"><h3>Home Banners (সর্বোচ্চ ৫টি)</h3><p class="muted">প্রতিটি ঘরে HTTPS Image URL দিন। খালি রাখলে সেই ব্যানার মুছে যাবে।</p>'+[1,2,3,4,5].map(i=>'<div class="banner-admin-row"><label>Banner '+i+' Image URL</label><input class="field" id="homeBanner'+i+'" type="url" maxlength="1000" placeholder="https://example.com/banner.jpg" value="'+esc(values['home_banner_'+i]||'')+'"><img id="homeBannerPreview'+i+'" class="banner-admin-preview" src="'+esc(values['home_banner_'+i]||'')+'" '+(values['home_banner_'+i]?'':'hidden')+'></div>').join('')+'<button class="primary" onclick="saveHomeBanners()">Save Banners</button><div id="bannerSaveMsg" class="muted"></div></div>';
 [1,2,3,4,5].forEach(i=>{const input=$('#homeBanner'+i),img=$('#homeBannerPreview'+i);input.addEventListener('input',()=>{img.src=input.value;img.hidden=!input.value;});});
}
async function saveHomeBanners(){
 const msg=$('#bannerSaveMsg');msg.textContent='Saving…';
 try{for(let i=1;i<=5;i++){const value=$('#homeBanner'+i).value.trim();if(value&&!/^https:\/\//i.test(value))throw Error('Banner '+i+': HTTPS Image URL দিন');await api('/admin/settings',{key:'home_banner_'+i,value});}msg.textContent='ব্যানার সংরক্ষণ হয়েছে।';}catch(e){msg.textContent=e.message;}
}




async function withdrawRequests(){
 const d=await api('/admin/withdraw-requests');
 $('#view').innerHTML='<div class="card"><h3>Withdrawal Requests</h3><p class="muted">Accept করলে শুধু Virtual Coin ইউজারের ব্যালেন্স থেকে কমবে। কোনো টাকা পাঠানো হয় না।</p><div id="withdrawAdminList"></div></div>';
 renderWithdrawRequests(d.requests||[]);
}
function renderWithdrawRequests(rows){
 const box=$('#withdrawAdminList');if(!box)return;
 box.innerHTML=rows.map(x=>'<div class="card"><b>'+esc(x.username||x.email||'User')+'</b><p>'+esc(x.method)+' · '+Number(x.amount)+' Virtual Coin</p><p>Withdrawal number: <b style="font-size:20px;letter-spacing:1px">'+esc(x.withdrawal_number||'—')+'</b></p><p>ওয়ালেট নম্বর: <b style="font-size:20px">'+esc(x.wallet_number||'—')+'</b></p><p>Balance: '+Number(x.balance||0)+' Coin</p><p>Status: '+esc(x.status)+' · '+esc(x.created_at)+'</p>'+(x.reject_reason?'<p>Reject Remark: '+esc(x.reject_reason)+'</p>':'')+(x.status==='pending'?'<button class="primary" onclick="reviewWithdrawRequest(\''+esc(x.id)+'\',\'approved\')">Approve</button> <button onclick="reviewWithdrawRequest(\''+esc(x.id)+'\',\'rejected\')">বাতিল করে কয়েন ফেরত</button>':'')+'</div>').join('')||'কোনো Withdrawal Request নেই';
}
async function reviewWithdrawRequest(id,status){
 const action=status==='approved'?'Approve':'বাতিল করে কয়েন ফেরত';
 let remark='',turnoverAmount=0;
 if(status==='rejected'){
  const enteredRemark=prompt('উইথড্র বাতিলের কারণ / Remark লিখুন (না দিতে চাইলে খালি রাখুন):','');
  remark=String(enteredRemark||'').trim().slice(0,500);
  const enteredTurnover=prompt('ইউজারের জন্য অতিরিক্ত Turnover কত সেট করবেন? টাকা লিখুন (না দিতে চাইলে খালি রাখুন):','');
  const turnoverText=String(enteredTurnover||'').trim();
  if(turnoverText){
   turnoverAmount=Number(turnoverText);
   if(!Number.isSafeInteger(turnoverAmount)||turnoverAmount<1||turnoverAmount>1000000000){alert('Turnover ১ থেকে ১,০০০,০০০,০০০-এর মধ্যে পূর্ণসংখ্যা হতে হবে।');return;}
  }
 }
 const details=status==='rejected'?(remark?'\nRemark: '+remark:'\nRemark: দেওয়া হয়নি')+(turnoverAmount?'\nTurnover: '+turnoverAmount+' টাকা':'\nTurnover: সেট করা হবে না'):'';
 if(!confirm('এই Withdrawal Request '+action+' করবেন?'+details))return;
 try{await api('/admin/withdraw-requests/review',{id,status,remark,turnoverAmount});await withdrawRequests();}
 catch(e){alert(e.message);}
}

async function depositSettingsNew(){
 const data=await api('/admin/settings');const row=(data.settings||[]).find(x=>x.key==='deposit_page_settings');
 let cfg={"pageTitle":"Deposit","methodTitle":"Deposit Method","channelTitle":"Payment Channel","amountTitle":"Deposit Amounts","amountPlaceholder":"100 - 50,000","depositInfo":"Deposit Info: 24/24","nextLabel":"Next","minAmount":100,"maxAmount":50000,"amounts":[100,300,500,1000,2000,3000,5000,10000,15000,20000,30000,50000],"methods":[{"id":"Nagad Send Money","title":"NAGAD SEND MONEY","short":"NAGAD","kind":"nagad","logoUrl":"","guideUrl":"","channels":["M SEND MONEY - নগদ পেমেন্ট চ্যানেল","A9 SEND MONEY- নগদ পেমেন্ট চ্যানেল","TF SEND MONEY- নগদ পেমেন্ট চ্যানেল"]},{"id":"Nagad VIP Cash Out","title":"NAGAD VIP CASH OUT","short":"NAGAD","kind":"nagad","logoUrl":"","guideUrl":"","channels":["G CASH OUT - নগদ পেমেন্ট চ্যানেল","SR CASH OUT - নগদ পেমেন্ট চ্যানেল"]},{"id":"bKash VIP Cash Out","title":"BKASH VIP CASH OUT","short":"BKASH","kind":"bkash","logoUrl":"","guideUrl":"","channels":["G CASH OUT - বিকাশ পেমেন্ট চ্যানেল"]},{"id":"bKash Send Money","title":"BKASH SEND MONEY","short":"BKASH","kind":"bkash","logoUrl":"","guideUrl":"","channels":["M SEND MONEY - বিকাশ পেমেন্ট চ্যানেল","A9 SEND MONEY- নগদ পেমেন্ট চ্যানেল","TF SEND MONEY- নগদ পেমেন্ট চ্যানেল"]},{"id":"Rocket Send Money","title":"ROCKET SEND MONEY","short":"ROCKET","kind":"rocket","logoUrl":"","guideUrl":"","channels":["SEND MONEY - রকেট পেমেন্ট চ্যানেল"]},{"id":"Rocket VIP Cash Out","title":"ROCKET VIP CASH OUT","short":"ROCKET","kind":"rocket","logoUrl":"","guideUrl":"","channels":["CASH OUT - রকেট পেমেন্ট চ্যানেল"]},{"id":"USDT-TRC20","title":"USDT-TRC20","short":"USDT","kind":"usdt","logoUrl":"","guideUrl":"","channels":["USDT TRC20 - CHANNEL 01"]}],"numbers":{"bkash":[],"nagad":[],"rocket":[]}};
 try{if(row)cfg={...cfg,...JSON.parse(row.value)};}catch{}
 cfg.numbers=cfg.numbers||{};
 const getList=(kind,type)=>{const v=cfg.numbers[kind];if(Array.isArray(v))return type==='sendMoney'?v:[];return Array.isArray(v?.[type])?v[type]:[];};
 window.depositSettingsDraft=cfg;
 const numberFields=['bkash','nagad','rocket'].map(k=>'<div class="card"><h4>'+k.toUpperCase()+'</h4><label>Send Money নম্বর (প্রতি লাইনে একটি, সর্বোচ্চ ২০টি)</label><textarea class="field dsnumbers" data-kind="'+k+'" data-type="sendMoney" rows="4" placeholder="01XXXXXXXXX">'+esc(getList(k,'sendMoney').join('\n'))+'</textarea><label>Cash Out নম্বর (প্রতি লাইনে একটি, সর্বোচ্চ ২০টি)</label><textarea class="field dsnumbers" data-kind="'+k+'" data-type="cashOut" rows="4" placeholder="01XXXXXXXXX">'+esc(getList(k,'cashOut').join('\n'))+'</textarea></div>').join('');
 const methodImageFields=(cfg.methods||[]).map((m,i)=>'<div class="card" style="margin:8px 0"><b>'+esc(m.title||m.id)+'</b><label>ডিপোজিট মেথড বাটনের Image URL</label><input class="field ds-method-image" data-index="'+i+'" type="url" value="'+esc(m.logoUrl||'')+'" placeholder="https://example.com/logo.png"><label>পেমেন্ট সম্পন্ন করার পেজের গোল লোগো Image URL</label><input class="field ds-payment-logo" data-index="'+i+'" type="url" value="'+esc(m.paymentPageLogoUrl||'')+'" placeholder="https://example.com/payment-logo.png"><div style="margin-top:6px;display:flex;gap:10px;align-items:center"><img src="'+esc(m.logoUrl||'')+'" alt="Method logo" style="width:48px;height:48px;object-fit:contain;'+(m.logoUrl?'':'display:none;')+'" onerror="this.style.display=\'none\'"><img src="'+esc(m.paymentPageLogoUrl||'')+'" alt="Circular payment logo preview" style="width:70px;height:70px;object-fit:contain;border-radius:50%;background:#fff;border:1px solid #ddd;padding:3px;'+(m.paymentPageLogoUrl?'':'display:none;')+'" onerror="this.style.display=\'none\'"></div></div>').join('');
 $('#view').innerHTML='<div class="card"><h3>ডিপজিট সেটিং নতুন</h3><p class="muted">প্রতিটি ওয়ালেটের Send Money ও Cash Out নম্বর আলাদা করে দিন।</p><div id="dsNumbers">'+numberFields+'</div><h3>Deposit Method Image URLs</h3><p class="muted">প্রতিটি বিকাশ, নগদ, রকেট ও USDT বাটনের ছবি আলাদাভাবে এখানে লিংক দিয়ে বসান।</p><div id="dsMethodImages">'+methodImageFields+'</div><label>সম্পূর্ণ Deposit Page Settings (পদ্ধতি, ছবি, Channel, Amount ইত্যাদি)</label><textarea class="field" id="depositSettingsJson" rows="20" style="width:100%;font-family:monospace"></textarea><button class="primary" onclick="saveDepositSettingsNew()">সব Deposit Settings সংরক্ষণ করুন</button><div id="depositSettingsNewMsg" class="muted"></div></div>';
 const safe={...cfg,numbers:{}};$('#depositSettingsJson').value=JSON.stringify(safe,null,2);
}
async function saveDepositSettingsNew(){
 const msg=$('#depositSettingsNewMsg');try{
 const cfg=JSON.parse($('#depositSettingsJson').value);document.querySelectorAll('.ds-method-image').forEach(input=>{const i=Number(input.dataset.index);const url=String(input.value||'').trim();if(url&&!/^https:\/\//i.test(url))throw Error('প্রতিটি পেমেন্ট ছবির জন্য সঠিক HTTPS Image URL দিন।');if(!cfg.methods||!cfg.methods[i])throw Error('পেমেন্ট মেথড পাওয়া যায়নি।');cfg.methods[i].logoUrl=url;});document.querySelectorAll('.ds-payment-logo').forEach(input=>{const i=Number(input.dataset.index);const url=String(input.value||'').trim();if(url&&!/^https:\/\//i.test(url))throw Error('পেমেন্ট পেজের প্রতিটি গোল লোগোর জন্য সঠিক HTTPS Image URL দিন।');if(!cfg.methods||!cfg.methods[i])throw Error('পেমেন্ট মেথড পাওয়া যায়নি।');cfg.methods[i].paymentPageLogoUrl=url;});cfg.numbers={};
 for(const k of ['bkash','nagad','rocket']){cfg.numbers[k]={};for(const type of ['sendMoney','cashOut']){const el=document.querySelector('.dsnumbers[data-kind="'+k+'"][data-type="'+type+'"]');const ns=el.value.split(/\s+/).map(x=>x.trim()).filter(Boolean);if(ns.length>20||ns.some(x=>!/^\d{11}$/.test(x))||new Set(ns).size!==ns.length)throw Error(k.toUpperCase()+' '+(type==='sendMoney'?'Send Money':'Cash Out')+' নম্বর ১১ ডিজিটের, ডুপ্লিকেট ছাড়া সর্বোচ্চ ২০টি দিন।');cfg.numbers[k][type]=ns;}}
 await api('/admin/settings',{key:'deposit_page_settings',value:JSON.stringify(cfg)});msg.textContent='Send Money ও Cash Out নম্বর আলাদাভাবে সংরক্ষণ হয়েছে।';
 }catch(e){msg.textContent=e.message;}
}

async function depositBannerSettings(){
 const data=await api('/admin/settings');
 const row=(data.settings||[]).find(x=>x.key==='deposit_page_settings');
 let cfg={};try{cfg=JSON.parse(String(row?.value||'{}'));}catch{}
 window.depositBannerDraft=cfg;
 const url=String(cfg.bannerImageUrl||'');
 $('#view').innerHTML='<div class="card"><h3>Deposit Banner Image URL</h3><p class="muted">Deposit Method-এর নিচে এবং Payment Channel-এর আগে যে ব্যানার দেখাবে, তার HTTPS Image URL এখানে দিন।</p><label>Banner Image URL</label><input class="field" id="depositBannerUrl" type="url" value="'+esc(url)+'" placeholder="https://example.com/deposit-banner.jpg" oninput="previewDepositBannerUrl(this.value)"><div id="depositBannerPreviewWrap" style="margin:12px 0;'+(url?'':'display:none;')+'"><img id="depositBannerPreview" src="'+esc(url)+'" alt="Deposit banner preview" style="display:block;width:100%;height:auto;object-fit:contain;border:1px solid #ddd"></div><button type="button" class="primary" onclick="saveDepositBannerSettings()">Save Deposit Banner</button><button type="button" onclick="document.getElementById(\'depositBannerUrl\').value=\'\';previewDepositBannerUrl(\'\')">ব্যানার সরান</button><div id="depositBannerMsg" class="muted"></div></div>';
}
function previewDepositBannerUrl(value){
 const url=String(value||'').trim(),wrap=$('#depositBannerPreviewWrap'),img=$('#depositBannerPreview');
 if(!wrap||!img)return;
 if(url){img.src=url;wrap.style.display='block';}else{img.removeAttribute('src');wrap.style.display='none';}
}
async function saveDepositBannerSettings(){
 const msg=$('#depositBannerMsg');
 try{
  const url=String($('#depositBannerUrl')?.value||'').trim();
  if(url&&!/^https:\/\//i.test(url))throw Error('সঠিক HTTPS Image URL দিন।');
  const data=await api('/admin/settings');
  const row=(data.settings||[]).find(x=>x.key==='deposit_page_settings');
  let cfg={};try{cfg=JSON.parse(String(row?.value||'{}'));}catch{}
  cfg.bannerImageUrl=url;
  await api('/admin/settings',{key:'deposit_page_settings',value:JSON.stringify(cfg)});
  window.depositBannerDraft=cfg;
  msg.textContent=url?'Deposit Banner সংরক্ষণ হয়েছে।':'Deposit Banner সরানো হয়েছে।';
 }catch(e){msg.textContent=e.message||'সংরক্ষণ করা যায়নি।';}
}


async function depositMethodImageSettings(){
 const data=await api('/admin/settings');
 const row=(data.settings||[]).find(x=>x.key==='deposit_page_settings');
 let cfg={};try{cfg=JSON.parse(String(row?.value||'{}'));}catch{}
 const methods=Array.isArray(cfg.methods)?cfg.methods:[];
 if(!methods.length)throw Error('Deposit Method তালিকা পাওয়া যায়নি।');
 const escAttr=v=>esc(String(v||''));
 const cards=methods.map((m,i)=>{
  const url=String(m.logoUrl||'');
  return '<div class="card" style="margin:10px 0"><b>'+esc(m.title||m.id||('Method '+(i+1)))+'</b><label>Image URL</label><input class="field deposit-method-image-url" data-index="'+i+'" type="url" value="'+escAttr(url)+'" placeholder="https://example.com/logo.png" oninput="previewDepositMethodImage('+i+',this.value)"><div id="depositMethodImagePreviewWrap'+i+'" style="margin-top:8px;'+(url?'':'display:none;')+'"><img id="depositMethodImagePreview'+i+'" src="'+escAttr(url)+'" alt="Payment method logo preview" style="width:76px;height:56px;object-fit:contain;border:1px solid #ddd;border-radius:8px;padding:4px"></div></div>';
 }).join('');
 $('#view').innerHTML='<div class="card"><h3>Deposit Method Image URLs</h3><p class="muted">প্রতিটি বিকাশ, নগদ, রকেট ও USDT পেমেন্ট মেথডের লোগো/ছবি আলাদাভাবে Image URL দিয়ে সেট করুন। খালি রাখলে আগের ডিফল্ট লোগো দেখাবে।</p>'+cards+'<button type="button" class="primary" onclick="saveDepositMethodImageSettings()">সব Image URL সংরক্ষণ করুন</button><div id="depositMethodImageMsg" class="muted"></div></div>';
 window.depositMethodImageDraft=cfg;
}
function previewDepositMethodImage(index,value){
 const url=String(value||'').trim(),wrap=document.getElementById('depositMethodImagePreviewWrap'+index),img=document.getElementById('depositMethodImagePreview'+index);
 if(!wrap||!img)return;
 if(url){img.src=url;wrap.style.display='block';}else{img.removeAttribute('src');wrap.style.display='none';}
}
async function saveDepositMethodImageSettings(){
 const msg=$('#depositMethodImageMsg');
 try{
  const data=await api('/admin/settings');
  const row=(data.settings||[]).find(x=>x.key==='deposit_page_settings');
  let cfg={};try{cfg=JSON.parse(String(row?.value||'{}'));}catch{}
  if(!Array.isArray(cfg.methods)||!cfg.methods.length)throw Error('Deposit Method তালিকা পাওয়া যায়নি।');
  document.querySelectorAll('.deposit-method-image-url').forEach(input=>{
   const i=Number(input.dataset.index),url=String(input.value||'').trim();
   if(url&&!/^https:\/\//i.test(url))throw Error('প্রতিটি ছবির জন্য সঠিক HTTPS Image URL দিন।');
   if(!Number.isInteger(i)||!cfg.methods[i])throw Error('পেমেন্ট মেথডের তথ্য পাওয়া যায়নি।');
   cfg.methods[i].logoUrl=url;
  });
  await api('/admin/settings',{key:'deposit_page_settings',value:JSON.stringify(cfg)});
  window.depositMethodImageDraft=cfg;
  msg.textContent='সব Deposit Method-এর Image URL সংরক্ষণ হয়েছে।';
 }catch(e){msg.textContent=e.message||'সংরক্ষণ করা যায়নি।';}
}

let depositBonusAdminOffers=[];
function depositBonusAdminAmount(o,amount){
 let n=Number(o.fixedAmount)>0?Number(o.fixedAmount):amount*Math.max(0,Number(o.percent)||0)/100;
 if(Number(o.minBonus)>0)n=Math.max(n,Number(o.minBonus));
 if(Number(o.maxBonus)>0)n=Math.min(n,Number(o.maxBonus));
 return Math.round(n*100)/100;
}
async function depositBonusSettings(){
 const d=await api('/admin/settings'),row=(d.settings||[]).find(x=>x.key==='deposit_bonus_settings');
 let cfg={enabled:true,offers:[]};try{if(row)cfg={...cfg,...JSON.parse(row.value)};}catch{}
 window.depositBonusDraft=cfg;
 renderDepositBonusSettingsEditor();
}
function renderDepositBonusSettingsEditor(){
 const cfg=window.depositBonusDraft||{enabled:true,offers:[]};
 const rows=(cfg.offers||[]).map((o,i)=>'<div class="card deposit-bonus-admin-row" data-index="'+i+'"><h4>বোনাস অফার '+(i+1)+'</h4><label>Offer ID</label><input class="field db-id" value="'+esc(o.id||'')+'" placeholder="first-deposit"><label>বোনাসের নাম</label><input class="field db-title" value="'+esc(o.title||'')+'"><label>বিস্তারিত</label><textarea class="field db-description" rows="2">'+esc(o.description||'')+'</textarea><div class="admin-grid"><div><label>বোনাস % (শতকরা)</label><input class="field db-percent" type="number" min="0" step="0.01" value="'+Number(o.percent||0)+'"></div><div><label>Fixed Bonus (টাকা, চাইলে)</label><input class="field db-fixed" type="number" min="0" step="0.01" value="'+Number(o.fixedAmount||0)+'"></div><div><label>সর্বনিম্ন ডিপোজিট</label><input class="field db-min-deposit" type="number" min="0" value="'+Number(o.minDeposit||0)+'"></div><div><label>সর্বোচ্চ ডিপোজিট</label><input class="field db-max-deposit" type="number" min="0" value="'+Number(o.maxDeposit||50000)+'"></div><div><label>সর্বনিম্ন বোনাস</label><input class="field db-min-bonus" type="number" min="0" step="0.01" value="'+Number(o.minBonus||0)+'"></div><div><label>সর্বোচ্চ বোনাস (0 = সীমা নেই)</label><input class="field db-max-bonus" type="number" min="0" step="0.01" value="'+Number(o.maxBonus||0)+'"></div><div><label>বোনাস Turnover Multiplier</label><input class="field db-turnover" type="number" min="0" step="0.1" value="'+Number(o.turnoverMultiplier??1)+'"></div><div><label>প্রতি ইউজারে সর্বোচ্চ Claim (0 = সীমা নেই)</label><input class="field db-max-claims" type="number" min="0" step="1" value="'+Number(o.maxClaimsPerUser??1)+'"></div></div><label><input class="db-enabled" type="checkbox" '+(o.enabled===false?'':'checked')+'> অফার চালু</label> <button type="button" onclick="removeDepositBonusOffer('+i+')">এই অফার মুছুন</button></div>').join('');
 $('#view').innerHTML='<div class="card"><h3>Deposit Bonus Control</h3><p class="muted">এখানে অফার তৈরি করুন। ইউজার ডিপোজিটের সময় প্রযোজ্য অফার বেছে নিতে পারবে; Admin Accept করার সময় অফার বদলাতে বা নিজে Bonus Amount লিখতেও পারবেন।</p><label><input type="checkbox" id="depositBonusEnabled" '+(cfg.enabled===true?'checked':'')+'> User Deposit Page-এ Bonus Offer দেখান</label><div id="depositBonusOfferList">'+rows+'</div><button type="button" onclick="addDepositBonusOffer()">＋ নতুন Bonus Offer</button> <button type="button" class="primary" onclick="saveDepositBonusSettings()">সব Bonus Settings সংরক্ষণ করুন</button><div id="depositBonusSettingsMsg" class="muted"></div></div>';
}
function addDepositBonusOffer(){
 const cfg=window.depositBonusDraft||{enabled:true,offers:[]};
 cfg.offers=cfg.offers||[];cfg.offers.push({id:'bonus-'+Date.now(),title:'নতুন ডিপোজিট বোনাস',description:'',percent:0,fixedAmount:0,minDeposit:0,maxDeposit:50000,minBonus:0,maxBonus:0,turnoverMultiplier:1,maxClaimsPerUser:1,enabled:true});
 window.depositBonusDraft=cfg;renderDepositBonusSettingsEditor();
}
function removeDepositBonusOffer(i){
 const cfg=window.depositBonusDraft||{offers:[]};cfg.offers.splice(i,1);window.depositBonusDraft=cfg;renderDepositBonusSettingsEditor();
}
async function saveDepositBonusSettings(){
 const msg=$('#depositBonusSettingsMsg');
 try{
  const offers=[...document.querySelectorAll('.deposit-bonus-admin-row')].map(row=>({
   id:String(row.querySelector('.db-id')?.value||'').trim(),
   title:String(row.querySelector('.db-title')?.value||'').trim(),
   description:String(row.querySelector('.db-description')?.value||'').trim(),
   percent:Number(row.querySelector('.db-percent')?.value||0),
   fixedAmount:Number(row.querySelector('.db-fixed')?.value||0),
   minDeposit:Number(row.querySelector('.db-min-deposit')?.value||0),
   maxDeposit:Number(row.querySelector('.db-max-deposit')?.value||0),
   minBonus:Number(row.querySelector('.db-min-bonus')?.value||0),
   maxBonus:Number(row.querySelector('.db-max-bonus')?.value||0),
   turnoverMultiplier:Number(row.querySelector('.db-turnover')?.value||0),
   maxClaimsPerUser:Number(row.querySelector('.db-max-claims')?.value||0),
   enabled:!!row.querySelector('.db-enabled')?.checked
  }));
  if(offers.some(o=>!o.id||!o.title||o.minDeposit<0||o.maxDeposit<o.minDeposit||o.percent<0||o.fixedAmount<0||o.turnoverMultiplier<0))throw Error('প্রতিটি অফারের নাম, ID ও সঠিক সীমা দিন।');
  if(new Set(offers.map(o=>o.id)).size!==offers.length)throw Error('প্রতিটি Offer ID আলাদা হতে হবে।');
  const cfg={enabled:!!$('#depositBonusEnabled')?.checked,offers};
  await api('/admin/settings',{key:'deposit_bonus_settings',value:JSON.stringify(cfg)});
  window.depositBonusDraft=cfg;msg.textContent='Deposit Bonus Settings সংরক্ষণ হয়েছে।';
 }catch(e){msg.textContent=e.message||'সংরক্ষণ করা যায়নি।';}
}
function syncAdminDepositBonus(id){
 const select=document.getElementById('depositBonusOffer_'+id),row=select?.closest('.deposit-request-bonus');
 if(!select||!row)return;
 const offer=depositBonusAdminOffers.find(x=>x.id===select.value);
 const amount=Number(row.dataset.amount||0);
 row.querySelector('.deposit-bonus-title').value=offer?String(offer.title||''):'';
 row.querySelector('.deposit-bonus-amount').value=offer?depositBonusAdminAmount(offer,amount):'0';
 row.querySelector('.deposit-bonus-turnover').value=offer?Number(offer.turnoverMultiplier??1):'0';
}
async function demoDepositRequests(){
 const [d,s]=await Promise.all([api('/admin/demo-deposits'),api('/admin/settings')]);
 const row=(s.settings||[]).find(x=>x.key==='deposit_bonus_settings');
 let cfg={enabled:false,offers:[]};try{if(row)cfg=JSON.parse(row.value);}catch{}
 depositBonusAdminOffers=(cfg&&Array.isArray(cfg.offers)?cfg.offers:[]).filter(x=>x&&x.enabled!==false);
 $('#view').innerHTML='<div class="card"><h3>Deposit Requests</h3><p class="muted">পেমেন্ট যাচাই করুন। ইউজার যে Wallet Number-এ টাকা পাঠিয়েছে সেটি এখানে দেখাবে। Accept করার সময় Bonus নির্বাচন বা নিজে Bonus যোগ করতে পারবেন।</p><div id="demoDepositAdminList"></div></div>';
 renderDemoDepositRequests(d.requests||[]);
}
function renderDemoDepositRequests(rows){
 const box=$('#demoDepositAdminList');if(!box)return;
 box.innerHTML=rows.map(x=>{
  const selected=depositBonusAdminOffers.some(o=>o.id===x.bonus_offer_id)?x.bonus_offer_id:'';
  const opts='<option value="">কোনো বোনাস নয়</option>'+depositBonusAdminOffers.map(o=>'<option value="'+esc(o.id)+'" '+(selected===o.id?'selected':'')+'>'+esc(o.title)+' · '+(Number(o.percent)>0?Number(o.percent)+'%':(Number(o.fixedAmount)>0?'Fixed':'Custom'))+'</option>').join('');
  const offer=depositBonusAdminOffers.find(o=>o.id===selected);
  const bonus=offer?depositBonusAdminAmount(offer,Number(x.amount||0)):Number(x.bonus_amount||0);
  const title=offer?offer.title:(x.promotions||'');
  const multiplier=offer?Number(offer.turnoverMultiplier??1):0;
  return '<div class="card"><b>'+esc(x.username||x.email||'User')+'</b><p>'+esc(x.method)+' · BDT '+Number(x.amount).toLocaleString('en-US')+'</p><p>Payment Channel: <b>'+esc(x.payment_channel||'—')+'</b></p><p>যে Wallet Number-এ পাঠিয়েছে: <b>'+esc(x.wallet_number||'—')+'</b></p><p>Deposit ID: <b>'+esc(x.deposit_serial||'—')+'</b></p><p>Transaction ID: <b>'+esc(x.demo_reference)+'</b></p><p>বর্তমান ব্যালেন্স: BDT '+Number(x.balance||0).toLocaleString('en-US')+'</p><p>Status: '+esc(x.status==='accepted'?'Accepted':x.status==='cancelled'?'Cancelled':'Pending')+' · '+esc(x.created_at)+'</p>'+(x.status==='pending'?'<div class="deposit-request-bonus" data-amount="'+Number(x.amount||0)+'"><label>Bonus Offer নির্বাচন করুন</label><select class="field" id="depositBonusOffer_'+esc(x.id)+'" onchange="syncAdminDepositBonus(\''+esc(x.id)+'\')">'+opts+'</select><label>Bonus Name</label><input class="field deposit-bonus-title" id="depositBonusTitle_'+esc(x.id)+'" value="'+esc(title)+'" placeholder="Bonus Name"><label>Bonus Amount (BDT)</label><input class="field deposit-bonus-amount" id="depositBonusAmount_'+esc(x.id)+'" type="number" min="0" step="0.01" value="'+bonus+'"><label>Bonus Turnover Multiplier</label><input class="field deposit-bonus-turnover" id="depositBonusTurnover_'+esc(x.id)+'" type="number" min="0" step="0.1" value="'+multiplier+'"><label>Received Amount (ইউজারের Deposit History-তে দেখাবে)</label><input class="field" id="depositReceivedAmount_'+esc(x.id)+'" type="number" min="0" max="1000000000" step="0.01" value="'+Number(x.amount||0)+'" placeholder="Received Amount"><button class="primary" onclick="reviewDemoDeposit(\''+esc(x.id)+'\',\'accepted\')">Accept & Add Balance</button> <button onclick="reviewDemoDeposit(\''+esc(x.id)+'\',\'cancelled\')">Cancel</button></div>':x.status==='accepted'?'<p>Received Amount: BDT '+Number(x.received_amount||0).toLocaleString('en-US',{minimumFractionDigits:2})+'</p><p>Bonus: '+esc(x.promotions||'None')+' · BDT '+Number(x.bonus_amount||0).toLocaleString('en-US',{minimumFractionDigits:2})+'</p>':'')+'<button onclick="deleteDemoDeposit(\''+esc(x.id)+'\')">Delete Record</button></div>';
 }).join('')||'কোনো Deposit Request নেই';
}
async function reviewDemoDeposit(id,status){
 const label=status==='accepted'?'Accept করে ব্যালেন্স যোগ':'Cancel';
 let received_amount,bonus_amount=0,bonus_title='',bonus_turnover_multiplier=0,bonus_offer_id='';
 if(status==='accepted'){
  const field=document.getElementById('depositReceivedAmount_'+id);received_amount=Number(field?.value);
  if(!Number.isFinite(received_amount)||received_amount<0||received_amount>1000000000){alert('সঠিক Received Amount লিখুন।');return;}
  bonus_amount=Number(document.getElementById('depositBonusAmount_'+id)?.value||0);
  bonus_title=String(document.getElementById('depositBonusTitle_'+id)?.value||'').trim();
  bonus_turnover_multiplier=Number(document.getElementById('depositBonusTurnover_'+id)?.value||0);
  bonus_offer_id=String(document.getElementById('depositBonusOffer_'+id)?.value||'');
  if(!Number.isFinite(bonus_amount)||bonus_amount<0||!Number.isFinite(bonus_turnover_multiplier)||bonus_turnover_multiplier<0||bonus_amount>1000000000||(bonus_amount>0&&!bonus_title)){alert('সঠিক Bonus Name, Amount ও Turnover দিন।');return;}
 }
 if(!confirm('পেমেন্ট যাচাই করেছেন তো? এই Deposit Request '+label+' করবেন?'+(bonus_amount?'\nBonus: '+bonus_title+' · BDT '+bonus_amount:'')))return;
 try{await api('/admin/demo-deposits/review',{id,status,...(status==='accepted'?{received_amount,bonus_amount,bonus_title,bonus_turnover_multiplier,bonus_offer_id}:{})});await demoDepositRequests();}
 catch(e){alert(e.message);}
}
async function deleteDemoDeposit(id){if(!confirm('এই Deposit Record মুছে ফেলবেন?'))return;try{await api('/admin/demo-deposits/'+encodeURIComponent(id),null,'DELETE');await demoDepositRequests();}catch(e){alert(e.message);}}

async function coinRequests(){
 const d=await api('/admin/coin-requests');
 $('#view').innerHTML=`<div class="card"><h3>Free Virtual Coin Requests</h3><p class="muted">Approve করলে তবেই ইউজারের ব্যালেন্সে নগদমূল্যহীন Virtual Coin যোগ হবে।</p><label>মোবাইল নম্বর দিয়ে খুঁজুন</label><input class="field" id="coinSearch" placeholder="মোবাইল নম্বর" oninput="searchCoinRequests()"><div id="coinRequestAdminList"></div></div>`;
 renderCoinRequests(d.requests||[]);
}
function renderCoinRequests(rows){
 const box=$('#coinRequestAdminList');if(!box)return;
 box.innerHTML=rows.map(x=>`<div class="card"><b>${esc(x.username||x.email)}</b><p>${esc(x.email)} • ${Number(x.amount)} Virtual Coin</p><p>Status: ${esc(x.status)} • ${esc(x.created_at)}</p>${x.status==='pending'?'<button class="primary" onclick="reviewCoinRequest(\''+esc(x.id)+'\',\'approved\')">Accept</button> <button onclick="reviewCoinRequest(\''+esc(x.id)+'\',\'rejected\')">Reject</button>':''}</div>`).join('')||'কোনো Request নেই';
}
async function searchCoinRequests(){const q=$('#coinSearch').value;const d=await api('/admin/coin-requests?q='+encodeURIComponent(q));renderCoinRequests(d.requests||[]);}
async function reviewCoinRequest(id,status){try{await api('/admin/coin-requests/review',{id,status});await searchCoinRequests();}catch(e){alert(e.message);}}

async function demoNumberSettings(){
 const d=await api('/admin/settings');
 const values=Object.fromEntries((d.settings||[]).map(s=>[s.key,s.value]));
 const current=values.demo_display_number||'01790365006';
 const demoMethods=[['bkash','বিকাশ','12345678912'],['nagad','নগদ','55555555555'],['rocket','রকেট','33333333333']];
 const methodFields=demoMethods.map(([id,label,fallback])=>'<div><label>'+label+' Demo Number</label><input class="field" id="demoMethodNumber-'+id+'" type="tel" inputmode="numeric" maxlength="11" value="'+esc(values['demo_number_'+id]||fallback)+'" placeholder="১১ সংখ্যার কাল্পনিক নম্বর"></div>').join('');
 const bkashIds=readWithdrawDemoIds(values.withdraw_demo_ids_bkash,'DEMO-BKASH-01');
 const nagadIds=readWithdrawDemoIds(values.withdraw_demo_ids_nagad,'DEMO-NAGAD-01');
 const rocketIds=readWithdrawDemoIds(values.withdraw_demo_ids_rocket,'DEMO-ROCKET-01');
 $('#view').innerHTML='<div class="card"><h3>Withdrawal Demo পরিচিতি</h3><p class="muted">এগুলো আসল মোবাইল নম্বর নয়; শুধু কাল্পনিক Demo কোড। ＋ দিয়ে নতুন কোড যোগ এবং Remove দিয়ে মুছতে পারবেন।</p><h4>বিকাশ Demo কোড</h4><div id="withdrawDemoBkashList">'+renderWithdrawDemoInputs('bkash',bkashIds)+'</div><button type="button" onclick="addWithdrawDemoInput(\'bkash\')">＋ Add bKash Demo</button><h4>নগদ Demo কোড</h4><div id="withdrawDemoNagadList">'+renderWithdrawDemoInputs('nagad',nagadIds)+'</div><button type="button" onclick="addWithdrawDemoInput(\'nagad\')">＋ Add Nagad Demo</button><h4>রকেট Demo কোড</h4><div id="withdrawDemoRocketList">'+renderWithdrawDemoInputs('rocket',rocketIds)+'</div><button type="button" onclick="addWithdrawDemoInput(\'rocket\')">＋ Add Rocket Demo</button><button class="primary" onclick="saveWithdrawDemoIds()">Save Withdrawal Demo Codes</button><div id="withdrawDemoIdsMsg" class="muted"></div></div><div class="card"><h3>তিনটি Demo নম্বর পরিবর্তন</h3><p class="muted">নিচের পুরোনো Deposit Demo নম্বর সেটিং আলাদা; Withdrawal Demo কোডের সঙ্গে যুক্ত নয়।</p>'+methodFields+'<button class="primary" onclick="saveDemoMethodNumbers()">Save Three Demo Numbers</button><div id="demoMethodNumbersMsg" class="muted"></div></div><div class="card"><h3>পুরোনো সাধারণ Demo নম্বর</h3><label>Demo Display Number</label><input class="field" id="demoDisplayNumberInput" type="tel" inputmode="numeric" maxlength="11" value="'+esc(current)+'" placeholder="01XXXXXXXXX"><button class="primary" onclick="saveDemoDisplayNumber()">Save Number</button><div id="demoDisplayNumberMsg" class="muted"></div></div>';
}
function readWithdrawDemoIds(raw,fallback){
 try{const v=JSON.parse(raw||'null');return Array.isArray(v)?v.filter(x=>/^DEMO-[A-Z0-9-]{1,24}$/.test(String(x))).slice(0,10):[fallback];}catch{return [fallback];}
}
function renderWithdrawDemoInputs(kind,items){
 return items.map(v=>'<div class="row" style="gap:8px;align-items:center"><input class="field withdraw-demo-id" data-kind="'+kind+'" maxlength="29" value="'+esc(v)+'" placeholder="DEMO-'+kind.toUpperCase()+'-01"><button type="button" onclick="this.parentElement.remove()">Remove</button></div>').join('');
}
function addWithdrawDemoInput(kind){
 const box=$('#withdrawDemo'+(kind==='bkash'?'Bkash':kind==='nagad'?'Nagad':'Rocket')+'List');if(!box)return;
 const count=box.querySelectorAll('.withdraw-demo-id').length;if(count>=10)return alert('সর্বোচ্চ ১০টি Demo কোড যোগ করা যাবে।');
 box.insertAdjacentHTML('beforeend',renderWithdrawDemoInputs(kind,['DEMO-'+kind.toUpperCase()+'-'+String(count+1).padStart(2,'0')]));
}
async function saveWithdrawDemoIds(){
 const msg=$('#withdrawDemoIdsMsg');
 try{
  for(const kind of ['bkash','nagad','rocket']){
   const vals=[...document.querySelectorAll('.withdraw-demo-id[data-kind="'+kind+'"]')].map(x=>x.value.trim().toUpperCase());
   if(vals.length>10||vals.some(x=>!/^DEMO-[A-Z0-9-]{1,24}$/.test(x))||new Set(vals).size!==vals.length)throw Error('শুধু DEMO- দিয়ে শুরু কাল্পনিক কোড দিন; একই কোড দুবার নয়, সর্বোচ্চ ১০টি।');
   await api('/admin/settings',{key:'withdraw_demo_ids_'+kind,value:JSON.stringify(vals)});
  }
  msg.textContent='Withdrawal Demo কোড সংরক্ষণ হয়েছে।';
 }catch(e){msg.textContent=e.message;}
}

async function saveDemoMethodNumbers(){
 const msg=$('#demoMethodNumbersMsg');
 const fields=[['bkash','বিকাশ'],['nagad','নগদ'],['rocket','রকেট']];
 try{
  for(const [id,label] of fields){
   const value=$('#demoMethodNumber-'+id).value.trim();
   if(!/^\d{11}$/.test(value))throw Error(label+' নম্বরটি ঠিক ১১ সংখ্যার হতে হবে।');
  }
  for(const [id] of fields) await api('/admin/settings',{key:'demo_number_'+id,value:$('#demoMethodNumber-'+id).value.trim()});
  msg.textContent='তিনটি Demo নম্বর সংরক্ষণ হয়েছে।';
 }catch(e){msg.textContent=e.message;}
}

async function saveDemoDisplayNumber(){
 const input=$('#demoDisplayNumberInput');
 const msg=$('#demoDisplayNumberMsg');
 const value=input.value.trim();
 if(!/^01[3-9][0-9]{8}$/.test(value)){msg.textContent='সঠিক ১১ সংখ্যার Demo নম্বর দিন (01 দিয়ে শুরু)।';return;}
 try{await api('/admin/settings',{key:'demo_display_number',value});msg.textContent='Demo নম্বর সংরক্ষণ হয়েছে।';}
 catch(e){msg.textContent=e.message;}
}

async function withdrawalSettings(){
 try{
  const d=await api('/admin/settings');
  const values=Object.fromEntries((d.settings||[]).map(s=>[s.key,s.value]));
  const bkash=readWithdrawDemoIds(values.withdraw_demo_ids_bkash,'DEMO-BKASH-01');
  const nagad=readWithdrawDemoIds(values.withdraw_demo_ids_nagad,'DEMO-NAGAD-01');
  const rocket=readWithdrawDemoIds(values.withdraw_demo_ids_rocket,'DEMO-ROCKET-01');
  let withdrawData={fields:{}};
  try{if(values.withdraw_content)withdrawData=JSON.parse(values.withdraw_content);}catch{}
  const popupText=(withdrawData.fields||{}).refreshPopupText||'Transfer To Main Wallet';
  const amountPlaceholder=(withdrawData.fields||{}).amountPlaceholder||'100 ~ 15,000';
  const placeholderFor=kind=>(withdrawData.fields||{})['amountPlaceholder'+kind.charAt(0).toUpperCase()+kind.slice(1)]||amountPlaceholder;
  const limitFor=kind=>values['minimum_withdraw_amount_'+kind]||values.minimum_withdraw_amount||'100';
  $('#view').innerHTML=`
   <div class="card withdrawal-admin-card">
    <h3>Withdrawal Settings</h3>
    <p class="muted">Withdrawal পেজের নম্বর/ডেমো কোড, Balance Refresh Popup এবং Withdrawal Limit এখান থেকে নিয়ন্ত্রণ করুন।</p>
    <h4>ইউজার সার্চ করে Withdrawal Wallet নাম্বার ডিলেট</h4>
    <p class="muted">ইউজারের মোবাইল নম্বর লিখে সার্চ করুন। শুধু সেই ইউজারের সংরক্ষিত bKash, Nagad ও Rocket নাম্বার দেখা যাবে। Delete শুধু Admin করতে পারবেন।</p>
    <div class="row" style="gap:8px;align-items:center"><input class="field" id="adminWithdrawSearch" type="tel" inputmode="numeric" placeholder="ইউজারের মোবাইল নম্বর" onkeydown="if(event.key==='Enter')searchAdminWithdrawUser()"><button type="button" class="primary" onclick="searchAdminWithdrawUser()">Search</button></div>
    <div id="adminWithdrawAccounts" style="margin-top:10px"><p class="muted">সার্চ করতে মোবাইল নম্বর লিখুন।</p></div>
    <div id="adminWithdrawAccountsMsg" class="muted"></div>
    <hr>
    <h4>১. বিকাশ নম্বর / Demo Code</h4><div id="withdrawDemoBkashList">${renderWithdrawDemoInputs('bkash',bkash)}</div>
    <button type="button" class="withdraw-admin-add" onclick="addWithdrawDemoInput('bkash')">＋ Add bKash</button>
    <h4>২. নগদ নম্বর / Demo Code</h4><div id="withdrawDemoNagadList">${renderWithdrawDemoInputs('nagad',nagad)}</div>
    <button type="button" class="withdraw-admin-add" onclick="addWithdrawDemoInput('nagad')">＋ Add Nagad</button>
    <h4>৩. রকেট নম্বর / Demo Code</h4><div id="withdrawDemoRocketList">${renderWithdrawDemoInputs('rocket',rocket)}</div>
    <button type="button" class="withdraw-admin-add" onclick="addWithdrawDemoInput('rocket')">＋ Add Rocket</button>
    <p class="muted">প্রতিটি কোডের ঘরে লিখে পরিবর্তন করুন, Remove দিয়ে মুছুন। সর্বোচ্চ ১০টি করে কোড রাখা যাবে।</p>
    <h4>৪. Balance Refresh Popup</h4>
    <label>Popup-এর লেখা</label>
    <input class="field" id="withdrawRefreshPopupText" maxlength="180" value="${esc(popupText)}" placeholder="Popup-এর লেখা">
    <h4>৫. Withdrawal Limit — পদ্ধতি অনুযায়ী</h4>
    <label>bKash সর্বনিম্ন Withdrawal Amount (BDT)</label>
    <input class="field" id="withdrawMinimumBkash" type="number" min="1" max="10000000" step="1" value="${esc(limitFor('bkash'))}">
    <label>Nagad সর্বনিম্ন Withdrawal Amount (BDT)</label>
    <input class="field" id="withdrawMinimumNagad" type="number" min="1" max="10000000" step="1" value="${esc(limitFor('nagad'))}">
    <label>Rocket সর্বনিম্ন Withdrawal Amount (BDT)</label>
    <input class="field" id="withdrawMinimumRocket" type="number" min="1" max="10000000" step="1" value="${esc(limitFor('rocket'))}">
    <h4>৬. Amount ঘরের Placeholder — পদ্ধতি অনুযায়ী</h4>
    <label>bKash Amount Placeholder</label>
    <input class="field" id="withdrawAmountPlaceholderBkash" maxlength="80" value="${esc(placeholderFor('bkash'))}" placeholder="যেমন: 100 ~ 15,000">
    <label>Nagad Amount Placeholder</label>
    <input class="field" id="withdrawAmountPlaceholderNagad" maxlength="80" value="${esc(placeholderFor('nagad'))}" placeholder="যেমন: 100 ~ 15,000">
    <label>Rocket Amount Placeholder</label>
    <input class="field" id="withdrawAmountPlaceholderRocket" maxlength="80" value="${esc(placeholderFor('rocket'))}" placeholder="যেমন: 100 ~ 15,000">
    <button type="button" class="primary" onclick="saveWithdrawalSettings()">সব Withdrawal Settings সংরক্ষণ করুন</button>
    <div id="withdrawalSettingsMsg" class="muted"></div>
   </div>`;
 }catch(e){$('#view').innerHTML='<div class="card">'+esc(e.message)+'</div>';}
}
async function searchAdminWithdrawUser(){
 const box=$('#adminWithdrawAccounts'),input=$('#adminWithdrawSearch');
 if(!box||!input)return;
 const q=input.value.trim();
 if(q.length<3){box.innerHTML='<p class="muted">কমপক্ষে ৩টি সংখ্যা দিয়ে ইউজার সার্চ করুন।</p>';return;}
 box.innerHTML='<p class="muted">সার্চ হচ্ছে…</p>';
 try{
  const d=await api('/admin/withdrawal-accounts?q='+encodeURIComponent(q));
  const users=Array.isArray(d.users)?d.users:[];
  if(!users.length){box.innerHTML='<p class="muted">এই নম্বরে কোনো ইউজার পাওয়া যায়নি।</p>';return;}
  box.innerHTML=users.map(u=>{
   const accounts=Array.isArray(u.accounts)?u.accounts:[];
   return '<div class="card" style="margin:10px 0"><b>ইউজার: '+esc(u.username||'নাম নেই')+'</b><p>মোবাইল: '+esc(u.phone||'—')+'</p><p>সংরক্ষিত নাম্বার: '+accounts.length+'/5</p>'+
    (accounts.length?accounts.map(x=>'<div class="row" style="gap:8px;align-items:center;justify-content:space-between;border-top:1px solid var(--line,#ddd);padding:10px 0"><div><b>'+esc(x.method)+'</b><div>'+esc(x.number)+'</div></div><button type="button" class="danger" onclick="deleteAdminWithdrawAccount(\''+esc(x.id)+'\',\''+esc(q)+'\')">Delete</button></div>').join(''):'<p class="muted">এই ইউজার কোনো Withdrawal নাম্বার যোগ করেনি।</p>')+'</div>';
  }).join('');
 }catch(e){box.innerHTML='<p class="muted">'+esc(e.message)+'</p>';}
}
async function deleteAdminWithdrawAccount(id,q){
 if(!confirm('এই ইউজারের Withdrawal নাম্বারটি ডিলেট করবেন?'))return;
 try{
  await api('/admin/withdrawal-accounts',{id});
  await searchAdminWithdrawUser();
  const msg=$('#adminWithdrawAccountsMsg');if(msg)msg.textContent='নাম্বার ডিলেট হয়েছে। ইউজার এখন নতুন নাম্বার যোগ করতে পারবে।';
 }catch(e){const msg=$('#adminWithdrawAccountsMsg');if(msg)msg.textContent=e.message;}
}

async function saveWithdrawalSettings(){
 const msg=$('#withdrawalSettingsMsg');
 try{
  const demoIds={};
  for(const kind of ['bkash','nagad','rocket']){
   const vals=[...document.querySelectorAll('.withdraw-demo-id[data-kind="'+kind+'"]')].map(x=>x.value.trim().toUpperCase());
   if(vals.length>10||vals.some(x=>!/^DEMO-[A-Z0-9-]{1,24}$/.test(x))||new Set(vals).size!==vals.length)throw Error('শুধু DEMO- দিয়ে শুরু কোড দিন; একই কোড দুবার নয়, সর্বোচ্চ ১০টি।');
   demoIds[kind]=vals;
  }
  const popupText=$('#withdrawRefreshPopupText').value.trim();
  if(!popupText||popupText.length>180)throw Error('Balance Refresh Popup-এর লেখা ১–১৮০ অক্ষরের মধ্যে দিন।');
  const limits={bkash:Number($('#withdrawMinimumBkash').value),nagad:Number($('#withdrawMinimumNagad').value),rocket:Number($('#withdrawMinimumRocket').value)};
  for(const [kind,amount] of Object.entries(limits))if(!Number.isSafeInteger(amount)||amount<1||amount>10000000)throw Error(kind.toUpperCase()+'-এর Withdrawal Limit ১ থেকে ১,০০,০০,০০০-এর মধ্যে দিন।');
  const placeholders={bkash:$('#withdrawAmountPlaceholderBkash').value.trim(),nagad:$('#withdrawAmountPlaceholderNagad').value.trim(),rocket:$('#withdrawAmountPlaceholderRocket').value.trim()};
  for(const [kind,value] of Object.entries(placeholders))if(!value||value.length>80)throw Error(kind.toUpperCase()+' Amount Placeholder ১–৮০ অক্ষরের মধ্যে দিন।');
  msg.textContent='সব Withdrawal Settings একসঙ্গে সংরক্ষণ হচ্ছে…';
  await api('/admin/withdrawal-settings',{demoIds,popupText,limits,placeholders});
  const check=await api('/admin/settings');
  const stored=Object.fromEntries((check.settings||[]).map(x=>[x.key,x.value]));
  const content=JSON.parse(stored.withdraw_content||'{}');
  const f=content.fields||{};
  for(const kind of ['bkash','nagad','rocket']){
   if(stored['withdraw_demo_ids_'+kind]!==JSON.stringify(demoIds[kind]))throw Error(kind.toUpperCase()+' Demo Code সংরক্ষণ যাচাই হয়নি।');
   if(Number(stored['minimum_withdraw_amount_'+kind])!==limits[kind])throw Error(kind.toUpperCase()+' Limit সংরক্ষণ যাচাই হয়নি।');
   const cap=kind.charAt(0).toUpperCase()+kind.slice(1);
   if(f['amountPlaceholder'+cap]!==placeholders[kind])throw Error(kind.toUpperCase()+' Placeholder সংরক্ষণ যাচাই হয়নি।');
  }
  if(f.refreshPopupText!==popupText)throw Error('Refresh Popup-এর লেখা সংরক্ষণ যাচাই হয়নি।');
  msg.textContent='সব Withdrawal Settings সফলভাবে সংরক্ষিত ও যাচাই হয়েছে।';
 }catch(e){msg.textContent='সংরক্ষণ হয়নি: '+e.message;}
}

const DEPOSIT_TEXT_DEFAULTS = {"fields":{"pageTitle":"Demo Deposit","numberLabel":"DEMO NUMBER · COPY ONLY","copyButton":"Copy","numberNotice":"এটি শুধু কাল্পনিক Demo নম্বর। কোনো টাকা পাঠাবেন না।","paymentTitle":"পেমেন্ট পদ্ধতি (ডেমো)","amountLabel":"পরিমাণ","amountPlaceholder":"অথবা নিজের Demo Amount লিখুন","referenceLabel":"Demo Transaction ID (কাল্পনিক)","referencePlaceholder":"নিজের Demo Transaction ID লিখুন","referenceHint":"শুধু পরীক্ষার জন্য কাল্পনিক ID লিখুন। এটি কোনো আসল লেনদেনের প্রমাণ নয়।","submitButton":"Submit Demo Request","historyTitle":"আমার Demo Requests","loadingText":"লোড হচ্ছে…","backButton":"Member Center","chooseMethodError":"আগে একটি Demo পেমেন্ট পদ্ধতি সিলেক্ট করুন।","amountError":"সঠিক Demo Amount লিখুন।","referenceError":"একটি কাল্পনিক Demo Transaction ID লিখুন।","successMessage":"Demo Request জমা হয়েছে। এটি কোনো আসল পেমেন্ট নয় এবং কোনো কয়েন যোগ হবে না।","emptyHistory":"এখনো কোনো Demo Request নেই","historyDemoSuffix":"(Demo)","statusPending":"Pending","statusAccepted":"Accepted","statusCancelled":"Cancelled","currencyPrefix":"৳","methodBkash":"bKash","methodNagad":"Nagad","methodRocket":"Rocket","demoBadge":"DEMO","copiedButton":"Copied","copySuccess":"Demo নম্বর কপি হয়েছে","preset100":"100","preset200":"200","preset300":"300","preset500":"500","preset1000":"1000"},"categories":[]};
const DEPOSIT_FIELD_LABELS = {"pageTitle":"পেজের শিরোনাম","numberLabel":"Demo নম্বরের উপরের লেখা","copyButton":"Copy বাটন","numberNotice":"নম্বরের নিচের সতর্কবার্তা","paymentTitle":"পদ্ধতি বিভাগের শিরোনাম","amountLabel":"পরিমাণের Label","amountPlaceholder":"পরিমাণ ইনপুট Placeholder","referenceLabel":"Demo ID Label","referencePlaceholder":"Demo ID Placeholder","referenceHint":"Demo ID-এর নিচের লেখা","submitButton":"Submit বাটন","historyTitle":"Request History শিরোনাম","loadingText":"লোডিং লেখা","backButton":"ফিরে যাওয়ার বাটন","chooseMethodError":"পদ্ধতি না বাছলে Error","amountError":"ভুল পরিমাণ Error","referenceError":"Demo ID Error","successMessage":"Request জমার Message","emptyHistory":"খালি History Message","historyDemoSuffix":"History-তে Demo শব্দ","statusPending":"Pending Status","statusAccepted":"Accepted Status","statusCancelled":"Cancelled Status","currencyPrefix":"পরিমাণের আগে চিহ্ন","methodBkash":"বিকাশ বাটনের নাম","methodNagad":"নগদ বাটনের নাম","methodRocket":"রকেট বাটনের নাম","demoBadge":"DEMO Badge","copiedButton":"Copy হওয়ার পর বাটনের লেখা","copySuccess":"Copy সফল হলে Toast","preset100":"প্রথম Amount বাটন","preset200":"দ্বিতীয় Amount বাটন","preset300":"তৃতীয় Amount বাটন","preset500":"চতুর্থ Amount বাটন","preset1000":"পঞ্চম Amount বাটন"};
async function depositTextSettings(){
 const d=await api('/admin/settings');
 const raw=d.settings.find(x=>x.key==='deposit_content')?.value;
 let data=DEPOSIT_TEXT_DEFAULTS;
 try{if(raw)data=JSON.parse(raw);}catch{}
 const fields={...DEPOSIT_TEXT_DEFAULTS.fields,...(data.fields||{})};
 const categories=(Array.isArray(data.categories)?data.categories:DEPOSIT_TEXT_DEFAULTS.categories).filter(c=>!(String(c.title||'').trim()==='ডেমো নির্দেশনা'&&String(c.text||'').trim()==='এখানে শুধু কাল্পনিক Demo তথ্য ব্যবহার করুন।')&&!(String(c.title||'').trim()==='অতিরিক্ত তথ্য'&&String(c.text||'').trim()==='এই পেজে কোনো বাস্তব পেমেন্ট বা কয়েন জমা হয় না।'));
 const keys=Object.keys(DEPOSIT_FIELD_LABELS);
 $('#view').innerHTML='<div class="card"><h3>Deposit & Withdrawal Page Editor</h3><p class="muted">নিচের ট্যাব থেকে সম্পূর্ণ পেজের লেখা সম্পাদনা করুন। পেজের মূল ডিজাইন অপরিবর্তিত থাকবে।</p><div class="admin-nav"><button type="button" onclick="depositTextSettings()">Deposit Page</button><button type="button" onclick="withdrawTextSettings()">Withdrawal Page</button></div></div><div class="card"><h3>Deposit Page-এর লেখা সম্পাদনা</h3><p class="muted">প্রতিটি ঘরে ইউজার পেজের লেখা পরিবর্তন করুন। নিরাপত্তার Demo সতর্কবার্তা অপরিবর্তিত থাকবে।</p>'+keys.map(k=>'<label>'+esc(DEPOSIT_FIELD_LABELS[k])+'</label><textarea class="field deposit-text-field" data-key="'+k+'" rows="2">'+esc(fields[k]??'')+'</textarea>').join('')+'<button class="primary" onclick="saveDepositTextFields()">Save Deposit Text</button><div id="depositTextSaveMsg" class="muted"></div></div><div class="card"><h3>নতুন ক্যাটাগরি তৈরি</h3><p class="muted">Deposit পেজে আলাদা শিরোনাম ও লেখা হিসেবে দেখাবে।</p><div id="depositCustomCategories">'+categories.map((c,i)=>depositCategoryHtml(c,i)).join('')+'</div><button type="button" onclick="addDepositTextCategory()">＋ নতুন ক্যাটাগরি</button><button class="primary" onclick="saveDepositTextFields()">Save Text & Categories</button></div>';
}
function depositCategoryHtml(c,i){
 return '<div class="card deposit-custom-category"><label>ক্যাটাগরির নাম</label><input class="field deposit-category-title" maxlength="80" value="'+esc(c.title||'')+'" placeholder="ক্যাটাগরির নাম"><label>ক্যাটাগরির লেখা</label><textarea class="field deposit-category-text" maxlength="300" rows="3">'+esc(c.text||'')+'</textarea><button type="button" onclick="this.parentElement.remove()">ক্যাটাগরি মুছুন</button></div>';
}
function addDepositTextCategory(){
 const box=$('#depositCustomCategories');if(!box)return;
 if(box.children.length>=12)return alert('সর্বোচ্চ ১২টি ক্যাটাগরি যোগ করা যাবে।');
 box.insertAdjacentHTML('beforeend',depositCategoryHtml({title:'নতুন ক্যাটাগরি',text:''},box.children.length));
}
async function saveDepositTextFields(){
 const msg=$('#depositTextSaveMsg');
 try{
  const fields={};
  document.querySelectorAll('.deposit-text-field').forEach(el=>fields[el.dataset.key]=el.value);
  if(!/(কোনো টাকা পাঠাবেন না|do not send money|no real money)/i.test(fields.numberNotice||''))throw Error('Demo সতর্কবার্তায় “কোনো টাকা পাঠাবেন না” কথাটি রাখতে হবে।');
  const categories=[...document.querySelectorAll('.deposit-custom-category')].map(el=>({title:el.querySelector('.deposit-category-title').value.trim(),text:el.querySelector('.deposit-category-text').value.trim()}));
  if(categories.length>12||categories.some(c=>!c.title||!c.text))throw Error('প্রতিটি ক্যাটাগরির নাম ও লেখা পূরণ করুন; সর্বোচ্চ ১২টি।');
  await api('/admin/settings',{key:'deposit_content',value:JSON.stringify({fields,categories})});
  msg.textContent='Deposit পেজের লেখা ও ক্যাটাগরি সংরক্ষণ হয়েছে।';
 }catch(e){msg.textContent=e.message;}
}


function pageTextEditor(){depositTextSettings();}
const WITHDRAW_FIELD_LABELS = {
 pageTitle:'পেজের শিরোনাম',safetyNote:'নিরাপত্তা / Demo নির্দেশনা',methodTitle:'পদ্ধতি বিভাগের শিরোনাম',
 methodBkash:'বিকাশ বাটনের নাম',methodNagad:'নগদ বাটনের নাম',methodRocket:'রকেট বাটনের নাম',demoBadge:'DEMO Badge',
 demoIdsHint:'কোড না বাছাই করলে দেখানো লেখা',demoIdsLabel:'Demo কোডের আগে লেখা',noDemoIds:'কোড না থাকলে দেখানো লেখা',
 amountLabel:'কয়েনের পরিমাণের Label',amountPlaceholder:'পরিমাণ ইনপুট Placeholder',balanceLabel:'বর্তমান ব্যালেন্সের Label',
 coinSuffix:'ব্যালেন্সের Coin শব্দ',submitButton:'Submit বাটনের লেখা',historyTitle:'Request History শিরোনাম',
 loadingText:'লোডিং লেখা',emptyHistory:'খালি History লেখা',recordTitle:'Withdrawal Record শিরোনাম',
 emptyRecord:'খালি Record লেখা',backButton:'ফিরে যাওয়ার বাটন',chooseMethodError:'পদ্ধতি না বাছলে Error',
 amountError:'ভুল পরিমাণ Error',balanceError:'ব্যালেন্স কম হলে Error',successMessage:'Request জমার Message',
 statusPending:'Pending Status',statusApproved:'Approved Status',statusRejected:'Rejected Status',historyCoinSuffix:'History-তে Coin শব্দ',refreshPopupText:'Refresh Balance Popup-এর লেখা'
};
async function withdrawTextSettings(){
 const d=await api('/admin/settings');let data={fields:{}};
 try{const raw=d.settings.find(x=>x.key==='withdraw_content')?.value;if(raw)data=JSON.parse(raw);}catch{}
 const defaults={"pageTitle":"Demo Withdrawal","safetyNote":"শুধু নগদমূল্যহীন Virtual Coin-এর Demo Request। বিকাশ/নগদ/রকেট বাটনগুলো কেবল পদ্ধতি বাছাইয়ের জন্য—কোনো ওয়ালেট নম্বর, টাকা পাঠানো বা নগদ উত্তোলন নেই।","methodTitle":"পদ্ধতি নির্বাচন করুন","methodBkash":"bKash","methodNagad":"Nagad","methodRocket":"Rocket","demoBadge":"DEMO","demoIdsHint":"বিকাশ বা নগদ নির্বাচন করলে Demo পরিচিতি দেখাবে।","demoIdsLabel":"শুধু Demo পরিচিতি:","noDemoIds":"এই পদ্ধতিতে কোনো Demo পরিচিতি যোগ করা হয়নি।","amountLabel":"কয়েনের পরিমাণ","amountPlaceholder":"কত Virtual Coin ফেরত চান","balanceLabel":"বর্তমান ব্যালেন্স:","coinSuffix":"Coin","submitButton":"Submit Demo Withdrawal","historyTitle":"আমার Withdrawal Requests","loadingText":"লোড হচ্ছে…","emptyHistory":"এখনো কোনো Request নেই","recordTitle":"Withdrawal Record","emptyRecord":"কোনো Withdrawal Record নেই","backButton":"Member Center","chooseMethodError":"বিকাশ, নগদ অথবা রকেট নির্বাচন করুন।","amountError":"সঠিক কয়েনের পরিমাণ লিখুন।","balanceError":"আপনার ব্যালেন্সে পর্যাপ্ত Virtual Coin নেই।","successMessage":"Request জমা হয়েছে। নির্ধারিত Virtual Coin সঙ্গে সঙ্গে ব্যালেন্স থেকে কেটে Pending থাকবে; Admin বাতিল করলে কয়েন ফেরত আসবে। কোনো টাকা পাঠানো হবে না।","statusPending":"Pending","statusApproved":"Approved","statusRejected":"Rejected","historyCoinSuffix":"Virtual Coin","refreshPopupText":"Transfer To Main Wallet"};
 const values={...defaults,...(data.fields||{})};
 const keys=Object.keys(WITHDRAW_FIELD_LABELS);
 $('#view').innerHTML='<div class="card"><h3>Deposit & Withdrawal Page Editor</h3><p class="muted">Withdrawal পেজের সব দৃশ্যমান লেখা এখান থেকে বদলাতে পারবেন। মূল ডিজাইন ও Virtual Coin Demo নিয়ম একই থাকবে।</p><div class="admin-nav"><button type="button" onclick="depositTextSettings()">Deposit Page</button><button type="button" onclick="withdrawTextSettings()">Withdrawal Page</button></div></div><div class="card"><h3>Withdrawal Page-এর সম্পূর্ণ লেখা</h3>'+keys.map(k=>'<label>'+esc(WITHDRAW_FIELD_LABELS[k])+'</label><textarea class="field withdraw-text-field" data-key="'+k+'" rows="2">'+esc(values[k]??'')+'</textarea>').join('')+'<p class="muted">নিরাপত্তার Demo নির্দেশনায় বাস্তব টাকা পাঠানো বা ওয়ালেট নম্বর না থাকার কথাটি রাখতে হবে।</p><button class="primary" onclick="saveWithdrawTextFields()">Save Withdrawal Page Text</button><div id="withdrawTextSaveMsg" class="muted"></div></div>';
}
async function saveWithdrawTextFields(){
 const msg=$('#withdrawTextSaveMsg');
 try{
  const fields={};document.querySelectorAll('.withdraw-text-field').forEach(el=>fields[el.dataset.key]=el.value);
  if(!/(কোনো ওয়ালেট নম্বর|কোনো টাকা পাঠানো|no real money|no wallet)/i.test(fields.safetyNote||''))throw Error('Demo নির্দেশনায় কোনো ওয়ালেট নম্বর বা টাকা পাঠানো হয় না—এ কথা রাখতে হবে।');
  const current=await api('/admin/settings');
  let content={fields:{}};
  try{const raw=current.settings.find(x=>x.key==='withdraw_content')?.value;if(raw)content=JSON.parse(raw);}catch{}
  const merged={...(content.fields||{}),...fields};
  merged.Badge=fields.demoBadge||merged.Badge||'DEMO';
  merged.IdsHint=fields.demoIdsHint||merged.IdsHint||'বিকাশ বা নগদ নির্বাচন করলে Demo পরিচিতি দেখাবে।';
  merged.IdsLabel=fields.demoIdsLabel||merged.IdsLabel||'শুধু Demo পরিচিতি:';
  merged.noIds=fields.noDemoIds||merged.noIds||'এই পদ্ধতিতে কোনো Demo পরিচিতি যোগ করা হয়নি।';
  for(const key of ['pageTitle','safetyNote','methodTitle','methodBkash','methodNagad','methodRocket','amountLabel','amountPlaceholder','balanceLabel','coinSuffix','submitButton','historyTitle','loadingText','emptyHistory','recordTitle','emptyRecord','backButton','chooseMethodError','amountError','balanceError','successMessage','statusPending','statusApproved','statusRejected','historyCoinSuffix']){
   if(typeof merged[key]!=='string')throw Error('Withdrawal Text-এর '+key+' ঘরটি পূরণ করুন।');
  }
  content.fields=merged;
  await api('/admin/settings',{key:'withdraw_content',value:JSON.stringify(content)});
  msg.textContent='Withdrawal পেজের সব লেখা সংরক্ষণ হয়েছে।';
 }catch(e){msg.textContent=e.message;}
}


async function superAceControl(){
 try{
  const d=await api('/admin/settings');
  const values=Object.fromEntries(d.settings.map(s=>[s.key,s.value]));
  const images=[['ace','Ace'],['king','King'],['queen','Queen'],['jack','Jack'],['spade','Spade'],['heart','Heart'],['diamond','Diamond'],['club','Club'],['wild','Wild / Big Joker'],['scatter','Scatter'],['goldenJoker','Golden Joker']];
  const defaults={ace:[0.50,1.50,2.50],king:[0.40,1.20,2.00],queen:[0.30,0.90,1.50],jack:[0.20,0.60,1.00],spade:[0.10,0.30,0.50],heart:[0.10,0.30,0.50],diamond:[0.05,0.15,0.25],club:[0.05,0.15,0.25]};
  const imageHtml=images.map(([id,label])=>{const value=values['superace_card_image_'+id]||'';return '<div class="card" style="margin:10px 0"><label>'+label+' Card Image HTTPS URL</label><input class="field" type="url" maxlength="1000" id="sa-image-'+id+'" placeholder="https://example.com/'+id+'.png" value="'+esc(value)+'"><img id="sa-preview-'+id+'" src="'+esc(value)+'" alt="'+label+'" style="max-width:110px;max-height:95px;object-fit:contain;margin-top:8px" '+(value?'':'hidden')+'></div>';}).join('');
  const payHtml=Object.keys(defaults).map(id=>'<div class="card" style="margin:10px 0"><h4>'+id.toUpperCase()+'</h4><div class="admin-grid">'+[3,4,5].map((n,i)=>'<div><label>'+n+'টি মিললে Multiplier (×)</label><input class="field" type="number" min="0" max="1000" step="0.01" id="sa-pay-'+id+'-'+n+'" value="'+esc(values['superace_pay_'+id+'_'+n]??String(defaults[id][i].toFixed(2)))+'"></div>').join('')+'</div></div>').join('');
  $('#view').innerHTML='<div class="card"><h3>Super Ace Control</h3><p class="muted">এখানকার সেটিংস Super Ace গেমের সার্ভার-সাইড ফলাফল ও পেআউটে কার্যকর হবে। অন্য গেমে প্রভাব পড়বে না।</p><label>Win Rate (%) — ০ থেকে ১০০</label><input class="field" id="sa-win-rate" type="number" min="0" max="100" step="1" value="'+esc(values.superace_win_rate_pct??'30')+'"><p class="muted">এটি প্রতিটি Spin-এ জেতার কম্বিনেশন তৈরি হওয়ার সম্ভাবনা। আসল কয়েন পেআউট নিচের Card Multiplier অনুযায়ী হিসাব হবে।</p></div><div class="card"><h3>সব Card Image পরিবর্তন</h3><p class="muted">HTTPS Image URL দিন। Golden Ace/King/Queen ইত্যাদি সংশ্লিষ্ট সাধারণ তাসের ছবি থেকেই গোল্ডেন ইফেক্ট পাবে। Wild, Scatter ও Golden Joker আলাদা করে বদলানো যাবে।</p>'+imageHtml+'</div><div class="card"><h3>Card Payout Multiplier</h3><p class="muted">একই তাস ৩, ৪ বা ৫টি Reel-এ মিললে Bet-এর কত গুণ Virtual Coin দেওয়া হবে।</p>'+payHtml+'</div><div class="card"><button class="primary" onclick="saveSuperAceControl()">সব Super Ace সেটিংস সংরক্ষণ করুন</button><div id="sa-control-msg" class="muted"></div></div>';
  for(const [id] of images){const input=$('#sa-image-'+id),preview=$('#sa-preview-'+id);input.addEventListener('input',()=>{preview.src=input.value;preview.hidden=!input.value;});}
 }catch(e){$('#view').textContent=e.message;}
}
async function saveSuperAceControl(){
 const msg=$('#sa-control-msg');
 try{
  const winRate=Number($('#sa-win-rate').value);
  if(!Number.isFinite(winRate)||winRate<0||winRate>100)throw Error('Win Rate ০ থেকে ১০০-এর মধ্যে দিন।');
  const images={},paytable={};
  for(const id of ['ace','king','queen','jack','spade','heart','diamond','club','wild','scatter','goldenJoker']){
   images[id]=$('#sa-image-'+id).value.trim();
   if(images[id]&&!/^https:\/\//i.test(images[id]))throw Error(id+' ছবির URL অবশ্যই HTTPS হতে হবে।');
  }
  for(const id of ['ace','king','queen','jack','spade','heart','diamond','club']){
   paytable[id]={};
   for(const n of [3,4,5]){
    const value=Number($('#sa-pay-'+id+'-'+n).value);
    if(!Number.isFinite(value)||value<0||value>1000)throw Error(id.toUpperCase()+' '+n+'টি কার্ডের Multiplier ০ থেকে ১০০০-এর মধ্যে দিন।');
    paytable[id][n]=value;
   }
  }
  msg.textContent='সংরক্ষণ হচ্ছে…';
  await api('/admin/superace-control',{winRate,images,paytable});
  msg.textContent='Super Ace-এর ছবি, Win Rate ও সব Card Multiplier সার্ভারে সংরক্ষণ হয়েছে। নতুন Spin থেকে কার্যকর হবে।';
 }catch(e){msg.textContent=e.message;}
}

async function firstDepositWithdrawGate(){
 const d=await api('/admin/settings');
 const saved=d.settings.find(x=>x.key==='first_deposit_withdraw_gate')?.value||'{}';
 let v={};try{v=JSON.parse(saved)||{};}catch{}
 const message=String(v.message||'উইথড্র করার জন্য প্রথমে ১ টি ডিপজিট সম্পুর্ন করুন');
 $('#view').innerHTML='<div class="card"><h3>First Deposit Withdrawal Gate</h3><p class="muted">এডমিন অন্তত একটি Deposit Request Accept না করা পর্যন্ত ইউজার Withdrawal Submit করতে পারবে না।</p><label><input type="checkbox" id="firstDepositGateEnabled" '+(v.enabled!==false?'checked':'')+'> প্রথম ডিপোজিট অ্যাপ্রুভ না হওয়া পর্যন্ত Withdrawal বন্ধ রাখুন</label><label>ইউজারকে দেখানো Popup Message</label><textarea class="field" id="firstDepositGateMessage" rows="3" maxlength="200">'+esc(message)+'</textarea><button type="button" class="primary" style="background:#1769d2!important;border-color:#0f55b5!important;color:#fff!important" onclick="saveFirstDepositWithdrawGate()">Save First Deposit Rule</button><div id="firstDepositGateMsg" class="muted"></div></div>';
}
async function saveFirstDepositWithdrawGate(){
 const msg=$('#firstDepositGateMsg');
 const message=$('#firstDepositGateMessage').value.trim();
 if(!message||message.length>200){msg.textContent='Popup Message ১–২০০ অক্ষরের মধ্যে লিখুন।';return;}
 const value={enabled:$('#firstDepositGateEnabled').checked,message};
 try{await api('/admin/settings',{key:'first_deposit_withdraw_gate',value:JSON.stringify(value)});msg.textContent='First Deposit Withdrawal Rule সংরক্ষণ হয়েছে।';}
 catch(e){msg.textContent=e.message;}
}
async function agentNumberNotice(){
 const d=await api('/admin/settings');
 const saved=d.settings.find(x=>x.key==='cashout_notice_settings')?.value||'{}';
 let v={};try{v=JSON.parse(saved)||{};}catch{}
 $('#view').innerHTML='<div class="card"><h3>Agent Number Notice</h3><p class="muted">Cash Out পেমেন্টের নাম্বার পেজে দেখানো পপআপ এখান থেকে নিয়ন্ত্রণ করুন।</p><label><input type="checkbox" id="agentNoticeEnabled" '+(v.enabled!==false?'checked':'')+'> পপআপ চালু রাখুন</label><label>প্রথম লাইন</label><input class="field" id="agentNoticeTitle" maxlength="120" value="'+esc(v.title||'ক্যাশ আউট বন্ধ আছে')+'"><label>দ্বিতীয় লাইন</label><input class="field" id="agentNoticeMessage" maxlength="160" value="'+esc(v.message||'সেন্ড মানি করুন')+'"><label>পপআপ দেখানোর সময় (সেকেন্ড)</label><input class="field" id="agentNoticeDuration" type="number" min="1" max="60" step="0.5" value="'+Math.max(1,Math.min(60,Number(v.duration)||4.5))+'"><button class="primary" style="background:#d92332!important;border-color:#b71927!important;color:#fff!important" onclick="saveAgentNumberNotice()">Save Agent Number Notice</button><div id="agentNoticeMsg" class="muted"></div></div>';
}
async function saveAgentNumberNotice(){
 const msg=$('#agentNoticeMsg'),duration=Number($('#agentNoticeDuration').value);
 if(!Number.isFinite(duration)||duration<1||duration>60){msg.textContent='সময় ১ থেকে ৬০ সেকেন্ডের মধ্যে দিন।';return;}
 const value={enabled:$('#agentNoticeEnabled').checked,title:$('#agentNoticeTitle').value.trim(),message:$('#agentNoticeMessage').value.trim(),duration};
 if(!value.title||!value.message){msg.textContent='দুটি লেখাই পূরণ করুন।';return;}
 try{await api('/admin/settings',{key:'cashout_notice_settings',value:JSON.stringify(value)});msg.textContent='Agent Number Notice সেটিংস সংরক্ষণ হয়েছে।';}catch(e){msg.textContent=e.message;}
}
async function userNotification(){
 $('#view').innerHTML='<div class="card"><h3>User Notification</h3><p class="muted">এখানে লেখা ও Confirm করলে Push চালু করা ইউজারদের মোবাইলে নোটিফিকেশন যাবে।</p><label>Notification Title</label><input class="field" id="userNoticeTitle" maxlength="80" placeholder="TK777 Notice"><label>Message</label><textarea class="field" id="userNoticeBody" maxlength="300" rows="4" placeholder="ইউজারদের জন্য মেসেজ লিখুন"></textarea><button type="button" style="background:#fff!important;color:#222!important;border:1px solid #ccc!important;font-weight:800!important" onclick="sendUserNotification()">Confirm</button><div id="userNoticeMsg" class="muted"></div></div>';
}
async function sendUserNotification(){
 const title=$('#userNoticeTitle').value.trim(),body=$('#userNoticeBody').value.trim(),msg=$('#userNoticeMsg');
 if(!title||!body){msg.textContent='শিরোনাম ও মেসেজ লিখুন।';return;}
 if(!confirm('এই নোটিফিকেশনটি সব লগইন করা ইউজারের কাছে পাঠাবেন?'))return;
 try{await api('/admin/user-notifications',{title,body});$('#userNoticeTitle').value='';$('#userNoticeBody').value='';msg.textContent='নোটিফিকেশন পাঠানো হয়েছে।';}
 catch(e){msg.textContent=e.message;}
}
async function settings(){
 const d=await api('/admin/settings');
 const values=Object.fromEntries(d.settings.map(s=>[s.key,s.value]));
 const imageRows=[['bkash','bKash'],['nagad','Nagad'],['rocket','Rocket']];
 let imageHtml='';
 for(const item of imageRows){const id=item[0],label=item[1],value=values['demo_payment_image_'+id]||'';imageHtml+='<div><label>'+label+' Image URL</label><input class="field" type="url" id="demoPayImg-'+id+'" maxlength="1000" placeholder="https://example.com/'+id+'.png" value="'+esc(value)+'"><img id="demoPayPreview-'+id+'" src="'+esc(value)+'" style="max-width:150px;max-height:55px;object-fit:contain;margin:8px 0" '+(value?'':'hidden')+'></div>';}
 $('#view').innerHTML='<div class="card"><h3>Demo Deposit Button Images</h3><p class="muted">ইউজার সাইটের Demo Deposit পেজে bKash, Nagad ও Rocket বাটনের ছবির HTTPS URL দিন। খালি রাখলে আগের নাম দেখাবে।</p>'+imageHtml+'<button class="primary" onclick="saveDemoPaymentImages()">Save Demo Button Images</button><div id="demoPayImageMsg" class="muted"></div></div>'+
 '<div class="card"><h3>Withdrawal Button Images</h3><p class="muted">Withdrawal পেজের বিকাশ, নগদ ও রকেট বাটনে ছবি দেখাতে HTTPS Image URL দিন। খালি রাখলে আগের বাটন লেখা দেখাবে।</p>'+imageRows.map(([id,label])=>'<div><label>'+label+' Withdrawal Image URL</label><input class="field" type="url" id="withdrawPayImg-'+id+'" maxlength="1000" placeholder="https://example.com/'+id+'.png" value="'+esc(values['withdraw_button_image_'+id]||'')+'"><img id="withdrawPayPreview-'+id+'" src="'+esc(values['withdraw_button_image_'+id]||'')+'" style="max-width:150px;max-height:55px;object-fit:contain;margin:8px 0" '+(values['withdraw_button_image_'+id]?'':'hidden')+'></div>').join('')+'<button class="primary" onclick="saveWithdrawButtonImages()">Save Withdrawal Button Images</button><div id="withdrawPayImageMsg" class="muted"></div></div>'+ 
 '<div class="card"><h3>Telegram Support Button</h3><p class="muted">ইউজার সাইটের ডান পাশে ছোট গোল Telegram বাটন দেখাবে। গেমের ভেতরে এটি লুকানো থাকবে।</p><label>Telegram Username (@ ছাড়া)</label><input class="field" id="supportTelegramUsername" maxlength="80" placeholder="your_username" value="'+esc(values.support_telegram_username||'')+'"><label>বাটনের ছবির HTTPS URL (ঐচ্ছিক)</label><input class="field" id="supportTelegramImage" type="url" maxlength="1000" placeholder="https://example.com/support.png" value="'+esc(values.support_telegram_image_url||'')+'"><button class="primary" onclick="saveSupportSettings()">Save Telegram Support</button><div id="supportSaveMsg" class="muted"></div></div>'+
 '<div class="card"><h3>সর্বনিম্ন Withdrawal Amount</h3><p class="muted">ইউজাররা এই পরিমাণের কম টাকা Withdraw করতে পারবে না। পরিবর্তন করলে সঙ্গে সঙ্গে কার্যকর হবে।</p><label>Minimum Withdraw Amount (BDT)</label><input class="field" id="minimumWithdrawAmount" type="number" min="1" max="10000000" step="1" value="'+esc(values.minimum_withdraw_amount||'100')+'"><button class="primary" onclick="saveMinimumWithdrawAmount()">Save Minimum Amount</button><div id="minimumWithdrawMsg" class="muted"></div></div>'+
 '<div class="card"><h3>Site Settings</h3>'+d.settings.filter(s=>!['minimum_withdraw_amount','support_telegram_username','support_telegram_image_url','demo_payment_image_bkash','demo_payment_image_nagad','demo_payment_image_rocket','withdraw_button_image_bkash','withdraw_button_image_nagad','withdraw_button_image_rocket','demo_display_number'].includes(s.key)).map(s=>'<div><label>'+esc(s.key)+'</label><input class="field" id="set-'+esc(s.key)+'" value="'+esc(s.value)+'"><button onclick="saveSetting(\''+esc(s.key)+'\')">Save</button></div>').join('')+'<p class="muted">Settings values are stored in D1.</p></div>';
 for(const item of imageRows){const id=item[0],input=$('#demoPayImg-'+id),img=$('#demoPayPreview-'+id);input.addEventListener('input',()=>{img.src=input.value;img.hidden=!input.value;});}
 for(const item of imageRows){const id=item[0],input=$('#withdrawPayImg-'+id),img=$('#withdrawPayPreview-'+id);input.addEventListener('input',()=>{img.src=input.value;img.hidden=!input.value;});}
}
async function saveMinimumWithdrawAmount(){const input=$('#minimumWithdrawAmount'),msg=$('#minimumWithdrawMsg'),amount=Number(input?.value);if(!Number.isSafeInteger(amount)||amount<1||amount>10000000){msg.textContent='১ থেকে ১,০০,০০,০০০-এর মধ্যে পূর্ণসংখ্যা দিন।';return;}try{await api('/admin/settings',{key:'minimum_withdraw_amount',value:String(amount)});msg.textContent='সর্বনিম্ন Withdrawal Amount '+amount.toLocaleString('en-US')+' টাকা হিসেবে সংরক্ষণ হয়েছে।';}catch(e){msg.textContent=e.message;}}
async function saveWithdrawButtonImages(){const msg=$('#withdrawPayImageMsg');try{for(const id of ['bkash','nagad','rocket']){const value=$('#withdrawPayImg-'+id).value.trim();if(value&&!/^https:\/\//i.test(value))throw Error(id+' image URL অবশ্যই HTTPS হতে হবে');await api('/admin/settings',{key:'withdraw_button_image_'+id,value});}msg.textContent='Withdrawal বাটনের তিনটি Image URL সংরক্ষণ হয়েছে।';}catch(e){msg.textContent=e.message;}}
async function saveDemoPaymentImages(){
 const msg=$('#demoPayImageMsg');
 try{for(const id of ['bkash','nagad','rocket']){const value=$('#demoPayImg-'+id).value.trim();if(value&&!/^https:\/\//i.test(value))throw Error(id+' image URL অবশ্যই HTTPS হতে হবে');await api('/admin/settings',{key:'demo_payment_image_'+id,value});}msg.textContent='তিনটি Demo বাটনের Image URL সংরক্ষণ হয়েছে।';}
 catch(e){msg.textContent=e.message;}
}
async function saveSupportSettings(){const username=$('#supportTelegramUsername').value.trim().replace(/^@/,'');const image=$('#supportTelegramImage').value.trim();const msg=$('#supportSaveMsg');if(username&&!/^[A-Za-z0-9_]{5,32}$/.test(username)){msg.textContent='সঠিক Telegram username দিন (@ ছাড়া)।';return;}if(image&&!/^https:\/\//i.test(image)){msg.textContent='ছবির URL অবশ্যই HTTPS হতে হবে।';return;}try{await api('/admin/settings',{key:'support_telegram_username',value:username});await api('/admin/settings',{key:'support_telegram_image_url',value:image});msg.textContent='Telegram Support সেটিংস সংরক্ষণ হয়েছে।';}catch(e){msg.textContent=e.message;}}
async function saveSetting(key){await api('/admin/settings',{key,value:$('#set-'+key).value});alert('Saved')}
function logout(){localStorage.removeItem('tk777_admin_token');token='';login()}
dashboard();
async function referralSettings(){
 try{
  const v=await api('/admin/referral-settings');
  $('#view').innerHTML=`<div class="card"><h3>Referral System Settings</h3><p class="muted">নিচের তিনটি শর্ত পূরণ হলে রেফারকারী একবার বোনাস পাবেন। পরিবর্তনের পর Save Referral Settings চাপুন।</p><label>নতুন সদস্যের সর্বনিম্ন সফল ডিপোজিট (টাকা)</label><input class="field" id="refThreshold" type="number" min="1" max="1000000" step="1" value="${v.threshold}"><label>নতুন সদস্যের সর্বনিম্ন গেম টার্নওভার (টাকা)</label><input class="field" id="refTurnoverThreshold" type="number" min="1" max="100000000" step="1" value="${v.turnoverThreshold}"><label>রেফার বোনাস (টাকা)</label><input class="field" id="refBonus" type="number" min="1" max="1000000" step="1" value="${v.bonus}"><button class="primary" onclick="saveReferralSettings()">Save Referral Settings</button><div id="refSettingsMsg" class="muted"></div></div>`;
 }catch(e){$('#view').textContent=e.message;}
}
async function saveReferralSettings(){
 const msg=$('#refSettingsMsg');
 try{
  const threshold=Number($('#refThreshold').value),turnoverThreshold=Number($('#refTurnoverThreshold').value),bonus=Number($('#refBonus').value);
  if(!Number.isSafeInteger(threshold)||threshold<1||!Number.isSafeInteger(turnoverThreshold)||turnoverThreshold<1||!Number.isSafeInteger(bonus)||bonus<1){msg.textContent='সব ঘরে ১ বা তার বেশি পূর্ণসংখ্যা দিন।';return;}
  const r=await api('/admin/referral-settings',{threshold,turnoverThreshold,bonus});
  msg.textContent='Referral Settings সংরক্ষণ হয়েছে। ডিপোজিট: '+r.threshold+' টাকা, টার্নওভার: '+r.turnoverThreshold+' টাকা, বোনাস: '+r.bonus+' টাকা।';
 }catch(e){msg.textContent=e.message;}
}

async function missionControl(){
 try{
  const d=await api('/admin/missions'),missions=d.missions||[];
  const item=id=>missions.find(m=>m.id===id)||{};
  const daily=item('daily_login'),profile=item('profile_complete');
  $('#view').innerHTML='<section class="mission-admin-wrap"><div class="mission-admin-head"><div class="mission-admin-symbol">✦</div><div><h2>Mission Control</h2><p>Member পেজের Mission-এর নাম, বিবরণ, Reward এবং চালু/বন্ধ এখান থেকে নিয়ন্ত্রণ করুন।</p></div></div><div class="mission-admin-note">নিরাপদ অ্যাকাউন্ট-সম্পর্কিত মিশন: এখানে ডিপোজিট বা বাজি ধরার শর্ত রাখা হয়নি। Daily Login প্রতিদিন একবার এবং Profile Complete একবার Claim করা যাবে।</div>'+[
   {id:'daily_login',title:'Daily Login Mission',description:'প্রতিদিন লগইন করে Mission পেজ থেকে Claim',m:daily},
   {id:'profile_complete',title:'Complete Profile Mission',description:'Security Center-এ নাম ও যোগাযোগের তথ্য পূরণ',m:profile}
  ].map(x=>'<article class="mission-admin-card"><div class="mission-admin-card-head"><h3>'+x.title+'</h3><label class="mission-admin-toggle"><input type="checkbox" id="missionActive_'+x.id+'" '+(x.m.active!==false?'checked':'')+'> <span>Active</span></label></div><label>Mission Name</label><input class="field" id="missionTitle_'+x.id+'" maxlength="60" value="'+esc(x.m.title||x.title)+'"><label>Description</label><textarea class="field" id="missionDescription_'+x.id+'" maxlength="180" rows="2">'+esc(x.m.description||x.description)+'</textarea><label>Reward (৳)</label><input class="field" id="missionReward_'+x.id+'" type="number" min="0" max="1000" step="1" value="'+Number(x.m.reward??(x.id==='daily_login'?2:10))+'"><small>সর্বোচ্চ Reward: ১,০০০ টাকা</small></article>').join('')+'<button class="primary mission-admin-save" onclick="saveMissionSettings()">Save Mission Settings</button><div id="missionAdminMsg" class="muted"></div></section>';
 }catch(e){$('#view').textContent=e.message;}
}
async function saveMissionSettings(){
 const msg=$('#missionAdminMsg');if(msg)msg.textContent='সংরক্ষণ হচ্ছে…';
 const ids=['daily_login','profile_complete'];
 const missions=ids.map(id=>({id,title:$('#missionTitle_'+id)?.value.trim()||'',description:$('#missionDescription_'+id)?.value.trim()||'',reward:Number($('#missionReward_'+id)?.value),active:!!$('#missionActive_'+id)?.checked}));
 try{await api('/admin/missions',{missions});if(msg)msg.textContent='Mission Settings সফলভাবে সংরক্ষণ হয়েছে।';}
 catch(e){if(msg)msg.textContent=e.message||'সেটিং সংরক্ষণ করা যায়নি';}
}

async function vipSettings(){
 try{const d=await api('/admin/vip-settings'),tiers=d.tiers||[];$('#view').innerHTML='<div class="card vip-admin-card"><h3>VIP System Settings</h3><p class="muted">প্রতি মাসে সফল Deposit এবং Game Turnover—দুই শর্তই পূরণ হলে VIP লেভেল স্বয়ংক্রিয়ভাবে আপডেট হবে। ডিপোজিটের প্রাথমিক সীমা TK999-এর প্রকাশিত উদাহরণ অনুযায়ী রাখা হয়েছে; Turnover আপনি এখানে নির্ধারণ করবেন।</p><div class="notice">Turnover-এর মান নির্ধারণ না করা পর্যন্ত VIP Upgrade চালু হবে না।</div>'+tiers.map(t=>'<div class="vip-admin-tier"><h4>VIP '+t.level+' · '+esc(t.name)+'</h4><label>মাসিক Deposit (টাকা)</label><input class="field" id="vipDeposit'+t.level+'" type="number" min="1" step="1" value="'+Number(t.deposit||0)+'"><label>মাসিক Turnover (টাকা)</label><input class="field" id="vipTurnover'+t.level+'" type="number" min="1" step="1" value="'+Number(t.turnover||0)+'"></div>').join('')+'<button class="primary" onclick="saveVipSettings()">Save VIP Settings</button><div id="vipSettingsMsg" class="muted"></div></div>';}catch(e){$('#view').textContent=e.message;}
}
async function saveVipSettings(){const msg=$('#vipSettingsMsg'),tiers=[];try{for(let level=1;level<=4;level++)tiers.push({level,name:['Silver','Gold','Platinum','Diamond'][level-1],deposit:Number($('#vipDeposit'+level).value),turnover:Number($('#vipTurnover'+level).value),});await api('/admin/vip-settings',{tiers});msg.textContent='VIP Settings সংরক্ষণ হয়েছে। চারটি VIP লেভেলের শর্ত আপডেট করা হয়েছে।';}catch(e){if(msg)msg.textContent=e.message;}}

async function announcementSettings(){
 try{
  const d=await api('/admin/settings');
  const values=Object.fromEntries((d.settings||[]).map(x=>[x.key,x.value]));
  const message=String(values.home_announcement_text||'🎉 TK777-এ আপনাকে স্বাগতম! নতুন আপডেট ও আকর্ষণীয় গেম উপভোগ করুন।');
  const enabled=values.home_announcement_enabled!=='0';
  $('#view').innerHTML='<div class="card"><h3>Home Scrolling Announcement</h3><p class="muted">হোম পেজে ব্যানারের ঠিক উপরে চলমান ঘোষণাটি এখান থেকে নিয়ন্ত্রণ করুন।</p><label style="display:flex;align-items:center;gap:10px;margin:14px 0"><input id="homeAnnouncementEnabled" type="checkbox" '+(enabled?'checked':'')+' style="width:20px;height:20px"> Announcement চালু রাখুন</label><label>ঘোষণার লেখা</label><textarea class="field" id="homeAnnouncementText" rows="3" maxlength="300" style="min-height:90px;resize:vertical">'+esc(message)+'</textarea><small class="muted">সর্বোচ্চ ৩০০ অক্ষর। লেখা ফাঁকা রাখা যাবে না।</small><button class="primary" onclick="saveAnnouncementSettings()">Save Announcement Settings</button><div id="homeAnnouncementMsg" class="muted"></div></div>';
 }catch(e){$('#view').textContent=e.message;}
}
async function saveAnnouncementSettings(){
 const msg=$('#homeAnnouncementMsg');
 const text=String($('#homeAnnouncementText')?.value||'').trim();
 if(!text||text.length>300){msg.textContent='১ থেকে ৩০০ অক্ষরের মধ্যে ঘোষণা লিখুন।';return;}
 try{
  await api('/admin/settings',{key:'home_announcement_text',value:text});
  await api('/admin/settings',{key:'home_announcement_enabled',value:$('#homeAnnouncementEnabled').checked?'1':'0'});
  msg.textContent='Announcement সেটিংস সংরক্ষণ হয়েছে। হোম পেজে পরিবর্তনটি দেখা যাবে।';
 }catch(e){msg.textContent=e.message;}
}

let adminNotificationTimer=null,adminNotificationSeeded=false,adminNotificationSeen=new Set();
const TK777_ADMIN_VAPID_PUBLIC_KEY='BBE4-wpWZ4v3ki7GwlZwfzNAULqGphMLjY3syYCqp6cqFkYatHbCyR0t57dCdeaq3IQjEsdD53ZIgW5ey9IQcnI';
let adminPushSubscriptionReady=false;
function adminVapidBytes(value){
 const pad='='.repeat((4-value.length%4)%4);
 const raw=atob((value+pad).replace(/-/g,'+').replace(/_/g,'/'));
 return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
async function restoreAdminPushStatus(){
 const button=document.getElementById('tk777EnableAdminPush');
 const status=document.getElementById('tk777AdminPushStatus');
 if(!button||!status)return;
 if(!('Notification'in window)){status.textContent='এই ব্রাউজারে Notification সমর্থিত নয়';return;}
 if(Notification.permission!=='granted')return;
 try{
  if(!('serviceWorker'in navigator)||!('PushManager'in window))return;
  await navigator.serviceWorker.register('/service-worker.js');
  const registration=await navigator.serviceWorker.ready;
  const subscription=await registration.pushManager.getSubscription();
  if(!subscription){status.textContent='অনুমতি দেওয়া আছে; নোটিফিকেশন চালু করতে একবার ক্লিক করুন';return;}
  await api('/user-push-subscription',{subscription:subscription.toJSON()});
  adminPushSubscriptionReady=true;
  status.textContent='নোটিফিকেশন চালু আছে ✓';
  button.textContent='✓ নোটিফিকেশন চালু';
  button.disabled=true;
 }catch(error){
  console.warn('TK777 admin push restore failed',error?.message||error);
  status.textContent='নোটিফিকেশন যাচাই করা যায়নি—আবার চেষ্টা করুন';
 }
}
async function enableAdminPushFromButton(){
 const button=document.getElementById('tk777EnableAdminPush');
 const status=document.getElementById('tk777AdminPushStatus');
 if(button){button.disabled=true;button.textContent='চালু হচ্ছে…';}
 if(status)status.textContent='ব্রাউজারের অনুমতি যাচাই হচ্ছে…';
 try{
  if(!('Notification'in window))throw Error('এই ব্রাউজারে Notification সমর্থিত নয়');
  let permission=Notification.permission;
  if(permission==='default')permission=await Notification.requestPermission();
  if(permission!=='granted')throw Error(permission==='denied'?'Chrome Site Settings → Notifications থেকে Allow করুন':'Notification অনুমতি পাওয়া যায়নি');
  if(!('serviceWorker'in navigator)||!('PushManager'in window))throw Error('এই ব্রাউজারে Push Notification সমর্থিত নয়');
  if(!token)throw Error('Admin login পাওয়া যায়নি; আবার লগইন করুন');
  if(status)status.textContent='সার্ভিস ওয়ার্কার চালু হচ্ছে…';
  await navigator.serviceWorker.register('/service-worker.js');
  const registration=await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:adminVapidBytes(TK777_ADMIN_VAPID_PUBLIC_KEY)});
  if(status)status.textContent='সার্ভারে সংরক্ষণ হচ্ছে…';
  const saved=await api('/user-push-subscription',{subscription:subscription.toJSON()});
  if(!saved||saved.ok!==true)throw Error('Push subscription সার্ভারে সেভ হয়নি');
  adminPushSubscriptionReady=true;
  if(status)status.textContent='নোটিফিকেশন চালু আছে ✓';
  if(button){button.textContent='✓ নোটিফিকেশন চালু';button.disabled=true;}
 }catch(error){
  console.error('TK777 admin push setup failed',error);
  if(status)status.textContent='চালু হয়নি: '+(error?.message||'অজানা সমস্যা');
  if(button){button.disabled=false;button.textContent='🔔 আবার চেষ্টা করুন';}
 }
}
async function requestAdminNotificationPermission(){
 if(!('Notification' in window))return;
 if(Notification.permission==='default'){
  try{await Notification.requestPermission();}catch(_){}
 }
 if(!token||Notification.permission!=='granted'||!('serviceWorker'in navigator)||!('PushManager'in window)||adminPushSubscriptionReady)return;
 try{
  await navigator.serviceWorker.register('/service-worker.js');
  const registration=await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription){
   subscription=await registration.pushManager.subscribe({
    userVisibleOnly:true,
    applicationServerKey:adminVapidBytes(TK777_ADMIN_VAPID_PUBLIC_KEY)
   });
  }
  await api('/user-push-subscription',{subscription:subscription.toJSON()});
  adminPushSubscriptionReady=true;
 }catch(error){console.warn('TK777 admin push subscription failed',error?.message||error);}
}
function stopAdminNotifications(){if(adminNotificationTimer){clearInterval(adminNotificationTimer);adminNotificationTimer=null;}}
function pushAdminNotification(key,title,detail){
 if(adminNotificationSeen.has(key))return;
 adminNotificationSeen.add(key);
 if('Notification'in window&&Notification.permission==='granted'){
  try{new Notification('TK777 Admin — '+title,{body:detail,tag:key,icon:'/tk777-icon.svg',renotify:false});}catch(_){}
 }
}
async function pollAdminNotifications(){
 if(!token)return;
 try{
  const feed=await api('/admin/notifications');
  const pendingDep=feed.deposits||[];
  const pendingWd=feed.withdrawals||[];
  const unreadSup=feed.support||[];
  const current=new Set();
  for(const x of pendingDep){const k='deposit:'+x.id;current.add(k);if(adminNotificationSeeded&&!adminNotificationSeen.has(k))pushAdminNotification(k,'নতুন Deposit Request',String(x.username||'User')+' · '+Number(x.amount||0)+' টাকা');}
  for(const x of pendingWd){const k='withdraw:'+x.id;current.add(k);if(adminNotificationSeeded&&!adminNotificationSeen.has(k))pushAdminNotification(k,'নতুন Withdrawal Request',String(x.username||'User')+' · '+Number(x.amount||0)+' টাকা');}
  for(const x of unreadSup){const k='support:'+x.id+':'+String(x.updated_at||'')+':'+String(x.last_message||'');current.add(k);if(adminNotificationSeeded&&!adminNotificationSeen.has(k))pushAdminNotification(k,'Customer Service-এ নতুন মেসেজ',String(x.username||'User')+' · '+String(x.category||'Other')+' · '+String(x.last_message||'').slice(0,90));}
  for(const k of current)adminNotificationSeen.add(k);
  adminNotificationSeeded=true;
 }catch(e){}
}
function startAdminNotifications(){
 stopAdminNotifications();adminNotificationSeeded=false;adminNotificationSeen=new Set();
 pollAdminNotifications();adminNotificationTimer=setInterval(pollAdminNotifications,5000);
}

async function happyNewYearSettings(){
 const d=await api('/admin/settings');
 const values=Object.fromEntries((d.settings||[]).map(x=>[x.key,x.value]));
 const enabled=values.happy_new_year_enabled!=='0';
 const title=String(values.happy_new_year_title||'JOIN 2027');
 const message=String(values.happy_new_year_message||'নতুন বছরের নতুন স্বপ্ন, নতুন আশা আর আনন্দে ভরে উঠুক আপনার প্রতিটি দিন। TK777 পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে জানাই Happy New Year 2027!');
 $('#view').innerHTML='<div class="card"><h3>Happy New Year 2027</h3><p class="muted">Royal Scroll Banner-এর শিরোনাম, মেসেজ ও চালু/বন্ধ নিয়ন্ত্রণ করুন। ইউজার হোম পেজে আসার ২.০৫ সেকেন্ড পরে পপআপ দেখাবে।</p><label><input type="checkbox" id="happyNewYearEnabled" '+(enabled?'checked':'')+'> Happy New Year Popup চালু রাখুন</label><label>ব্যানারের উপরের শিরোনাম</label><input class="field" id="happyNewYearTitle" maxlength="60" value="'+esc(title)+'" placeholder="JOIN 2027"><label>ব্যানারের মেসেজ</label><textarea class="field" id="happyNewYearMessage" rows="7" maxlength="1200">'+esc(message)+'</textarea><button class="primary" type="button" onclick="saveHappyNewYearSettings()">Save Happy New Year Settings</button><div id="happyNewYearMsg" class="muted"></div></div>';
}
async function saveHappyNewYearSettings(){
 const msg=$('#happyNewYearMsg');
 try{
  const title=String($('#happyNewYearTitle').value||'').trim();
  const message=String($('#happyNewYearMessage').value||'').trim();
  if(!title||title.length>60)throw Error('শিরোনাম লিখুন (সর্বোচ্চ ৬০ অক্ষর)।');
  if(!message||message.length>1200)throw Error('মেসেজ লিখুন (সর্বোচ্চ ১২০০ অক্ষর)।');
  await api('/admin/settings',{key:'happy_new_year_title',value:title});
  await api('/admin/settings',{key:'happy_new_year_message',value:message});
  await api('/admin/settings',{key:'happy_new_year_enabled',value:$('#happyNewYearEnabled').checked?'1':'0'});
  msg.textContent='Happy New Year সেটিংস সংরক্ষণ হয়েছে।';
 }catch(e){msg.textContent=e.message||'সেটিংস সংরক্ষণ হয়নি।';}
}
