const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
function stars() {
  const layer = $('.stars');
  for (let i=0; i<54; i++) {
    const glint = document.createElement('i');
    glint.style.cssText = `--s:${[4,6,3,12,4,16,6,4,8][i%9]}px;left:${(i*91.77+1)%100}%;top:${(i*36.77+1)%57}%;animation-delay:-${i%13/3}s`;
    layer.append(glint);
  }
}
stars();

const app = $('#app');
const cover = $('#cover');
const play = $('#play');
const stage = $('#stage');
const modal = $('#modal');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const labels = ['定题', '写作', '投稿', 'Rebuttal', '结果'];
const title = ['Two', 'Is', 'Greater', 'Than', 'One'];
const memories = [
  {pic:'concert', caption:'新加坡的演唱会', line:'戒指', story:'唱到 Lover 的时候，咪把一枚戒指套在了汪的手指上。'},
  {pic:'phd', caption:'汪的毕业典礼', line:'一段录音', story:'以前，咪用汪的全名给他打气。毕业那天，她在台下等着，录下了那个名字。'},
  {pic:'home', caption:'小啵住进了家里', line:'早饭清单', story:'第一次去成都，咪替每一顿饭都挑了备选餐厅。现在她和汪每天都要商量第三位作者吃什么。'}
];
const reviews = [
  {pic:'bo-box', name:'Reviewer #1 · 匿名', q:'样本量只有两个人。能推广到别的情侣吗？',
   choices:['不能。我们只想把这两个人的故事写好。','可以！我俩的经验，全世界都能用。'], right:0,
   retry:'连咪和汪喜欢的游戏都不一样，再想想？', reply:'研究范围明确。允许作者再多观察几年。'},
  {pic:'mi-type', name:'Reviewer #2 · 咪', q:'汪，你又花了两页写自己的实验。我的故事呢？',
   choices:['收到！我再加一页实验细节。','翻到第 9 页。咪的游戏攻略，我也写进去了。'], right:1,
   retry:'咪拿起了羽毛球拍。这次，记得接她的球。', reply:'那等你交完稿，我教你怎么打这一关。'},
  {pic:'reviewer', name:'Reviewer #3 · 小啵', q:'第三作者每天趴在键盘上，为什么贡献声明里没有我？',
   choices:['补上「负责随机删稿，以及提醒作者按时吃饭」。','删掉第三作者，这样就不用写了。'], right:0,
   retry:'小啵踩住了删除键，拒绝离开。', reply:'小啵在回复信上按了一枚爪印。可以交啦！'}
];
const storage = {
  get(key) { try {return localStorage.getItem('lovepaper.v1.' + key);} catch {return null;} },
  set(key,val) { try {localStorage.setItem('lovepaper.v1.' + key,val);} catch { /* Private mode can still play. */ } }
};
const fresh = () => ({level:0, words:0, pairs:[], sent:false, review:0, opened:false});
function restore() {
  try {
    const p=JSON.parse(storage.get('paper'));
    if (!p || !Number.isInteger(p.level) || p.level<0 || p.level>4 ||
        !Number.isInteger(p.words) || p.words<0 || p.words>title.length ||
        !Array.isArray(p.pairs) || !p.pairs.every(i=>[0,1,2].includes(i)) ||
        new Set(p.pairs).size!==p.pairs.length || !Number.isInteger(p.review) ||
        p.review<0 || p.review>reviews.length || typeof p.sent!=='boolean' ||
        typeof p.opened!=='boolean') return fresh();
    return p;
  } catch { return fresh(); }
}
let state = restore();
const save = () => storage.set('paper',JSON.stringify(state));
let sound = storage.get('sound')!=='off';
let audio;
function tone(hz, end, duration=.1, delay=0) {
  if (!sound || !(window.AudioContext || window.webkitAudioContext)) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if(audio.state==='suspended') audio.resume().catch(()=>{});
    const t = audio.currentTime + delay, osc = audio.createOscillator(), gain=audio.createGain();
    osc.type='triangle';
    osc.frequency.setValueAtTime(hz,t); osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.11,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+duration+.01);
  } catch { /* Sound is optional. */ }
}
function updateSound(){
  $('#sound').setAttribute('aria-pressed',sound);
  $('#sound').setAttribute('aria-label',sound?'关闭音效':'开启音效');
}
function ok(){tone(480,1030,.18);tone(950,1360,.2,.09);}
function announce(text){$('#announce').textContent=text;}
function pic(name,alt='',cls='') {
  return '<img src="assets/cast/'+name+'.webp" alt="'+alt+'" class="'+cls+'" draggable="false">';
}
const heart = '<img class="pixel-heart" src="assets/heart.png" alt="">';
function action(id,text,cls='primary'){
  return '<button class="'+cls+'" data-action="'+id+'">'+text+'</button>';
}
function feedback(text, error=false){
  const el=$('.feedback',stage);
  if(!el)return;
  el.textContent=text;
  el.classList.toggle('wrong',error);
  if(!motion.matches)el.animate?.([{opacity:.4},{opacity:1}],{duration:260});
  if(error)tone(310,160,.17);
}
function shake(button){
  if(!motion.matches)button.animate?.([{translate:'-5px'},{translate:'5px'},{translate:'-3px'},{translate:'0'}],{duration:250});
}
function celebrate(node,count=12){
  if(motion.matches)return;
  const box=node.getBoundingClientRect();
  const big=count>20;
  for(let i=0;i<count;i++){
    const bit=document.createElement('i');
    bit.className= i%6===0?'confetti mini-heart':'confetti';
    bit.style.cssText='left:'+(box.left+box.width/2)+'px;top:'+(box.top+box.height/2)+'px;--color:'+['#f26e8b','#ffe376','#ae91ec','#77d6bc','#fea569'][i%5];
    const a= Math.PI*2*i/count, x=Math.cos(a)*(big?innerWidth*.54:85)*(.6+Math.random()*.7);
    const y=Math.sin(a)*(big?innerHeight*.42:65);
    $('#effects').append(bit);
    const anim=bit.animate([
      {transform:'translate(0,0)',opacity:1},
      {transform:'translate('+x+'px,'+(y-65)+'px) rotate(160deg)',opacity:1,offset:.62},
      {transform:'translate('+x*1.2+'px,'+(y+(big?350:20))+'px) rotate(320deg)',opacity:0}
    ],{duration:big?1750:730,easing:'ease-out',delay:big?Math.random()*150:0,fill:'both'});
    anim.onfinish=()=>bit.remove();
  }
}
let catTaps=0, petTimer;
function pet(){
  const bo=$('#bo'), line=$('.meow');
  const chatter=['喵？','我也要当作者！','先交小鱼干。','准许投稿！'];
  line.textContent=chatter[catTaps++ % chatter.length];
  bo.classList.remove('pet');void bo.offsetWidth;bo.classList.add('pet');
  tone(560,900,.15);tone(910,500,.16,.095);
  if(catTaps%4===0)celebrate(bo);
  clearTimeout(petTimer);petTimer=setTimeout(()=>{bo.classList.remove('pet');line.textContent='';},1800);
}
function showHelp(){
  modal.innerHTML='<div class="dialog-content">'+pic('bo-box','小啵')+
   '<h2 id="modal-title">投稿指南</h2><p>汪想把和咪的三年写成一篇论文。帮他过五关，亲手拆开最后那封信。</p>'+
   '<ol><li>按顺序点选英文单词，拼出题目。</li><li>给三张插画配上对应的回忆。</li><li>瞄准邮箱，按下发射键。</li><li>替汪回复三位审稿人。</li><li>拆开来信，收下三周年纪念卡。</li></ol>'+
   '<small>可以反复尝试。进度只保存在这台设备上。</small>'+action('close','知道啦')+'</div>';
  modal.showModal();
}
function showRestart(){
  modal.innerHTML='<div class="dialog-content">'+pic('bo-snooze')+'<h2 id="modal-title">从头再玩一次？</h2><p>当前进度会重置。已保存到相册的纪念卡不受影响。</p><div class="controls">'+action('close','取消','secondary')+action('restart','重新开始')+'</div></div>';
  modal.showModal();
}
function syncCover(){
  const hasProgress=state.words>0 || state.level>0;
  $('.start span').textContent=state.opened?'查看录用信':hasProgress?'继续游戏':'开始游戏';
}
function home(){
  stopScene();
  app.className='';play.hidden=true;cover.hidden=false;syncCover();
  window.scrollTo(0,0);$('.start').focus({preventScroll:true});
}
function enter(){
  app.className='playing';cover.hidden=true;play.hidden=false;
  runStage();
}
let cleanup;
function stopScene(){
  cleanup?.();cleanup=null;
  $('#effects').replaceChildren();
}
function heading(name,instruction){
  return '<div class="stage-heading"><div class="eyeline">STAGE 0'+(state.level+1)+' / 05</div><h2 id="stage-title" tabindex="-1">'+name+'</h2><p>'+instruction+'</p></div>';
}
function speech(image,who,words){
  return '<div class="speech">'+pic(image)+'<div class="bubble"><b>'+who+'</b><p>'+words+'</p></div></div>';
}
function nextButton(label){return action('next',label+' <i class="play"></i>');}
function runStage(){
  stopScene();
  app.dataset.stage=state.level;
  $('.steps').innerHTML=labels.map((item,i)=>'<li '+(i===state.level?'aria-current="step"':'')+' class="'+(i<state.level || state.opened?'done':'')+'">'+(i<state.level || state.opened?heart:'')+'<span>'+item+'</span></li>').join('');
  stage.className='stage-'+state.level;
  [topic,write,submit,rebut,decision][state.level]();
  if(!motion.matches)stage.animate([{opacity:.2,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:310,easing:'ease-out'});
  window.scrollTo(0,0);$('#stage-title').focus({preventScroll:true});
}
function next(){
  const ready=[state.words===5,state.pairs.length===3,state.sent,state.review===3,false];
  if(!ready[state.level])return;
  state.level++;save();runStage();
}

// 01. Put the title back together, one word at a time.
function topic(){
  stage.innerHTML=heading('这篇论文叫什么？','按顺序点选单词，帮汪拼出英文标题。')+
    speech('wang-dream','汪 · zhouyunsong','咪，三周年了。我想写一篇关于我们的论文，就叫「两个人，比一个人更好」。')+
    '<div class="manuscript"><small>MANUSCRIPT &nbsp; #1222</small><div class="slots"></div></div>'+
    '<div class="word-bank">'+[3,0,4,2,1].map(i=>'<button data-word="'+i+'">'+title[i]+'</button>').join('')+'</div>'+
    '<p class="feedback" role="status"></p><div class="controls"></div>';
  fillTitle();
}
function fillTitle(){
  $('.slots').innerHTML=title.map((word,i)=>'<span class="'+(state.words>i?'placed':'')+'">'+(state.words>i?word:'')+'</span>').join('');
  $$('[data-word]').forEach(el=>el.disabled=Number(el.dataset.word)<state.words);
  if(state.words===title.length){
    $('.word-bank').hidden=true;
    feedback('题目定啦！接下来，该挑几段最想写的回忆了。');
    $('.controls').innerHTML=nextButton('开始写作');
  }else feedback('已拼好 '+state.words+' / 5 个单词');
}
function chooseWord(btn){
  if(+btn.dataset.word!==state.words){
    feedback(['从「两个人」开始。','两个人在题目里是一个整体，接 Is。','接下来是「更好」的意思。','和谁比？这里缺一个比较用的词。','最后是「一个人」。'][state.words],true);
    shake(btn);return;
  }
  state.words++;save();fillTitle();
  if(state.words===title.length){ok();celebrate($('.slots'));}else tone(460+state.words*60,740,.095);
}

// 02. Match three details to their scenes. Either side can be selected first.
let chosen;
function write(){
  chosen={};
  stage.innerHTML=heading('把回忆写进论文','各选一幅插画和一件物品，配成一对。')+
    '<div class="matches"><div class="photos">'+memories.map((m,i)=>'<button data-photo="'+i+'" aria-pressed="false">'+pic(m.pic)+'<span>'+m.caption+'</span></button>').join('')+
    '</div><div class="details">'+[2,0,1].map(i=>'<button data-detail="'+i+'" aria-pressed="false">'+memories[i].line+'</button>').join('')+
    '</div></div><div class="count"><span>写作进度</span><progress max="3"></progress><b></b></div><p class="feedback" role="status"></p><div class="controls"></div>';
  markPairs();
  if(state.pairs.length)feedback(memories[state.pairs.at(-1)].story);
  else feedback('从哪一幕开始写，都可以。');
}
function markPairs(){
  for(const side of ['photo','detail']){
    $$('[data-'+side+']').forEach(b=>{
      const i=+b.dataset[side];
      b.disabled=state.pairs.includes(i);
      b.setAttribute('aria-pressed',chosen[side]===i);
      if(b.disabled)b.style.setProperty('--pair', ['#ffdeae','#ded6ff','#bce6d8'][i]);
    });
  }
  $('.count progress').value=state.pairs.length;
  $('.count b').textContent=state.pairs.length+' / 3';
  if(state.pairs.length===3){
    $('.controls').innerHTML=nextButton('折成纸飞机');
    $('.count').innerHTML=pic('wang-type','汪正在写论文')+
      '<span class="typing-line">Two Is Greater Than One</span><b>11 页</b>';
    $('.count').classList.add('complete');
  }
}
function matchCard(btn){
  const side=btn.hasAttribute('data-photo')?'photo':'detail', i=+btn.dataset[side];
  chosen[side]=chosen[side]===i?undefined:i;
  if(chosen.photo!==undefined && chosen.detail!==undefined){
    if(chosen.photo===chosen.detail){
      state.pairs.push(i);save();ok();celebrate(btn,8);feedback(memories[i].story);
    }else{
      feedback('这两件事发生在不同的日子，再配一次吧。',true);
      shake(btn);
    }
    chosen={};
  } else {
    tone(620,800,.08);
    feedback(chosen[side]===undefined?'重新选一对吧。':side==='photo'?'哪件物品属于这幅插画？':'这件物品出现在哪个场景？');
  }
  markPairs();
}

// 03. The plane moves along the bottom rail. Launch it into the lit lane.
let launch, slow;
function submit(){
  stage.innerHTML=heading('纸飞机，投出去！','等飞机对准邮箱下方的黄色区域，点「发射」。')+
    '<div class="airfield"><div class="lane"></div><span class="mailbox"><img src="assets/envelope.png" alt="投稿邮箱"></span>'+
    '<div class="air-cloud"></div><div class="rail"></div><img class="plane" src="assets/plane.png" alt="载着论文的纸飞机"></div>'+
    '<p class="feedback" role="status">目的地 · Journal of Us</p><div class="controls">'+action('slow','慢一点','secondary')+action('launch','发射')+'</div>';
  const field=$('.airfield'), plane=$('.plane'), send=$('[data-action="launch"]');
  let x=12, dir=1, rate=motion.matches?0:1, raf, timer, flying=false, attempts=0, last=0, timer2;
  function draw(){
    plane.style.left=x+'%';
    field.classList.toggle('aimed',Math.abs(x-50)<=13);
  }
  function drift(t){
    if(!modal.open && !flying && !state.sent && rate){
      x+=dir*Math.min(50,t-(last||t))*.055*rate;
      if (x>93 || x<7) {dir=-dir;x=Math.min(93,Math.max(7,x));}
      draw();
    }
    last=t;
    if(!state.sent)raf=requestAnimationFrame(drift);
  }
  if(!rate)x=50;
  function delivered(){
    state.sent=true;save();
    field.classList.add('delivered');
    $('.stage-heading p').textContent='稿件 #1222 已送达 Journal of Us。';
    feedback('叮！三位审稿人都回信了。');
    $('.controls').innerHTML=nextButton('查看评审意见');
    if(!$('.arrived'))field.insertAdjacentHTML('beforeend','<div class="arrived">SUBMITTED!</div>');
  }
  if(state.sent){delivered();return;}
  function changeRate(newRate){
    rate=newRate;
    const toggle=$('[data-action="slow"]');
    if(rate===0){
      x=50;draw();toggle.hidden=true;
      $('.stage-heading p').textContent='飞机已对准邮箱，点「发射」寄出稿件。';
    }else{
      toggle.textContent=rate===1?'慢一点':'自动瞄准';
      if(rate<1) feedback('已切换慢速，也可以选择自动瞄准。');
    }
  }
  slow=()=>{if(!flying)changeRate(rate===1 ? 0.42 : 0);};
  launch=()=>{
    if(flying || state.sent || modal.open)return;
    flying=true;
    const hit=Math.abs(x-50)<=13;
    send.disabled=true; $('[data-action="slow"]').disabled=true;
    field.classList.add('launched');
    tone(350,1120,.34);
    timer=setTimeout(()=>{
      if(hit){delivered();ok();celebrate($('.mailbox'),18);}
      else{
        attempts++;
        feedback((x<50?'偏左了一点。':'偏右了一点。')+'小啵把飞机捡回来了！',true);
        if(attempts>=3){changeRate(0);feedback('小啵帮你对准啦，点「发射」就好。');}
        field.classList.remove('launched');
        timer2=setTimeout(()=>{
          send.disabled=false;$('[data-action="slow"]').disabled=false;flying=false;
          if(!modal.open)send.focus({preventScroll:true});
        },motion.matches?0:210);
      }
    },motion.matches?10:520);
  };
  changeRate(rate);draw();raf=requestAnimationFrame(drift);
  cleanup=()=>{cancelAnimationFrame(raf);clearTimeout(timer);clearTimeout(timer2);launch=slow=null;};
}

// 04. Rebuttal. Respond to each concern before sending the reply.
let answered=false;
function rebut(){
  answered=false;
  if(state.review>=reviews.length){reviewDone();return;}
  const r=reviews[state.review];
  stage.innerHTML=heading('帮汪写 Rebuttal','第 '+(state.review+1)+' / 3 条评审意见 · 选择一条回复。')+
    speech(r.pic,r.name,r.q)+
    '<div class="answers">'+r.choices.map((s,i)=>'<button data-answer="'+i+'"><b>'+(i?'B':'A')+'</b><span>'+s+'</span></button>').join('')+
    '</div><p class="feedback" role="status"></p><div class="controls"></div>';
}
function answer(btn){
  if(answered)return;
  const r=reviews[state.review];
  if(+btn.dataset.answer!==r.right){
    btn.classList.add('miss');feedback(r.retry,true);shake(btn);return;
  }
  answered=true;state.review++;save();
  btn.classList.add('correct');$$('[data-answer]').forEach(b=>b.disabled=true);
  ok();celebrate(btn,8);
  feedback(r.reply);
  $('.controls').innerHTML=action('more-review',state.review<reviews.length?'下一条意见':'提交回复');
}
function reviewDone(){
  stage.innerHTML=heading('回复信写好啦','三条意见都已回复。')+speech('reviewer','小啵 · Reviewer #3','爪印已盖，可以交啦！')+
    '<div class="controls">'+action('more-review','提交回复')+'</div>';
}

// 05. Open the decision, then keep a locally rendered anniversary card.
function decision(){
  if(state.opened){accepted();return;}
  stage.innerHTML=heading('一封来自编辑部的信','Journal of Us 已发来最终决定。')+
    '<button class="letter" aria-label="拆开决定信" data-action="open">'+pic('bo-peek','小啵')+
    '<span class="packet"><i></i><span>To Wang &amp; Mi</span>'+heart+'</span></button>'+
    '<div class="controls">'+action('open','拆开看看')+'</div>';
}
function openLetter(){
  if(state.opened || $('.unsealing'))return;
  stage.classList.add('unsealing');
  tone(260,740,.27);
  const timer=setTimeout(()=>{
    state.opened=true;save();runStage();ok();celebrate($('.accepted'),55);
  },motion.matches?0:560);
  cleanup=()=>clearTimeout(timer);
}
function accepted(){
  stage.innerHTML='<article class="letter-page"><div class="eyeline">JOURNAL OF US &nbsp; · &nbsp; 2026.12.22</div>'+
    '<h2 class="accepted" id="stage-title" tabindex="-1">ACCEPTED!</h2><div class="decision-art">'+pic('together','咪、汪和小啵')+
    '<span class="stamp">录用<br><small>#1222</small></span></div>'+
    '<h3>Two Is Greater Than One</h3><div class="byline">Yunsong Zhou &nbsp;·&nbsp; Siyi Liu &nbsp;·&nbsp; Little Bo</div>'+
    '<p>咪，三年前在成都，我答应过你，明天要让你多笑一点。<br>这篇论文写完了。明天，我还想让你多笑一点。</p>'+
    '<p class="signature">三周年快乐，咪。<span>—— 汪</span></p></article>'+
    '<div class="controls">'+action('card','保存纪念卡')+action('replay','再玩一次','secondary')+'</div>';
}
async function cardImage(){
  const c=document.createElement('canvas');c.width=1080;c.height=1440;
  const ctx=c.getContext('2d');const [cast,city,heartImage]=await Promise.all(['cast/together.webp','city.png','heart.png'].map(async path=>{
    const img=new Image();img.src='assets/'+path;await img.decode();return img;
  }));
  await document.fonts.ready;
  const sky=ctx.createLinearGradient(0,0,0,c.height);sky.addColorStop(0,'#cfb0e3');sky.addColorStop(.56,'#ffb7a7');sky.addColorStop(1,'#ffe2a1');
  ctx.fillStyle=sky;ctx.fillRect(0,0,1080,1440);
  ctx.imageSmoothingEnabled=false;ctx.drawImage(city,-800,830,2600,610);
  function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x+12,y,w-24,h);ctx.fillRect(x,y+12,w,h-24);}
  const ink='#542d48';
  box(60,76,960,1180,ink);box(68,84,944,1164,'#de9e85');box(68,84,944,1148,'#fff8e0');
  ctx.fillStyle=ink;ctx.textAlign='center';
  function text(s,y,font,color=ink,x=540){
    ctx.font=font;ctx.fillStyle=color;ctx.fillText(s,x,y,875);
  }
  text('JOURNAL OF US   /   NO. 1222',183,'52px Jersey');
  text('ACCEPTED!',326,'172px Jersey','#d34f68');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(cast,540-175*cast.width/cast.height,355,350*cast.width/cast.height,350);
  text('Two Is Greater Than One',782,'bold 67px Georgia, serif');
  text('Yunsong Zhou   ·   Siyi Liu   ·   Little Bo',844,'38px Georgia, serif');
  ctx.setLineDash([10,10]);ctx.strokeStyle='#d99686';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(130,900);ctx.lineTo(950,900);ctx.stroke();
  text('三周年快乐，咪。',995,'56px Fusion');
  text('Tomorrow, I’ll make you smile a little more.',1079,'italic 43px Georgia,serif');
  text('2023.12.22   —   2026.12.22',1180,'48px Jersey');
  ctx.imageSmoothingEnabled=false;
  for(let x of [242,785])ctx.drawImage(heartImage,x,1144,52,45);
  return c.toDataURL('image/png');
}
async function showCard(){
  modal.innerHTML='<div class="dialog-content souvenir"><h2 id="modal-title">三周年纪念卡</h2><p role="status">正在冲印…</p>'+action('close','关闭','secondary')+'</div>';
  modal.showModal();
  const el=$('.souvenir');
  try{
    const src=await cardImage();
    if(!el.isConnected)return;
    el.innerHTML='<h2 id="modal-title">三周年纪念卡</h2><img class="card-image" src="'+src+'" alt="三周年论文录用纪念卡"><small>手机上可以长按图片保存。</small><div class="controls"><a download="For-Siyi-1222.png" class="primary" href="'+src+'">下载图片</a>'+action('close','关闭','secondary')+'</div>';
    $('a',el).focus({preventScroll:true});
  }catch{
    $('p',el).textContent='图片生成失败。可以关闭后重试，或截屏保存录用信。';
  }
}
const commands={
  start:enter,home,pet,help:showHelp,close:()=>modal.close(),
  sound:()=>{sound=!sound;storage.set('sound',sound?'on':'off');updateSound();if(sound)tone(550,930);},
  next,launch:()=>launch?.(),slow:()=>slow?.(),open:openLetter,card:showCard,
  'more-review':()=>state.review===3?next():runStage(),
  replay:showRestart,restart:()=>{modal.close();state=fresh();save();enter();}
};
app.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b || b.disabled)return;
  const act=b.dataset.action;
  if(act){
    if(!['sound','launch','pet','open'].includes(act))tone(420,670,.09);
    commands[act]?.();
  }else if(b.hasAttribute('data-word'))chooseWord(b);
  else if(b.hasAttribute('data-answer'))answer(b);
  else if(b.hasAttribute('data-photo') || b.hasAttribute('data-detail'))matchCard(b);
});
document.addEventListener('keydown',evt=>{
  if(modal.open || evt.ctrlKey || evt.metaKey || evt.altKey || evt.repeat)return;
  if(evt.key==='Escape' && !play.hidden){home();return;}
  if(evt.target.closest('button,a'))return;
  if(evt.key==='Enter' && !cover.hidden){evt.preventDefault();enter();}
  else if(evt.code==='Space' && launch){evt.preventDefault();launch();}
  else if(evt.key==='Enter' && !play.hidden) $('.controls .primary:not(:disabled)')?.click();
});
modal.addEventListener('click',event=>{if(event.target===modal)modal.close();});
syncCover();updateSound();
