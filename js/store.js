// Persistent localStorage state for checklist, Q&A ratings, lab pass status, exams, and quiz

const STORAGE_KEY = 'linux_kma_personal_v1';

const defaultState = () => ({
  theme: 'dark',
  checklist: {},     // { "day1-0": true }
  qaStatus: {},      // { "d1-q1": "ok" | "review" }
  labPassed: {},     // { "lab-2-1": true }
  examDone: {},      // { "1": true }
  quizAnswers: {},   // { "q01": selectedIndex }
});

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetState() {
  const s = defaultState();
  saveState(s);
  return s;
}
