function stars() {
  const layer = document.querySelector('.stars');
  for (let i=0; i<54; i++) {
    const glint = document.createElement('i');
    glint.style.cssText = `--s:${[4,6,3,12,4,16,6,4,8][i%9]}px;left:${(i*91.77+1)%100}%;top:${(i*36.77+1)%57}%;animation-delay:-${i%13/3}s`;
    layer.append(glint);
  }
}
stars();

const form = document.getElementById('lock');
const pin = document.getElementById('pin');
const message = document.getElementById('message');
const button = form.querySelector('button');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const update = () => {
  pin.value = pin.value.replace(/[^0-9]/g,'');
  [...document.querySelectorAll('#slots i')].forEach((slot,i)=>{
    slot.classList.toggle('full',i<pin.value.length);
    slot.classList.toggle('current',i===Math.min(pin.value.length,5));
  });
  message.textContent='';
  pin.removeAttribute('aria-invalid');
};
update();
pin.addEventListener('input',update);
if(matchMedia('(pointer:fine)').matches)pin.focus({preventScroll:true});

async function fetchFile(url) {
  const response = await fetch(url,{cache:'no-store'});
  if (!response.ok) throw new Error('Load failed');
  return new Uint8Array(await response.arrayBuffer());
}
const utf8=new TextDecoder();
const encode=text=>new TextEncoder().encode(text);
async function unlock(password) {
  const bundle=await fetchFile('letter-974ab1b82d6625.bin');
  const source=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({
    name:'PBKDF2',hash:'SHA-256',iterations:800000,salt:bundle.slice(0,16)
  },source,{name:'AES-GCM',length:256},false,['decrypt']);
  function read(bytes,label) {
    return crypto.subtle.decrypt({
      name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:encode(label)
    },key,bytes.subarray(12));
  }
  let data;
  try {
    data=await read(bundle.subarray(16),'game-v2');
  } catch (e) {
    if (e.name==='OperationError') return false;
    throw e;
  }
  const {html,css,code,images,paper}=JSON.parse(utf8.decode(data));
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  try {
    const {default:play}=await import(url);
    const style=document.createElement('style');
    style.textContent=css;
    document.head.append(style);
    const content=document.createElement('template');
    content.innerHTML=html.replace(/@(\w+)@/g,(_,id)=>images[id]);
    pin.value='';
    form.classList.add('unlocked');
    if (!reduced.matches) await new Promise(done=>setTimeout(done,360));
    document.title='恋爱论文模拟器 · For Siyi';
    document.getElementById('gate').replaceWith(content.content);
    play({images,readPaper:async()=>read(await fetchFile(paper),'paper-v2')});
    window.scrollTo(0,0);
  } finally { URL.revokeObjectURL(url); }
  return true;
}
function fail(text) {
  pin.readOnly=false;
  pin.value='';
  update();
  pin.setAttribute('aria-invalid','true');
  message.textContent=text;
  pin.focus({preventScroll:true});
  if(!reduced.matches)document.querySelector('.digits').animate?.(
    [{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(-3px)'},{transform:'none'}],{duration:240});
}
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(button.disabled)return;
  if(!/^\d{6}$/.test(pin.value)){
    message.textContent='需要六位数字哦';
    pin.focus();
    return;
  }
  if(!window.crypto?.subtle){message.textContent='请用浏览器打开 HTTPS 网页';return;}
  const caption=button.querySelector('span');
  caption.textContent='正在解锁…';
  button.disabled=pin.readOnly=true;
  form.setAttribute('aria-busy','true');
  message.textContent='';
  try {
    if(!await unlock(pin.value))fail('密码不对，再试一次吧');
  } catch {
    fail('信件加载失败，请检查网络后重试');
  } finally {
    form.removeAttribute('aria-busy');
    button.disabled=pin.readOnly=false;
    caption.textContent='解锁信件';
  }
});
// Discard the unlocked page when returning from the back/forward cache.
window.addEventListener('pageshow',event=>{
  if(event.persisted && !form.isConnected)location.reload();
});
