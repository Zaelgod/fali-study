/* Standalone browser interface. Learning data is owned by ExamEngine. */
(() => {
  "use strict";
  const E = window.ExamEngine;
  const app = document.getElementById("app");
  const popup = document.getElementById("popup");
  const html = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const icons = {
    book:'<path d="M3 5.5c3.8-1.4 6.2-.8 9 1.2 2.8-2 5.2-2.6 9-1.2v13c-3.8-1.4-6.2-.7-9 1.3-2.8-2-5.2-2.7-9-1.3z"/><path d="M12 7v12M6 9l3 .8m6 0 3-.8"/>',
    home:'<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
    notebook:'<rect x="5" y="3.5" width="14.5" height="17" rx="2"/><path d="M9 4v16M14 4v7l2-1.5L18 11V4M3.5 8H6m-2.5 8H6"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    device:'<rect x="4" y="4" width="16" height="12" rx="1.5"/><path d="M2.5 19.5h19M9 19.5h6"/>',
    calendar:'<rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M7.5 3.5v4m9-4v4M4 10h16m-12 4h2m3 0h2"/>',
    play:'<path d="M8 5.5a.5.5 0 0 1 .8-.4l10 6.5a.5.5 0 0 1 0 .8l-10 6.5a.5.5 0 0 1-.8-.4z"/>',
    chart:'<path d="M4 20h16M6 16v-5m6 5V5m6 11V9"/>',
    list:'<rect x="5" y="4.5" width="14" height="16" rx="1.5"/><path d="M9 4.5v-1h6v1m-6 5h6m-6 4h6m-6 4h4"/>',
    trophy:'<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6H4.5v2a3.5 3.5 0 0 0 4 3M16 6h3.5v2a3.5 3.5 0 0 1-4 3M12 13.5V18m-4 2h8m-7-2h6"/>',
    stack:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    chevron:'<path d="m9.5 5 7 7-7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',up:'<path d="m5 15 7-7 7 7"/>',back:'<path d="m14.5 5-7 7 7 7"/>',
    sheet:'<path d="M6 3.5h8.5l3.5 3.6v13.4H6zM14 4v4h4M9 12h6m-6 4h6"/>',
    shuffle:'<path d="M3 6h3c4.5 0 6 12 11 12h4m-4-4 4 4-4 3M3 18h3c1.7 0 3.4-1.7 4.7-4m2.5-5C14.4 7.1 15.6 6 17 6h4m-4-3 4 3-4 4"/>',
    flag:'<path d="M5 21V4m0 1c5-4 8 4 14 0v9c-6 4-9-4-14 0"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4.5 12.5 5 5 10-11"/>',
    rotate:'<path d="M4 10a8 8 0 1 1 1 7M4 5v5h5"/>',pin:'<path d="M8 3h8l-1 6 3 4H6l3-4zM12 13v8"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.1"/>'
  };
  const icon = (name) => '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">'+(icons[name]||"")+'</svg>';
  const button = (label, act, style="btn-primary", glyph="", attrs="") => '<button type="button" class="btn '+style+'" data-act="'+act+'" '+attrs+'>'+ (glyph?icon(glyph):"")+ html(label) +'</button>';
  const link = (label, dest, style="btn-primary", glyph="") => '<a class="btn '+style+'" href="#/'+dest+'">'+(glyph?icon(glyph):"")+html(label)+'</a>';
  const getQ = id => E.getQuestion(id);
  const typeName = type => ({single:"单选题",multiple:"多选题",multi:"多选题",judge:"判断题",truefalse:"判断题",fill:"填空题"}[type]||"选择题");
  const modeName = mode => ({exam:"模拟考试",topic:"专题练习",fill:"填空专项",practice:"错题练习"}[mode]||"练习");
  const letter = n => String.fromCharCode(65+n);
  const letters = arr => arr?.length ? arr.map(letter).join("、") : "未作答";
  const topicOf = q => q.topic || "综合知识";
  function answerStatus(id, answer) {
    if(E.isAnswered(id,answer))return "answered";
    if(getQ(id)?.type==="fill" && answer?.some(value=>String(value).trim()))return "partial";
    return "unanswered";
  }
  const statusLabel = status => ({answered:"已答",partial:"部分已填",unanswered:"未答"}[status]);
  function formatStem(q) {
    if(q.type!=="fill")return html(q.stem);
    return q.stem.split("___").map((part,i)=>(i?'<span class="blank-mark">〔'+i+'〕</span>':"")+html(part)).join("");
  }
  const dateTime = ms => new Intl.DateTimeFormat("zh-CN",{year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(ms));
  const duration = ms => Math.max(0,ms)<60000 ? Math.max(1,Math.round(ms/1000))+" 秒" : Math.round(ms/60000)+" 分钟";
  const route = () => location.hash.replace(/^#\/?/,"").split("/");
  const go = r => { if(location.hash === "#/"+r) render(); else location.hash = "/"+r; };
  let allTopics = false, sheetOpen = false, historyFilter = "all", resultFilter = "all", mistakeFilter = "", previousRoute="";
  let pendingStart = null;
  const topics = () => {
    const result = new Map();
    for(const q of E.bank){const topic=topicOf(q);if(!result.has(topic))result.set(topic,[]);result.get(topic).push(q.id);}
    return result;
  };
  function pageHead(title, extra="", sub=""){
    return '<div class="page-heading"><div><h1>'+html(title)+'</h1>'+(sub?'<p class="subtitle">'+html(sub)+'</p>':"")+'</div>'+extra+'</div>';
  }
  function nav(active) {
    const items=[["home","home","学习首页"],["mistakes","notebook","错题本"],["history","clock","考试记录"]];
    return '<header class="mast"><div class="wrap mast-inner"><a class="brand" href="#/home" aria-label="法理自习室首页"><span class="brand-icon">'+icon("book")+'</span><span><span class="brand-name">法理自习室</span><span class="brand-en" lang="en">JURISPRUDENCE</span></span></a><nav class="topnav" aria-label="主导航">'+items.map(([dest,i,label])=>'<a href="#/'+dest+'"'+(active===dest?' class="current" aria-current="page"':'')+'>'+icon(i)+label+'</a>').join("")+'</nav><div class="device" title="成绩和错题保存在当前浏览器">'+icon("device")+'本机学习</div></div></header>';
  }
  function today() {
    const now=new Date(), weekdays=["日","一","二","三","四","五","六"];
    return '<div class="date">'+icon("calendar")+'<span>'+now.getFullYear()+'年'+(now.getMonth()+1)+'月'+now.getDate()+'日</span><span class="weekday">星期'+weekdays[now.getDay()]+'</span></div>';
  }
  function stat(label, val, unit, glyph){return '<div class="stat"><span class="stat-name">'+icon(glyph)+label+'</span><strong class="stat-value">'+html(val)+'<span class="stat-unit">'+html(unit)+'</span></strong></div>';}
  function title(label,glyph,cool=false){return '<div class="title-with-icon"><span class="small-icon'+(cool?" cool":"")+'">'+icon(glyph)+'</span><h2 class="card-title">'+html(label)+'</h2></div>';}
  function dashboard(s) {
    const stats=E.getStats(), groups=[...topics()], visible=allTopics?groups:groups.slice(0,4);
    const active=s.active;
    const featTitle=active && active.mode!=="exam"?"继续"+modeName(active.mode):"法理学模拟考试";
    const count=active ? active.ids.length : 50;
    const cta=active?link("继续作答","exam","btn-gold","play"):button("开始模拟考试","start-exam","btn-gold","play");
    const fillLink=link("填空专项","fill","btn-hero-fill");
    const another=active?'<button type="button" class="text-btn" data-act="start-exam">新建模拟考试</button>':"";
    const recallLink='<a class="recall-link" href="recall.html">'+icon("book")+'<span>大题背诵自测</span>'+icon("chevron")+'</a>';
    const kicker=active?"进行中的"+modeName(active.mode):"随机组卷";
    return pageHead("学习工作台",today())+'<div class="dashboard-grid"><section class="hero"><div class="hero-content"><div class="hero-kicker">'+kicker+'</div><h2>'+featTitle+'</h2><div class="hero-facts"><span>共 '+count+' 道题</span><i class="divider"></i><span>满分 '+(count*2)+' 分</span></div><div class="hero-cta">'+cta+fillLink+another+'<button type="button" class="text-btn" data-act="rules">考试规则</button></div></div><div class="temple" aria-hidden="true"><canvas id="temple-art"></canvas></div></section><section class="card stats-card"><div class="card-heading">'+title("学习数据","chart",true)+'</div><div class="stats-list">'+stat("已完成考试",stats.exams,"场","list")+stat("历史最高分",stats.best??"—",stats.best==null?"":"分","trophy")+stat("待复习错题",stats.wrong,"道","notebook")+'</div></section></div><div class="dashboard-grid dashboard-lower"><section class="card topics-card"><div class="card-heading">'+title("专题练习","stack",true)+'<span class="counter">'+groups.length+' 个专题 · '+stats.total+' 道题</span></div>'+visible.map(([name,ids])=>'<button type="button" class="topic-row" data-act="topic" data-topic="'+html(name)+'" aria-label="练习专题：'+html(name)+'"><span class="topic-symbol">'+icon("sheet")+'</span><span class="topic-text">'+html(name)+'</span><span class="topic-count">'+ids.length+' 题</span>'+icon("chevron")+'</button>').join("")+(groups.length>4?'<button class="topic-more" type="button" data-act="topics-more">'+(allTopics?"收起专题":"查看全部 "+groups.length+" 个专题")+icon(allTopics?"up":"down")+'</button>':"")+recallLink+'</section><section class="card mistake-card"><div class="card-heading">'+title("错题复习","notebook")+'</div><div class="study-note"><div class="note-art" aria-hidden="true"><i></i></div><div><strong>'+(stats.wrong?'有 '+stats.wrong+' 道题待巩固':'暂无待复习错题')+'</strong><p>'+(stats.wrong?"从个人错题中随机抽取练习。":"交卷后，错题会自动收录在这里。")+'</p></div></div><div class="practice-line">'+icon("shuffle")+'<span>后续模拟考试会随机混入已收录的错题。</span></div>'+(stats.wrong?button("开始错题练习","practice-wrong","btn-light btn-block","rotate"):link("打开错题本","mistakes","btn-light btn-block","notebook"))+'</section></div>';
  }
  function fillView(s) {
    const count=E.bank.filter(q=>q.type==="fill").length;
    const size=Math.min(10,count);
    const resume=s.active?.mode==="fill";
    const primary=resume?link("继续填空练习","exam","btn-primary","play"):button("开始填空练习","start-fill","btn-primary","play");
    const newPaper=resume?button("新建填空练习","start-fill","btn-light"):"";
    return '<a class="back" href="#/home">'+icon("back")+'学习首页</a>'+pageHead("填空专项")+
      '<section class="card fill-intro"><div class="meta-line">'+icon("sheet")+'题库共 '+count+' 道填空题</div>'+
      '<h2>随机练习 '+size+' 题</h2><p>按题干中的编号逐空填写。每题 2 分，一题中的空全部答对即可得分。</p>'+
      '<p>交卷后可以逐空核对答案，错题会收进你的错题本。</p>'+
      '<div class="fill-actions">'+primary+newPaper+'</div></section>';
  }
  function empty(titleText, text, action="", glyph="book"){
    return '<div class="empty"><div class="empty-icon">'+icon(glyph)+'</div><h2>'+html(titleText)+'</h2><p>'+html(text)+'</p>'+action+'</div>';
  }
  function questionView(active){
    if(!active)return pageHead("模拟考试")+'<section class="card">'+empty("当前没有进行中的试卷","从题库中随机抽取 50 道题，完成后可查看分数和逐题解析。",button("开始模拟考试","start-exam","btn-primary","play"))+'</section>';
    const i=active.index, id=active.ids[i], q=getQ(id), ans=active.answers[id]||[], total=active.ids.length;
    const n=active.ids.filter(qid=>E.isAnswered(qid,active.answers[qid])).length, flagged=Boolean(active.flags[id]);
    const multi=q.type==="multiple"||q.type==="multi";
    const fill=q.type==="fill";
    const options=fill?q.blanks.map((_,j)=>
      '<label class="fill-field"><span>第 '+(j+1)+' 空</span><input name="blank" type="text" value="'+html(ans[j]||"")+'" data-question="'+html(id)+'" autocomplete="off" spellcheck="false"></label>').join(""):q.options.map((option,j)=>'<label class="option '+(multi?"multi ":"")+(ans.includes(j)?"picked":"")+'"><input type="'+(multi?"checkbox":"radio")+'" name="answer" value="'+j+'" '+(ans.includes(j)?"checked":"")+' aria-label="'+html(letter(j)+"，"+option)+'"><span class="letter" aria-hidden="true">'+letter(j)+'</span><span class="option-text">'+html(option)+'</span></label>').join("");
    const numbers=active.ids.map((k,j)=>{
      const status=answerStatus(k,active.answers[k]);
      return '<button type="button" class="num '+status+(active.flags[k]?' flagged':'')+(i===j?' current':'')+'" '+(i===j?'aria-current="step"':"")+' data-act="jump" data-index="'+j+'" aria-label="'+html("第 "+(j+1)+" 题，"+statusLabel(status)+(active.flags[k]?"，已标记":""))+'">'+(j+1)+'</button>';
    }).join("");
    return '<a class="back" href="#/home">'+icon("back")+'学习首页</a><div class="exam-heading"><h1>'+ (active.mode==="exam"?"法理学模拟考试":modeName(active.mode))+'</h1><button type="button" class="text-btn" data-act="rules">'+icon("info")+'评分规则</button></div><div class="exam-layout"><section class="card question-panel" aria-label="当前题目"><div class="question-top"><div class="meta-line"><span class="question-type">'+typeName(q.type)+'</span><span class="topic-tag">'+html(topicOf(q))+'</span></div><button type="button" class="flag '+(flagged?"on":"")+'" data-act="flag" aria-pressed="'+flagged+'">'+icon("flag")+(flagged?"已标记":"标记此题")+'</button></div><div class="question-meta">第 '+(i+1)+' / '+total+' 题 · 每题 2 分</div><h2 class="stem" id="current-stem" tabindex="-1">'+formatStem(q)+'</h2><div class="options" role="'+(multi||fill?"group":"radiogroup")+'" aria-labelledby="current-stem">'+options+'</div><div class="exam-controls">'+button("上一题","prev","btn-light","",i===0?"disabled":"")+ (i===total-1?button("检查并交卷","confirm-submit"):button("下一题","next"))+'</div></section><aside class="card answer-sheet"><div class="sheet-title"><h2>答题卡</h2><span class="counter" id="answered-count">已答 '+n+' / '+total+'</span></div><div class="progress" role="progressbar" aria-label="答题进度" aria-valuenow="'+n+'" aria-valuemax="'+total+'"><i style="width:'+n/total*100+'%"></i></div><button type="button" class="text-btn sheet-mobile" data-act="sheet-toggle" aria-expanded="'+sheetOpen+'">'+(sheetOpen?"收起答题卡":"展开答题卡")+icon(sheetOpen?"up":"down")+'</button><div class="sheet-inner '+(sheetOpen?"open":"")+'"><div class="grid-nums">'+numbers+'</div><div class="legend"><span><b></b>未答</span><span><b class="done"></b>已答</span><span><b class="partial"></b>部分已填</span><span><b class="marked"></b>标记</span></div>'+button("提交试卷","confirm-submit","btn-light btn-block","check")+'</div></aside></div>';
  }
  function fillFeedback(q, selected, showYour){
    const marks=E.getBlankResults(q.id,selected);
    return '<ol class="fill-review">'+q.blanks.map((accepted,i)=>{
      const written=selected?.[i]?.trim();
      const verdict=written?(marks[i]?"正确":"答错"):"未填";
      const status=showYour?'<span class="tag '+(marks[i]?"good":"bad")+'">'+verdict+'</span>':"";
      const yourAnswer=showYour?'<div class="answer-label">你的答案 <b>'+html(written||"未填")+'</b></div>':"";
      return '<li><div class="fill-review-heading"><strong>第 '+(i+1)+' 空</strong>'+status+'</div>'+yourAnswer+
        '<div class="answer-label">参考答案 <b>'+html(accepted[0])+'</b></div>'+
        (accepted.length>1?'<div class="source">也接受 '+accepted.slice(1).map(html).join("、")+'</div>':"")+'</li>';
    }).join("")+'</ol>';
  }
  function explanation(q){
    return '<p><strong>解析</strong>　'+html(q.explanation||"")+'</p>'+(q.source?'<div class="source">资料来源 · '+html(q.source)+'</div>':"");
  }
  function feedback(q, selected, showYour=true){
    if(q.type==="fill")return '<div class="feedback">'+fillFeedback(q,selected,showYour)+explanation(q)+'</div>';
    return '<div class="feedback">'+(showYour?'<div class="answer-label">你的答案 <b>'+letters(selected)+'</b></div>':"")+'<div class="answer-label">正确答案 <b>'+letters(q.answer)+'</b></div><ul>'+q.options.map((o,i)=>'<li class="'+(q.answer.includes(i)?"right":"")+'">'+letter(i)+'．'+html(o)+'</li>').join("")+'</ul>'+explanation(q)+'</div>';
  }
  function mistakesView(s){
    const items=Object.values(s.mistakes).filter(m=>getQ(m.id)).sort((a,b)=>b.lastWrongAt-a.lastWrongAt || b.wrongCount-a.wrongCount);
    const labels=[...new Set(items.map(m=>topicOf(getQ(m.id))))];
    if(!labels.includes(mistakeFilter))mistakeFilter="";
    const selected=items.filter(m=>!mistakeFilter || topicOf(getQ(m.id))===mistakeFilter);
    const action=items.length?button("练习错题","practice-wrong","btn-primary","rotate"):"";
    let out=pageHead("我的错题本",action,"同一道错题连续答对两次后，将自动移出错题本。");
    if(!items.length)return out+'<section class="card">'+empty("错题本里还没有题目","完成模拟考试或专题练习后，答错和未作答的题目都会出现在这里。",s.active?link("继续作答","exam","btn-primary","play"):button("开始模拟考试","start-exam","btn-primary","play"),"notebook")+'</section>';
    out+='<div class="flex-line"><span class="counter">待复习 '+items.length+' 题</span><label><span class="sr-only">筛选错题专题</span><select class="pick" id="mistake-filter"><option value="">全部专题</option>'+labels.map(t=>'<option value="'+html(t)+'" '+(mistakeFilter===t?"selected":"")+'>'+html(t)+'</option>').join("")+'</select></label></div>';
    return out+'<div class="entries">'+selected.map(m=>{const q=getQ(m.id);
      const lastWrong=m.lastAnswer??s.history.find(h=>h.wrongIds.includes(m.id))?.answers[m.id];
      return '<article class="entry"><div class="entry-head"><div class="meta-line"><span class="tag">'+typeName(q.type)+'</span>'+html(topicOf(q))+'</div><span class="counter">错 '+m.wrongCount+' 次</span></div><h3>'+formatStem(q)+'</h3><div class="meta-line">连续答对 '+m.streak+' / 2 次</div><details><summary>查看答案与解析</summary>'+feedback(q,lastWrong,q.type==="fill"&&Array.isArray(lastWrong))+'</details></article>';}).join("")+'</div>';
  }
  function histories(s){
    const filters=[["all","全部记录"],["exam","模拟考试"],["other","练习记录"]], list=s.history.filter(h=>historyFilter==="all" || (historyFilter==="exam"?h.mode==="exam":h.mode!=="exam"));
    return pageHead("考试记录")+'<div class="chipbar">'+filters.map(([v,label])=>'<button type="button" class="filter '+(v===historyFilter?"selected":"")+'" aria-pressed="'+(v===historyFilter)+'" data-act="history-filter" data-value="'+v+'">'+label+'</button>').join("")+'</div>'+(!list.length?'<section class="card history-empty">'+empty("暂无"+(historyFilter==="other"?"练习":"考试")+"记录","交卷后可在这里查看每次得分、答题情况和解析。",link("返回学习首页","home","btn-light"),"clock")+'</section>':'<div class="entries">'+list.map(h=>'<a href="#/result/'+encodeURIComponent(h.id)+'" class="card history-row"><div><h3>'+html(h.mode==="topic"&&h.topic?h.topic+" · 专题练习":modeName(h.mode))+'</h3><p>'+dateTime(h.endedAt)+' · '+h.ids.length+' 题</p></div><div class="history-score"><span><strong>'+h.score+'</strong> <small>/ '+h.maxScore+' 分</small></span>'+icon("chevron")+'</div></a>').join("")+'</div>');
  }
  function resultView(s, id){
    const h=s.history.find(row=>row.id===id);
    if(!h)return pageHead("考试记录")+'<div class="card">'+empty("没有找到这份答卷","可以在当前浏览器的考试记录里查看已提交的答卷。",link("查看考试记录","history","btn-light"),"list")+'</div>';
    const filters=[["all","全部 "+h.ids.length],["wrong","错题 "+h.wrongIds.length],["flag","标记 "+Object.values(h.flags||{}).filter(Boolean).length]];
    const retry=h.wrongIds.some(qid=>s.mistakes[qid]);
    let out='<a class="back" href="#/history">'+icon("back")+'考试记录</a>'+pageHead(modeName(h.mode)+"成绩","",dateTime(h.endedAt)+(h.topic?" · "+h.topic:""))+'<section class="card result-card"><div class="result-numbers"><div class="big-score">'+h.score+'<small>/ '+h.maxScore+' 分</small></div><div class="result-copy"><strong>答对 '+h.correctCount+' / '+h.ids.length+' 题</strong><span>用时 '+duration(h.endedAt-h.startedAt)+'</span></div></div>'+(retry?button("重练本卷错题","retry-paper","btn-light","rotate",'data-id="'+html(h.id)+'"'):link("返回学习首页","home","btn-light"))+'</section><div class="section-head"><h2>答卷解析</h2><div class="chipbar">'+filters.map(([v,label])=>'<button type="button" class="filter '+(v===resultFilter?"selected":"")+'" aria-pressed="'+(v===resultFilter)+'" data-act="result-filter" data-value="'+v+'">'+label+'</button>').join("")+'</div></div>';
    const filtered=h.ids.map((qid,i)=>({qid,i})).filter(({qid})=>resultFilter==="all" || (resultFilter==="wrong"?h.wrongIds.includes(qid):h.flags?.[qid]));
    if(!filtered.length)return out+'<section class="card">'+empty(resultFilter==="wrong"?"本次全部答对":"没有标记的题目",resultFilter==="wrong"?"可以切换到「全部」查看各题解析。":"答题时可以标记想回顾的题目。","","check")+'</section>';
    return out+'<div class="entries">'+filtered.map(({qid,i})=>{
      const q=getQ(qid);
      if(!q)return "";
      const correct=!h.wrongIds.includes(qid), ans=h.answers[qid]||[];
      const status=answerStatus(qid,ans);
      const verdict=correct?"正确":status==="unanswered"?"未作答":status==="partial"?"漏填":"答错";
      const detail=q.type==="fill"?fillFeedback(q,ans,true)+'<details><summary>查看解析与出处</summary><div class="feedback">'+explanation(q)+'</div></details>':
        '<div class="answer-label">你的答案 <b>'+letters(ans)+'</b>　正确答案 <b>'+letters(q.answer)+'</b></div><details><summary>查看选项与解析</summary>'+feedback(q,ans,false)+'</details>';
      return '<article class="entry"><div class="entry-head"><div class="meta-line">第 '+(i+1)+' 题 · '+typeName(q.type)+' · '+html(topicOf(q))+'</div><span class="tag '+(correct?"good":"bad")+'">'+verdict+'</span></div><h3>'+formatStem(q)+'</h3>'+detail+'</article>';
    }).join("")+'</div>';
  }
  function modal(titleText, body, actions){
    popup.innerHTML='<div class="dialog-body"><div class="dialog-head"><h2 id="popup-title">'+html(titleText)+'</h2><button type="button" class="icon-btn" data-act="close" aria-label="关闭">'+icon("close")+'</button></div><div class="dialog-content">'+body+'</div><div class="dialog-actions">'+actions+'</div></div>';
    if(!popup.open)popup.showModal();
  }
  function start(kind, arg=null){
    const current=E.getState().active;
    if(current){
      pendingStart={kind,arg};
      modal("有一份答卷正在进行",'<p>你可以继续上次的答卷。开始新练习会清除这份尚未提交的答卷。</p>',button("放弃本卷并开始","replace","btn-light")+button("继续上次答卷","resume"));
      return;
    }
    const active=kind==="exam"?E.startExam():kind==="topic"?E.startTopicPractice(arg):kind==="fill"?E.startFillPractice():E.startPractice(arg||undefined);
    if(!active){modal("暂时无法组卷","<p>"+(kind==="exam"?"目前可用题目不足 50 道。":"当前没有可用的练习题。")+"</p>",button("知道了","close"));return;}
    sheetOpen=false;go("exam");
  }
  function handleAction(el){
    const act=el.dataset.act, s=E.getState(), active=s.active;
    switch(act){
      case "close": popup.close();return;
      case "rules":
        modal("组卷与评分规则",'<ul class="rule-list"><li>每场模拟考试抽取 50 道不重复的题，含至少 10 道填空题。每题 2 分，满分 100 分。</li><li>单选、判断选对得分。多选须选全，错选、漏选和未作答均得 0 分。</li><li>后续组卷优先抽取最多 10 道待复习错题，其余题目随机补足。其他题不足时会增加错题数量。</li><li>填空题按题干编号填写。同一题的空全部答对得 2 分，错填或漏填得 0 分。系统接受题库列出的同义写法，并自动处理空格、标点和全半角差异。</li><li>填空专项与章节练习每次最多 10 题。错题连续答对两次后移出错题本，练习成绩单独记录。</li></ul>',button("我知道了","close"));return;
      case "start-exam": start("exam");return;
      case "start-fill": start("fill");return;
      case "topic": start("topic",el.dataset.topic);return;
      case "practice-wrong": {
        if(route()[0]==="mistakes"&&mistakeFilter){
          const candidates=Object.values(s.mistakes).filter(m=>topicOf(getQ(m.id))===mistakeFilter).map(m=>m.id);
          for(let i=candidates.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
          start("practice",candidates.slice(0,10));
        }else start("practice");
        return;
      }
      case "retry-paper": {const h=s.history.find(h=>h.id===el.dataset.id);if(h)start("practice",h.wrongIds);return;}
      case "replace": {popup.close();if(pendingStart){const p=pendingStart;pendingStart=null;E.discardActive();start(p.kind,p.arg);}return;}
      case "resume":popup.close();pendingStart=null;go("exam");return;
      case "topics-more":allTopics=!allTopics;render(false);break;
      case "history-filter":historyFilter=el.dataset.value;render(false);break;
      case "result-filter":resultFilter=el.dataset.value;render(false);break;
      case "sheet-toggle":sheetOpen=!sheetOpen;render(false);break;
      case "flag":if(active){E.toggleFlag();render(false);}break;
      case "prev":case "next":case "jump":
        if(!active)return;
        E.setIndex(act==="jump"?Number(el.dataset.index):active.index+(act==="prev"?-1:1));
        render(false);
        document.getElementById("current-stem")?.focus({preventScroll:true});
        if(window.matchMedia("(max-width: 760px)").matches) document.querySelector(".question-panel")?.scrollIntoView({block:"start"});
        return;
      case "confirm-submit":
        if(!active)return;
        const count=active.ids.filter(id=>!E.isAnswered(id,active.answers[id])).length;
        const marks=Object.values(active.flags).filter(Boolean).length;
        modal("确认提交答卷？","<p>"+(count?"还有 <strong>"+count+" 道题未完成</strong>（含漏填），将按 0 分计。":"已完成全部 "+active.ids.length+" 道题。")+(marks?" 已标记 "+marks+" 道题。":"")+"</p><p>交卷后即可查看得分、正确答案和解析。</p>",button("返回检查","close","btn-light")+button("确认交卷","submit"));return;
      case "submit": {const h=E.submit();popup.close();if(h){resultFilter=h.wrongIds.length?"wrong":"all";go("result/"+encodeURIComponent(h.id));}return;}
      default:return;
    }
    const focus=Array.from(app.querySelectorAll("[data-act]")).find(item=>item.dataset.act===act && (!el.dataset.value||item.dataset.value===el.dataset.value));
    focus?.focus({preventScroll:true});
  }
  function render(scroll=true) {
    if(!E || !E.bank.length){
      app.innerHTML=nav("home")+'<main class="wrap page" id="page">'+pageHead("学习工作台")+'<div class="card">'+empty("题库暂时未加载","请刷新页面后重试。","","book")+'</div></main>';return;
    }
    const [r="home",extra=""]=route(), page=r||"home", s=E.getState();
    const tabs={home:"home",fill:"home",exam:"home",mistakes:"mistakes",result:"history",history:"history"};
    const content=page==="exam"?questionView(s.active):page==="fill"?fillView(s):page==="mistakes"?mistakesView(s):page==="history"?histories(s):page==="result"?resultView(s,extra):dashboard(s);
    const pages={home:"学习工作台",fill:"填空专项",exam:"答题",mistakes:"错题本",history:"考试记录",result:"答卷解析"};
    document.title=(pages[page]||"学习工作台")+" · 法理自习室";
    app.innerHTML=nav(tabs[page]||"home")+'<main class="wrap page" id="page" tabindex="-1">'+(s.storageAvailable?"":'<div role="status" class="warning">当前浏览器无法保存记录，关闭页面后本次进度可能丢失。</div>')+content+'</main><footer class="foot"><div class="wrap"><span class="foot-brand">'+icon("book")+'法理自习室</span><span>学习进度保存在当前浏览器</span></div></footer>';
    if(scroll && previousRoute!==location.hash) window.scrollTo(0,0);
    previousRoute=location.hash;
    const canvas=document.getElementById("temple-art");if(canvas)drawCourt(canvas);
  }
  document.addEventListener("click",event=>{
    if(event.target===popup){const b=popup.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)popup.close();return;}
    if(event.target.closest(".skip")){event.preventDefault();document.getElementById("page")?.focus();return;}
    if(event.target.closest('a[href^="#/result/"]'))resultFilter="all";
    const el=event.target.closest("[data-act]");if(el && !el.disabled) handleAction(el);
  });
  function saveAnswer(id,answer){
    const active=E.getState().active;
    if(!active||active.ids[active.index]!==id)return;
    E.setAnswer(answer,id);
    const done=active.ids.filter(qid=>E.isAnswered(qid,qid===id?answer:active.answers[qid])).length;
    const total=active.ids.length;
    document.getElementById("answered-count").textContent="已答 "+done+" / "+total;
    const bar=app.querySelector(".progress");
    bar.setAttribute("aria-valuenow",done);
    bar.firstElementChild.style.width=(done/total*100)+"%";
    const tile=app.querySelector(".num.current");
    const status=answerStatus(id,answer);
    tile.classList.remove("partial","answered","unanswered");
    tile.classList.add(status);
    tile.setAttribute("aria-label","第 "+(active.index+1)+" 题，"+statusLabel(status)+(active.flags[id]?"，已标记":""));
  }
  app.addEventListener("input",e=>{
    if(e.target.name!=="blank")return;
    const answer=Array.from(app.querySelectorAll('input[name="blank"]'),input=>input.value);
    saveAnswer(e.target.dataset.question,answer);
  });
  app.addEventListener("change",e=>{
    if(e.target.id==="mistake-filter"){mistakeFilter=e.target.value;render(false);document.getElementById("mistake-filter")?.focus();return;}
    if(e.target.name!=="answer")return;
    const active=E.getState().active;if(!active)return;
    const inputs=[...app.querySelectorAll('input[name="answer"]')];
    const picked=inputs.filter(inp=>inp.checked).map(inp=>Number(inp.value));
    saveAnswer(active.ids[active.index],picked);
    for(const inp of inputs)inp.closest(".option").classList.toggle("picked",inp.checked);
  });
  window.addEventListener("hashchange",()=>{if(popup.open)popup.close();sheetOpen=false;render();});
  window.addEventListener("storage",()=>{if(popup.open)popup.close();render(false);});
  function drawCourt(canvas){
    // The drawing uses one front plane and a receding side plane. Repeated fine
    // cuts on the columns and roof mimic an architectural copperplate print.
    const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
    if(!rect.width||!rect.height)return;
    const w=canvas.width=Math.round(rect.width*dpr), h=canvas.height=Math.round(rect.height*dpr);
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    const s=Math.min(w/345,h/252);
    ctx.setTransform(s,0,0,s,(w-345*s)/2,(h-252*s)/2);
    ctx.lineCap="round";ctx.lineJoin="round";
    function line(points,color="#d2bb91",size=.85,fill=""){
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
      if(color){ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();}
    }
    const gold="#d3b98c", dark="#253a46", shade="#8d8b76", guide="#80979a60", light="#ead4a5";
    const A=[36,113],B=[222,122],C=[300,94],peak=[132,66],farPeak=[207,45];
    ctx.setLineDash([2,5]);
    line([[14,218],[320,232]],guide,.6);line([[128,32],[128,236]],guide,.55);
    line([[16,117],[311,117]],guide,.55);
    ctx.beginPath();ctx.ellipse(179,135,127,84,-.13,Math.PI*1.08,Math.PI*1.9);ctx.strokeStyle=guide;ctx.lineWidth=.55;ctx.stroke();
    ctx.setLineDash([]);
    for(const [x,y] of [[23,111],[313,91],[132,40],[28,215],[312,224]]){
      line([[x-3,y],[x+3,y]],guide,.65);line([[x,y-3],[x,y+3]],guide,.65);
    }
    // Interior wall behind the colonnade.
    line([[59,124],[223,131],[283,111],[283,185],[221,204],[59,197]],shade,.85,dark);
    for(let j=0;j<10;j++){
      const y=125+j*7;
      line([[61,y],[221,y+8],[281,y-12]],"#8b938259",.55);
      for(let k=0;k<6;k++){
        let x=65+(j%2)*12+k*28;
        if(x<221)line([[x,y+(x-61)*.05],[x,y+5+(x-61)*.05]],"#8b93824d",.49);
      }
    }
    // Stone staircase, its risers and grooves.
    for(let n=4;n>=0;n--){
      const x=45-n*4.8,y=195+n*3.85,rx=226+n*4.6,far=290+n*3.2;
      line([[x,y],[rx,y+10],[far,y-12],[far,y-9],[rx,y+13],[x,y+3],[x,y]],gold,.78,dark);
      line([[x+1,y+1],[rx,y+11],[far-1,y-11]],shade,.55);
      for(let z=x+13;z<rx-2;z+=18){const yy=y+((z-x)/(rx-x))*10;line([[z,yy+.7],[z+4,yy+.9]],shade,.5);}
    }
    function column(x,top,base,width,side=false){
      const edge=side?"#ad9f81":gold, fill=side?"#2d4146":"#34464a",sh=side?"#978e77":"#b6ab8c";
      const col=width/2, cap=col*1.55;
      line([[x-cap,top],[x+cap,top+.5],[x+cap,top+2.4],[x-cap,top+2]],edge,.66,fill);
      line([[x-cap*.95,top+2.6],[x+cap*.95,top+3],[x+col*.87,top+7],[x-col*.87,top+6.5],[x-cap*.95,top+2.6]],edge,.79,fill);
      for(const sign of [-1,1]){
        ctx.beginPath();ctx.ellipse(x+sign*(cap*.74),top+4,cap*.20,1.15,0,0,2*Math.PI);ctx.strokeStyle=edge;ctx.lineWidth=.53;ctx.stroke();
      }
      line([[x-col*.82,top+7],[x+col*.82,top+7.4],[x+col,base-5],[x-col,base-5.3],[x-col*.82,top+7]],edge,.78,fill);
      for(let v=-.75;v<=.78;v+=.31){
        line([[x+col*v*.82,top+8],[x+col*v,base-6]],sh,.56);
        line([[x+col*v*.82+.6,top+8],[x+col*v+.6,base-6]],"#c6bf9b57",.4);
      }
      for(const [half,y] of [[col*1.12,base-4.9],[col*1.27,base-3.3],[cap,base-1.6]]){
        line([[x-half,y],[x+half,y+.45],[x+half,y+1.8],[x-half,y+1.4],[x-half,y]],edge,.64,fill);
      }
    }
    for(let i=4;i>=1;i--){
      const x=215+i*15.8;
      column(x,122-i*5.55,202-i*5.35,9.1-i*.34,true);
    }
    [53,84,115,146,177,208].forEach((x,i)=>column(x,116+i*1.52,196+i*1.52,11));
    line([[38,112],[222,121],[299,94],[299,102],[222,130],[38,121],[38,112]],gold,1,dark);
    for(let j=1;j<=4;j++){
      line([[39,112+j*1.8],[222,121+j*1.8],[298,94+j*1.8]],j===4?gold:shade,j===4?.85:.55);
    }
    for(let x=42;x<219;x+=5){const y=114+(x-38)*9/184;line([[x,y],[x,y+2.7]],light,.55);}
    for(let x=225;x<298;x+=3.9){const y=123-(x-222)*27/77;line([[x,y],[x,y+2.4]],shade,.55);}
    // The side of the ridged roof.
    line([peak,farPeak,C,B,peak],gold,.95,"#31434b");
    for(let i=0;i<=25;i++){
      const t=i/25;
      line([[peak[0]+(farPeak[0]-peak[0])*t,peak[1]+(farPeak[1]-peak[1])*t+2],[B[0]+(C[0]-B[0])*t,B[1]+(C[1]-B[1])*t-2]],"#b8aa8c",.56);
    }
    for(let i=1;i<8;i++){
      const t=i/8;
      line([[132+90*t,66+56*t],[207+93*t,45+49*t]],"#b5a3877a",.58);
    }
    line([[130,65],[206,43],[210,44],[133,67]],light,.7,dark);
    // Triangular pediment, with a recessed tympanum and carved rosette.
    line([A,peak,B,A],light,1.05,"#293f49");
    line([[38,111],[132,64],[224,120]],light,1.1);
    line([[43,111],[132,69],[216,118],[43,111]],gold,.9);
    line([[52,108.7],[132,73],[207,115.8],[52,108.7]],shade,.83);
    ctx.save();ctx.beginPath();ctx.moveTo(53,108.7);ctx.lineTo(132,74);ctx.lineTo(206,115.7);ctx.closePath();ctx.clip();
    for(let j=0;j<50;j++)line([[48+j*3.5,119],[76+j*3.5,77]],"#a99f8263",.43);
    ctx.restore();
    ctx.beginPath();ctx.ellipse(132,98,8.4,7.8,0,0,Math.PI*2);ctx.strokeStyle=gold;ctx.lineWidth=.75;ctx.stroke();
    ctx.beginPath();ctx.ellipse(132,98,5.9,5.6,0,0,Math.PI*2);ctx.strokeStyle=shade;ctx.lineWidth=.65;ctx.stroke();
    for(const sign of [-1,1]){
      line([[132+sign*10,102],[132+sign*22,106],[132+sign*31,104],[132+sign*41,106]],shade,.65);
      for(let i=0;i<5;i++){
        const xx=132+sign*(13+i*5.2), yy=102+(i%3);
        line([[xx,yy],[xx+sign*3,yy-3],[xx+sign*5,yy+1.5]],shade,.61);
      }
    }
    line([[34,112],[221,122],[301,94]],light,1.4);
    line([[27,214],[246,226],[309,204]],"#b7a687",.68);
    line([[18,217],[245,230],[321,204]],guide,.55);
  }
  let resizeTimer;
  window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{const c=document.getElementById("temple-art");if(c)drawCourt(c);},100);});
  render();
})();
