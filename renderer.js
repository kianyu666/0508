const { ipcRenderer } = require('electron');

let settings = {
  workTime: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakInterval: 4
};

let state = {
  isRunning: false,
  isPaused: false,
  currentSession: 'work',
  pomodoroCount: 1,
  todayCount: 0,
  timeRemaining: 25 * 60,
  totalTime: 25 * 60,
  intervalId: null
};

const timeDisplay = document.getElementById('timeDisplay');
const progressRing = document.getElementById('progressRing');
const sessionLabel = document.getElementById('sessionLabel');
const pomodoroCountEl = document.getElementById('pomodoroCount');
const todayCountEl = document.getElementById('todayCount');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const skipBtn = document.getElementById('skipBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsPanel = document.getElementById('settingsPanel');
const saveSettingsBtn = document.getElementById('saveSettings');
const workTimeInput = document.getElementById('workTime');
const shortBreakInput = document.getElementById('shortBreak');
const longBreakInput = document.getElementById('longBreak');
const longBreakIntervalInput = document.getElementById('longBreakInterval');

function loadSettings() {
  const saved = localStorage.getItem('pomodoro-settings');
  if (saved) {
    settings = JSON.parse(saved);
    workTimeInput.value = settings.workTime;
    shortBreakInput.value = settings.shortBreak;
    longBreakInput.value = settings.longBreak;
    longBreakIntervalInput.value = settings.longBreakInterval;
  }

  const today = new Date().toDateString();
  const savedDate = localStorage.getItem('pomodoro-date');
  const savedCount = localStorage.getItem('pomodoro-today');

  if (savedDate === today) {
    state.todayCount = parseInt(savedCount) || 0;
  } else {
    state.todayCount = 0;
  }
  todayCountEl.textContent = state.todayCount;

  resetTimer();
}

function saveSettings() {
  settings.workTime = parseInt(workTimeInput.value) || 25;
  settings.shortBreak = parseInt(shortBreakInput.value) || 5;
  settings.longBreak = parseInt(longBreakInput.value) || 15;
  settings.longBreakInterval = parseInt(longBreakIntervalInput.value) || 4;

  localStorage.setItem('pomodoro-settings', JSON.stringify(settings));
  settingsPanel.classList.remove('open');
  resetTimer();
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateDisplay() {
  timeDisplay.textContent = formatTime(state.timeRemaining);

  const progress = 1 - (state.timeRemaining / state.totalTime);
  const circumference = 2 * Math.PI * 120;
  progressRing.style.strokeDashoffset = circumference * (1 - progress);

  if (state.currentSession === 'break') {
    progressRing.classList.add('break');
    sessionLabel.classList.add('break');
    sessionLabel.textContent = '休息时间';
  } else {
    progressRing.classList.remove('break');
    sessionLabel.classList.remove('break');
    sessionLabel.textContent = '工作时间';
  }

  pomodoroCountEl.textContent = state.pomodoroCount;
  todayCountEl.textContent = state.todayCount;
}

function startTimer() {
  if (state.isRunning) {
    state.isRunning = false;
    state.isPaused = true;
    clearInterval(state.intervalId);
    startBtn.textContent = '继续';
    startBtn.classList.add('paused');
    document.body.classList.remove('timer-running');
    document.body.classList.add('timer-paused');
  } else {
    state.isRunning = true;
    state.isPaused = false;
    startBtn.textContent = '暂停';
    startBtn.classList.remove('paused');
    document.body.classList.add('timer-running');
    document.body.classList.remove('timer-paused');

    state.intervalId = setInterval(() => {
      if (state.timeRemaining > 0) {
        state.timeRemaining--;
        updateDisplay();
      } else {
        completeSession();
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(state.intervalId);
  state.isRunning = false;
  state.isPaused = false;
  startBtn.textContent = '开始';
  startBtn.classList.remove('paused');
  document.body.classList.remove('timer-running', 'timer-paused');

  if (state.currentSession === 'work') {
    state.totalTime = settings.workTime * 60;
  } else if (state.currentSession === 'shortBreak') {
    state.totalTime = settings.shortBreak * 60;
  } else {
    state.totalTime = settings.longBreak * 60;
  }

  state.timeRemaining = state.totalTime;
  updateDisplay();
}

function skipSession() {
  clearInterval(state.intervalId);
  state.isRunning = false;
  state.isPaused = false;
  startBtn.textContent = '开始';
  startBtn.classList.remove('paused');
  document.body.classList.remove('timer-running', 'timer-paused');
  completeSession();
}

function completeSession() {
  clearInterval(state.intervalId);
  state.isRunning = false;
  state.isPaused = false;
  startBtn.textContent = '开始';
  startBtn.classList.remove('paused');
  document.body.classList.remove('timer-running', 'timer-paused');

  if (state.currentSession === 'work') {
    state.todayCount++;
    localStorage.setItem('pomodoro-today', state.todayCount);
    localStorage.setItem('pomodoro-date', new Date().toDateString());

    if (state.pomodoroCount >= settings.longBreakInterval) {
      state.currentSession = 'longBreak';
      state.pomodoroCount = 1;
    } else {
      state.currentSession = 'shortBreak';
    }
  } else {
    state.currentSession = 'work';
    state.pomodoroCount++;
  }

  showNotification();
  resetTimer();
}

function showNotification() {
  const title = state.currentSession === 'work' ? '🍅 工作时间' : '☕ 休息结束';
  const body = state.currentSession === 'work'
    ? '休息结束！开始工作吧'
    : '工作时间结束！休息一下吧';

  if (Notification.permission === 'granted') {
    new Notification(title, {
      body: body,
      silent: false
    });
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        new Notification(title, {
          body: body,
          silent: false
        });
      }
    });
  }

  if (window.flashFrame) {
    window.flashFrame();
  }
}

startBtn.addEventListener('click', startTimer);
resetBtn.addEventListener('click', resetTimer);
skipBtn.addEventListener('click', skipSession);

settingsBtn.addEventListener('click', () => {
  settingsPanel.classList.toggle('open');
});

saveSettingsBtn.addEventListener('click', saveSettings);

ipcRenderer.on('toggle-timer', () => {
  if (state.isRunning || state.isPaused) {
    startTimer();
  } else {
    startTimer();
  }
});

ipcRenderer.on('reset-timer', resetTimer);

loadSettings();
