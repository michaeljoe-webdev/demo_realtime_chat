'use strict';
/* ═══════════════════════════════════════════════════════════════
   HOME v3.1 — Frontend App
   Fixes: DM race condition, search messages (LIKE), emoji junk,
          mobile avatar grid overlap
   New:   mute / remove member in ctx-menu
═══════════════════════════════════════════════════════════════ */

const BG_COLORS = [
  '#5b6af0','#7b88ff','#3ecf8e','#f07070','#f0a840',
  '#cc00ff','#ff6b35','#00d4ff','#ff3366','#4488ff',
  '#1a1a2e','#0d1117','#2c2c54','#8b1a4a','#006b4f',
  '#8b0000','#1a3a5c','#2d0040','#003300','#141400',
];

const EMOJI_CATS = [
  {id:'recent',label:'🕐',title:'Recent'},{id:'smileys',label:'😀',title:'Smileys'},
  {id:'people',label:'👋',title:'People'},{id:'nature',label:'🌿',title:'Nature'},
  {id:'food',label:'🍕',title:'Food'},{id:'activity',label:'⚽',title:'Activity'},
  {id:'travel',label:'✈️',title:'Travel'},{id:'objects',label:'💡',title:'Objects'},
  {id:'symbols',label:'❤️',title:'Symbols'},
];
const EMOJI_DATA = {
  smileys:  ['😀','😁','😂','🤣','😃','😄','😅','😆','😉','😊','😋','😎','😍','🥰','😘','😗','😙','😚','🙂','🤗','🤩','🤔','🤨','😐','😑','😶','🙄','😏','😣','😥','😮','🤐','😯','😪','😫','🥱','😴','😌','😛','😜','😝','🤤','😒','😓','😔','😕','🙃','🤑','😲','☹️','🙁','😖','😞','😟','😤','😢','😭','😦','😧','😨','😩','🤯','😬','😰','😱','🥵','🥶','😳','🤪','😵','🥴','😠','😡','🤬','😷','🤒','🤕','🤢','🤮','🤧','🥳','🥺'],
  people:   ['👋','🤚','🖐️','✋','🖖','👌','🤌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','🖕','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','💅','🤳','💪','🦾','🦿','🦵','🦶','👂','🦻','👃','🧠','🦷','🦴','👀','👁️','👅','👄'],
  nature:   ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🙈','🙉','🙊','🐔','🐧','🐦','🐤','🦆','🦅','🦉','🦇','🐺','🐗','🐴','🦄','🐝','🐛','🦋','🐌','🐞','🐜','🦟','🦗','🕷️','🦂','🐢','🐍','🦎','🦕','🐙','🦑','🦐','🦞','🦀','🐡','🐠','🐟','🐬','🐳','🐋','🦈','🐊','🐅','🐆','🦓','🐘','🦛','🦏','🐪','🐫','🦒','🦘','🦬','🐃','🐂','🐄','🐎','🐖','🐏','🐑','🦙','🐐','🦌','🐕','🐩','🦮','🐈','🐈‍⬛','🦃','🦚','🦜','🦢','🦩','🕊️','🐇','🦝','🦨','🦡','🦫','🦦','🦥','🐁','🐀','🐿️','🦔'],
  food:     ['🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🍆','🥑','🥦','🥬','🥒','🌶️','🥔','🍞','🥐','🥯','🥖','🧀','🥚','🍳','🥞','🧇','🥓','🥩','🍗','🍖','🌭','🍔','🍟','🍕','🥪','🥙','🌮','🌯','🥗','🍝','🍜','🍲','🍛','🍣','🍱','🥟','🦪','🍤','🍙','🍚','🍘','🍥','🥮','🍢','🧁','🍰','🎂','🍮','🍭','🍬','🍫','🍿','🍩','🍪','🌰','🥜','🍯','🧃','🥤','🧋','☕','🍵','🫖','🍺','🍻','🥂','🍷','🥃','🍸','🍹','🧉','🍾'],
  activity: ['⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏉','🥏','🎱','🏓','🏸','🏒','🥍','🏏','🥅','⛳','🎣','🤿','🎽','🎿','🛷','🥌','🎯','🥊','🥋','🏋️','🤸','⛹️','🤺','🤼','🤾','🏌️','🧘','🏄','🏊','🚵','🚴','🏆','🥇','🥈','🥉','🏅','🎖️','🎫','🎪','🤹','🎭','🎨','🎬','🎤','🎧','🎼','🎵','🎶','🎷','🪗','🎸','🎹','🎺','🎻','🥁'],
  travel:   ['🚗','🚕','🚙','🚌','🏎️','🚓','🚑','🚒','🛻','🚚','🚛','🚜','🏍️','🛵','🚲','🛴','🛹','⚓','⛵','🛶','🚤','🛳️','🚢','✈️','🛩️','🛫','🛬','🪂','💺','🚁','🛰️','🚀','🛸','🌍','🌎','🌏','🌐','🗺️','🧭','🏔️','⛰️','🌋','🗻','🏕️','🏖️','🏜️','🏝️','🏞️','🏟️','🏛️','🏗️','🏘️','🏚️','🏠','🏡','🏢','🏦','🏨','🏩','🏪','🏫','🏭','🏯','🏰','💒','🗼','🗽','⛪','🕌','🛕','🕍','⛩️'],
  objects:  ['⌚','📱','💻','⌨️','🖥️','🖨️','🖱️','💽','💾','💿','📀','📷','📸','📹','🎥','📞','☎️','📺','📻','🧭','⏱️','⏰','🕰️','📡','🔋','🔌','💡','🔦','🕯️','💰','💵','💸','💳','🪙','📈','📉','📊','📋','📌','📍','📎','📐','📏','🧮','✂️','🗑️','🔒','🔓','🔑','🗝️','🔨','🪓','⛏️','⚒️','🛠️','🗡️','⚔️','🛡️','🔧','🪛','🔩','⚙️','⚖️','🔗','🧲','🪜','🧰','💊','💉','🩺','🩻','🚪','🛏️','🛋️','🧴','🪒','🧹','🧺','🧻','🧼'],
  symbols:  ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❤️‍🔥','❣️','💕','💞','💓','💗','💖','💘','💝','☮️','✝️','☪️','🕉️','☯️','✡️','🔯','⛎','♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓','⚛️','☢️','☣️','📛','🚫','💯','💢','♨️','🔞','🔕','🔇','🔈','🔉','🔊','📢','📣','🔔','🎵','🎶','✔️','▶️','⏩','⏭️','◀️','⏪','⏮️','🔼','🔽','⏸️','⏹️','⏺️','🎦','🔅','🔆','📶','ℹ️','🔢','⏏️','▪️','▫️','◾','◽','◼️','◻️','🟥','🟧','🟨','🟩','🟦','🟪','⬛','⬜','🟫','🔶','🔷','🔸','🔹','🔺','🔻','💠','🔘','🔳','🔲'],
};

// ── State ──────────────────────────────────────────────────────────────────
let token            = localStorage.getItem('relay_token') || null;
let currentUser      = JSON.parse(localStorage.getItem('relay_user') || 'null');
let socket           = null;
let currentRoom      = null;
let myRooms          = [];
let typingTimer      = null;
let isTyping         = false;
let pendingFile      = null;
let recentEmoji      = JSON.parse(localStorage.getItem('relay_recent_emoji') || '[]');
let avatarCatalogue  = [];
let avatarCategories = [];
let avModalSelId     = null;
let avModalSelBg     = null;
let regAvatarId      = null;
let regAvatarBg      = '#5b6af0';
const roomMembers    = new Map();
let ctxTargetUser    = null;
let dmTargetUser     = null;

// ── DOM helpers ────────────────────────────────────────────────────────────
const $  = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const NODE_WS = document.querySelector('script[src*="socket.io"]')
  ?.src.replace('/socket.io/socket.io.js','') || 'http://localhost:3000';

// ── API ────────────────────────────────────────────────────────────────────
async function api(method, path, body=null, isFormData=false) {
  const opts={method,headers:{...(token?{Authorization:`Bearer ${token}`}:{})}};
  if(body&&!isFormData){opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(body);}
  else if(isFormData){opts.body=body;}
  const res=await fetch(`/api/v1${path}`,opts);
  return res.json();
}

// ── Toast ──────────────────────────────────────────────────────────────────
function toast(msg,type=''){
  const el=$('#toast');el.textContent=msg;el.className=`toast ${type}`;
  el.classList.remove('hidden');clearTimeout(el._t);
  el._t=setTimeout(()=>el.classList.add('hidden'),3200);
}

// ── Avatar helpers ─────────────────────────────────────────────────────────
function injectBgColor(svgStr,color){
  if(!svgStr)return svgStr;
  return svgStr.replace(/var\(--av-bg[^)]*\)/g,color);
}
function avatarHtml({svg,bg='#5b6af0',username='?',size=30,extraClass=''}={}){
  const style=`width:${size}px;height:${size}px;border-radius:50%;overflow:hidden;`+
              `flex-shrink:0;display:flex;align-items:center;justify-content:center;`+
              `clip-path:circle(50% at 50% 50%);`;
  if(svg){return `<div style="${style}" class="${extraClass}">${injectBgColor(svg,bg)}</div>`;}
  const letter=(username[0]||'?').toUpperCase();
  return `<div style="${style}background:${bg};font-family:var(--mono);font-weight:600;`+
         `font-size:${Math.floor(size*.38)}px;color:#fff" class="${extraClass}">${escHtml(letter)}</div>`;
}
function getAvatarSvg(id){return avatarCatalogue.find(a=>a.id===id)?.svg||null;}
function userAvHtml(user,size=30){
  return avatarHtml({svg:user.avatar_svg||getAvatarSvg(user.avatar_id)||null,
                     bg:user.avatar_bg||'#5b6af0',username:user.username,size});
}

// ── BG swatches ────────────────────────────────────────────────────────────
function buildBgSwatches(containerId,currentBg,onSelect){
  const container=$(`#${containerId}`);if(!container)return;
  container.innerHTML=BG_COLORS.map(c=>
    `<div class="bg-swatch ${c===currentBg?'selected':''}" style="background:${c}" data-color="${c}" title="${c}"></div>`
  ).join('');
  container.addEventListener('click',e=>{
    const sw=e.target.closest('.bg-swatch');if(!sw)return;
    container.querySelectorAll('.bg-swatch').forEach(s=>s.classList.remove('selected'));
    sw.classList.add('selected');onSelect(sw.dataset.color);
  });
}

function showScreen(name){
  $$('.screen').forEach(s=>s.classList.remove('active'));
  $(`#${name}-screen`).classList.add('active');
}

// ═══════════════════════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════════════════════
$$('.tab').forEach(tab=>{
  tab.addEventListener('click',()=>{
    $$('.tab').forEach(t=>t.classList.remove('active'));
    $$('.auth-form').forEach(f=>f.classList.remove('active'));
    tab.classList.add('active');
    $(`#${tab.dataset.tab}-form`).classList.add('active');
  });
});

buildBgSwatches('reg-bg-swatches',regAvatarBg,color=>{
  regAvatarBg=color;$('#reg-avatar-bg').value=color;updateRegPreview();
});

function updateRegPreview(){
  const prev=$('#reg-av-preview');if(!prev)return;
  const svg=getAvatarSvg(regAvatarId);
  if(svg){prev.style.background='transparent';prev.innerHTML=injectBgColor(svg,regAvatarBg);}
  else{prev.style.background=regAvatarBg;
    prev.innerHTML=`<span style="font-family:var(--mono);font-size:1.4rem;color:#fff;font-weight:600">?</span>`;}
}
$('#reg-av-pick-btn')?.addEventListener('click',()=>openAvatarModal('register'));

$('#login-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=e.target.querySelector('.btn-label'),ldr=e.target.querySelector('.btn-loader'),err=$('#login-error');
  btn.classList.add('hidden');ldr.classList.remove('hidden');err.classList.add('hidden');
  const data=await api('POST','/auth/login',{email:$('#login-email').value.trim(),password:$('#login-password').value});
  btn.classList.remove('hidden');ldr.classList.add('hidden');
  if(data.error){err.textContent=data.error;err.classList.remove('hidden');return;}
  saveAuth(data.token,data.user);initApp();
});

$('#register-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=e.target.querySelector('.btn-label'),ldr=e.target.querySelector('.btn-loader'),err=$('#register-error');
  btn.classList.add('hidden');ldr.classList.remove('hidden');err.classList.add('hidden');
  const data=await api('POST','/auth/register',{
    username:$('#reg-username').value.trim(),email:$('#reg-email').value.trim(),
    password:$('#reg-password').value,avatarId:regAvatarId||null,avatarBg:regAvatarBg,
  });
  btn.classList.remove('hidden');ldr.classList.add('hidden');
  if(data.error){err.textContent=data.error;err.classList.remove('hidden');return;}
  saveAuth(data.token,data.user);initApp();
});

$('#logout-btn').addEventListener('click',async()=>{await api('POST','/auth/logout');logout();});

function saveAuth(t,u){
  token=t;currentUser=u;
  localStorage.setItem('relay_token',t);localStorage.setItem('relay_user',JSON.stringify(u));
}
function logout(){
  token=null;currentUser=null;
  localStorage.removeItem('relay_token');localStorage.removeItem('relay_user');
  if(socket){socket.disconnect();socket=null;}
  currentRoom=null;roomMembers.clear();myRooms=[];showScreen('auth');
}

// ═══════════════════════════════════════════════════════════
// APP INIT
// ═══════════════════════════════════════════════════════════
async function initApp(){
  showScreen('app');
  if(!$('#app-body')){
    const body=document.createElement('div');body.id='app-body';
    const sidebar=$('#sidebar'),chatArea=$('#chat-area'),membersPanel=$('#members-panel');
    const parent=sidebar.parentNode;parent.insertBefore(body,sidebar);
    body.appendChild(sidebar);body.appendChild(chatArea);body.appendChild(membersPanel);
  }
  await loadAvatarCatalogue();
  renderCurrentUserUI();
  await loadMyRooms();
  await loadPublicRooms();
  connectSocket();
  fetchOnlineCount();
}

async function loadAvatarCatalogue(){
  const data=await api('GET','/avatars');
  if(data.avatars)    avatarCatalogue=data.avatars;
  if(data.categories) avatarCategories=data.categories;
}

function renderCurrentUserUI(){
  if(!currentUser)return;
  $('#topbar-avatar').innerHTML     =userAvHtml(currentUser,32);
  $('#topbar-username').textContent =currentUser.username;
  const sav=$('#user-avatar-sidebar');
  if(sav)sav.innerHTML=userAvHtml(currentUser,34);
  if($('#user-name-sidebar'))$('#user-name-sidebar').textContent=currentUser.username;
  // Set data-username on user card so CSS mini-mode tooltip shows name
  const card=$('#sidebar-user-card');
  if(card)card.dataset.username=currentUser.username+' ● online';
}

// ── Sidebar toggle ─────────────────────────────────────────────────────────
$('#sidebar-toggle-btn').addEventListener('click',()=>{
  const sidebar=$('#sidebar'),isMobile=window.innerWidth<=640;
  if(isMobile){
    sidebar.classList.toggle('mobile-open');
    $('#sidebar-overlay').classList.toggle('active',sidebar.classList.contains('mobile-open'));
  }else{sidebar.classList.toggle('mini');}
});
$('#sidebar-overlay').addEventListener('click',()=>{
  $('#sidebar').classList.remove('mobile-open');
  $('#sidebar-overlay').classList.remove('active');
});

// ── System online count ────────────────────────────────────────────────────
function setOnlineCount(n){const el=$('#system-online-count');if(el)el.textContent=n;}
async function fetchOnlineCount(){
  const data=await api('GET','/users/online/count');
  if(data.count!==undefined)setOnlineCount(data.count);
}

// ═══════════════════════════════════════════════════════════
// AVATAR SETTINGS MODAL
// ═══════════════════════════════════════════════════════════
let avModalMode='settings';

function openAvatarModal(mode='settings'){
  avModalMode=mode;
  if(mode==='settings'){avModalSelId=currentUser?.avatar_id||null;avModalSelBg=currentUser?.avatar_bg||'#5b6af0';}
  else{avModalSelId=regAvatarId;avModalSelBg=regAvatarBg;}
  buildAvatarModalContent('all');
  updateAvatarModalPreview();
  $('#avatar-modal').classList.remove('hidden');
  // Re-compute square grid rows after modal is visible and has real width
  requestAnimationFrame(()=>requestAnimationFrame(squareGridRows));
}

function buildAvatarModalContent(filterCat){
  const tabs=$('#av-cat-tabs');
  const allCats=[{id:'all',label:'All'},...avatarCategories];
  tabs.innerHTML=allCats.map(c=>
    `<button class="av-cat-tab ${filterCat===c.id?'active':''}" data-cat="${c.id}">${c.label}</button>`
  ).join('');
  tabs.querySelectorAll('.av-cat-tab').forEach(btn=>{
    btn.addEventListener('click',()=>{
      tabs.querySelectorAll('.av-cat-tab').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');buildAvatarGrid(btn.dataset.cat);
    });
  });
  buildAvatarGrid(filterCat);
  buildBgSwatches('av-bg-swatches',avModalSelBg,color=>{
    avModalSelBg=color;$('#av-custom-color').value=color;$('#av-custom-hex').textContent=color;
    updateAvatarModalPreview();
    $$('#av-bg-swatches .bg-swatch').forEach(s=>s.classList.toggle('selected',s.dataset.color===color));
  });
  const picker=$('#av-custom-color');
  picker.value=avModalSelBg;$('#av-custom-hex').textContent=avModalSelBg;
  picker.addEventListener('input',e=>{
    avModalSelBg=e.target.value;$('#av-custom-hex').textContent=e.target.value;
    $$('#av-bg-swatches .bg-swatch').forEach(s=>s.classList.remove('selected'));
    updateAvatarModalPreview();
  });
}

function squareGridRows(){
  // Make grid rows the same height as computed column width → perfect squares.
  // This is the only reliable cross-browser way when inside a scroll container.
  const grid=$('#av-grid');
  if(!grid)return;
  const cols=parseInt(getComputedStyle(grid).gridTemplateColumns.split(' ').length)||8;
  const gap=parseFloat(getComputedStyle(grid).gap)||7;
  const pad=parseFloat(getComputedStyle(grid).paddingLeft)||8;
  const gridW=grid.clientWidth-(pad*2);
  const cellW=Math.floor((gridW-(gap*(cols-1)))/cols);
  if(cellW>0)grid.style.gridAutoRows=cellW+'px';
}

function buildAvatarGrid(filterCat){
  const grid=$('#av-grid');
  const items=filterCat==='all'?avatarCatalogue:avatarCatalogue.filter(a=>a.category===filterCat);
  grid.innerHTML=items.map(av=>{
    const colored=injectBgColor(av.svg,avModalSelBg),isSel=avModalSelId===av.id;
    return `<div class="av-item ${isSel?'selected':''}" data-id="${av.id}" title="${escHtml(av.label)}"
         style="border-color:${isSel?'#fff':avModalSelBg}">${colored}</div>`;
  }).join('');
  grid.querySelectorAll('.av-item').forEach(item=>{
    item.addEventListener('click',()=>{
      grid.querySelectorAll('.av-item').forEach(i=>{i.classList.remove('selected');i.style.borderColor=avModalSelBg;});
      item.classList.add('selected');item.style.borderColor='#fff';
      avModalSelId=item.dataset.id;updateAvatarModalPreview();
    });
  });
  // Ensure square cells after rendering
  requestAnimationFrame(squareGridRows);
}

function updateAvatarModalPreview(){
  const preview=$('#av-modal-preview');if(!preview)return;
  preview.style.borderColor=avModalSelBg;preview.style.background='transparent';
  const av=avatarCatalogue.find(a=>a.id===avModalSelId);
  if(av){
    preview.innerHTML=injectBgColor(av.svg,avModalSelBg);
    if($('#av-selected-name'))$('#av-selected-name').textContent=av.label;
    if($('#av-selected-cat'))$('#av-selected-cat').textContent=avatarCategories.find(c=>c.id===av.category)?.label||av.category;
  }else{
    preview.style.background=avModalSelBg;
    const letter=(currentUser?.username?.[0]||'?').toUpperCase();
    preview.innerHTML=`<span style="font-family:var(--mono);font-size:2rem;color:#fff;font-weight:600">${letter}</span>`;
    if($('#av-selected-name'))$('#av-selected-name').textContent='Initial letter';
    if($('#av-selected-cat'))$('#av-selected-cat').textContent='Default';
  }
  $$('#av-grid .av-item').forEach(item=>{
    const a=avatarCatalogue.find(x=>x.id===item.dataset.id);
    if(a)item.innerHTML=injectBgColor(a.svg,avModalSelBg);
    item.style.borderColor=item.classList.contains('selected')?'#fff':avModalSelBg;
  });
  if($('#av-custom-color'))$('#av-custom-color').value=avModalSelBg;
  if($('#av-custom-hex'))$('#av-custom-hex').textContent=avModalSelBg;
}

$('#av-save-btn').addEventListener('click',async()=>{
  const errEl=$('#av-modal-error');errEl.classList.add('hidden');
  if(avModalMode==='register'){
    regAvatarId=avModalSelId;regAvatarBg=avModalSelBg;
    $('#reg-avatar-id').value=regAvatarId||'';$('#reg-avatar-bg').value=regAvatarBg;
    updateRegPreview();$('#avatar-modal').classList.add('hidden');return;
  }
  const data=await api('PATCH','/auth/avatar',{avatarId:avModalSelId||null,avatarBg:avModalSelBg});
  if(data.error){errEl.textContent=data.error;errEl.classList.remove('hidden');return;}
  currentUser={...currentUser,...data.user};
  localStorage.setItem('relay_user',JSON.stringify(currentUser));
  renderCurrentUserUI();renderMembersPanel();
  $('#avatar-modal').classList.add('hidden');toast('Avatar updated!','success');
});

$('#topbar-user-btn')?.addEventListener('click',()=>openAvatarModal('settings'));
$('#sidebar-av-settings-btn')?.addEventListener('click',()=>openAvatarModal('settings'));
$('#avatar-modal-close').addEventListener('click',()=>$('#avatar-modal').classList.add('hidden'));
$('#avatar-modal').addEventListener('click',e=>{if(e.target===$('#avatar-modal'))$('#avatar-modal').classList.add('hidden');});

// ═══════════════════════════════════════════════════════════
// EDIT NICKNAME
// ═══════════════════════════════════════════════════════════
$('#sidebar-nickname-btn')?.addEventListener('click',openNicknameModal);
$('#nickname-modal-close').addEventListener('click',()=>$('#nickname-modal').classList.add('hidden'));
$('#nickname-cancel-btn').addEventListener('click',()=>$('#nickname-modal').classList.add('hidden'));
$('#nickname-modal').addEventListener('click',e=>{if(e.target===$('#nickname-modal'))$('#nickname-modal').classList.add('hidden');});

function openNicknameModal(){
  $('#nickname-input').value=currentUser?.username||'';
  $('#nickname-error').classList.add('hidden');
  $('#nickname-modal').classList.remove('hidden');
  $('#nickname-input').focus();$('#nickname-input').select();
}
$('#nickname-save-btn').addEventListener('click',async()=>{
  const val=$('#nickname-input').value.trim();
  const errEl=$('#nickname-error');errEl.classList.add('hidden');
  if(!val){errEl.textContent='Username cannot be empty';errEl.classList.remove('hidden');return;}
  const data=await api('PATCH','/auth/nickname',{username:val});
  if(data.error){errEl.textContent=data.error;errEl.classList.remove('hidden');return;}
  currentUser={...currentUser,...data.user};
  localStorage.setItem('relay_user',JSON.stringify(currentUser));
  renderCurrentUserUI();
  if(roomMembers.has(currentUser.id)){roomMembers.get(currentUser.id).username=currentUser.username;renderMembersPanel();}
  $('#nickname-modal').classList.add('hidden');toast('Nickname updated!','success');
});
$('#nickname-input').addEventListener('keydown',e=>{
  if(e.key==='Enter')$('#nickname-save-btn').click();
  if(e.key==='Escape')$('#nickname-modal').classList.add('hidden');
});

// ═══════════════════════════════════════════════════════════
// SOCKET.IO
// ═══════════════════════════════════════════════════════════
function connectSocket(){
  if(socket)socket.disconnect();
  socket=io(NODE_WS,{auth:{token},transports:['websocket'],reconnectionAttempts:5});

  socket.on('connect',()=>{if(currentRoom)socket.emit('room:join',{roomId:currentRoom.id});});
  socket.on('connect_error',err=>{if(err.message==='Session expired'||err.message==='Invalid token')logout();});

  socket.on('message:new',({message})=>{
    if(message.room_id===currentRoom?.id){appendMessage(message);scrollToBottom();}
    else bumpUnread(message.room_id);
  });
  socket.on('message:edited',({message})=>{
    const el=$(`[data-msg-id="${message.id}"]`);if(!el)return;
    const t=el.querySelector('.msg-text');if(t)t.textContent=message.content;
    if(!el.querySelector('.msg-edited')){
      const sp=document.createElement('span');sp.className='msg-edited';sp.textContent='(edited)';
      el.querySelector('.msg-body')?.appendChild(sp);
    }
  });
  socket.on('message:deleted',({messageId})=>{
    const el=$(`[data-msg-id="${messageId}"]`);if(!el)return;
    const t=el.querySelector('.msg-text');
    if(t){t.textContent='This message was deleted.';t.classList.add('deleted');}
    el.querySelector('.msg-actions')?.remove();
  });
  socket.on('typing:update',({roomId,typingUsers})=>{
    if(roomId!==currentRoom?.id)return;
    const others=typingUsers.filter(u=>u.id!==currentUser.id);
    const el=$('#typing-indicator');
    if(!others.length){el.classList.add('hidden');return;}
    $('#typing-text').textContent=`${others.map(u=>u.username).join(', ')} ${others.length===1?'is':'are'} typing…`;
    el.classList.remove('hidden');
  });
  socket.on('presence:online',({userId})=>{
    if(roomMembers.has(userId)){roomMembers.get(userId).is_online=true;flashMember(userId,true);renderMembersPanel();updateOnlineCount();}
  });
  socket.on('presence:offline',({userId})=>{
    if(roomMembers.has(userId)){roomMembers.get(userId).is_online=false;flashMember(userId,false);renderMembersPanel();updateOnlineCount();}
  });
  socket.on('room:user_joined',({roomId,userId,username,avatar_id,avatar_bg,avatar_svg})=>{
    if(roomId!==currentRoom?.id)return;
    appendSystemMessage(`${username} joined the channel`);
    if(!roomMembers.has(userId)){
      roomMembers.set(userId,{
        id:userId, username, role:'member', is_online:true, is_muted:false,
        avatar_id:  avatar_id  || null,
        avatar_bg:  avatar_bg  || '#000000',
        avatar_svg: avatar_svg || null,
      });
      renderMembersPanel();updateOnlineCount();
    }
  });
  socket.on('room:user_left',({roomId,userId,username})=>{
    if(roomId!==currentRoom?.id)return;
    appendSystemMessage(`${username} left the channel`);
    roomMembers.delete(userId);renderMembersPanel();updateOnlineCount();
  });
  socket.on('room:member_added',({roomId,user,addedBy})=>{
    if(roomId!==currentRoom?.id)return;
    appendSystemMessage(`${addedBy} added ${user.username}`);
    if(!roomMembers.has(user.id)){
      roomMembers.set(user.id,{...user,role:'member',is_online:false,is_muted:false});
      renderMembersPanel();updateOnlineCount();
    }
    toast(`${user.username} added to channel`,'success');
  });
  socket.on('room:member_removed',({roomId,userId})=>{
    if(roomId!==currentRoom?.id)return;
    const name=roomMembers.get(userId)?.username||'A member';
    appendSystemMessage(`${name} was removed`);
    roomMembers.delete(userId);renderMembersPanel();updateOnlineCount();
    // If YOU were removed, leave the room
    if(userId===currentUser.id){
      currentRoom=null;roomMembers.clear();
      myRooms=myRooms.filter(r=>r.id!==roomId);
      renderMyRooms();
      $('#empty-state').classList.remove('hidden');$('#active-chat').classList.add('hidden');
      $('#topbar-room-info').innerHTML='';
      toast('You were removed from the channel','error');
    }
  });
  // ── Mute event ─────────────────────────────────────────────────────────────
  socket.on('room:member_muted',({roomId,userId,muted,by})=>{
    if(roomId!==currentRoom?.id)return;
    const m=roomMembers.get(userId);
    if(m){m.is_muted=muted;renderMembersPanel();}
    const name=roomMembers.get(userId)?.username||userId;
    appendSystemMessage(`${by} ${muted?'muted':'unmuted'} ${name}`);
    // If it's you
    if(userId===currentUser.id)toast(muted?'You have been muted':'You have been unmuted',muted?'error':'success');
  });
  // Room renamed by owner/admin
  socket.on('room:renamed',({roomId,name,description,by})=>{
    // Update local myRooms entry
    const r=myRooms.find(r=>r.id===roomId);
    if(r){r.name=name;r.description=description;}
    renderMyRooms();
    // Update chat header if this is the active room
    if(currentRoom?.id===roomId){
      currentRoom.name=name;
      currentRoom.description=description;
      $('#chat-room-name').textContent=name;
      $('#chat-room-desc').textContent=description||'';
      $('#message-input').placeholder=`Message #${name}`;
      $('#topbar-room-info').innerHTML=`<span class="topbar-room-hash">#</span><span class="topbar-room-name">${escHtml(name)}</span>`;
    }
    appendSystemMessage(`${by} renamed the channel to #${name}`);
  });

  socket.on('room:deleted',({roomId})=>{
    if(currentRoom?.id===roomId){
      toast('This channel was deleted.','error');
      currentRoom=null;roomMembers.clear();
      $('#empty-state').classList.remove('hidden');$('#active-chat').classList.add('hidden');
      $('#topbar-room-info').innerHTML='';
    }
    myRooms=myRooms.filter(r=>r.id!==roomId);renderMyRooms();
  });
  socket.on('reaction:updated',({messageId,reactions})=>{
    const el=$(`[data-msg-id="${messageId}"]`);
    if(el)renderReactions(el,messageId,reactions);
  });
  socket.on('system:online_count',({count})=>setOnlineCount(count));

  // ── New public room created by someone else — update Discover live ──────────
  socket.on('room:created',({room})=>{
    // Don't add to Discover if already in myRooms
    if(myRooms.find(r=>r.id===room.id))return;
    const list=$('#public-room-list');
    // Remove stale "no rooms" placeholder if present
    const empty=list.querySelector('.empty-rooms');if(empty)empty.remove();
    // Prepend new room item
    const div=document.createElement('div');
    div.className='room-item';div.dataset.roomId=room.id;
    div.innerHTML=`<span class="hash">#</span><span>${escHtml(room.name)}</span><span class="public-badge">+</span>`;
    div.onclick=()=>joinAndOpen(room.id);
    list.prepend(div);
  });

  // ── Public room removed — remove from Discover ────────────────────────────
  socket.on('room:removed_from_discover',({roomId})=>{
    $('#public-room-list').querySelector(`[data-room-id="${roomId}"]`)?.remove();
  });

  // ── Room in Discover renamed ───────────────────────────────────────────────
  socket.on('room:discover_update',({roomId,name})=>{
    const item=$('#public-room-list').querySelector(`[data-room-id="${roomId}"] span:nth-child(2)`);
    if(item)item.textContent=name;
  });

  // ── Added to a private room by someone else ────────────────────────────────
  socket.on('room:added_to',({room})=>{
    if(myRooms.find(r=>r.id===room.id))return;
    myRooms.unshift({...room,role:'member'});
    renderMyRooms();
    toast(`You were added to #${room.name}`,'success');
  });

  // ── Member count updated ───────────────────────────────────────────────────
  socket.on('room:member_count',({roomId,count})=>{
    // Update discover list item if showing
    const discItem=$(`#public-room-list [data-room-id="${roomId}"]`);
    if(discItem){
      let cnt=discItem.querySelector('.room-count');
      if(!cnt){cnt=document.createElement('span');cnt.className='room-count';discItem.appendChild(cnt);}
      cnt.textContent=count;
    }
    // If active room, update member count display
    if(currentRoom?.id===roomId){updateOnlineCount();}
  });

  // ── Profile updated (avatar/nickname) by another user ─────────────────────
  socket.on('user:profile_updated',({userId,username,avatar_id,avatar_bg,avatar_svg})=>{
    // Update in roomMembers map
    const m=roomMembers.get(userId);
    if(m){
      if(username!==undefined)m.username=username;
      if(avatar_id!==undefined)m.avatar_id=avatar_id;
      if(avatar_bg!==undefined)m.avatar_bg=avatar_bg;
      if(avatar_svg!==undefined)m.avatar_svg=avatar_svg;
      renderMembersPanel();
    }
    // Re-render messages to update avatars/names in chat
    $$(`[data-msg-id]`).forEach(msgEl=>{
      const avWrap=msgEl.querySelector('.msg-av-wrap');
      const nameEl=msgEl.querySelector('.msg-user');
      // We don't have user_id on the element, but we can find by username match
      // More precise: re-render is only needed for affected messages
    });
    // If it's the current user themselves (from another tab)
    if(userId===currentUser?.id){
      if(username)currentUser.username=username;
      if(avatar_id!==undefined)currentUser.avatar_id=avatar_id;
      if(avatar_bg!==undefined)currentUser.avatar_bg=avatar_bg;
      if(avatar_svg!==undefined)currentUser.avatar_svg=avatar_svg;
      localStorage.setItem('relay_user',JSON.stringify(currentUser));
      renderCurrentUserUI();
    }
  });

  setInterval(()=>socket?.connected&&socket.emit('heartbeat'),30000);
}

// ═══════════════════════════════════════════════════════════
// ROOMS
// ═══════════════════════════════════════════════════════════
async function loadMyRooms(){
  const data=await api('GET','/rooms/me');
  myRooms=data.rooms||[];renderMyRooms();
}
async function loadPublicRooms(){
  const data=await api('GET','/rooms');
  const notJoined=(data.rooms||[]).filter(r=>!myRooms.find(m=>m.id===r.id));
  const list=$('#public-room-list');
  if(!notJoined.length){list.innerHTML='';return;}
  list.innerHTML=notJoined.map(r=>`
    <div class="room-item" data-room-id="${r.id}" onclick="joinAndOpen('${r.id}')">
      <span class="hash">#</span><span>${escHtml(r.name)}</span>
      <span class="public-badge">+</span>
    </div>`).join('');
}
function renderMyRooms(){
  const list=$('#room-list');
  if(!myRooms.length){list.innerHTML='<div class="empty-rooms">No rooms yet.</div>';return;}
  list.innerHTML=myRooms.map(r=>{
    const label=(r.type==='private'?'🔒 ':'')+r.name;
    return `<div class="room-item ${currentRoom?.id===r.id?'active':''}"
         data-room-id="${r.id}" data-name="${escHtml(label)}"
         onclick="openRoom('${r.id}')"
         oncontextmenu="openRoomCtxMenu(event,'${r.id}')">
      <span class="hash">#</span>
      <span class="room-name-text">${escHtml(r.name)}</span>
      ${r.type==='private'?'<span class="room-lock" style="font-size:.65rem;opacity:.6">🔒</span>':''}
    </div>`;
  }).join('');
}

// ── Sidebar room context menu (right-click) ──────────────────────────────
window.openRoomCtxMenu = function(e, roomId) {
  e.preventDefault();
  e.stopPropagation();
  const room = myRooms.find(r => r.id === roomId);
  if (!room) return;
  // Only show if user is owner or admin of this room
  // We check by opening the room first if not current, otherwise use cached role
  let myRole = null;
  if (currentRoom?.id === roomId) {
    myRole = roomMembers.get(currentUser.id)?.role || null;
  } else {
    // Check from myRooms — role is stored there
    myRole = myRooms.find(r => r.id === roomId)?.role || null;
  }
  if (myRole !== 'owner' && myRole !== 'admin') return; // nothing to show
  openRoomItemMenu(e.clientX, e.clientY, room, myRole);
};

function openRoomItemMenu(x, y, room, myRole) {
  // Remove any existing room-item context menus
  const existing = $('#room-item-ctx');
  if (existing) existing.remove();

  const menu = document.createElement('div');
  menu.id = 'room-item-ctx';
  menu.className = 'ctx-menu';
  menu.style.cssText = `position:fixed;z-index:500;left:${Math.min(x, window.innerWidth-180)}px;top:${Math.min(y, window.innerHeight-120)}px`;
  menu.innerHTML = `
    <div style="padding:.45rem .9rem;font-family:var(--mono);font-size:.65rem;color:var(--muted);letter-spacing:.08em;border-bottom:1px solid var(--line)">
      #${escHtml(room.name)}
    </div>
    <button class="ctx-item" id="rctx-rename">✎ Rename channel</button>
    ${myRole === 'owner' ? '<button class="ctx-item danger" id="rctx-delete">✕ Delete channel</button>' : ''}
  `;
  document.body.appendChild(menu);

  menu.querySelector('#rctx-rename')?.addEventListener('click', () => {
    menu.remove();
    openRenameModal(room);
  });
  menu.querySelector('#rctx-delete')?.addEventListener('click', () => {
    menu.remove();
    // Navigate to room first then trigger delete
    openRoom(room.id);
    setTimeout(() => {
      $('#delete-room-name-label').textContent = `#${room.name}`;
      $('#delete-room-modal').classList.remove('hidden');
    }, 300);
  });

  // Close on outside click
  setTimeout(() => document.addEventListener('click', () => menu.remove(), { once: true }), 30);
}

function openRenameModal(room) {
  $('#rename-room-input').value = room.name;
  $('#rename-desc-input').value  = room.description || '';
  $('#rename-room-error').classList.add('hidden');
  $('#rename-room-modal').classList.remove('hidden');
  $('#rename-room-input').focus();
  $('#rename-room-input').select();
  // Store the target room id for the confirm handler
  $('#rename-room-modal').dataset.targetRoom = room.id;
}

async function openRoom(roomId){
  if(currentRoom?.id===roomId){if(window.innerWidth<=640)closeSidebar();return;}
  if(currentRoom){socket.emit('room:leave',{roomId:currentRoom.id});socket.emit('typing:stop',{roomId:currentRoom.id});}
  socket.emit('room:join',{roomId},res=>{
    if(res.error){toast(res.error,'error');return;}
    currentRoom=res.room;
    $$('.room-item').forEach(el=>el.classList.toggle('active',el.dataset.roomId===roomId));
    $('#chat-room-name').textContent  =currentRoom.name;
    $('#chat-room-desc').textContent  =currentRoom.description||'';
    $('#message-input').placeholder   =`Message #${currentRoom.name}`;
    $('#topbar-room-info').innerHTML  =`<span class="topbar-room-hash">#</span><span class="topbar-room-name">${escHtml(currentRoom.name)}</span>`;
    const myMember=res.members?.find(m=>m.id===currentUser.id);
    const myRole=myMember?.role;
    $('#delete-room-btn').classList.toggle('hidden',myRole!=='owner');
    const addBtn=$('#add-member-btn');
    if(addBtn){
      const canAdd=(myRole==='owner'||myRole==='admin')&&currentRoom.type==='private';
      addBtn.style.display=canAdd?'block':'none';
    }
    // Show rename button for owner/admin
    const renameBtn=$('#rename-room-btn');
    if(renameBtn){
      const canRename=(myRole==='owner'||myRole==='admin');
      renameBtn.style.display=canRename?'block':'none';
    }
    roomMembers.clear();
    (res.members||[]).forEach(m=>roomMembers.set(m.id,m));
    renderMessages(res.messages||[]);
    renderMembersPanel();updateOnlineCount();
    $('#empty-state').classList.add('hidden');
    $('#active-chat').classList.remove('hidden');
    scrollToBottom(false);
    if(window.innerWidth<=640)closeSidebar();
  });
}
window.openRoom=openRoom;

async function joinAndOpen(roomId){
  // Socket join handles the membership addition for public rooms automatically
  // openRoom → socket room:join which adds us as member if public room
  // Remove from public discover list optimistically
  const list=$('#public-room-list');
  const item=list.querySelector(`[data-room-id="${roomId}"]`);
  if(item)item.remove();
  openRoom(roomId);
}
window.joinAndOpen=joinAndOpen;

function closeSidebar(){$('#sidebar').classList.remove('mobile-open');$('#sidebar-overlay').classList.remove('active');}
function bumpUnread(roomId){
  const el=$(`.room-item[data-room-id="${roomId}"]`);if(!el)return;
  let badge=el.querySelector('.room-unread');
  if(!badge){badge=document.createElement('span');badge.className='room-unread';el.appendChild(badge);}
  badge.textContent=parseInt(badge.textContent||'0')+1;
}

// ── Create Room ────────────────────────────────────────────────────────────
$('#new-room-btn').addEventListener('click',()=>{$('#create-room-modal').classList.remove('hidden');$('#room-name-input').focus();});
$('#modal-close-btn').addEventListener('click',()=>$('#create-room-modal').classList.add('hidden'));
$('#create-room-modal').addEventListener('click',e=>{if(e.target===$('#create-room-modal'))$('#create-room-modal').classList.add('hidden');});
$('#create-room-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const errEl=$('#create-room-error');errEl.classList.add('hidden');
  const name=$('#room-name-input').value.trim(),desc=$('#room-desc-input').value.trim();
  const type=document.querySelector('input[name="room-type"]:checked').value;
  if(!name){errEl.textContent='Name is required';errEl.classList.remove('hidden');return;}
  // Use socket for real-time broadcast to all users' Discover panels
  socket.emit('room:create',{name,description:desc,type},res=>{
    if(res.error){errEl.textContent=res.error;errEl.classList.remove('hidden');return;}
    $('#create-room-modal').classList.add('hidden');
    $('#room-name-input').value='';$('#room-desc-input').value='';
    const room=res.room;
    // Add to my rooms list immediately without REST poll
    if(!myRooms.find(r=>r.id===room.id)){
      myRooms.unshift({...room, role:'owner'});
      renderMyRooms();
    }
    toast(`#${room.name} created!`,'success');
    openRoom(room.id);
  });
});
$('#refresh-public-btn').addEventListener('click',loadPublicRooms);

// ── Room options ───────────────────────────────────────────────────────────
$('#room-options-btn').addEventListener('click',e=>{e.stopPropagation();$('#room-options-menu').classList.toggle('hidden');});
document.addEventListener('click',()=>$('#room-options-menu')?.classList.add('hidden'));

$('#add-member-btn').addEventListener('click',()=>{openAddMemberModal();$('#room-options-menu').classList.add('hidden');});

$('#leave-room-btn').addEventListener('click',()=>{
  if(!currentRoom)return;
  const roomId=currentRoom.id;
  // Use persistent leave via socket — removes from DB + notifies members live
  socket.emit('room:leave_persistent',{roomId},res=>{
    if(res.error){toast(res.error,'error');return;}
    myRooms=myRooms.filter(r=>r.id!==roomId);
    currentRoom=null;roomMembers.clear();
    renderMyRooms();
    // Refresh discover so the room may re-appear if public
    loadPublicRooms();
    $('#empty-state').classList.remove('hidden');$('#active-chat').classList.add('hidden');
    $('#topbar-room-info').innerHTML='';toast('Left channel','success');
  });
});

$('#delete-room-btn').addEventListener('click',()=>{
  if(!currentRoom)return;
  $('#delete-room-name-label').textContent=`#${currentRoom.name}`;
  $('#delete-room-modal').classList.remove('hidden');
  $('#room-options-menu').classList.add('hidden');
});
$('#delete-modal-close-btn').addEventListener('click',()=>$('#delete-room-modal').classList.add('hidden'));
$('#delete-cancel-btn').addEventListener('click',()=>$('#delete-room-modal').classList.add('hidden'));
$('#delete-room-modal').addEventListener('click',e=>{if(e.target===$('#delete-room-modal'))$('#delete-room-modal').classList.add('hidden');});
$('#delete-confirm-btn').addEventListener('click',()=>{
  if(!currentRoom)return;
  const roomId=currentRoom.id;
  socket.emit('room:delete',{roomId},res=>{
    if(res.error){toast(res.error,'error');return;}
    $('#delete-room-modal').classList.add('hidden');
    // room:deleted socket event handles the UI cleanup for all users
    // but also clean up locally immediately for the deleter
    myRooms=myRooms.filter(r=>r.id!==roomId);
    currentRoom=null;roomMembers.clear();
    renderMyRooms();
    $('#empty-state').classList.remove('hidden');$('#active-chat').classList.add('hidden');
    $('#topbar-room-info').innerHTML='';toast('Channel deleted','success');
  });
});

// ═══════════════════════════════════════════════════════════
// ADD MEMBER TO PRIVATE ROOM
// ═══════════════════════════════════════════════════════════
$('#add-member-modal-close').addEventListener('click',()=>$('#add-member-modal').classList.add('hidden'));
$('#add-member-modal').addEventListener('click',e=>{if(e.target===$('#add-member-modal'))$('#add-member-modal').classList.add('hidden');});

function openAddMemberModal(){
  $('#add-member-search').value='';
  $('#add-member-results').innerHTML='';
  $('#add-member-error').classList.add('hidden');
  $('#add-member-modal').classList.remove('hidden');
  $('#add-member-search').focus();
}

let addMemberTimer=null;
$('#add-member-search').addEventListener('input',e=>{
  clearTimeout(addMemberTimer);
  const q=e.target.value.trim();
  if(!q){$('#add-member-results').innerHTML='';return;}
  addMemberTimer=setTimeout(async()=>{
    const data=await api('GET',`/users/search?q=${encodeURIComponent(q)}`);
    if(!data.users){$('#add-member-results').innerHTML='';return;}
    const notYet=data.users.filter(u=>!roomMembers.has(u.id));
    if(!notYet.length){
      $('#add-member-results').innerHTML='<div style="padding:.5rem;color:var(--muted);font-size:.78rem;font-family:var(--mono)">No users found or all already members</div>';
      return;
    }
    $('#add-member-results').innerHTML=notYet.map(u=>`
      <div class="user-result-item">
        ${userAvHtml(u,28)}
        <span class="user-result-name">${escHtml(u.username)}</span>
        <span class="user-result-status ${u.is_online?'online':'offline'}">${u.is_online?'● online':'○ offline'}</span>
        <button class="user-result-add" onclick="addMemberToRoom('${u.id}','${escHtml(u.username)}')">Add</button>
      </div>`).join('');
  },350);
});

window.addMemberToRoom=async function(userId,username){
  const errEl=$('#add-member-error');errEl.classList.add('hidden');
  const data=await api('POST',`/rooms/${currentRoom.id}/members`,{userId});
  if(data.error){errEl.textContent=data.error;errEl.classList.remove('hidden');return;}
  toast(`${username} added!`,'success');
  $('#add-member-modal').classList.add('hidden');
};

// ═══════════════════════════════════════════════════════════
// USER CONTEXT MENU
// ═══════════════════════════════════════════════════════════
const ctxMenu=$('#user-ctx-menu');

function openCtxMenu(user,x,y){
  if(user.id===currentUser.id)return;
  ctxTargetUser=user;

  // Determine if current user is owner/admin to show mod actions
  const myRole=roomMembers.get(currentUser.id)?.role;
  const canMod=(myRole==='owner'||myRole==='admin')&&currentRoom;

  $('#ctx-user-info').innerHTML=`
    ${userAvHtml(user,30)}
    <div>
      <div class="ctx-user-name">${escHtml(user.username)}</div>
      <div class="ctx-user-status">${user.is_online?'● online':'○ offline'}${user.is_muted?'  🔇 muted':''}</div>
    </div>`;

  // Show/hide mod actions
  const muteBtn=$('#ctx-mute-member');
  const removeBtn=$('#ctx-remove-member');
  if(muteBtn){
    muteBtn.style.display=canMod?'flex':'none';
    muteBtn.textContent=user.is_muted?'🔊 Unmute member':'🔇 Mute member';
    muteBtn.classList.toggle('mute-active',!!user.is_muted);
  }
  if(removeBtn)removeBtn.style.display=canMod?'flex':'none';

  // Position
  const mw=200,mh=160;
  let cx=x,cy=y;
  if(cx+mw>window.innerWidth-8)cx=window.innerWidth-mw-8;
  if(cy+mh>window.innerHeight-8)cy=y-mh;
  ctxMenu.style.left=`${Math.max(4,cx)}px`;
  ctxMenu.style.top=`${Math.max(4,cy)}px`;
  ctxMenu.classList.remove('hidden');
  setTimeout(()=>document.addEventListener('click',closeCtxMenu,{once:true}),30);
}

function closeCtxMenu(){ctxMenu.classList.add('hidden');ctxTargetUser=null;}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCtxMenu();});

$('#ctx-send-dm').addEventListener('click',()=>{
  if(!ctxTargetUser)return;
  // Capture the user object BEFORE closeCtxMenu() nulls ctxTargetUser
  const target={...ctxTargetUser};
  closeCtxMenu();
  openDmModal(target);
});

// ── Mute member ───────────────────────────────────────────────────────────
$('#ctx-mute-member').addEventListener('click',async()=>{
  if(!ctxTargetUser||!currentRoom)return;
  // Capture locals BEFORE closeCtxMenu() nulls ctxTargetUser
  const targetId=ctxTargetUser.id;
  const targetName=ctxTargetUser.username;
  const isMuted=!!ctxTargetUser.is_muted;
  const roomId=currentRoom.id;
  closeCtxMenu();
  const data=await api('PATCH',`/rooms/${roomId}/members/${targetId}/mute`,{muted:!isMuted});
  if(data.error){toast(data.error,'error');return;}
  const m=roomMembers.get(targetId);
  if(m){m.is_muted=!isMuted;renderMembersPanel();}
  toast(`${targetName} ${!isMuted?'muted':'unmuted'}`,!isMuted?'error':'success');
});

// ── Remove member ─────────────────────────────────────────────────────────
$('#ctx-remove-member').addEventListener('click',async()=>{
  if(!ctxTargetUser||!currentRoom)return;
  // Capture locals BEFORE closeCtxMenu() nulls ctxTargetUser
  const targetId=ctxTargetUser.id;
  const targetName=ctxTargetUser.username;
  const roomId=currentRoom.id;
  const roomName=currentRoom.name;
  if(!confirm(`Remove ${targetName} from #${roomName}?`))return;
  closeCtxMenu();
  const data=await api('DELETE',`/rooms/${roomId}/members/${targetId}`);
  if(data.error){toast(data.error,'error');return;}
  toast(`${targetName} removed`,'success');
});

// ── DM modal ───────────────────────────────────────────────────────────────
$('#dm-modal-close').addEventListener('click',()=>$('#dm-modal').classList.add('hidden'));
$('#dm-cancel-btn').addEventListener('click',()=>$('#dm-modal').classList.add('hidden'));
$('#dm-modal').addEventListener('click',e=>{if(e.target===$('#dm-modal'))$('#dm-modal').classList.add('hidden');});

function openDmModal(targetUser){
  dmTargetUser=targetUser;
  const me=currentUser.username,them=targetUser.username;
  $('#dm-room-name').value=`${me}-${them}`.toLowerCase().replace(/[^a-z0-9-]/g,'-');
  $('#dm-target-row').innerHTML=`
    <span class="dm-to-label">To:</span>
    ${userAvHtml(targetUser,26)}
    <span class="dm-target-name">${escHtml(targetUser.username)}</span>`;
  $('#dm-error').classList.add('hidden');
  $('#dm-modal').classList.remove('hidden');
  $('#dm-room-name').focus();
}

// DM via socket — no race condition, target user gets notified live via room:added_to
$('#dm-create-btn').addEventListener('click',()=>{
  if(!dmTargetUser)return;
  const name=$('#dm-room-name').value.trim();
  const errEl=$('#dm-error');errEl.classList.add('hidden');
  if(!name){errEl.textContent='Room name is required';errEl.classList.remove('hidden');return;}
  socket.emit('room:create',{name,type:'private',memberIds:[dmTargetUser.id]},res=>{
    if(res.error){errEl.textContent=res.error;errEl.classList.remove('hidden');return;}
    $('#dm-modal').classList.add('hidden');
    const room=res.room;
    // Add to my rooms immediately — no REST poll needed
    if(!myRooms.find(r=>r.id===room.id)){
      myRooms.unshift({...room,role:'owner'});
      renderMyRooms();
    }
    openRoom(room.id);
    toast(`Private room #${room.name} created`,'success');
  });
});

$('#dm-room-name').addEventListener('keydown',e=>{if(e.key==='Enter')$('#dm-create-btn').click();});

// ═══════════════════════════════════════════════════════════
// MESSAGES
// ═══════════════════════════════════════════════════════════
function renderMessages(messages){
  const list=$('#messages-list');list.innerHTML='';
  if(!messages.length){
    list.innerHTML='<div style="text-align:center;color:var(--muted);font-size:.78rem;padding:2rem;font-family:var(--mono)">No messages yet. Say hello!</div>';
    return;
  }
  let lastDate=null;
  messages.forEach(msg=>{
    const d=new Date(msg.created_at).toDateString();
    if(d!==lastDate){const div=document.createElement('div');div.className='date-divider';div.textContent=formatDate(msg.created_at);list.appendChild(div);lastDate=d;}
    list.appendChild(buildMsgEl(msg));
  });
}
function appendMessage(msg){
  const list=$('#messages-list');
  const ph=list.querySelector('div[style]');if(ph)ph.remove();
  list.appendChild(buildMsgEl(msg));
}
function appendSystemMessage(text){
  const el=document.createElement('div');el.className='msg system';
  el.innerHTML=`<span class="msg-text">${escHtml(text)}</span>`;
  $('#messages-list').appendChild(el);scrollToBottom();
}
function buildMsgEl(msg){
  const el=document.createElement('div');
  const isMine=msg.user_id===currentUser?.id;
  el.className=`msg ${isMine?'mine':''} ${msg.type==='system'?'system':''}`;
  el.dataset.msgId=msg.id;
  if(msg.type==='system'){el.innerHTML=`<span class="msg-text">${escHtml(msg.content)}</span>`;return el;}
  const avStr=avatarHtml({svg:msg.avatar_svg||getAvatarSvg(msg.avatar_id),bg:msg.avatar_bg||'#5b6af0',username:msg.username||'?',size:30});
  let contentHtml='';
  if(msg.is_deleted){contentHtml=`<span class="msg-text deleted">This message was deleted.</span>`;}
  else if(msg.type==='image'&&msg.file_url){contentHtml=`<img class="msg-image" src="${msg.file_url}" alt="${escHtml(msg.file_name||'image')}" onclick="window.open('${msg.file_url}','_blank')"/>`;}
  else if(msg.type==='file'&&msg.file_url){contentHtml=`<a class="msg-file" href="${msg.file_url}" target="_blank" rel="noopener"><span style="font-size:1.2rem">📎</span><span><div class="msg-file-name">${escHtml(msg.file_name||'File')}</div>${msg.file_size?`<div class="msg-file-size">${formatBytes(msg.file_size)}</div>`:''}</span></a>`;}
  else{contentHtml=`<span class="msg-text">${escHtml(msg.content||'')}</span>`;}
  const replyHtml=msg.reply_to&&msg.reply_content?`<div class="msg-reply-ctx">↩ ${escHtml(msg.reply_username||'')}: ${escHtml(msg.reply_content.substring(0,80))}</div>`:'';
  const editedHtml=msg.is_edited?`<span class="msg-edited">(edited)</span>`:'';
  // Edit/Delete floating bar (own messages only)
  const actHtml = isMine && !msg.is_deleted
    ? `<div class="msg-actions">
         <button class="msg-action-btn" title="Edit" onclick="startEdit('${msg.id}')">✎</button>
         <button class="msg-action-btn" title="Delete" onclick="deleteMsg('${msg.id}')">🗑</button>
       </div>`
    : '';

  // Hover emoji quick-pick bar — appears on message hover, no button in normal flow
  const emojiBar = msg.is_deleted ? '' : buildEmojiBar(msg.id);

  el.innerHTML=`
    <div class="msg-av-wrap" style="cursor:pointer;width:30px;height:30px;flex-shrink:0;margin-top:2px"
         onclick="onMsgAvatarClick(event,'${msg.user_id}','${escHtml(msg.username||'')}',${!!msg.is_online})">${avStr}</div>
    <div class="msg-body">
      <div class="msg-meta">
        <span class="msg-user">${escHtml(msg.username||'Unknown')}</span>
        <span class="msg-time">${formatTime(msg.created_at)}</span>
      </div>
      ${replyHtml}${contentHtml}${editedHtml}
      <div class="msg-reactions" id="reactions-${msg.id}"></div>
    </div>
    ${emojiBar}
    ${actHtml}`;
  return el;
}

window.onMsgAvatarClick=function(e,userId,username,isOnline){
  e.stopPropagation();
  if(userId===currentUser.id)return;
  const member=roomMembers.get(userId)||{id:userId,username,is_online:isOnline,is_muted:false};
  openCtxMenu(member,e.clientX,e.clientY);
};

// ── Send ───────────────────────────────────────────────────────────────────
$('#send-btn').addEventListener('click',sendMessage);
$('#message-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});
$('#message-input').addEventListener('input',e=>{
  e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,110)+'px';
  $('#char-count').textContent=`${e.target.value.length} / 2000`;
  handleTyping();
});
async function sendMessage(){
  if(!currentRoom||!socket)return;
  const input=$('#message-input');const content=input.value.trim();
  if(!content&&!pendingFile)return;
  if(pendingFile){
    const fd=new FormData();fd.append('file',pendingFile);fd.append('roomId',currentRoom.id);
    const data=await api('POST','/files/upload',fd,true);
    if(data.error){toast(data.error,'error');return;}
    const isImg=data.file.mimeType?.startsWith('image/');
    socket.emit('message:send',{roomId:currentRoom.id,type:isImg?'image':'file',content:content||null,
      fileUrl:data.file.url,fileName:data.file.originalName,fileSize:data.file.size,fileMimeType:data.file.mimeType},
      res=>{if(res.error)toast(res.error,'error');});
    clearFilePrev();
  }
  if(content){
    socket.emit('message:send',{roomId:currentRoom.id,content,type:'text'},
      res=>{if(res.error)toast(res.error,'error');});
  }
  input.value='';input.style.height='auto';$('#char-count').textContent='0 / 2000';
  stopTyping();scrollToBottom();
}
function handleTyping(){
  if(!currentRoom||!socket)return;
  if(!isTyping){isTyping=true;socket.emit('typing:start',{roomId:currentRoom.id});}
  clearTimeout(typingTimer);typingTimer=setTimeout(stopTyping,2000);
}
function stopTyping(){
  if(isTyping&&currentRoom)socket.emit('typing:stop',{roomId:currentRoom.id});
  isTyping=false;clearTimeout(typingTimer);
}

// ── Edit / Delete ──────────────────────────────────────────────────────────
window.startEdit=function(msgId){
  const el=$(`[data-msg-id="${msgId}"]`);const t=el?.querySelector('.msg-text');if(!t)return;
  const orig=t.textContent;t.contentEditable='true';t.focus();
  const finish=()=>{
    t.contentEditable='false';const nc=t.textContent.trim();
    if(nc&&nc!==orig){socket.emit('message:edit',{messageId:msgId,content:nc},res=>{if(res.error){toast(res.error,'error');t.textContent=orig;}});}
    else t.textContent=orig;
  };
  t.addEventListener('blur',finish,{once:true});
  t.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();t.blur();}if(e.key==='Escape'){t.textContent=orig;t.blur();}});
};
window.deleteMsg=function(msgId){
  if(!confirm('Delete this message?'))return;
  socket.emit('message:delete',{messageId:msgId},res=>{if(res?.error)toast(res.error,'error');});
};

// ── Reactions ──────────────────────────────────────────────────────────────

// Quick emojis shown in hover bar (6 recent + fallback defaults)
const QUICK_DEFAULT=['👍','❤️','😂','😮','😢','🔥'];
function getQuickEmojis(){
  const recent=recentEmoji.slice(0,6);
  if(recent.length>=6)return recent;
  // Pad with defaults that aren't already in recent
  const extra=QUICK_DEFAULT.filter(e=>!recent.includes(e));
  return [...recent,...extra].slice(0,6);
}

// Build the hover emoji bar HTML (positioned absolute on .msg)
function buildEmojiBar(msgId){
  const emojis=getQuickEmojis();
  const pills=emojis.map(e=>
    `<button class="msg-emoji-quick" data-msg-id="${msgId}" data-emoji="${e}" title="${e}">${e}</button>`
  ).join('');
  return `<div class="msg-emoji-bar" data-bar-msg="${msgId}">
    ${pills}
    <button class="msg-emoji-more" data-msg-id="${msgId}" title="More emojis">+</button>
  </div>`;
}

// Event delegation on messages list — handles both quick pills and + button
$('#messages-list').addEventListener('click',e=>{
  // Quick emoji pill
  const pill=e.target.closest('.msg-emoji-quick');
  if(pill){
    const msgId=pill.dataset.msgId, emoji=pill.dataset.emoji;
    if(!msgId||!emoji||!currentRoom)return;
    socket.emit('reaction:add',{messageId:msgId,emoji,roomId:currentRoom.id});
    addRecentEmoji(emoji);
    // Refresh all emoji bars so quick list reflects latest recents
    refreshEmojiBars();
    return;
  }
  // More button → open full picker anchored to the + button
  const more=e.target.closest('.msg-emoji-more');
  if(more){
    const msgId=more.dataset.msgId;
    if(!msgId||!currentRoom)return;
    e.stopPropagation();
    openEmojiPicker(more,emoji=>{
      socket.emit('reaction:add',{messageId:msgId,emoji,roomId:currentRoom.id});
      addRecentEmoji(emoji);
      refreshEmojiBars();
    });
    return;
  }
});

// Rebuild all emoji bars in visible messages (called after a new recent emoji)
function refreshEmojiBars(){
  $$('.msg-emoji-bar').forEach(bar=>{
    const msgId=bar.dataset.barMsg;
    if(!msgId)return;
    const emojis=getQuickEmojis();
    const pills=bar.querySelectorAll('.msg-emoji-quick');
    emojis.forEach((e,i)=>{
      if(pills[i]){pills[i].dataset.emoji=e;pills[i].title=e;pills[i].textContent=e;}
    });
  });
}

window.openMsgReaction=function(msgId,anchorEl){
  // Kept for any remaining callers, now used only internally
  openEmojiPicker(anchorEl,emoji=>{
    socket.emit('reaction:add',{messageId:msgId,emoji,roomId:currentRoom.id});
    addRecentEmoji(emoji);
    refreshEmojiBars();
  });
};
function renderReactions(msgEl,msgId,reactions){
  const c=msgEl.querySelector('.msg-reactions');if(!c)return;
  c.innerHTML=reactions.map(r=>{
    // r.users may be a JS array (MySQL2 parses JSON_ARRAYAGG automatically)
    // or a JSON string if coming through a different path — handle both safely
    let users=r.users;
    if(typeof users==='string'){try{users=JSON.parse(users);}catch{users=[];}}
    if(!Array.isArray(users))users=[];
    const iMine=users.includes(currentUser?.username);
    return `<span class="reaction-pill ${iMine?'mine-reacted':''}" onclick="toggleReaction('${msgId}','${r.emoji}')">${r.emoji}<span class="reaction-count">${r.count}</span></span>`;
  }).join('');
}
window.toggleReaction=function(msgId,emoji){socket.emit('reaction:add',{messageId:msgId,emoji,roomId:currentRoom.id});};

// ═══════════════════════════════════════════════════════════
// MEMBERS PANEL
// ═══════════════════════════════════════════════════════════
$('#members-toggle-btn').addEventListener('click',()=>$('#members-panel').classList.toggle('hidden'));
$('#members-close-btn').addEventListener('click',()=>$('#members-panel').classList.add('hidden'));

function renderMembersPanel(){
  const list=$('#members-list');if(!list)return;
  const all=Array.from(roomMembers.values());
  const online=all.filter(m=>m.is_online).sort(byRole);
  const offline=all.filter(m=>!m.is_online).sort(byRole);
  let html='';
  if(online.length){html+=`<div class="members-section-label">ONLINE — ${online.length}</div>`;html+=online.map(memberHtml).join('');}
  if(offline.length){html+=`<div class="members-section-label offline-label">OFFLINE — ${offline.length}</div>`;html+=offline.map(memberHtml).join('');}
  if(!all.length)html='<div class="members-empty">No members</div>';
  list.innerHTML=html;
  list.querySelectorAll('.member-item[data-user-id]').forEach(item=>{
    item.addEventListener('click',e=>{
      const uid=item.dataset.userId;
      if(uid===currentUser.id)return;
      const m=roomMembers.get(uid);if(!m)return;
      openCtxMenu(m,e.clientX,e.clientY);
    });
  });
}

function memberHtml(m){
  const isSelf=m.id===currentUser?.id;
  const avStr=avatarHtml({svg:m.avatar_svg||getAvatarSvg(m.avatar_id)||null,bg:m.avatar_bg||'#5b6af0',username:m.username,size:28});
  return `
    <div class="member-item ${m.is_online?'is-online':'is-offline'} ${m.is_muted?'is-muted':''}"
         data-user-id="${m.id}" id="member-${m.id}">
      <div class="member-avatar-wrap">
        ${avStr}
        <span class="member-status-dot ${m.is_online?'online':'offline'}"
              style="position:absolute;bottom:-1px;right:-1px;width:9px;height:9px;border-radius:50%;border:2px solid var(--bg1);background:${m.is_online?'var(--green)':'var(--muted)'}"></span>
      </div>
      <span class="member-name">${escHtml(m.username)}${isSelf?' <span class="member-you">(you)</span>':''}${m.is_muted?' <span style="font-size:.6rem;opacity:.6">🔇</span>':''}</span>
      <span class="member-role">${m.role}</span>
    </div>`;
}
function byRole(a,b){const o={owner:0,admin:1,member:2};return(o[a.role]??9)-(o[b.role]??9)||a.username.localeCompare(b.username);}
function updateOnlineCount(){
  const total=roomMembers.size;
  const online=Array.from(roomMembers.values()).filter(m=>m.is_online).length;
  const el=$('#member-count');
  if(el)el.innerHTML=`<span class="count-online">${online} online</span> / ${total}`;
}
function flashMember(userId,online){
  const el=$(`#member-${userId}`);if(!el)return;
  el.classList.add(online?'flash-online':'flash-offline');
  const dot=el.querySelector('.member-status-dot');
  if(dot)dot.style.background=online?'var(--green)':'var(--muted)';
  setTimeout(()=>el.classList.remove('flash-online','flash-offline'),1200);
}

// ═══════════════════════════════════════════════════════════
// SEARCH — FIX: was silently broken due to FULLTEXT requirements
// Backend now uses LIKE; results come back oldest→newest (ASC)
// ═══════════════════════════════════════════════════════════
$('#search-toggle-btn').addEventListener('click',()=>{
  $('#search-bar').classList.toggle('hidden');
  if(!$('#search-bar').classList.contains('hidden'))$('#search-input').focus();
});
$('#search-close-btn').addEventListener('click',()=>{
  $('#search-bar').classList.add('hidden');$('#search-input').value='';
  if(currentRoom)api('GET',`/rooms/${currentRoom.id}/messages`).then(d=>{
    if(d.messages)renderMessages(d.messages);
  });
});
let searchTimer=null;
$('#search-input').addEventListener('input',e=>{
  clearTimeout(searchTimer);const q=e.target.value.trim();
  if(!q||!currentRoom){
    // If query cleared, reload normal messages
    if(!q&&currentRoom)api('GET',`/rooms/${currentRoom.id}/messages`).then(d=>{if(d.messages)renderMessages(d.messages);});
    return;
  }
  searchTimer=setTimeout(async()=>{
    const d=await api('GET',`/rooms/${currentRoom.id}/messages/search?q=${encodeURIComponent(q)}`);
    if(d.messages){
      if(!d.messages.length){
        $('#messages-list').innerHTML='<div style="text-align:center;color:var(--muted);font-size:.78rem;padding:2rem;font-family:var(--mono)">No messages found for "'+escHtml(q)+'"</div>';
      }else{
        renderMessages(d.messages);
      }
    }
  },400);
});

// ═══════════════════════════════════════════════════════════
// FILE ATTACH
// ═══════════════════════════════════════════════════════════
$('#attach-btn').addEventListener('click',()=>$('#file-input').click());
$('#file-input').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;
  pendingFile=f;$('#file-preview-name').textContent=f.name;
  $('#file-preview').classList.remove('hidden');e.target.value='';
});
$('#file-preview-clear').addEventListener('click',clearFilePrev);
function clearFilePrev(){pendingFile=null;$('#file-preview').classList.add('hidden');$('#file-preview-name').textContent='';}

// ═══════════════════════════════════════════════════════════
// EMOJI PICKER
// ═══════════════════════════════════════════════════════════
let emojiPickerCb=null,curEmojiCat='smileys';
function buildEmojiPicker(){
  const cats=$('#emoji-picker .emoji-cats');
  cats.innerHTML=EMOJI_CATS.map(c=>`<button class="emoji-cat-btn ${c.id===curEmojiCat?'active':''}" data-cat="${c.id}" title="${c.title}">${c.label}</button>`).join('');
  cats.addEventListener('click',e=>{
    const btn=e.target.closest('.emoji-cat-btn');if(!btn)return;
    cats.querySelectorAll('.emoji-cat-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');curEmojiCat=btn.dataset.cat;renderEmojiGrid(curEmojiCat);
  });
  $('#emoji-search').addEventListener('input',e=>{
    const q=e.target.value.toLowerCase().trim();
    if(!q){renderEmojiGrid(curEmojiCat);return;}
    renderEmojiGridRaw(Object.values(EMOJI_DATA).flat().filter(em=>em.includes(q)).slice(0,120));
  });
  renderEmojiGrid(curEmojiCat);
}
function renderEmojiGrid(cat){renderEmojiGridRaw(cat==='recent'?recentEmoji:(EMOJI_DATA[cat]||[]));}
// FIX: removed junk expression '#emoji-grid'.replace('#','#') that was dead code
function renderEmojiGridRaw(emojis){
  $('#emoji-grid').innerHTML=emojis.map(e=>`<span class="emoji-cell" data-emoji="${e}">${e}</span>`).join('');
}
$('#emoji-grid').addEventListener('click',e=>{
  const cell=e.target.closest('.emoji-cell');if(!cell)return;
  const emoji=cell.dataset.emoji;
  if(emojiPickerCb){emojiPickerCb(emoji);addRecentEmoji(emoji);}
  closeEmojiPicker();
});
function openEmojiPicker(anchor,cb){
  emojiPickerCb=cb;const picker=$('#emoji-picker');picker.classList.remove('hidden');
  const rect=anchor.getBoundingClientRect(),pw=300,ph=320;
  let left=rect.left,top=rect.top-ph-8;
  if(top<8)top=rect.bottom+8;
  if(left+pw>window.innerWidth-8)left=window.innerWidth-pw-8;
  picker.style.left=`${Math.max(8,left)}px`;picker.style.top=`${Math.max(8,top)}px`;
  renderEmojiGrid(curEmojiCat);$('#emoji-search').value='';
  setTimeout(()=>document.addEventListener('click',outsideClose,{once:true}),50);
}
function outsideClose(e){
  if(!$('#emoji-picker').contains(e.target))closeEmojiPicker();
  else document.addEventListener('click',outsideClose,{once:true});
}
function closeEmojiPicker(){$('#emoji-picker').classList.add('hidden');emojiPickerCb=null;}
$('#emoji-btn').addEventListener('click',e=>{
  e.stopPropagation();
  if(!$('#emoji-picker').classList.contains('hidden')){closeEmojiPicker();return;}
  openEmojiPicker(e.currentTarget,emoji=>{
    const inp=$('#message-input'),pos=inp.selectionStart,val=inp.value;
    inp.value=val.slice(0,pos)+emoji+val.slice(pos);
    inp.selectionStart=inp.selectionEnd=pos+emoji.length;inp.focus();
    inp.dispatchEvent(new Event('input'));
  });
});
function addRecentEmoji(emoji){
  recentEmoji=[emoji,...recentEmoji.filter(e=>e!==emoji)].slice(0,24);
  localStorage.setItem('relay_recent_emoji',JSON.stringify(recentEmoji));
  // Refresh bars so quick emojis reflect new recent (if refreshEmojiBars is defined)
  if(typeof refreshEmojiBars==='function')refreshEmojiBars();
}
buildEmojiPicker();

// ═══════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════
function escHtml(s){if(!s)return'';return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function formatTime(ts){return new Date(ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}
function formatDate(ts){
  const d=new Date(ts),t=new Date(),y=new Date(t);y.setDate(t.getDate()-1);
  if(d.toDateString()===t.toDateString())return'Today';
  if(d.toDateString()===y.toDateString())return'Yesterday';
  return d.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
}
function formatBytes(b){if(b<1024)return`${b} B`;if(b<1048576)return`${(b/1024).toFixed(1)} KB`;return`${(b/1048576).toFixed(1)} MB`;}
function scrollToBottom(smooth=true){const el=$('#messages-container');if(!el)return;el.scrollTo({top:el.scrollHeight,behavior:smooth?'smooth':'auto'});}


// ═══════════════════════════════════════════════════════════
// THEME SYSTEM
// ═══════════════════════════════════════════════════════════
const THEMES = ['dark','darker','light','forest','ocean','rose'];

function applyTheme(name) {
  const t = THEMES.includes(name) ? name : 'dark';
  document.documentElement.dataset.theme = (t === 'dark') ? '' : t;
  localStorage.setItem('relay_theme', t);
  // Sync active state on swatches
  $$('.theme-swatch').forEach(s => s.classList.toggle('active', s.dataset.theme === t));
}

function initTheme() {
  const saved = localStorage.getItem('relay_theme') || 'dark';
  applyTheme(saved);
}
initTheme();

// Theme button toggles the panel
$('#theme-btn').addEventListener('click', e => {
  e.stopPropagation();
  const panel = $('#theme-panel');
  panel.classList.toggle('hidden');
});

// Close panel when clicking outside
document.addEventListener('click', e => {
  const panel = $('#theme-panel');
  if (!panel.classList.contains('hidden') &&
      !panel.contains(e.target) && e.target !== $('#theme-btn')) {
    panel.classList.add('hidden');
  }
});

// Swatch clicks
$('#theme-grid').addEventListener('click', e => {
  const sw = e.target.closest('.theme-swatch');
  if (!sw) return;
  applyTheme(sw.dataset.theme);
  $('#theme-panel').classList.add('hidden');
});


// ═══════════════════════════════════════════════════════════
// RENAME ROOM
// ═══════════════════════════════════════════════════════════
$('#rename-room-btn').addEventListener('click', () => {
  if (!currentRoom) return;
  openRenameModal(currentRoom);
  $('#room-options-menu').classList.add('hidden');
});

$('#rename-modal-close').addEventListener('click',  () => $('#rename-room-modal').classList.add('hidden'));
$('#rename-cancel-btn').addEventListener('click',   () => $('#rename-room-modal').classList.add('hidden'));
$('#rename-room-modal').addEventListener('click', e => {
  if (e.target === $('#rename-room-modal')) $('#rename-room-modal').classList.add('hidden');
});

$('#rename-confirm-btn').addEventListener('click', () => {
  const name = $('#rename-room-input').value.trim();
  const desc = $('#rename-desc-input').value.trim();
  const errEl = $('#rename-room-error');
  errEl.classList.add('hidden');
  if (!name) { errEl.textContent = 'Name is required'; errEl.classList.remove('hidden'); return; }
  const targetId = $('#rename-room-modal').dataset.targetRoom || currentRoom?.id;
  if (!targetId) { errEl.textContent = 'No room selected'; errEl.classList.remove('hidden'); return; }
  socket.emit('room:rename', { roomId: targetId, name, description: desc }, res => {
    if (res.error) { errEl.textContent = res.error; errEl.classList.remove('hidden'); return; }
    $('#rename-room-modal').classList.add('hidden');
    delete $('#rename-room-modal').dataset.targetRoom;
    toast(`Channel renamed to #${res.room.name}`, 'success');
    // room:renamed socket event updates UI for ALL members live
  });
});

$('#rename-room-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('#rename-confirm-btn').click();
  if (e.key === 'Escape') $('#rename-room-modal').classList.add('hidden');
});

// ═══════════════════════════════════════════════════════════
// BOOT
// ═══════════════════════════════════════════════════════════
(function boot(){
  if(token&&currentUser)initApp();
  else showScreen('auth');
})();

// Re-square the grid if window is resized while modal is open
window.addEventListener('resize',()=>{
  if(!$('#avatar-modal')?.classList.contains('hidden'))squareGridRows();
});
