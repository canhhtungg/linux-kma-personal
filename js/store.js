// Persistent localStorage state

const STORAGE_KEY = 'linux_kma_personal_v2';

const defaultState = () => ({
  theme: 'light',
  sidebarCollapsed: false,
  checklist: {},
  qaStatus: {},
  labPassed: {},
  examDone: {},
  quizAnswers: {},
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
