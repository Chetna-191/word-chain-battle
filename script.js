const MAX_WORD_LENGTH = 8;
const ROUND_LIMIT     = 10;
const WIN_SCORE       = 3;

const RAW = `ace act add age ago aid aim air ale ant ape apt arc are ark arm art ash ask ate awe axe aye bag ban bar bat bay bed bet big bit bow box boy bud bug bun bus but buy cab can cap car cat cob cod cog cop cow cry cub cup cut dab dam dew dip dog dot dug dye ear eat egg elf elk elm end era eve ewe eye fad fan far fat fax fed few fib fig fin fit fly foe fog for fox fry fun fur gag gap gas gel gem get gig gin god got gum gun gut guy gym had ham has hat hay hem hen hid him hip his hit hob hoe hog hop hot how hug hum hut ice icy ill ink inn ion ire ivy jab jag jam jar jaw jet job jog jot joy jug jut keg key kid kin kit lab lap law lax lay led leg let lid lip lit log lot low lug mad map mat maw mid mix mob mop mow mud mug mum nab nag nap nip nod nor not nun nut oak oar odd off oil old opt orb ore our out own pad pal pan par pat paw pay pea peg pen pet pie pig pit pod pop pot pox pub pug pun pup put rad rag ran rap rat raw ray red ref rep rev rid rig rim rip rob rod rot row rub rue run rut rye sac sad sag sat saw say sea set sew shy sin sip sir sit six ski sky sob sod son sow spa spy sub sue sum sun tab tan tap tar tax tea ten tie tin tip toe top tot tow toy tub tug two use van vat vex via vie vow wad wag war was wax way web wed wit woe won wow yak yam yap yaw yep yes yet yew zap zoo able acid aged also arch army away back bail bale ball band bank bare bark barn base bath beam bean bear beat beef beer bell belt bend best bind bite blow blue blur boat body bold bolt bomb bond bone book boom boot bore born boss both bout bowl bulk bull burn cage cake call came camp card care cart case cash cast cave cent city clam clap claw clay clip club coat cold come cook cool cope cord core corn cost crew crop cube curl cute damp dare dark data dawn dead deaf dean dear deck deed deep deny desk dial dice diet dirt dive dock dome done door dose dote dove down draw drip drop drum duck duke dull dump dusk dust duty each earl earn ease edge even evil exam face fact fade fail fair fall fame fare farm fast fate feel feet fell felt fern file fill film find fine fire firm fish fist flat flaw fled flip flop flow foam fold fond food fool foot ford fork form fort foul four free from fuel full fume fund fuse gale game gate gave gaze gear gild gill girl give glad glee glow glue goal gold gone good gout grab gram grape gray grew grid grim grin grip grow grub gulf gull gulp gust hack hail half hall halt hand hang hard hare harm harp hash hate haul hawk heap hear heat heel held helm help herb hero hike hill hilt hint hire hive hold hole home hood hook hope horn host huge hull hump hunt icon idle inch into iris isle jade jail jest jolt jump just keen keep kill kind king kiss knew knob knot know lace lack laid lake lame land lane last late lawn lead leaf leak lean leap left lens levy life lift like limb lime limp line link lion list live load lock loft long look loom loop lure lurk lust lute made maid mail main make male mall malt mane many mark mars mast mate math meal mean meat melt memo mere mesh mild milk mill mind mint miss mist mode mold mole moon more most moth move much mule muse must mute myth nail name navy neck need nest news next nice node noon norm nose note noun oath obey omen only open oral over pace pack page pain pair pale palm pane park part past path pave pawn peak pear peel pine pipe plan play plot plow plug poem poll pond pool poor port pose post pour pray prey pull pump pure push race rack raft rage rail rain rake ramp rang rank rant rate rave read real reap reel rely rend rent rest rice rich ride rife rift ring riot rise roam roar robe rode role roll roof root rope rose rule rune rush rust safe saga sail sake salt same sand sane save scan scar seal seed self sell send sent shed shin ship shoe shot show shut sick side silk sill silo skin skip slam slap slip slit slow slug snap snob snow soak soap soar sock soft soil sold sole some song sore sort soul soup span spin spit spot stab stir stop stub stun suit sulk sung sunk sure swap tack tail take tale tall tame tank tape task team tell tend tent term text tide tile till tilt time tire toad toil toll tomb tome tool tore torn toss tour town tray trim trip true turn tusk type ugly upon used vale vane vase vast veil vein vent very vest veto view vile vine void vote wade wage wail wait wake wand wane ward ware warn warp wash wave weld well went west wide wife wild will wilt wind wine wing wink wire wise wish wolf wood wool word wore work worm worn wrap yard yarn yawn year yell your zeal zero zinc zone zoom absolute abstract climbing strength thousand platform keyboard mountain elephant beautiful wonderful adventure following together darkness birthday computer shoulder directly possible standard solution children thousand together question interest language national another important difficult`
  .split(/\s+/).filter(function(w){ return w.length>=2 && /^[a-z]+$/.test(w); });

const DICT = new Set(RAW);
const WORD_LIST = Array.from(DICT);
const validatedCache = {};

async function isRealWord(word){
  if(DICT.has(word)) return true;
  if(validatedCache[word]!==undefined) return validatedCache[word];
  try{
    var res = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/'+word);
    var ok  = res.ok;
    validatedCache[word]=ok;
    if(ok){ DICT.add(word); WORD_LIST.push(word); }
    return ok;
  }catch(e){
    validatedCache[word]=false;
    return false;
  }
}

function validWords(letter){
  return WORD_LIST.filter(function(w){
    return w[0]===letter.toLowerCase() && !used.has(w);
  });
}

var chain=[], used=new Set();
var pScore=0, aScore=0;
var diff='easy', myTurn=true, active=true;
var timer=null, timeLeft=30;
var totalExplored=0, longestWord='';
var roundMoves=0, playerBestWord='', aiBestWord='';

var ALGOS=['bfs','astar','hill'];
var ALGO_LABELS={bfs:'BFS — BREADTH FIRST',astar:'A* — HEURISTIC',hill:'HILL CLIMBING'};
var algoIndex=0;
function currentAlgo(){ return ALGOS[algoIndex%3]; }

function startGame(){
  gid('intro-screen').style.display='none';
  gid('game-screen').style.display='block';
  updateAlgoLabel();
  newGame();
}

function showInstructions(){
  gid('intro-screen').style.display='flex';
  gid('game-screen').style.display='none';
}

function gid(id){ return document.getElementById(id); }

function setFB(msg,type){
  type=type||'info';
  var e=gid('feedback');
  e.textContent=msg;
  e.className='feedback '+type;
}

function updateAlgoLabel(){
  gid('ai-algo-info').textContent=ALGO_LABELS[currentAlgo()];
}

function updateRoundProgress(){
  var left=ROUND_LIMIT-roundMoves;
  gid('round-progress').textContent=left+' words left';
  gid('round-bar-fill').style.width=((roundMoves/ROUND_LIMIT)*100)+'%';
}

function renderChain(){
  var c=gid('chain-words');
  if(!chain.length){
    c.innerHTML='<span class="c-empty">Type any word to ignite the chain...</span>';
    gid('letter-big').textContent='?';
    gid('chain-count').textContent='0';
    gid('st-moves').textContent='0';
    return;
  }
  c.innerHTML=chain.map(function(entry,i){
    var w=entry.word.toUpperCase();
    var body=w.slice(0,-1), last=w.slice(-1);
    var cls=entry.by==='player'?'pw':'aw';
    var arr=i<chain.length-1?'<span class="c-arrow">→</span>':'';
    var badge=entry.word.length>=MAX_WORD_LENGTH?'<span class="long-badge">🔥POWER</span>':'';
    return '<span class="c-word '+cls+'">'+body+'<span class="end-l">'+last+'</span>'+badge+'</span>'+arr;
  }).join('');
  gid('chain-count').textContent=chain.length;
  gid('letter-big').textContent=chain[chain.length-1].word.slice(-1).toUpperCase();
  gid('st-moves').textContent=chain.length;
}

function setTurn(isPlayer){
  myTurn=isPlayer;
  var banner=gid('turn-banner'), inp=gid('word-in'), btn=gid('go-btn');
  if(isPlayer){
    banner.innerHTML='<span class="dot"></span>YOUR TURN — TYPE A WORD';
    banner.className='turn-banner yours';
    inp.disabled=false; inp.readOnly=false; btn.disabled=false;
    gid('p-card').classList.add('active'); gid('a-card').classList.remove('active');
    setTimeout(function(){ inp.focus(); },150);
    startTimer();
  } else {
    banner.innerHTML='<span class="dot"></span>AI IS SEARCHING...';
    banner.className='turn-banner ais';
    inp.disabled=true; btn.disabled=true;
    gid('a-card').classList.add('active'); gid('p-card').classList.remove('active');
    stopTimer();
  }
}

function startTimer(){
  stopTimer();
  timeLeft=diff==='easy'?30:diff==='medium'?20:12;
  updateTimerBar();
  timer=setInterval(function(){
    timeLeft--; updateTimerBar();
    if(timeLeft<=0){ stopTimer(); if(myTurn&&active) endRound('lose',"⏱ Time's up! You lose this round."); }
  },1000);
}

function stopTimer(){
  clearInterval(timer); timer=null;
  var f=gid('timer-fill');
  if(f){ f.style.width='100%'; f.style.background='var(--player)'; }
}

function updateTimerBar(){
  var total=diff==='easy'?30:diff==='medium'?20:12;
  var pct=(timeLeft/total)*100;
  var f=gid('timer-fill'); if(!f) return;
  f.style.width=pct+'%';
  f.style.background=pct>50?'var(--player)':pct>25?'var(--gold)':'var(--danger)';
}

function checkRoundLimit(){
  if(roundMoves>=ROUND_LIMIT){
    stopTimer();
    var pLen=playerBestWord.length, aLen=aiBestWord.length;
    if(pLen>aLen){
      endRound('win','🏆 Round over! Your best "'+playerBestWord.toUpperCase()+'" ('+pLen+') beat AI\'s "'+aiBestWord.toUpperCase()+'" ('+aLen+')!');
    } else if(aLen>pLen){
      endRound('lose','🤖 Round over! AI\'s best "'+aiBestWord.toUpperCase()+'" ('+aLen+') beat yours "'+playerBestWord.toUpperCase()+'" ('+pLen+')!');
    } else {
      endRound('draw','🤝 Draw! Both played '+pLen+'-letter words. No point this round!');
    }
    return true;
  }
  return false;
}

function endRound(result,msg){
  active=false; stopTimer();
  if(result==='win'){ pScore++; gid('p-score').textContent=pScore; }
  else if(result==='lose'){ aScore++; gid('a-score').textContent=aScore; }

  if(pScore>=WIN_SCORE||aScore>=WIN_SCORE){ endMatch(pScore>=WIN_SCORE?'win':'lose'); return; }

  var gt=gid('go-title'), gm=gid('go-msg'), pb=gid('play-again');
  if(result==='win'){ gt.textContent='ROUND WIN! 🎉'; gt.className='go-title win'; }
  else if(result==='lose'){ gt.textContent='ROUND LOST 💀'; gt.className='go-title lose'; }
  else{ gt.textContent='DRAW 🤝'; gt.className='go-title draw'; }
  gm.innerHTML=msg+'<br><br><span style="color:var(--gold);font-family:var(--fm);font-size:11px;letter-spacing:1px">SCORE: YOU '+pScore+' — '+aScore+' AI &nbsp;|&nbsp; FIRST TO '+WIN_SCORE+' WINS</span>';
  pb.textContent='NEXT ROUND →';
  gid('game-over').className='game-over show';
  gid('word-in').disabled=true; gid('go-btn').disabled=true;
}

function endMatch(result){
  var gt=gid('go-title'), gm=gid('go-msg'), pb=gid('play-again');
  if(result==='win'){ gt.textContent='YOU WIN THE MATCH! 🏆'; gt.className='go-title win'; spawnConfetti(); }
  else { gt.textContent='AI WINS THE MATCH 🤖'; gt.className='go-title lose'; }
  gm.innerHTML='Final Score: <strong style="color:var(--player)">YOU '+pScore+'</strong> — <strong style="color:var(--ai)">'+aScore+' AI</strong><br><br><span style="color:var(--muted);font-size:11px">Best of '+WIN_SCORE+' rounds complete!</span>';
  pb.textContent='PLAY AGAIN';
  gid('game-over').className='game-over show';
  gid('word-in').disabled=true; gid('go-btn').disabled=true;
}

function bfsSearch(letter){
  var cands=validWords(letter); if(!cands.length) return{chosen:null,explored:[]};
  var explored=[],queue=cands.slice().sort(),chosen=null;
  for(var i=0;i<queue.length;i++){
    var w=queue[i]; explored.push(w); if(explored.length>18) break;
    if(!chosen){ var cont=validWords(w.slice(-1)); if(cont.length>0||diff==='easy') chosen=w; }
  }
  if(!chosen) chosen=explored[0]||null;
  if(diff==='easy'&&Math.random()<0.4){ var r=cands[Math.floor(Math.random()*Math.min(8,cands.length))]; if(r) chosen=r; }
  return{chosen:chosen,explored:explored.slice(0,14)};
}

function astarSearch(letter){
  var cands=validWords(letter); if(!cands.length) return{chosen:null,explored:[]};
  function h(w){ return validWords(w.slice(-1)).length; }
  var scored=cands.map(function(w){return{w:w,score:h(w)};}).sort(function(a,b){return b.score-a.score;});
  var explored=scored.map(function(x){return x.w;}).slice(0,14);
  var chosen=scored.length?scored[0].w:null;
  if(diff==='easy'&&Math.random()<0.45){ var r=cands[Math.floor(Math.random()*Math.min(6,cands.length))]; if(r) chosen=r; }
  else if(diff==='medium'&&Math.random()<0.2&&scored.length>1) chosen=scored[1].w;
  return{chosen:chosen,explored:explored};
}

function hillSearch(letter){
  var cands=validWords(letter); if(!cands.length) return{chosen:null,explored:[]};
  var explored=[], current=cands[Math.floor(Math.random()*Math.min(6,cands.length))];
  explored.push(current);
  for(var i=0;i<6;i++){
    var neighbors=validWords(current.slice(-1)).filter(function(w){return w!==current;});
    if(!neighbors.length) break;
    var next=neighbors.sort(function(a,b){return b.length-a.length;})[0];
    if(next.length<=current.length) break;
    explored.push(next); current=next;
  }
  var chosen=current;
  if(diff==='easy'&&Math.random()<0.5) chosen=cands[Math.floor(Math.random()*Math.min(4,cands.length))];
  return{chosen:chosen,explored:explored.slice(0,12)};
}

function runAI(letter){
  var statusEl=gid('ai-status'), exploredEl=gid('explored-grid');
  exploredEl.innerHTML='';
  var algo=currentAlgo(), result;
  if(algo==='bfs'){ statusEl.innerHTML='BFS: Scanning queue level by level...<span class="cursor"></span>'; result=bfsSearch(letter); }
  else if(algo==='astar'){ statusEl.innerHTML='A*: Calculating heuristic scores...<span class="cursor"></span>'; result=astarSearch(letter); }
  else{ statusEl.innerHTML='HILL: Climbing towards local maximum...<span class="cursor"></span>'; result=hillSearch(letter); }

  totalExplored+=result.explored.length;
  gid('st-explored').textContent=totalExplored;

  result.explored.forEach(function(w,i){
    setTimeout(function(){
      var grid=gid('explored-grid'); if(!grid) return;
      var span=document.createElement('span');
      span.className='ex-word '+(w===result.chosen?'chosen':'visited');
      span.textContent=w.toUpperCase();
      grid.appendChild(span);
    },i*90);
  });

  var delay=diff==='hard'?700:diff==='medium'?1200:1600;
  setTimeout(function(){
    if(!active) return;
    if(!result.chosen){ pScore++; gid('p-score').textContent=pScore; endRound('win','AI ran out of words — round win!'); return; }

    if(result.chosen.length>aiBestWord.length) aiBestWord=result.chosen;
    if(result.chosen.length>longestWord.length){ longestWord=result.chosen; gid('st-longest').textContent=result.chosen.toUpperCase(); }

    chain.push({word:result.chosen,by:'ai'}); used.add(result.chosen);
    roundMoves++; updateRoundProgress();

    statusEl.innerHTML='Picked: <strong style="color:var(--ai)">'+result.chosen.toUpperCase()+'</strong> ✓';

    if(result.chosen.length>=MAX_WORD_LENGTH){
      setFB('⚠️ AI played POWER WORD "'+result.chosen.toUpperCase()+'"! Beat it!','bad');
    } else {
      setFB('AI played "'+result.chosen.toUpperCase()+'" — your turn!','info');
    }

    renderChain();
    algoIndex++; updateAlgoLabel();
    if(checkRoundLimit()) return;

    var nextL=result.chosen.slice(-1);
    if(!validWords(nextL).length){ aScore++; gid('a-score').textContent=aScore; endRound('lose','No words starting with "'+nextL.toUpperCase()+'" — you lose this round!'); return; }
    setTurn(true);
  },delay);
}

async function submitWord(){
  if(!myTurn||!active) return;
  var inp=gid('word-in'), raw=inp.value.trim().toLowerCase();

  if(!raw){ setFB('Type a word first!','bad'); return; }
  if(!/^[a-z]+$/.test(raw)){ setFB('Letters only!','bad'); shake(); inp.value=''; return; }
  if(used.has(raw)){ setFB('"'+raw.toUpperCase()+'" already used!','bad'); shake(); inp.value=''; return; }
  if(chain.length>0){
    var need=chain[chain.length-1].word.slice(-1);
    if(raw[0]!==need){ setFB('Must start with "'+need.toUpperCase()+'"!','bad'); shake(); inp.value=''; return; }
  }

  setFB('Checking "'+raw.toUpperCase()+'"...','info');
  inp.disabled=true; gid('go-btn').disabled=true;
  var valid=await isRealWord(raw);
  inp.disabled=false; gid('go-btn').disabled=false;

  if(!valid){ setFB('"'+raw.toUpperCase()+'" not a valid English word!','bad'); shake(); inp.value=''; setTimeout(function(){inp.focus();},100); return; }

  inp.value=''; stopTimer();

  if(raw.length>playerBestWord.length) playerBestWord=raw;
  if(raw.length>longestWord.length){ longestWord=raw; gid('st-longest').textContent=raw.toUpperCase(); }

  chain.push({word:raw,by:'player'}); used.add(raw);
  roundMoves++; updateRoundProgress();
  renderChain(); spawnParticles();

  if(raw.length>=MAX_WORD_LENGTH){
    pScore++; gid('p-score').textContent=pScore;
    setFB('🔥 POWER WORD! "'+raw.toUpperCase()+'" ('+raw.length+' letters) — INSTANT ROUND WIN!','ok');
    setTimeout(function(){ endRound('win','🔥 POWER WORD! "'+raw.toUpperCase()+'" = instant round win!'); },700);
    return;
  }

  setFB('"'+raw.toUpperCase()+'" ✓  ('+raw.length+' letters)','ok');
  setTurn(false);
  gid('ai-status').innerHTML='Analyzing...<span class="cursor"></span>';
  gid('explored-grid').innerHTML='';
  if(checkRoundLimit()) return;
  setTimeout(function(){ if(!active) return; runAI(raw.slice(-1)); },500);
}

function shake(){
  var i=gid('word-in');
  i.classList.add('shake');
  setTimeout(function(){i.classList.remove('shake');},400);
}

function newGame(){
  var matchOver=pScore>=WIN_SCORE||aScore>=WIN_SCORE;
  if(matchOver){ pScore=0; aScore=0; gid('p-score').textContent='0'; gid('a-score').textContent='0'; }

  chain=[]; used=new Set(); active=true; longestWord=''; totalExplored=0; myTurn=true;
  roundMoves=0; playerBestWord=''; aiBestWord='';
  stopTimer();

  renderChain();
  gid('letter-big').textContent='?';
  gid('chain-count').textContent='0';
  gid('st-moves').textContent='0';
  gid('st-longest').textContent='—';
  gid('st-explored').textContent='0';
  gid('ai-status').innerHTML='Waiting for your move...<span class="cursor"></span>';
  gid('explored-grid').innerHTML='';
  gid('game-over').className='game-over';
  gid('timer-fill').style.width='100%';
  gid('timer-fill').style.background='var(--player)';
  gid('round-bar-fill').style.width='0%';

  var inp=gid('word-in');
  inp.disabled=false; inp.readOnly=false; inp.value='';
  gid('go-btn').disabled=false;

  updateRoundProgress();
  setFB('Type any word! Use 8+ letters for INSTANT ROUND WIN 🔥','info');
  updateAlgoLabel();

  gid('turn-banner').innerHTML='<span class="dot"></span>YOUR TURN — TYPE A WORD';
  gid('turn-banner').className='turn-banner yours';
  gid('p-card').classList.add('active');
  gid('a-card').classList.remove('active');

  startTimer();
  setTimeout(function(){ gid('word-in').focus(); },200);
}

function setDiff(d,el){
  diff=d;
  document.querySelectorAll('.tog-btn.easy,.tog-btn.medium,.tog-btn.hard').forEach(function(b){ b.classList.remove('d-active'); });
  el.classList.add('d-active');
}

function spawnParticles(){
  var inp=gid('word-in'), r=inp.getBoundingClientRect();
  var cx=r.left+r.width/2, cy=r.top+r.height/2;
  var colors=['#00e5ff','#e040fb','#ffea00','#00e676'];
  for(var i=0;i<16;i++){
    (function(idx){
      var p=document.createElement('div'); p.className='particle';
      var angle=(idx/16)*Math.PI*2, dist=50+Math.random()*70;
      p.style.cssText='left:'+cx+'px;top:'+cy+'px;background:'+colors[idx%colors.length]+';--dx:'+(Math.cos(angle)*dist)+'px;--dy:'+(Math.sin(angle)*dist)+'px';
      document.body.appendChild(p);
      setTimeout(function(){ if(p.parentNode) p.parentNode.removeChild(p); },700);
    })(i);
  }
}

function spawnConfetti(){
  var c=gid('confetti'); c.innerHTML='';
  var colors=['#00e5ff','#e040fb','#ffea00','#00e676','#ff6b6b','#ff1744'];
  for(var i=0;i<100;i++){
    var p=document.createElement('div'); p.className='conf';
    var size=6+Math.random()*8;
    p.style.cssText='left:'+(Math.random()*100)+'%;background:'+colors[Math.floor(Math.random()*colors.length)]+';border-radius:'+(Math.random()>.5?'50%':'2px')+';width:'+size+'px;height:'+size+'px;animation-duration:'+(1.5+Math.random()*2)+'s;animation-delay:'+(Math.random()*0.8)+'s';
    c.appendChild(p);
  }
  setTimeout(function(){ c.innerHTML=''; },5000);
}