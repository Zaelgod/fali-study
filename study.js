(() => {
  "use strict";

  function create({E, html, icon, button, link, typeName, formatStem, feedback, topicOf, pageHead, go, render}) {
    const toStudy = scope => "study/" + encodeURIComponent(scope);
    const practiceBack = () => '<a class="back" href="#/practice">'+icon("back")+'练习中心</a>';
    const checkedCount = session => Object.keys(session.checked).length;

    function label(scope) {
      if (scope === "all") return "全题库练习";
      if (scope === "fill" || scope === "type:fill") return "填空专项";
      if (scope === "wrong") return "错题重练";
      if (scope.startsWith("topic:")) return scope.slice(6);
      if (scope.startsWith("type:")) return typeName(scope.slice(5))+"专项";
      if (scope.startsWith("item:")) return "单题重练";
      if (scope.startsWith("paper:")) return "本卷错题";
      if (scope.startsWith("wrong-topic:")) return scope.slice(12)+" · 错题重练";
      return "题库练习";
    }

    function home() {
      const state = E.getState();
      const studies = state.studies || {};
      const all = studies.all;
      const recent = studies[state.studyScope];
      const counts = new Map();
      const types = new Map();
      for (const question of E.bank) {
        const topic = topicOf(question);
        counts.set(topic, (counts.get(topic) || 0) + 1);
        types.set(question.type, (types.get(question.type) || 0) + 1);
      }
      const allAction = !all ? "开始顺序练习" : checkedCount(all) === all.ids.length ? "回顾全题库" : "继续顺序练习";
      const recentAction = recent && recent.scope !== "all"
        ? link("上次练习 · "+label(recent.scope),toStudy(recent.scope),"btn-light","clock") : "";
      const sectionHeading = (title,glyph) => '<div class="card-heading"><div class="title-with-icon"><span class="small-icon cool">'+icon(glyph)+'</span><h2 class="card-title">'+title+'</h2></div></div>';
      const chapters = [...counts].map(([name,count]) =>
        '<a class="topic-row" href="#/'+toStudy("topic:"+name)+'"><span class="topic-symbol">'+icon("sheet")+'</span><span class="topic-text">'+html(name)+'</span><span class="topic-count">'+count+' 题</span>'+icon("chevron")+'</a>').join("");
      const typeLinks = ["single","multiple","judge","fill"].filter(key=>types.has(key)).map(key =>
        '<a class="study-type" href="#/'+toStudy(key==="fill"?"fill":"type:"+key)+'"><span>'+typeName(key)+'</span><span class="study-type-count">'+types.get(key)+' 题</span>'+icon("chevron")+'</a>').join("");
      const wrong = E.getStats().wrong;
      return pageHead("练习中心")+'<div class="study-hub"><section class="card study-start"><div class="meta-line">'+icon("book")+'共 '+E.bank.length+' 道题</div>'+
        '<h2>全题库顺序练习</h2><p class="study-description">按章节逐题作答，每做完一题就能查看答案和解析。</p>'+
        (all?'<p class="study-resume">已核对 '+checkedCount(all)+' / '+all.ids.length+' 题</p>':'')+
        '<div class="study-actions">'+link(allAction,toStudy("all"),"btn-primary","play")+recentAction+'</div></section>'+
        '<section class="card study-types">'+sectionHeading("按题型练习","list")+'<div class="study-type-list">'+typeLinks+'</div></section>'+
        '<section class="card study-topics">'+sectionHeading("按章节练习","stack")+chapters+'</section>'+
        '<section class="card study-review">'+sectionHeading("复习","rotate")+
        '<a class="recall-link" href="#/mistakes">'+icon("notebook")+'<span>错题本 · '+wrong+' 题</span>'+icon("chevron")+'</a>'+
        (wrong?'<a class="recall-link" href="#/'+toStudy("wrong")+'">'+icon("rotate")+'<span>重练错题</span>'+icon("chevron")+'</a>':'')+
        '<a class="recall-link" href="#/history/practice">'+icon("clock")+'<span>练习记录</span>'+icon("chevron")+'</a>'+
        '<a class="recall-link" href="recall.html">'+icon("book")+'<span>大题背诵自测</span>'+icon("chevron")+'</a></section></div>';
    }

    function fields(q,answer) {
      if (q.type==="fill") {
        return q.blanks.map((_,i)=>'<label class="fill-field"><span>第 '+(i+1)+' 空</span><input type="text" name="study-blank" autocomplete="off" spellcheck="false" value="'+html(answer[i] || "")+'"></label>').join("");
      }
      const multi = q.type==="multiple";
      return q.options.map((option,i)=>{
        const selected=answer.includes(i);
        return '<label class="option '+(multi?'multi ':'')+(selected?'picked':'')+'"><input type="'+(multi?'checkbox':'radio')+'" name="study-option" value="'+i+'"'+(selected?' checked':'')+'><span class="letter" aria-hidden="true">'+String.fromCharCode(65+i)+'</span><span class="option-text">'+html(option)+'</span></label>';
      }).join("");
    }

    function answerForm(q, answer) {
      const auto = q.type==="single" || q.type==="judge";
      const ready=E.isAnswered(q.id,answer);
      const hint=auto?'选择一项后立即核对。':q.type==="fill"?'按题干编号填写各空，再核对答案。':'选好所有符合题意的选项，再核对答案。';
      return '<p class="study-answer-hint" id="study-hint">'+hint+'</p><div class="options" role="'+(auto?'radiogroup':'group')+
        '" aria-labelledby="study-stem" aria-describedby="study-hint">'+fields(q,answer)+'</div><div class="study-submit-row">'+
        ((!auto || ready)?button("核对答案","study-check","btn-primary","check",'id="study-check"'+(ready?'':' disabled')):'')+
        '<button class="text-btn" type="button" data-act="study-reveal" id="study-reveal"'+(ready?' hidden':'')+'>不会，查看答案并记入错题</button></div>';
    }

    function judgement(q,answer,right) {
      return '<section class="study-judgement '+(right?'study-correct':'study-incorrect')+'" aria-labelledby="study-verdict">'+
        '<h3 id="study-verdict" tabindex="-1">'+icon(right?"check":"close")+(right?"回答正确":"回答错误")+'</h3>'+feedback(q,answer,true)+'</section>';
    }

    function progress(session, done, correct) {
      const total=session.ids.length;
      const choices=session.ids.map((id,i)=>{
        const q=E.getQuestion(id);
        const state=Object.hasOwn(session.checked,id)?session.checked[id]?'已答对':'已答错':'未做';
        const title=q.stem.replaceAll("___","＿");
        return '<option value="'+i+'"'+(session.index===i?' selected':'')+'>第 '+(i+1)+' 题 · '+state+' · '+html(title.slice(0,25))+(title.length>25?'…':'')+'</option>';
      }).join("");
      return '<aside class="card study-progress"><div class="sheet-title"><h2>练习进度</h2><span class="counter">已核对 '+done+' / '+total+'</span></div>'+
        '<div class="progress" role="progressbar" aria-label="本组练习完成进度" aria-valuenow="'+done+'" aria-valuemin="0" aria-valuemax="'+total+'"><i style="width:'+done/total*100+'%"></i></div>'+
        '<p class="study-tally">答对 '+correct+' 题<span aria-hidden="true"> · </span>答错 '+(done-correct)+' 题</p>'+
        '<label class="study-jump"><span>跳到题目</span><select class="pick" name="study-jump">'+choices+'</select></label></aside>';
    }

    function question(scope="all",visit=true) {
      if (scope==="type:fill") scope="fill";
      const studies=E.getState().studies || {};
      const session=!visit && Object.hasOwn(studies,scope)?studies[scope]:E.openStudy(scope);
      if (!session) return practiceBack()+pageHead(label(scope))+'<section class="card"><div class="empty"><h2>当前没有可练习的题目</h2>'+
        '<p>可以到练习中心选择其他题目。</p>'+link("返回练习中心","practice","btn-light")+'</div></section>';
      const {index,ids,answers,checked}=session;
      const id=ids[index], q=E.getQuestion(id), answer=answers[id] || [];
      const graded=Object.hasOwn(checked,id), total=ids.length, done=checkedCount(session);
      const correct=Object.values(checked).filter(Boolean).length;
      const next=index<total-1?button("下一题","study-next","btn-primary","",graded?"":"disabled"):
        done<total&&graded?button("继续未做题","study-next-unchecked","btn-primary"):"";
      const finish=done===total?'<div class="study-completion"><strong>本轮练习已完成</strong><p>'+total+' 题中答对 '+correct+' 题，答错 '+(done-correct)+' 题。</p><div class="study-actions">'+
        button("再练一遍","study-restart","btn-light","rotate")+link("返回练习中心","practice","btn-light")+'</div></div>':"";
      return practiceBack()+pageHead(label(scope))+'<div class="study-layout" data-study-scope="'+html(session.scope)+'" data-study-id="'+html(id)+'">'+
        '<section class="card question-panel study-question" aria-label="当前练习题"><div class="question-top"><div class="meta-line"><span class="question-type">'+typeName(q.type)+'</span><span class="topic-tag">'+html(topicOf(q))+'</span></div></div>'+
        '<div class="question-meta">第 '+(index+1)+' / '+total+' 题</div><h2 class="stem" id="study-stem" tabindex="-1">'+formatStem(q)+'</h2>'+
        (graded?judgement(q,answer,checked[id]):answerForm(q,answer))+'<div class="exam-controls">'+button("上一题","study-prev","btn-light","",index===0?"disabled":"")+next+'</div>'+finish+'</section>'+
        progress(session,done,correct)+'</div>';
    }

    function context(target) {
      const root=target.closest("[data-study-scope]");
      if (!root) return null;
      const {studyScope:scope,studyId:id}=root.dataset;
      const session=E.getState().studies?.[scope];
      if (!session || session.ids[session.index]!==id) return null;
      return {root,scope,id,session,q:E.getQuestion(id)};
    }

    function redraw(focusId) {
      render(false);
      document.getElementById(focusId)?.focus();
    }

    function action(el) {
      const act=el.dataset.act;
      if (!act?.startsWith("study-")) return false;
      const info=context(el);
      if (!info) return true;
      const {scope,id,session}=info;
      if (act==="study-check" || act==="study-reveal") {
        if (E.checkStudy(scope,id,act==="study-reveal")!==null) redraw("study-verdict");
      } else if (act==="study-restart") {
        if (checkedCount(session)===session.ids.length) {
          const fresh=E.openStudy(scope,true);
          if (fresh) redraw("study-stem");
          else go("practice");
        }
      } else {
        let nextIndex;
        if (act==="study-prev") nextIndex=session.index-1;
        if (act==="study-next" && Object.hasOwn(session.checked,id)) nextIndex=session.index+1;
        if (act==="study-next-unchecked") nextIndex=session.ids.findIndex(key=>!Object.hasOwn(session.checked,key));
        if (Number.isInteger(nextIndex) && nextIndex>=0 && nextIndex<session.ids.length) {
          E.setStudyIndex(scope,nextIndex);
          redraw("study-stem");
        }
      }
      return true;
    }

    function updateButtons(info,answer) {
      const ready=E.isAnswered(info.id,answer);
      const submit=info.root.querySelector("#study-check");
      const reveal=info.root.querySelector("#study-reveal");
      if (submit) submit.disabled=!ready;
      if (reveal) reveal.hidden=ready;
    }

    function input(target) {
      if (target.name!=="study-blank") return false;
      const info=context(target);
      if (info && !Object.hasOwn(info.session.checked,info.id)) {
        const answer=[...info.root.querySelectorAll('input[name="study-blank"]')].map(el=>el.value);
        E.setStudyAnswer(info.scope,info.id,answer);
        updateButtons(info,answer);
      }
      return true;
    }

    function change(target) {
      if (target.name!=="study-option" && target.name!=="study-jump") return false;
      const info=context(target);
      if (!info) return true;
      if (target.name==="study-jump") {
        E.setStudyIndex(info.scope,Number(target.value));
        redraw("study-stem");
      } else if (!Object.hasOwn(info.session.checked,info.id)) {
        const controls=[...info.root.querySelectorAll('input[name="study-option"]')];
        const answer=controls.filter(el=>el.checked).map(el=>Number(el.value));
        E.setStudyAnswer(info.scope,info.id,answer);
        if (info.q.type==="multiple") {
          controls.forEach(el=>el.closest("label").classList.toggle("picked",el.checked));
          updateButtons(info,answer);
        } else if (E.checkStudy(info.scope,info.id)!==null) redraw("study-verdict");
      }
      return true;
    }

    return {home,question,action,input,change};
  }

  window.StudyRoom={create};
})();
