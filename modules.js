(() => {
  "use strict";

  window.StudyModules = function ({ E, html, icon, button, link, pageHead, today, stat, title }) {
    const court = '<div class="module-court" aria-hidden="true"><canvas id="temple-art"></canvas></div>';
    const notebook = '<div class="module-notebook" aria-hidden="true"><i></i></div>';

    function home() {
      const practice = '<section class="module-card module-practice">' +
        '<div class="module-copy"><div class="module-facts">'+icon("book")+'题库 '+E.bank.length+' 题</div>' +
        '<h2>练习</h2><p>按顺序或按章节刷题，每做一题就能核对答案、查看解析。</p>' +
        link("进入练习","practice","btn-primary","chevron")+'</div>'+notebook+'</section>';
      const exam = '<section class="module-card module-exam">' +
        '<div class="module-copy"><div class="module-facts">'+icon("sheet")+'每卷 50 题 · 满分 100 分</div>' +
        '<h2>考试</h2><p>随机抽题组卷，交卷后查看成绩和整份答卷的解析。</p>' +
        link("进入考试","tests","btn-gold","chevron")+'</div>'+court+'</section>';
      return pageHead("学习首页",today())+'<div class="module-grid">'+practice+exam+'</div>';
    }

    function tests(s) {
      const active = s.active?.mode === "exam" ? s.active : null;
      const completed = active ? active.ids.filter(id=>E.isAnswered(id,active.answers[id])).length : 0;
      const callToAction = active
        ? link("继续考试","exam","btn-gold","play") + button("新建模拟考试","start-exam","exam-secondary")
        : button("开始模拟考试","start-exam","btn-gold","play");
      const note = active ? "进行中 · 已答 "+completed+" / "+active.ids.length+" 题" : "随机组卷";
      const stats = E.getStats();
      const header = '<a class="back" href="#/home">'+icon("back")+'学习首页</a>'+pageHead("考试");
      const paper = '<section class="module-card module-exam exam-intro"><div class="module-copy">' +
        '<div class="module-facts">'+icon(active?"clock":"shuffle")+html(note)+'</div><h2>法理学模拟考试</h2>' +
        '<p>共 50 题，每题 2 分，满分 100 分。</p>' +
        '<div class="module-actions">'+callToAction+'</div></div>'+court+'</section>';
      const records = '<aside class="card stats-card"><div class="card-heading">'+title("考试记录","clock",true)+'</div>' +
        '<div class="stats-list">'+stat("已完成考试",stats.exams,"场","list")+
        stat("历史最高分",stats.best??"—",stats.best==null?"":"分","trophy")+'</div>' +
        link("查看考试记录","history","btn-light btn-block","clock")+'</aside>';
      const rules = '<section class="card exam-brief"><div class="card-heading">'+title("考试规则","sheet")+
        button("查看评分细则","rules","text-btn","info")+'</div>' +
        '<ul class="exam-notes"><li>每套试卷至少包含 10 道填空题，已有错题会随机混入。</li>' +
        '<li>考试中可以修改答案、标记疑问。交卷后统一评分并收录错题。</li></ul></section>';
      return header+'<div class="dashboard-grid exam-intro-grid">'+paper+records+'</div>'+rules;
    }

    return { home, tests };
  };
})();
