// Google Sheets CSV Links (Published to the Web)
const SHEET_URLS = {
  training: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQkpanV-TLrLI1mBZsOilxCSFIpKNsPwc4GtOt6RkVsPZu72nCfwYzu8Sf2wSgPtScDWt_3X0VsCUdJ/pub?gid=639185506&output=csv',
  plan: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQkpanV-TLrLI1mBZsOilxCSFIpKNsPwc4GtOt6RkVsPZu72nCfwYzu8Sf2wSgPtScDWt_3X0VsCUdJ/pub?gid=1869638313&output=csv',
  strength: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQkpanV-TLrLI1mBZsOilxCSFIpKNsPwc4GtOt6RkVsPZu72nCfwYzu8Sf2wSgPtScDWt_3X0VsCUdJ/pub?gid=173516650&output=csv',
  targets: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQkpanV-TLrLI1mBZsOilxCSFIpKNsPwc4GtOt6RkVsPZu72nCfwYzu8Sf2wSgPtScDWt_3X0VsCUdJ/pub?gid=1780496113&output=csv'
};

// Out-of-the-box Fallback Data (Preloaded)
const FALLBACK_DATA = {
  training: [
    { Day: 'Monday', 'Workout Type': 'Rest', Duration: '0 min', 'Run Interval': '', 'Walk Interval': '', 'Target Pace': '', Notes: 'Rest day. Optional 10-min mobility routine.' },
    { Day: 'Tuesday', 'Workout Type': 'Easy Run/Walk', Duration: '45-50 min', 'Run Interval': '5 min', 'Walk Interval': '1 min', 'Target Pace': '9:00-9:30/km', Notes: 'Stay conversational. Focus on relaxed form.' },
    { Day: 'Wednesday', 'Workout Type': 'Recovery Run', Duration: '35-40 min', 'Run Interval': '4 min', 'Walk Interval': '1 min', 'Target Pace': '9:00-9:30/km', Notes: 'Very easy effort. Finish feeling fresh.' },
    { Day: 'Thursday', 'Workout Type': 'Endurance Run', Duration: '50-60 min', 'Run Interval': '6 min', 'Walk Interval': '1 min', 'Target Pace': '9:00-9:30/km', Notes: 'Key workout. Do not increase pace.' },
    { Day: 'Friday', 'Workout Type': 'Recovery Walk', Duration: '30-45 min', 'Run Interval': '', 'Walk Interval': '', 'Target Pace': '', Notes: 'Brisk walk + strength routine.' },
    { Day: 'Saturday', 'Workout Type': 'Easy Run', Duration: '40-50 min', 'Run Interval': '5 min', 'Walk Interval': '1 min', 'Target Pace': '9:00-9:30/km', Notes: 'Comfortable effort throughout.' },
    { Day: 'Sunday', 'Workout Type': 'Long Run', Duration: '60-70 min', 'Run Interval': '4 min', 'Walk Interval': '1 min', 'Target Pace': '9:00-9:30/km', Notes: 'Focus on time on feet, not speed.' }
  ],
  plan: [
    { Week: '1', Tuesday: '5:1', Wednesday: '4:1', Thursday: '6:1', Saturday: '5:1', Sunday: '4:1' },
    { Week: '2', Tuesday: '6:1', Wednesday: '5:1', Thursday: '7:1', Saturday: '6:1', Sunday: '5:1' },
    { Week: '3', Tuesday: '7:1', Wednesday: '6:1', Thursday: '8:1', Saturday: '7:1', Sunday: '6:1' },
    { Week: '4', Tuesday: '8:1', Wednesday: '7:1', Thursday: '9:1', Saturday: '8:1', Sunday: '7:1' }
  ],
  strength: [
    { Exercise: 'Calf Raises', Sets: '2', 'Reps/Duration': '15 reps' },
    { Exercise: 'Single-Leg Balance', Sets: '2', 'Reps/Duration': '30 sec each side' },
    { Exercise: 'Glute Bridge', Sets: '2', 'Reps/Duration': '15 reps' },
    { Exercise: 'Bodyweight Squat', Sets: '2', 'Reps/Duration': '10 reps' },
    { Exercise: 'Calf Stretch', Sets: '2', 'Reps/Duration': '30 sec each side' }
  ],
  targets: [
    { Metric: 'Weight', Current: '94-95 kg', 'End of Week 4 Goal': '92-93 kg' },
    { Metric: '5K Time', Current: '44:47:00', 'End of Week 4 Goal': '41-43 min' },
    { Metric: 'Weekly Runs', Current: '5', 'End of Week 4 Goal': '5' },
    { Metric: 'Foot Pain', Current: 'Present', 'End of Week 4 Goal': 'Reduced' },
    { Metric: 'Knee Pain', Current: 'Occasional', 'End of Week 4 Goal': 'None' },
    { Metric: 'Continuous Running', Current: '4 min intervals', 'End of Week 4 Goal': '15-20 min continuous' }
  ]
};

// App State Cache
let state = {
  activeWeek: 1,
  completedWorkouts: {}, // { 'YYYY-MM-DD': true }
  checkinHistory: [],
  sheetData: JSON.parse(JSON.stringify(FALLBACK_DATA)),
  selectedVoiceName: '' // Added for custom coach voice persistence
};


// Timer Variables
let workoutTimer = null;
let timerSeconds = 0;
let timerTotalDuration = 0;
let timerRunning = false;
let timerCurrentState = 'run'; // 'run' or 'walk'
let timerRunMinutes = 5;
let timerWalkMinutes = 1;
let timerRound = 1;
let timerTargetTime = 0; // Added for background timestamp catchup

let stretchTimer = null;
let stretchSeconds = 30;
let stretchRunning = false;
let preStartTimerId = null;


// Audio Context for beeps
let audioCtx = null;

// GPS Tracking State
let gpsTrackingActive = false;
let gpsWatchId = null;
let gpsPath = []; // [{lat, lng, timestamp}]
let gpsDistance = 0.0;
let gpsStartTime = null;
let gpsLeafletMap = null;
let gpsPathPolyline = null;
let gpsUserMarker = null;
let gpsJustResumed = false;


// Initialize App
window.addEventListener('DOMContentLoaded', () => {
  loadLocalState();
  initPWA();
  initTabNavigation();
  initEventListeners();
  initSliders();
  
  // Populate voices list when they are ready
  populateVoiceList();
  if ('speechSynthesis' in window && window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = populateVoiceList;
  }
  
  // Try to sync with google sheets on load
  syncGoogleSheets();
  
  // Update view
  updateUI();
});

// Load state from localStorage
function loadLocalState() {
  const savedState = localStorage.getItem('pacemaker_state');
  if (savedState) {
    try {
      const parsed = JSON.parse(savedState);
      state = { ...state, ...parsed };
      // Fallback if sheet data is empty
      if (!state.sheetData || !state.sheetData.training) {
        state.sheetData = JSON.parse(JSON.stringify(FALLBACK_DATA));
      }
    } catch (e) {
      console.error('Error loading saved state:', e);
    }
  }
}

// Save state to localStorage
function saveLocalState() {
  localStorage.setItem('pacemaker_state', JSON.stringify({
    activeWeek: state.activeWeek,
    completedWorkouts: state.completedWorkouts,
    checkinHistory: state.checkinHistory,
    sheetData: state.sheetData,
    selectedVoiceName: state.selectedVoiceName
  }));
}

// Service Worker for PWA Offline mode
function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('Service worker registered successfully.'))
      .catch(err => console.log('Service worker registration failed:', err));
  }
}

// Navigation Tabs
function initTabNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const tabPanels = document.querySelectorAll('.tab-panel');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetTab = item.dataset.tab;
      
      // Update active nav
      navItems.forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');
      
      // Update active panel
      tabPanels.forEach(panel => {
        if (panel.id === `tab-${targetTab}`) {
          panel.classList.add('active');
        } else {
          panel.classList.remove('active');
        }
      });

      // Stop timers if switching away from Today tab to prevent weird audio behaviors (Removed to support running in background/viewing other menus)
      
      // Leaflet map needs invalidation after resizing containers to render correctly
      if (targetTab === 'today' && gpsLeafletMap) {
        setTimeout(() => {
          gpsLeafletMap.invalidateSize();
        }, 100);
      }
    });
  });
}

// CSV Parser Helper
function parseCSV(text) {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  if (lines.length === 0) return [];
  
  const splitCSVLine = (line) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result.map(v => v.replace(/^"|"$/g, ''));
  };

  const headers = splitCSVLine(lines[0]);
  return lines.slice(1).map(line => {
    const values = splitCSVLine(line);
    const row = {};
    headers.forEach((h, i) => {
      row[h] = values[i] || '';
    });
    return row;
  });
}

// Fetch Google Sheets Data
async function syncGoogleSheets() {
  const syncBtn = document.getElementById('sync-btn');
  syncBtn.classList.add('syncing');
  showToast('Syncing with Google Sheets...');

  try {
    const fetchPromises = Object.entries(SHEET_URLS).map(async ([key, url]) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP error fetching ${key}`);
      const csvText = await response.text();
      state.sheetData[key] = parseCSV(csvText);
    });

    await Promise.all(fetchPromises);
    saveLocalState();
    updateUI();
    showToast('Sync completed successfully!');
  } catch (err) {
    console.error('Sync failed, using offline data:', err);
    showToast('Sync failed. Using cached data.');
  } finally {
    syncBtn.classList.remove('syncing');
  }
}

// Format timers display
function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// UI Updater
function updateUI() {
  const today = new Date();
  const options = { weekday: 'long', month: 'short', day: 'numeric' };
  const dateString = today.toLocaleDateString('en-US', options);
  
  const currentDayName = today.toLocaleDateString('en-US', { weekday: 'long' });
  const dateISO = today.toISOString().split('T')[0];
  
  // Set headers
  document.getElementById('today-subtitle').textContent = `${dateString} • Week ${state.activeWeek}`;
  
  // 1. TODAY'S WORKOUT VIEW
  const trainingData = state.sheetData.training || FALLBACK_DATA.training;
  const planData = state.sheetData.plan || FALLBACK_DATA.plan;
  
  // Find workout for today
  const todayWorkout = trainingData.find(w => w.Day.toLowerCase() === currentDayName.toLowerCase()) || trainingData[0];
  
  document.getElementById('workout-name').textContent = todayWorkout['Workout Type'];
  document.getElementById('workout-desc').textContent = todayWorkout.Notes;
  document.getElementById('workout-duration').textContent = todayWorkout.Duration;
  document.getElementById('workout-pace').textContent = todayWorkout['Target Pace'] || 'N/A';
  
  // Determine progression intervals
  const activePlanWeek = planData.find(p => parseInt(p.Week) === state.activeWeek) || planData[0];
  let runInterval = todayWorkout['Run Interval'] ? parseInt(todayWorkout['Run Interval']) : 0;
  let walkInterval = todayWorkout['Walk Interval'] ? parseInt(todayWorkout['Walk Interval']) : 0;
  
  // If there's progression interval for today, parse it from active week plan
  if (todayWorkout['Workout Type'].toLowerCase().includes('run')) {
    const progressionKey = currentDayName; // e.g. "Tuesday"
    if (activePlanWeek && activePlanWeek[progressionKey]) {
      const parts = activePlanWeek[progressionKey].split(':');
      if (parts.length === 2) {
        runInterval = parseInt(parts[0]);
        walkInterval = parseInt(parts[1]);
      }
    }
  }

  // Update interval metrics text
  const intervalPreview = document.querySelector('.interval-preview-container');
  if (runInterval > 0) {
    intervalPreview.style.display = 'block';
    document.getElementById('run-interval-val').textContent = runInterval;
    document.getElementById('walk-interval-val').textContent = walkInterval;
    
    // Set timer bounds if not running
    if (!timerRunning && timerSeconds === 0) {
      timerRunMinutes = runInterval;
      timerWalkMinutes = walkInterval;
      timerSeconds = timerRunMinutes * 60;
      timerTotalDuration = timerSeconds;
      timerCurrentState = 'run';
      timerRound = 1;
      updateTimerDisplay();
    }
    document.querySelector('.timer-card').style.display = 'block';
  } else {
    intervalPreview.style.display = 'none';
    document.querySelector('.timer-card').style.display = 'none';
  }

  // Mark Completed Button state
  const completeBtn = document.getElementById('complete-workout-btn');
  if (state.completedWorkouts[dateISO]) {
    completeBtn.innerHTML = '<i class="fa-solid fa-calendar-check"></i> Completed!';
    completeBtn.classList.remove('btn-success');
    completeBtn.classList.add('btn-outline');
    completeBtn.style.borderColor = 'var(--accent-run)';
    completeBtn.style.color = 'var(--accent-run)';
  } else {
    completeBtn.innerHTML = '<i class="fa-solid fa-check-double"></i> Mark Completed';
    completeBtn.classList.add('btn-success');
    completeBtn.classList.remove('btn-outline');
    completeBtn.style.color = '';
    completeBtn.style.borderColor = '';
  }

  // 2. PROGRESSION PLAN VIEW
  const weekSelector = document.getElementById('week-selector');
  weekSelector.innerHTML = '';
  for (let i = 1; i <= 4; i++) {
    const weekCard = document.createElement('div');
    weekCard.className = `week-card ${state.activeWeek === i ? 'active' : ''}`;
    weekCard.innerHTML = `
      <h4>Week</h4>
      <div class="week-num">${i}</div>
    `;
    weekCard.addEventListener('click', () => {
      state.activeWeek = i;
      saveLocalState();
      resetWorkoutTimer();
      updateUI();
      showToast(`Switched to Week ${i}`);
    });
    weekSelector.appendChild(weekCard);
  }

  // Populate Plan Table
  const tableBody = document.getElementById('plan-table-body');
  tableBody.innerHTML = '';
  planData.forEach(row => {
    const tr = document.createElement('tr');
    if (parseInt(row.Week) === state.activeWeek) {
      tr.className = 'active';
    }
    tr.innerHTML = `
      <td>Week ${row.Week}</td>
      <td>${row.Tuesday || '-'}</td>
      <td>${row.Wednesday || '-'}</td>
      <td>${row.Thursday || '-'}</td>
      <td>${row.Saturday || '-'}</td>
      <td>${row.Sunday || '-'}</td>
    `;
    tableBody.appendChild(tr);
  });

  // 3. STRENGTH & MOBILITY VIEW
  const strengthData = state.sheetData.strength || FALLBACK_DATA.strength;
  const strengthContainer = document.getElementById('exercise-list-container');
  strengthContainer.innerHTML = '';
  strengthData.forEach(ex => {
    const div = document.createElement('div');
    div.className = 'exercise-card';
    div.innerHTML = `
      <div class="exercise-info">
        <h4>${ex.Exercise}</h4>
        <p>${ex.Sets} sets</p>
      </div>
      <span class="exercise-badge">${ex['Reps/Duration']}</span>
    `;
    strengthContainer.appendChild(div);
  });

  // 4. CHECK-IN LOGS HISTORY
  const logsHistory = document.getElementById('logs-history');
  logsHistory.innerHTML = '';
  if (state.checkinHistory.length === 0) {
    logsHistory.innerHTML = '<p class="text-muted text-center py-4">No check-ins logged yet.</p>';
  } else {
    // Show latest logs first
    const sortedHistory = [...state.checkinHistory].reverse();
    sortedHistory.forEach(log => {
      const item = document.createElement('div');
      item.className = 'log-item';
      
      const dateFormatted = new Date(log.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      
      item.innerHTML = `
        <div class="log-item-header">
          <span class="log-date">${dateFormatted}</span>
          <span class="log-weight">${log.weight} kg</span>
        </div>
        <div class="log-grid">
          <div class="log-detail-box">
            <span class="log-detail-lbl">Runs</span>
            <span class="log-detail-val">${log.runs} / 5</span>
          </div>
          <div class="log-detail-box">
            <span class="log-detail-lbl">Longest</span>
            <span class="log-detail-val">${log.longest}m</span>
          </div>
          <div class="log-detail-box">
            <span class="log-detail-lbl">Sleep</span>
            <span class="log-detail-val">${log.sleep}h</span>
          </div>
          <div class="log-detail-box">
            <span class="log-detail-lbl">Foot Pain</span>
            <span class="log-detail-val">${log.footPain}/10</span>
          </div>
          <div class="log-detail-box">
            <span class="log-detail-lbl">Knee Pain</span>
            <span class="log-detail-val">${log.kneePain}/10</span>
          </div>
          <div class="log-detail-box">
            <span class="log-detail-lbl">Energy</span>
            <span class="log-detail-val">${log.energy}/10</span>
          </div>
        </div>
      `;
      logsHistory.appendChild(item);
    });
  }

  // 5. TARGETS DASHBOARD
  const targetsData = state.sheetData.targets || FALLBACK_DATA.targets;
  const targetsContainer = document.getElementById('targets-container');
  targetsContainer.innerHTML = '';
  
  // Link Targets to latest Check-In log
  const latestLog = state.checkinHistory[state.checkinHistory.length - 1];

  targetsData.forEach(target => {
    let currentVal = target.Current;
    let goalVal = target['End of Week 4 Goal'];

    // Dynamically override current metric values if the user has logged check-ins
    if (latestLog) {
      if (target.Metric.toLowerCase() === 'weight') {
        currentVal = `${latestLog.weight} kg`;
      } else if (target.Metric.toLowerCase().includes('run')) {
        currentVal = `${latestLog.runs} runs`;
      } else if (target.Metric.toLowerCase().includes('pain') && target.Metric.toLowerCase().includes('foot')) {
        currentVal = latestLog.footPain > 0 ? `Pain Level ${latestLog.footPain}/10` : 'None';
      } else if (target.Metric.toLowerCase().includes('pain') && target.Metric.toLowerCase().includes('knee')) {
        currentVal = latestLog.kneePain > 0 ? `Pain Level ${latestLog.kneePain}/10` : 'None';
      } else if (target.Metric.toLowerCase().includes('longest') || target.Metric.toLowerCase().includes('continuous')) {
        currentVal = `${latestLog.longest} min longest`;
      }
    }

    const card = document.createElement('div');
    card.className = 'target-card';
    card.innerHTML = `
      <div class="target-info">
        <h3>${target.Metric}</h3>
        <span class="target-meta">Goal: ${goalVal}</span>
      </div>
      <div class="target-values">
        <div class="target-progress-lbl">Logged</div>
        <div class="target-actual">${currentVal}</div>
      </div>
    `;
    targetsContainer.appendChild(card);
  });
}

// Initialize sliders to update values in view
function initSliders() {
  const setupSlider = (sliderId, valId, unit = '') => {
    const slider = document.getElementById(sliderId);
    const valueDisp = document.getElementById(valId);
    if (slider && valueDisp) {
      slider.addEventListener('input', () => {
        valueDisp.textContent = slider.value + unit;
      });
    }
  };
  
  setupSlider('input-foot-pain', 'foot-pain-val');
  setupSlider('input-knee-pain', 'knee-pain-val');
  setupSlider('input-energy', 'energy-val');
}

// Text-to-Speech Engine with browser lockup fixes
function speak(text) {
  if ('speechSynthesis' in window) {
    try {
      // Chrome/Safari fix: Resume if stuck in paused state
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      
      window.speechSynthesis.cancel();
      
      // Short delay lets the cancel request clear the queue to prevent race conditions
      setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        
        // Find selected voice or fallback to best English voice
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          let selectedVoice = null;
          if (state.selectedVoiceName) {
            selectedVoice = voices.find(v => v.name === state.selectedVoiceName);
          }
          if (!selectedVoice) {
            // Find standard English voice fallback
            const enVoices = voices.filter(v => v.lang.startsWith('en') || v.lang.startsWith('EN'));
            const premiumNames = ['google uk english female', 'samantha', 'google us english', 'microsoft zira', 'siri', 'natural', 'premium'];
            for (const name of premiumNames) {
              selectedVoice = enVoices.find(v => v.name.toLowerCase().includes(name));
              if (selectedVoice) break;
            }
            if (!selectedVoice && enVoices.length > 0) {
              selectedVoice = enVoices[0];
            }
          }
          if (selectedVoice) {
            utterance.voice = selectedVoice;
          }
        }
        
        window.speechSynthesis.speak(utterance);
      }, 60);
    } catch (e) {
      console.warn('Speech synthesis error: ', e);
    }
  }
}

// Populate dropdown select with all English voices
function populateVoiceList() {
  if (!('speechSynthesis' in window)) return;
  
  const voiceSelect = document.getElementById('voice-select');
  if (!voiceSelect) return;
  
  const voices = window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('en') || v.lang.startsWith('EN'));
  
  // Save current selection to restore
  const currentSelect = voiceSelect.value || state.selectedVoiceName;
  
  voiceSelect.innerHTML = '<option value="">Default System Voice</option>';
  
  voices.forEach((voice, index) => {
    const option = document.createElement('option');
    option.value = voice.name;
    option.textContent = `Voice ${index + 1}`;
    if (voice.name === currentSelect) {
      option.selected = true;
    }
    voiceSelect.appendChild(option);
  });
}

// Preload voices cache immediately on file parse
if ('speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
      populateVoiceList();
    };
  }
}


// Synthesizer Audio Warning for Transitions
function playBeep(frequency, duration) {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.error('Audio beep failed:', e);
  }
}

// Timer Controls
function updateTimerDisplay() {
  const display = document.getElementById('timer-display');
  display.textContent = formatTime(timerSeconds);
  
  const progressBar = document.getElementById('timer-progress');
  const percent = timerTotalDuration > 0 ? (timerSeconds / timerTotalDuration) * 100 : 0;
  progressBar.style.width = `${percent}%`;
}

function startWorkoutTimer() {
  if (timerRunning) return;
  
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  } catch(e) {}
  
  // Check if we are starting a fresh workout round
  const isFreshStart = (timerSeconds === timerRunMinutes * 60 && timerRound === 1 && timerCurrentState === 'run');
  
  if (isFreshStart) {
    runPreStartCountdown();
  } else {
    runActiveTimer();
  }
}

function runPreStartCountdown() {
  timerRunning = true;
  document.getElementById('timer-start').innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
  document.getElementById('timer-reset').disabled = false;
  document.getElementById('timer-state').textContent = 'Get Ready';
  
  // Warm up and start GPS tracking fresh during the countdown preparation
  startGpsTracking(false, true);

  let count = 3;
  document.getElementById('timer-display').textContent = count;
  speak("Three");
  
  const tick = () => {
    count--;
    if (count > 0) {
      document.getElementById('timer-display').textContent = count;
      speak(count.toString());
      preStartTimerId = setTimeout(tick, 1000);
    } else {
      document.getElementById('timer-display').textContent = "GO!";
      speak("Go!");
      if (navigator.vibrate) {
        navigator.vibrate(300);
      }
      playBeep(880, 0.3);
      
      preStartTimerId = setTimeout(() => {
        preStartTimerId = null;
        runActiveTimer(true); // pass true to announce the run start immediately after GO
      }, 800);
    }
  };
  
  preStartTimerId = setTimeout(tick, 1000);
}

function runActiveTimer(announceStart = false, isTransition = false) {
  timerRunning = true;
  document.getElementById('timer-start').innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
  document.getElementById('timer-reset').disabled = false;
  
  const card = document.querySelector('.timer-card');
  card.classList.remove('run-active', 'walk-active');
  card.classList.add(timerCurrentState === 'run' ? 'run-active' : 'walk-active');
  
  document.getElementById('timer-state').textContent = timerCurrentState === 'run' ? 'Running' : 'Walking';
  document.getElementById('timer-rounds').textContent = `Round ${timerRound}`;
  updateTimerDisplay();
  
  // Link GPS tracking: Resume tracking silently so it doesn't talk over the countdown voice
  startGpsTracking(true, true);
  
  if (announceStart) {
    speak(`Run for ${timerRunMinutes} minutes.`);
  } else if (!isTransition && !preStartTimerId) {
    speak(`Resuming workout.`);
  }

  // Set the target completion timestamp
  timerTargetTime = Date.now() + (timerSeconds * 1000);

  // Keep track of which second alerts we have already triggered in this interval to prevent repeat speaks on lag
  let voiced10s = false;
  let beeped3 = false;
  let beeped2 = false;
  let beeped1 = false;

  clearInterval(workoutTimer); // Ensure any old interval is cleared
  workoutTimer = setInterval(() => {
    const now = Date.now();
    const remaining = Math.max(0, Math.round((timerTargetTime - now) / 1000));
    
    if (remaining !== timerSeconds) {
      timerSeconds = remaining;
      updateTimerDisplay();
      
      // Voice Coach warning at 10s
      if (timerSeconds === 10 && !voiced10s) {
        speak('Ten seconds remaining.');
        voiced10s = true;
      }

      // Beep in last 3 seconds of interval
      if (timerSeconds === 3 && !beeped3) {
        playBeep(440, 0.1); 
        beeped3 = true;
      }
      if (timerSeconds === 2 && !beeped2) {
        playBeep(440, 0.1); 
        beeped2 = true;
      }
      if (timerSeconds === 1 && !beeped1) {
        playBeep(440, 0.1); 
        beeped1 = true;
      }
    }

    if (timerSeconds <= 0) {
      clearInterval(workoutTimer);
      
      playBeep(880, 0.55);
      
      if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
      
      if (timerCurrentState === 'run') {
        timerCurrentState = 'walk';
        timerSeconds = timerWalkMinutes * 60;
        speak(`Time to walk. Walk for ${timerWalkMinutes} minutes.`);
        showToast('Time to Walk!');
      } else {
        timerCurrentState = 'run';
        timerSeconds = timerRunMinutes * 60;
        timerRound++;
        speak(`Pick up the pace. Run for ${timerRunMinutes} minutes.`);
        showToast('Pick up the Running pace!');
      }
      
      timerTotalDuration = timerSeconds;
      card.classList.remove('run-active', 'walk-active');
      card.classList.add(timerCurrentState === 'run' ? 'run-active' : 'walk-active');
      document.getElementById('timer-state').textContent = timerCurrentState === 'run' ? 'Running' : 'Walking';
      document.getElementById('timer-rounds').textContent = `Round ${timerRound}`;
      updateTimerDisplay();
      
      // Immediately start the next interval recursively so the target time resets
      runActiveTimer(false, true);
    }
  }, 250);
}

function pauseWorkoutTimer() {
  if (preStartTimerId) {
    clearTimeout(preStartTimerId);
    preStartTimerId = null;
  }
  clearInterval(workoutTimer);
  timerRunning = false;
  document.getElementById('timer-start').innerHTML = '<i class="fa-solid fa-play"></i> Resume';
  document.getElementById('timer-state').textContent = 'Paused';
  speak('Timer paused.');
  
  // Link GPS tracking: Pause tracking silently
  pauseGpsTracking(true);
}

function resetWorkoutTimer() {
  if (preStartTimerId) {
    clearTimeout(preStartTimerId);
    preStartTimerId = null;
  }
  clearInterval(workoutTimer);
  timerRunning = false;
  timerSeconds = timerRunMinutes * 60;
  timerTotalDuration = timerSeconds;
  timerCurrentState = 'run';
  timerRound = 1;
  
  const card = document.querySelector('.timer-card');
  card.classList.remove('run-active', 'walk-active');
  
  document.getElementById('timer-start').innerHTML = '<i class="fa-solid fa-play"></i> Start';
  document.getElementById('timer-state').textContent = 'Ready';
  document.getElementById('timer-rounds').textContent = 'Round 1';
  document.getElementById('timer-reset').disabled = true;
  updateTimerDisplay();
  
  // Link GPS tracking: Stop and reset GPS stats without saving to check-in log
  stopGpsTracking(false);
}


// Stretch/Stopwatch Timer
function startStretchTimer(seconds) {
  clearInterval(stretchTimer);
  stretchSeconds = seconds;
  document.getElementById('stretch-display').textContent = formatTime(stretchSeconds);
  stretchRunning = true;
  speak(`Start stretching.`);
  
  stretchTimer = setInterval(() => {
    if (stretchSeconds > 0) {
      stretchSeconds--;
      document.getElementById('stretch-display').textContent = formatTime(stretchSeconds);
    } else {
      clearInterval(stretchTimer);
      stretchRunning = false;
      playBeep(660, 0.4);
      if (navigator.vibrate) {
        navigator.vibrate(300);
      }
      speak('Stretch complete.');
      showToast('Stretch Complete!');
    }
  }, 1000);
}

// GPS Geolocation Calculations (Haversine Formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Initialize Leaflet Map
function initMap() {
  if (gpsLeafletMap) return;
  
  gpsLeafletMap = L.map('gps-map', {
    zoomControl: true,
    dragging: true
  }).setView([0, 0], 2);
  
  // Use a premium Dark Tile layer fitting the app's aesthetic
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    maxZoom: 20
  }).addTo(gpsLeafletMap);
}

// Start watching location changes
function startGpsTracking(isResume = false, silent = false) {
  if (!('geolocation' in navigator)) {
    showToast('GPS is not supported by your browser.');
    return;
  }
  
  // Clear any existing watcher to avoid leaking watcher instances
  if (gpsWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }
  
  initMap();
  
  gpsTrackingActive = true;
  
  if (!isResume) {
    gpsStartTime = Date.now();
    gpsDistance = 0.0;
    gpsPath = [];
    gpsJustResumed = false;
    document.getElementById('gps-distance').textContent = '0.00';
    document.getElementById('gps-pace').textContent = '--:-- /km';
    
    // Clean old markers from map
    if (gpsUserMarker && gpsLeafletMap) { gpsLeafletMap.removeLayer(gpsUserMarker); gpsUserMarker = null; }
    if (gpsPathPolyline && gpsLeafletMap) { gpsLeafletMap.removeLayer(gpsPathPolyline); gpsPathPolyline = null; }
  } else {
    gpsJustResumed = true; // Flag to skip distance calculation on first point to avoid line jumps
  }
  

  
  document.getElementById('gps-status').innerHTML = '<i class="fa-solid fa-location-crosshairs text-success"></i> Tracking';
  
  if (!silent) {
    speak(isResume ? 'GPS tracking resumed.' : 'GPS tracking activated. Have a great run!');
    showToast(isResume ? 'GPS tracking resumed.' : 'GPS tracking started.');
  }

  gpsWatchId = navigator.geolocation.watchPosition(onGpsSuccess, onGpsError, {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 0
  });
}

// Pause watching location changes without resetting logs
function pauseGpsTracking(silent = false) {
  if (gpsWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }
  
  gpsTrackingActive = false;
  

  
  document.getElementById('gps-status').innerHTML = '<i class="fa-solid fa-circle-pause text-warning"></i> Paused';
  
  if (!silent) {
    speak('GPS tracking paused.');
    showToast('GPS tracking paused.');
  }
}

// Stop geolocation watcher and optionally save run to check-in log
function stopGpsTracking(isFinished = true) {
  if (gpsWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }
  
  gpsTrackingActive = false;
  

  
  document.getElementById('gps-status').innerHTML = '<i class="fa-solid fa-location-dot"></i> Inactive';
  
  if (isFinished) {
    speak(`GPS tracking completed. You ran ${gpsDistance.toFixed(2)} kilometers.`);
    showToast('GPS tracking completed.');

    // If they completed a significant run, auto-populate the Check-In Form
    if (gpsDistance > 0.05) {
      const elapsedMinutes = Math.round((Date.now() - gpsStartTime) / 60000);
      
      // Auto-fill Check-In values
      document.getElementById('input-longest').value = elapsedMinutes > 0 ? elapsedMinutes : 1;
      
      // Suggest runs completed
      const currentCompleted = state.checkinHistory.length > 0 
        ? state.checkinHistory[state.checkinHistory.length - 1].runs 
        : 0;
      document.getElementById('input-runs').value = currentCompleted + 1;
      
      showToast('Run logged! Check-in form prefilled.');
      
      // Automatically switch tabs to the Check-In tab
      setTimeout(() => {
        document.querySelector('[data-tab="log"]').click();
      }, 1200);
    }
  } else {
    // Just clear stats and map
    gpsDistance = 0.0;
    gpsPath = [];
    document.getElementById('gps-distance').textContent = '0.00';
    document.getElementById('gps-pace').textContent = '--:-- /km';
    if (gpsUserMarker && gpsLeafletMap) { gpsLeafletMap.removeLayer(gpsUserMarker); gpsUserMarker = null; }
    if (gpsPathPolyline && gpsLeafletMap) { gpsLeafletMap.removeLayer(gpsPathPolyline); gpsPathPolyline = null; }
  }
}

// Geolocation coordinate success handler
function onGpsSuccess(position) {
  const lat = position.coords.latitude;
  const lng = position.coords.longitude;
  const accuracy = position.coords.accuracy;
  
  // Ignore coordinates with poor accuracy (more than 25 meters margin) to prevent jumps
  if (accuracy > 25) {
    console.warn('GPS signal accuracy too poor: ', accuracy);
    return;
  }
  
  const currentCoord = { lat, lng, timestamp: position.timestamp };
  
  if (gpsPath.length > 0) {
    if (gpsJustResumed) {
      gpsJustResumed = false; // Capture starting coordinates after resume silently without drawing lines
    } else {
      const lastCoord = gpsPath[gpsPath.length - 1];
      const segmentDist = calculateDistance(lastCoord.lat, lastCoord.lng, lat, lng);
      
      // Ignore updates that are too micro to prevent noise
      if (segmentDist > 0.002) { 
        gpsDistance += segmentDist;
      }
    }
  }
  
  gpsPath.push(currentCoord);
  
  // Update UI Stats
  document.getElementById('gps-distance').textContent = gpsDistance.toFixed(2);
  
  const elapsedSeconds = (Date.now() - gpsStartTime) / 1000;
  if (gpsDistance > 0.01) {
    const totalMinutes = elapsedSeconds / 60;
    const paceMinPerKm = totalMinutes / gpsDistance;
    
    const paceMins = Math.floor(paceMinPerKm);
    const paceSecs = Math.floor((paceMinPerKm - paceMins) * 60);
    document.getElementById('gps-pace').textContent = `${paceMins}:${paceSecs.toString().padStart(2, '0')} /km`;
  } else {
    document.getElementById('gps-pace').textContent = '--:-- /km';
  }

  // Update Map Visuals
  if (gpsLeafletMap) {
    gpsLeafletMap.setView([lat, lng], 16);
    
    // User current dot marker
    if (!gpsUserMarker) {
      gpsUserMarker = L.circleMarker([lat, lng], {
        radius: 8,
        color: '#22c55e',
        fillColor: '#22c55e',
        fillOpacity: 0.9,
        weight: 2
      }).addTo(gpsLeafletMap);
    } else {
      gpsUserMarker.setLatLng([lat, lng]);
    }
    
    // Polyline route track path
    if (!gpsPathPolyline) {
      gpsPathPolyline = L.polyline([], {
        color: '#f97316',
        weight: 4,
        opacity: 0.85
      }).addTo(gpsLeafletMap);
    }
    gpsPathPolyline.addLatLng([lat, lng]);
  }
}

function onGpsError(err) {
  console.warn('Geolocation Error: ', err.message);
  showToast('Weak GPS signal. Trying to reconnect...');
}

// Event Listeners
function initEventListeners() {
  // Sync button
  document.getElementById('sync-btn').addEventListener('click', syncGoogleSheets);



  // Mark workout complete (linked to GPS and Timer controls)
  document.getElementById('complete-workout-btn').addEventListener('click', () => {
    const dateISO = new Date().toISOString().split('T')[0];
    if (state.completedWorkouts[dateISO]) {
      delete state.completedWorkouts[dateISO];
      showToast('Workout marked as incomplete.');
    } else {
      state.completedWorkouts[dateISO] = true;
      playBeep(523.25, 0.3); // C5 note
      speak('Congratulations on completing today\'s workout!');
      showToast('Congrats on completing today\'s workout!');
      
      // Stop GPS and save run stats if any GPS tracking occurred
      if (gpsTrackingActive || gpsDistance > 0) {
        stopGpsTracking(true);
      }
      resetWorkoutTimer();
    }
    saveLocalState();
    updateUI();
  });

  // Timer button controls
  document.getElementById('timer-start').addEventListener('click', () => {
    if (timerRunning) {
      pauseWorkoutTimer();
    } else {
      startWorkoutTimer();
    }
  });

  document.getElementById('timer-reset').addEventListener('click', resetWorkoutTimer);

  // Stretch triggers
  document.getElementById('stretch-30').addEventListener('click', () => {
    startStretchTimer(30);
  });
  document.getElementById('stretch-60').addEventListener('click', () => {
    startStretchTimer(60);
  });
  document.getElementById('stretch-start').addEventListener('click', () => {
    if (stretchRunning) {
      clearInterval(stretchTimer);
      stretchRunning = false;
      document.getElementById('stretch-start').innerHTML = '<i class="fa-solid fa-play"></i>';
    } else {
      startStretchTimer(stretchSeconds);
      document.getElementById('stretch-start').innerHTML = '<i class="fa-solid fa-pause"></i>';
    }
  });

  // Submit Check-In Form
  document.getElementById('checkin-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const weight = parseFloat(document.getElementById('input-weight').value);
    const sleep = parseFloat(document.getElementById('input-sleep').value);
    const runs = parseInt(document.getElementById('input-runs').value);
    const longest = parseInt(document.getElementById('input-longest').value);
    const footPain = parseInt(document.getElementById('input-foot-pain').value);
    const kneePain = parseInt(document.getElementById('input-knee-pain').value);
    const energy = parseInt(document.getElementById('input-energy').value);
    
    const newLog = {
      date: new Date().toISOString(),
      weight,
      sleep,
      runs,
      longest,
      footPain,
      kneePain,
      energy
    };

    state.checkinHistory.push(newLog);
    saveLocalState();
    updateUI();
    
    // Clear inputs
    document.getElementById('checkin-form').reset();
    document.getElementById('foot-pain-val').textContent = '3';
    document.getElementById('knee-pain-val').textContent = '2';
    document.getElementById('energy-val').textContent = '7';

    // Slide to Targets View to show updated metrics
    document.querySelector('[data-tab="targets"]').click();
    speak('Check in saved successfully.');
    showToast('Check-in saved! Targets updated.');
  });

  // Voice Select listener
  const voiceSelect = document.getElementById('voice-select');
  if (voiceSelect) {
    voiceSelect.addEventListener('change', () => {
      state.selectedVoiceName = voiceSelect.value;
      saveLocalState();
      showToast(`Coach voice updated!`);
    });
  }

  // Voice Test listener
  const voiceTestBtn = document.getElementById('voice-test-btn');
  if (voiceTestBtn) {
    voiceTestBtn.addEventListener('click', () => {
      speak("Hi, I am your PaceMaker coach. Let's get running!");
    });
  }

  // Force a UI catch-up when returning to the app from lock screen/background
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (timerRunning) {
        updateTimerDisplay();
      }
      if (gpsLeafletMap) {
        setTimeout(() => {
          gpsLeafletMap.invalidateSize();
        }, 100);
      }
    }
  });
}

// Toast Helper
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}
