(function(){
  var slides=[].slice.call(document.querySelectorAll('.slide'));
  var i=0, total=slides.length;
  var back=document.getElementById('back'), next=document.getElementById('next'),
      nextTxt=document.getElementById('nextTxt'), pos=document.getElementById('pos'),
      fill=document.getElementById('fill');

  function show(n,push){
    i=Math.max(0,Math.min(total-1,n));
    slides.forEach(function(s,k){s.classList.toggle('on',k===i)});
    var last=i===total-1;
    back.disabled=i===0;
    next.textContent=last?'Start over':'Next';
    pos.textContent=(i+1)+' / '+total;
    fill.style.width=((i+1)/total*100)+'%';
    window.scrollTo(0,0);
    if(push!==false){ try{ history.replaceState(null,'','#'+(i+1)); }catch(e){} }
  }
  back.addEventListener('click',function(){show(i-1)});
  next.addEventListener('click',function(){ if(i===total-1){ resetAll(); } else show(i+1); });
  document.addEventListener('keydown',function(e){
    var tag=(e.target.tagName||'').toLowerCase();
    if(tag==='input'||tag==='select'||tag==='textarea') return;
    if(e.key==='ArrowRight'&&i<total-1) show(i+1);
    if(e.key==='ArrowLeft'&&i>0) show(i-1);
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
    });
  });

  /* tabs */
  document.querySelectorAll('[data-tabs]').forEach(function(list){
    var g=list.getAttribute('data-tabs');
    var tabs=[].slice.call(list.querySelectorAll('.tab'));
    var panels=[].slice.call(list.parentNode.querySelectorAll('.panel[data-group="'+g+'"]'));
    function pick(k){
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
  var levelSet=['Level 1','Level 2','Level 3'];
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
            b.classList.add('right'); q.classList.add('done'); fb.textContent=q.getAttribute('data-ok');
            right++; if(right===qs.length) sc.textContent='All '+qs.length+' correct. Well done.';
          }else{
            b.classList.add('wrong'); fb.textContent='Not quite. Look at the earlier slide and try again.';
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
          sel.el.remove(); msg.textContent='Correct. '+sel.w; sel=null; left--;
          if(left===0){ sc.textContent='All 6 sorted. Well done.'; msg.textContent+=' '; }
        }else{
          msg.textContent='Not quite. Think about what happens if this task is wrong, then try again.';
        }
      });
    });
  })();

  function resetAll(){ try{history.replaceState(null,'','#1');}catch(e){} location.reload(); }

  var h=parseInt((location.hash||'').replace('#',''),10);
  show(isNaN(h)?0:h-1,false);
})();
