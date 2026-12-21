(function(){
  /* ---------- sound effects (Web Audio, no files) ---------- */
  var AC=null, muted=false;
  try{ muted=localStorage.getItem('sfxMuted')==='1'; }catch(e){}
  function ctx(){
    if(!AC){ var C=window.AudioContext||window.webkitAudioContext; if(!C) return null; AC=new C(); }
    if(AC.state==='suspended') AC.resume();
    return AC;
  }
  function tone(f,t,d,type,v,slide){
    var c=ctx(); if(!c||muted) return;
    var o=c.createOscillator(), g=c.createGain(), s=c.currentTime+(t||0);
    o.type=type||'sine';
    o.frequency.setValueAtTime(f,s);
    if(slide) o.frequency.exponentialRampToValueAtTime(slide,s+d);
    g.gain.setValueAtTime(0.0001,s);
    g.gain.exponentialRampToValueAtTime(v||0.12,s+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001,s+d);
    o.connect(g); g.connect(c.destination);
    o.start(s); o.stop(s+d+0.03);
  }
  var sfx={
    tap:function(){ tone(700,0,.07,'triangle',.07); },
    next:function(){ tone(520,0,.08,'sine',.1); tone(780,.07,.13,'sine',.1); },
    back:function(){ tone(780,0,.08,'sine',.09); tone(520,.07,.13,'sine',.09); },
    ok:function(){ tone(660,0,.12,'sine',.12); tone(880,.1,.12,'sine',.12); tone(1320,.2,.2,'sine',.11); },
    bad:function(){ tone(240,0,.2,'sawtooth',.06,140); },
    flip:function(){ tone(320,0,.18,'sine',.1,760); },
    reveal:function(){ tone(540,0,.1,'triangle',.1); tone(810,.08,.14,'triangle',.1); },
    stamp:function(){ tone(130,0,.22,'square',.12,60); tone(70,.02,.3,'sine',.2); },
    win:function(){ [523,659,784,1047].forEach(function(f,k){ tone(f,k*.11,.22,'sine',.12); }); }
  };

  var snd=document.getElementById('snd'), sndUse=document.getElementById('sndUse');
  function paintSnd(){
    sndUse.setAttribute('href',muted?'#i-mute':'#i-vol');
    snd.setAttribute('aria-pressed',muted?'false':'true');
    snd.setAttribute('aria-label',muted?'Sound effects off. Tap to turn on':'Sound effects on. Tap to turn off');
  }
  paintSnd();
  snd.addEventListener('click',function(){
    muted=!muted; try{ localStorage.setItem('sfxMuted',muted?'1':'0'); }catch(e){}
    paintSnd(); if(!muted) sfx.tap();
  });
  /* soft click on every other button and radio card */
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('button,.rc');
    if(!b||b.id==='next'||b.id==='back'||b.id==='snd'||b.id==='startBtn'||b.classList.contains('flip')||b.id==='stampBtn') return;
    sfx.tap();
  },true);

  /* ---------- slides ---------- */
  var slides=[].slice.call(document.querySelectorAll('.slide'));
  var i=0, total=slides.length;
  var back=document.getElementById('back'), next=document.getElementById('next'),
      nextTxt=document.getElementById('nextTxt'), pos=document.getElementById('pos'),
      fill=document.getElementById('fill');

  /* Next stays locked until the task on the current slide is done */
  var done={0:1,5:1,10:1}; /* slides with no task (title, label table, free-text) are never locked */
  function updNext(){
    var locked=(i!==total-1)&&!done[i];
    next.disabled=locked;
    pos.textContent=(i+1)+' / '+total+(locked?' · Finish the task to continue':'');
  }
  function pass(k){ if(k<0) return; if(!done[k]){ done[k]=1; updNext(); } }
  function idxOf(el){ return slides.indexOf(el.closest('.slide')); }

  function show(n,push){
    i=Math.max(0,Math.min(total-1,n));
    slides.forEach(function(s,k){s.classList.toggle('on',k===i)});
    var last=i===total-1;
    back.disabled=i===0;
    next.textContent=last?'Start over':'Next';
    document.body.classList.toggle('intro-on',i===0);
    updNext();
    fill.style.width=((i+1)/total*100)+'%';
    window.scrollTo(0,0);
    if(push!==false){ try{ history.replaceState(null,'','#'+(i+1)); }catch(e){} }
  }
  document.getElementById('startBtn').addEventListener('click',function(){sfx.next();show(1)});
  back.addEventListener('click',function(){sfx.back();show(i-1)});
  next.addEventListener('click',function(){ sfx.next(); if(i===total-1){ resetAll(); } else show(i+1); });
  document.addEventListener('keydown',function(e){
    var tag=(e.target.tagName||'').toLowerCase();
    if(tag==='input'||tag==='select'||tag==='textarea') return;
    if(e.key==='ArrowRight'&&i<total-1&&!next.disabled){ sfx.next(); show(i+1); }
    if(e.key==='ArrowLeft'&&i>0){ sfx.back(); show(i-1); }
  });

  /* tap-to-reveal */
  var seen={}, marks=document.querySelectorAll('.mk');
  var note=document.getElementById('mkNote'), cnt=document.getElementById('mkCount');
  marks.forEach(function(m,k){
    m.setAttribute('aria-pressed','false');
    m.addEventListener('click',function(){
      m.setAttribute('aria-pressed','true'); seen[k]=1;
      note.textContent=m.getAttribute('data-note');
      var c=Object.keys(seen).length;
      cnt.textContent=c+' of 4 checked'+(c===4?'. None of them is real.':'');
      if(c===4){ sfx.win(); pass(idxOf(m)); } else sfx.reveal();
    });
  });

  /* flip cards */
  document.querySelectorAll('.flip').forEach(function(f){
    f.addEventListener('click',function(){
      var on=f.getAttribute('aria-pressed')==='true';
      f.setAttribute('aria-pressed',on?'false':'true'); sfx.flip();
      f.setAttribute('data-seen','1');
      if(document.querySelectorAll('.flip[data-seen]').length===document.querySelectorAll('.flip').length) pass(idxOf(f));
    });
  });

  /* tabs */
  document.querySelectorAll('[data-tabs]').forEach(function(list){
    var g=list.getAttribute('data-tabs');
    var tabs=[].slice.call(list.querySelectorAll('.tab'));
    var panels=[].slice.call(list.parentNode.querySelectorAll('.panel[data-group="'+g+'"]'));
    var visited={};
    function pick(k){
      visited[k]=1;
      if(Object.keys(visited).length===tabs.length) pass(idxOf(list));
      tabs.forEach(function(t,j){t.setAttribute('aria-selected',j===k?'true':'false'); t.tabIndex=j===k?0:-1;});
      panels.forEach(function(p,j){p.classList.toggle('on',j===k)});
    }
    tabs.forEach(function(t,k){
      t.addEventListener('click',function(){pick(k)});
      t.addEventListener('keydown',function(e){
        if(e.key==='ArrowRight'){e.stopPropagation();pick((k+1)%tabs.length);tabs[(k+1)%tabs.length].focus();}
        if(e.key==='ArrowLeft'){e.stopPropagation();pick((k+tabs.length-1)%tabs.length);tabs[(k+tabs.length-1)%tabs.length].focus();}
      });
    });
    pick(0);
  });

  /* quizzes */
  var labelSet=['Fabricated','Unsupported','Outdated','Contested','Inaccurate'];
  var patternSet=['Invented source','Invented figure','Confident detail','Drift'];
  function setupQuiz(slide,scoreId){
    var qs=[].slice.call(slide.querySelectorAll('.q')), right=0;
    var sc=document.getElementById(scoreId);
    qs.forEach(function(q){
      var set=q.getAttribute('data-set')==='patterns'?patternSet:labelSet;
      var box=q.querySelector('.opts'), fb=q.querySelector('.fb'), ans=q.getAttribute('data-answer');
      set.forEach(function(o){
        var b=document.createElement('button'); b.type='button'; b.className='opt'; b.textContent=o;
        b.addEventListener('click',function(){
          if(o===ans){
            b.classList.add('right'); q.classList.add('done'); fb.textContent=q.getAttribute('data-ok'); fb.className='fb good';
            right++; sfx.ok();
            if(right===qs.length){ pass(slides.indexOf(slide)); sc.textContent='All '+qs.length+' correct. Well done.'; setTimeout(sfx.win,350); }
          }else{
            b.classList.add('wrong'); fb.textContent='Not quite. Look at the earlier slide and try again.'; fb.className='fb bad'; sfx.bad();
          }
        });
        box.appendChild(b);
      });
    });
  }
  setupQuiz(document.getElementById('sPattern'),'scoreP');
  setupQuiz(slides[6],'score1');

  /* sorting board */
  (function(){
    var tasks=[
      {t:'A title idea for a class poster',l:1,w:'Low stakes. A quick check is enough.'},
      {t:'A practice question for revision',l:1,w:'Low stakes. A quick check is enough.'},
      {t:'A notice about submission rules that classmates will read',l:2,w:'Others will rely on it. Check a trusted source.'},
      {t:'A project summary that will be marked',l:2,w:'Marks depend on it. Check each claim in a source.'},
      {t:'How to use a workshop machine safely',l:3,w:'Safety is high stakes. Use the official document and ask a qualified person.'},
      {t:'A fee or money rule for a student',l:3,w:'Money is high stakes. Use the official notice and ask an authorised person.'}
    ];
    var tray=document.getElementById('tray'), msg=document.getElementById('sortMsg'),
        sc=document.getElementById('scoreS'), cols=[].slice.call(document.querySelectorAll('#sSort .col'));
    var sel=null, left=tasks.length;
    tasks.forEach(function(k){
      var b=document.createElement('button'); b.type='button'; b.className='task'; b.textContent=k.t; b.setAttribute('aria-pressed','false');
      b.addEventListener('click',function(){
        [].forEach.call(tray.children,function(x){x.setAttribute('aria-pressed','false')});
        sel=k; k.el=b; b.setAttribute('aria-pressed','true');
        msg.textContent='Now tap the level this task needs. Ask: what happens if this is wrong?';
      });
      k.el=b; tray.appendChild(b);
    });
    cols.forEach(function(c){
      c.addEventListener('click',function(){
        if(!sel){ msg.textContent='Tap a task first.'; return; }
        var lv=parseInt(c.getAttribute('data-level'),10);
        if(sel.l===lv){
          var s=document.createElement('span'); s.textContent=sel.t; c.querySelector('.drop').appendChild(s);
          sel.el.remove(); msg.textContent='Correct. '+sel.w; sel=null; left--; sfx.ok();
          if(left===0){ pass(idxOf(tray)); sc.textContent='All 6 sorted. Well done.'; msg.textContent+=' '; setTimeout(sfx.win,350); }
        }else{
          msg.textContent='Not quite. Think about what happens if this task is wrong, then try again.'; sfx.bad();
        }
      });
    });
  })();

  /* stamp */
  (function(){
    var btn=document.getElementById('stampBtn'), st=document.getElementById('stamp');
    btn.addEventListener('click',function(){
      if(st.classList.contains('on')) return;
      st.classList.add('on'); sfx.stamp(); pass(idxOf(btn));
      btn.textContent='Stamped'; btn.disabled=true;
    });
  })();

  /* radio cards */
  (function(){
    var box=document.getElementById('rcs'), fb=document.getElementById('rcFb');
    var ans=box.getAttribute('data-answer'), rcOk=false, sl=idxOf(box);
    var cbs=[].slice.call(slides[sl].querySelectorAll('.cb input'));
    function chk(){ if(rcOk&&cbs.every(function(c){return c.checked})) pass(sl); }
    cbs.forEach(function(c){ c.addEventListener('change',chk); });
    [].forEach.call(box.querySelectorAll('input'),function(r){
      r.addEventListener('change',function(){
        [].forEach.call(box.querySelectorAll('.rc'),function(c){c.classList.remove('sel','right','wrong')});
        var card=r.closest('.rc');
        if(r.value===ans){
          card.classList.add('right'); fb.textContent=box.getAttribute('data-ok'); fb.className='fb good'; sfx.ok(); rcOk=true; chk();
        }else{
          card.classList.add('wrong'); fb.textContent='Not quite. Ask: what happens if this is wrong? Then try again.'; fb.className='fb bad'; sfx.bad();
        }
      });
    });
  })();

  function resetAll(){ try{history.replaceState(null,'','#1');}catch(e){} location.reload(); }

  var h=parseInt((location.hash||'').replace('#',''),10);
  show(isNaN(h)?0:h-1,false);
})();
