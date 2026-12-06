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
  const emptyState = () => ({ active: null, history: [], mistakes: {} });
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
      state = loaded;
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
    refresh();
    if (state.active) return state.active;
    if (!fillIds.length) return null;
    return start("fill", shuffle(fillIds).slice(0, REVIEW_SIZE));
  }

  function startPractice(selectedIds) {
    refresh();
    if (state.active) return state.active;
    const candidates = [...new Set((selectedIds || Object.keys(state.mistakes)).map(String))]
      .filter(id => byId.has(id) && Object.hasOwn(state.mistakes, id));
    if (!candidates.length) return null;
    const chosen = selectedIds ? candidates : shuffle(candidates).slice(0, REVIEW_SIZE);
    return start("practice", chosen);
  }

  function startTopicPractice(topic) {
    refresh();
    if (state.active) return state.active;
    const candidates = bank.filter(question => question.topic === topic).map(question => question.id);
    if (!candidates.length) return null;
    return start("topic", shuffle(candidates).slice(0, REVIEW_SIZE), topic);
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
    const question = byId.get(id);
    const answer = cleanAnswer(question, selected);
    if (question.type !== "multiple" && question.type !== "fill" && answer.length > 1) return;
    const hasInput = question.type === "fill" ? answer.some(text => text.length > 0) : answer.length > 0;
    if (hasInput) active.answers[id] = answer;
    else delete active.answers[id];
    persist();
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

  function submit() {
    refresh();
    const active = state.active;
    if (!active) return null;
    const endedAt = Date.now();
    const wrongIds = [];
    for (const id of active.ids) {
      const mistake = state.mistakes[id];
      if (isCorrect(id, active.answers[id])) {
        if (mistake && ++mistake.streak >= 2) delete state.mistakes[id];
      } else {
        wrongIds.push(id);
        state.mistakes[id] = {
          id,
          wrongCount: (mistake?.wrongCount || 0) + 1,
          streak: 0,
          lastAnswer: active.answers[id] || [],
          lastWrongAt: endedAt
        };
      }
    }
    const correctCount = active.ids.length - wrongIds.length;
    const record = {
      id: window.crypto?.randomUUID?.() || endedAt.toString(36) + "-" + Math.random().toString(36).slice(2),
      mode: active.mode,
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
    toggleFlag, submit, isCorrect, isAnswered, getBlankResults,
    discardActive() {
      refresh();
      state.active = null;
      persist();
    }
  };
})();
