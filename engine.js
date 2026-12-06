(() => {
  "use strict";

  const STORAGE_KEY = "fali-study-room.exam.v1";
  const EXAM_SIZE = 50;
  const REVIEW_SIZE = 10;
  const MIN_EXAM_FILLS = 10;
  const bank = (window.QUESTION_BANK || []).map(question => ({
    ...question,
    id: String(question.id)
  }));
  const byId = new Map(bank.map(question => [question.id, question]));
  const ids = Array.from(byId.keys());
  const isFill = id => byId.get(id).type === "fill";
  const fillIds = ids.filter(isFill);
  const chapterOrder = [...new Set(bank.map(q => q.topic))];
  const orderedIds = chapterOrder.flatMap(topic => bank.filter(q => q.topic === topic).map(q => q.id));
  const emptyState = () => ({ active: null, studies: {}, studyScope: null, history: [], mistakes: {} });
  let state = emptyState();
  let storageAvailable = true;
  let lastStored;

  function refresh() {
    if (!storageAvailable) return;
    let raw;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      storageAvailable = false;
      return;
    }
    if (raw === lastStored) return;
    lastStored = raw;
    if (!raw) {
      state = emptyState();
      return;
    }
    try {
      const loaded = JSON.parse(raw);
      if (!Array.isArray(loaded.history) || !loaded.mistakes || typeof loaded.mistakes !== "object") return;
      if (loaded.active && (!Array.isArray(loaded.active.ids) || !loaded.active.ids.length ||
          !loaded.active.ids.every(id => byId.has(id)) || !loaded.active.answers || !loaded.active.flags)) {
        loaded.active = null;
      }
      if (!loaded.studies || typeof loaded.studies !== "object" || Array.isArray(loaded.studies)) loaded.studies = {};
      loaded.studyScope ??= null;
      state = loaded;
      if (state.active && state.active.mode !== "exam") {
        migrateLegacyPractice(state.active);
        state.active = null;
        persist();
      }
    } catch {
      // Keep the last readable copy for the current tab.
    }
  }

  function persist() {
    if (!storageAvailable) return;
    try {
      const raw = JSON.stringify(state);
      window.localStorage.setItem(STORAGE_KEY, raw);
      lastStored = raw;
    } catch {
      // An exam can still be completed in memory when storage is blocked or full.
      storageAvailable = false;
    }
  }

  function shuffle(values) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
      const next = Math.floor(Math.random() * (i + 1));
      [result[i], result[next]] = [result[next], result[i]];
    }
    return result;
  }

  function cleanAnswer(question, selected) {
    if (!question || !Array.isArray(selected)) return [];
    if (question.type === "fill") {
      return question.blanks.map((_, index) => typeof selected[index] === "string" ? selected[index] : "");
    }
    const valid = selected.filter(index =>
      Number.isInteger(index) && index >= 0 && index < question.options.length
    );
    return [...new Set(valid)].sort((a, b) => a - b);
  }

  function normalizeBlank(text) {
    return typeof text === "string" ? text.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]+/gu, "") : "";
  }

  function getBlankResults(id, selected) {
    const question = byId.get(String(id));
    if (question?.type !== "fill") return [];
    return question.blanks.map((variants, index) => {
      const input = normalizeBlank(selected?.[index]);
      return Boolean(input) && variants.some(variant => normalizeBlank(variant) === input);
    });
  }

  function isAnswered(id, selected) {
    const question = byId.get(String(id));
    const answer = cleanAnswer(question, selected);
    if (question?.type === "fill") {
      return answer.length === question.blanks.length && answer.every(text => Boolean(normalizeBlank(text)));
    }
    return answer.length > 0;
  }

  function isCorrect(id, selected) {
    const question = byId.get(String(id));
    if (!question) return false;
    if (question.type === "fill") return getBlankResults(id, selected).every(Boolean);
    const answer = cleanAnswer(question, selected);
    return answer.length > 0 && answer.length === question.answer.length &&
      question.answer.every(index => answer.includes(index));
  }

  function start(mode, selectedIds, topic = null) {
    state.active = {
      mode,
      topic,
      ids: shuffle(selectedIds),
      answers: {},
      flags: {},
      index: 0,
      startedAt: Date.now()
    };
    persist();
    return state.active;
  }

  function drawWithFillMinimum(shuffledPool, count, minimum) {
    const drawn = shuffledPool.slice(0, count);
    const shortfall = minimum - drawn.filter(isFill).length;
    if (shortfall <= 0) return drawn;
    const replacements = shuffledPool.slice(count).filter(isFill).slice(0, shortfall);
    for (let i = drawn.length - 1; i >= 0 && replacements.length; i--) {
      if (!isFill(drawn[i])) drawn[i] = replacements.pop();
    }
    return drawn;
  }

  function startExam() {
    refresh();
    if (state.active) return state.active;
    if (ids.length < EXAM_SIZE) return null;
    const wrong = shuffle(ids.filter(id => Object.hasOwn(state.mistakes, id)));
    const other = shuffle(ids.filter(id => !Object.hasOwn(state.mistakes, id)));
    // Use extra review items only when the remaining bank is too small to fill the paper.
    const reviewCount = Math.max(Math.min(REVIEW_SIZE, wrong.length), EXAM_SIZE - other.length);
    const fillTarget = Math.min(MIN_EXAM_FILLS, fillIds.length);
    const review = drawWithFillMinimum(wrong, reviewCount, fillTarget - other.filter(isFill).length);
    const fresh = drawWithFillMinimum(other, EXAM_SIZE - reviewCount, fillTarget - review.filter(isFill).length);
    return start("exam", [...review, ...fresh]);
  }

  function startFillPractice() {
    return openStudy("fill");
  }

  function startPractice(selectedIds) {
    if (!selectedIds) return openStudy("wrong");
    refresh();
    const selected = [...new Set(selectedIds.map(String))].filter(id => byId.has(id) && Object.hasOwn(state.mistakes, id));
    if (!selected.length) return null;
    return openStudy(selected.length === 1 ? "item:" + selected[0] : "selection:" + selected.join(","));
  }

  function startTopicPractice(topic) {
    return openStudy("topic:" + topic);
  }

  function studyCandidates(scope) {
    if (scope === "all") return [...orderedIds];
    if (scope === "fill") return [...fillIds];
    const separator = scope.indexOf(":");
    const kind = separator < 0 ? scope : scope.slice(0, separator);
    const key = separator < 0 ? "" : scope.slice(separator + 1);
    switch (kind) {
      case "topic": return orderedIds.filter(id => byId.get(id).topic === key);
      case "type": return orderedIds.filter(id => byId.get(id).type === key);
      case "item": return byId.has(key) ? [key] : [];
      case "selection": return [...new Set(key.split(","))].filter(id => byId.has(id) && Object.hasOwn(state.mistakes, id));
      case "wrong": return orderedIds.filter(id => Object.hasOwn(state.mistakes, id));
      case "wrong-topic": return orderedIds.filter(id => byId.get(id).topic === key && Object.hasOwn(state.mistakes, id));
      case "paper": {
        const record = state.history.find(entry => entry.id === key);
        return (record?.wrongIds || []).filter(id => byId.has(id) && Object.hasOwn(state.mistakes, id));
      }
      default: return [];
    }
  }

  const canonicalScope = scope => scope === "type:fill" ? "fill" : scope;
  const newStudy = (scope, ids) => ({ scope, ids, index: 0, answers: {}, checked: {}, startedAt: Date.now() });
  function migrateLegacyPractice(active) {
    const scope = active.mode === "fill" ? "fill" : active.mode === "topic" ? "topic:" + active.topic :
      active.ids.length === 1 ? "item:" + active.ids[0] : "wrong";
    const candidates = studyCandidates(scope);
    const session = newStudy(scope, [...new Set([...candidates, ...active.ids])]);
    session.index = Math.max(0, session.ids.indexOf(active.ids[active.index]));
    session.answers = active.answers;
    session.startedAt = active.startedAt || session.startedAt;
    session.flags = active.flags;
    state.studies[scope] = session;
    state.studyScope = scope;
  }

  function openStudy(scope = "all", restart = false) {
    refresh();
    if (typeof scope !== "string") return null;
    scope = canonicalScope(scope);
    const existing = Object.hasOwn(state.studies, scope) ? state.studies[scope] : null;
    if (existing && !restart) {
      if (state.studyScope !== scope) {
        state.studyScope = scope;
        persist();
      }
      return existing;
    }
    const candidates = studyCandidates(scope);
    if (!candidates.length) return null;
    const session = newStudy(scope, candidates);
    state.studies[scope] = session;
    state.studyScope = scope;
    persist();
    return session;
  }

  function setStudyIndex(scope, index) {
    refresh();
    const session = state.studies[canonicalScope(scope)];
    if (!session?.ids || !Number.isInteger(index)) return;
    session.index = Math.max(0, Math.min(session.ids.length - 1, index));
    state.studyScope = session.scope;
    persist();
  }

  function setStudyAnswer(scope, id, selected) {
    refresh();
    const session = state.studies[canonicalScope(scope)];
    if (!session?.ids?.includes(id) || Object.hasOwn(session.checked, id)) return;
    writeAnswer(session, id, selected);
    state.studyScope = session.scope;
    persist();
  }

  function checkStudy(scope, id, reveal = false) {
    refresh();
    const session = state.studies[canonicalScope(scope)];
    if (!session?.ids?.includes(id)) return null;
    if (Object.hasOwn(session.checked, id)) return session.checked[id];
    const answer = session.answers[id] || [];
    if (!reveal && !isAnswered(id, answer)) return null;
    const correct = isCorrect(id, answer);
    session.checked[id] = correct;
    state.studyScope = session.scope;
    updateMistake(id, answer, correct, Date.now());
    if (Object.keys(session.checked).length === session.ids.length) {
      const wrongIds = session.ids.filter(qid => !session.checked[qid]);
      saveRecord({ ...session, mode: "study", flags: session.flags || {},
        topic: session.scope.startsWith("topic:") ? session.scope.slice(6) : null }, wrongIds, Date.now());
    }
    persist();
    return correct;
  }

  function setIndex(index) {
    refresh();
    if (!state.active || !Number.isInteger(index)) return;
    state.active.index = Math.max(0, Math.min(state.active.ids.length - 1, index));
    persist();
  }

  function setAnswer(selected, questionId) {
    refresh();
    const active = state.active;
    if (!active) return;
    const id = questionId == null ? active.ids[active.index] : String(questionId);
    if (!active.ids.includes(id)) return;
    writeAnswer(active, id, selected);
    persist();
  }

  function writeAnswer(session, id, selected) {
    const question = byId.get(id);
    const answer = cleanAnswer(question, selected);
    if (question.type !== "multiple" && question.type !== "fill" && answer.length > 1) return;
    const hasInput = question.type === "fill" ? answer.some(text => text.length > 0) : answer.length > 0;
    if (hasInput) session.answers[id] = answer;
    else delete session.answers[id];
  }

  function toggleFlag() {
    refresh();
    if (!state.active) return;
    const { flags, ids: activeIds, index } = state.active;
    const id = activeIds[index];
    if (flags[id]) delete flags[id];
    else flags[id] = true;
    persist();
  }

  function updateMistake(id, answer, correct, time) {
    const mistake = state.mistakes[id];
    if (correct) {
      if (mistake && ++mistake.streak >= 2) delete state.mistakes[id];
    } else {
      state.mistakes[id] = {
        id, wrongCount: (mistake?.wrongCount || 0) + 1, streak: 0,
        lastAnswer: answer || [], lastWrongAt: time
      };
    }
  }

  function saveRecord(active, wrongIds, endedAt) {
    const correctCount = active.ids.length - wrongIds.length;
    const record = {
      id: window.crypto?.randomUUID?.() || endedAt.toString(36) + "-" + Math.random().toString(36).slice(2),
      mode: active.mode,
      scope: active.scope || null,
      topic: active.topic,
      ids: active.ids,
      answers: active.answers,
      flags: active.flags,
      startedAt: active.startedAt,
      endedAt,
      score: correctCount * 2,
      maxScore: active.ids.length * 2,
      correctCount,
      wrongIds
    };
    state.history.unshift(record);
    return record;
  }

  function submit() {
    refresh();
    const active = state.active;
    if (!active) return null;
    const endedAt = Date.now();
    const wrongIds = [];
    for (const id of active.ids) {
      const correct = isCorrect(id, active.answers[id]);
      updateMistake(id, active.answers[id], correct, endedAt);
      if (!correct) wrongIds.push(id);
    }
    const record = saveRecord(active, wrongIds, endedAt);
    state.active = null;
    persist();
    return record;
  }

  function getStats() {
    refresh();
    const exams = state.history.filter(record => record.mode === "exam");
    return {
      total: ids.length,
      exams: exams.length,
      best: exams.length ? exams.reduce((best, record) => Math.max(best, record.score), 0) : null,
      average: exams.length ? Math.round(exams.reduce((sum, record) => sum + record.score, 0) / exams.length) : null,
      wrong: Object.keys(state.mistakes).filter(id => byId.has(id)).length,
      practice: state.history.filter(record => record.mode !== "exam").length
    };
  }

  window.ExamEngine = {
    bank,
    getQuestion: id => byId.get(String(id)),
    getState() {
      refresh();
      return { ...state, storageAvailable };
    },
    getStats, startExam, startPractice, startTopicPractice, startFillPractice, setIndex, setAnswer,
    openStudy, setStudyIndex, setStudyAnswer, checkStudy,
    toggleFlag, submit, isCorrect, isAnswered, getBlankResults,
    discardActive() {
      refresh();
      state.active = null;
      persist();
    }
  };
})();
