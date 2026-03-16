// --- File processing and simplification ---
const fileInput = document.getElementById('fileInput');
const processBtn = document.getElementById('processBtn');
const downloadBtn = document.getElementById('downloadBtn');
const outputEl = document.getElementById('output');
const progressEl = document.getElementById('progress');
const doSimplifyEl = document.getElementById('doSimplify');
const showAnalysisEl = document.getElementById('showAnalysis');

processBtn.addEventListener('click', processFile);
downloadBtn.addEventListener('click', downloadSimplified);

function setProgress(msg) {
  progressEl.textContent = msg || '';
}

function processFile() {
  const file = fileInput.files && fileInput.files[0];
  if (!file) {
    alert('Please choose a text file (.txt or .md) to process.');
    return;
  }

  setProgress('Reading file...');
  const reader = new FileReader();
  reader.onload = () => {
    const text = reader.result;
    setProgress('Analyzing text...');
    const analysis = analyzeText(text);

    let simplified = text;
    if (doSimplifyEl && doSimplifyEl.checked) {
      setProgress('Simplifying text...');
      simplified = simplifyText(text);
    }

    renderOutput({ original: text, simplified, analysis });
    setProgress('Done');
    downloadBtn.disabled = false;
  };
  reader.onerror = () => {
    setProgress('Error reading file');
    alert('Could not read file.');
  };
  reader.readAsText(file, 'UTF-8');
}

function renderOutput({ original, simplified, analysis }) {
  outputEl.innerHTML = '';

  const origLabel = document.createElement('h3');
  origLabel.textContent = 'Original Text';
  outputEl.appendChild(origLabel);

  const origArea = document.createElement('textarea');
  origArea.className = 'result';
  origArea.value = original;
  outputEl.appendChild(origArea);

  const simpLabel = document.createElement('h3');
  simpLabel.textContent = 'Simplified Text';
  outputEl.appendChild(simpLabel);

  const simpArea = document.createElement('textarea');
  simpArea.className = 'result';
  simpArea.value = simplified;
  simpArea.id = 'simplifiedText';
  outputEl.appendChild(simpArea);

  if (showAnalysisEl && showAnalysisEl.checked) {
    const anLabel = document.createElement('h3');
    anLabel.textContent = 'Analysis';
    outputEl.appendChild(anLabel);

    const ul = document.createElement('div');
    ul.innerHTML = `
      <div><strong>Words:</strong> ${analysis.words}</div>
      <div><strong>Characters:</strong> ${analysis.chars}</div>
      <div><strong>Sentences:</strong> ${analysis.sentences}</div>
      <div><strong>Estimated reading time:</strong> ${analysis.readingTime} min</div>
      <div><strong>Reading ease (approx):</strong> ${analysis.flesch.toFixed(1)}</div>
    `;
    outputEl.appendChild(ul);
  }
}

function downloadSimplified() {
  const simpArea = document.getElementById('simplifiedText');
  if (!simpArea) return;
  const blob = new Blob([simpArea.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'simplified.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// --- Analysis helpers ---
function analyzeText(text) {
  const chars = text.length;
  const words = (text.match(/\b[\w'-]+\b/g) || []).length;
  const sentences = (text.match(/[.!?]+/g) || []).length || Math.max(1, Math.round(words / 15));
  const readingTime = Math.max(1, Math.round((words / 200) * 10) / 10);

  // Flesch Reading Ease (approx) = 206.835 - 1.015*(words/sentences) - 84.6*(syllables/words)
  const syllables = countSyllablesInText(text);
  const flesch = 206.835 - 1.015 * (words / Math.max(1, sentences)) - 84.6 * (syllables / Math.max(1, words));

  return { chars, words, sentences, readingTime, flesch };
}

function countSyllablesInText(text) {
  const words = (text.toLowerCase().match(/\b[a-z']+\b/g) || []);
  let count = 0;
  for (const w of words) count += countSyllables(w);
  return count;
}

function countSyllables(word) {
  // Simple heuristic syllable counter
  word = word.toLowerCase();
  if (word.length <= 3) return 1;
  const vowels = 'aeiouy';
  let sylls = 0;
  let prevWasVowel = false;
  for (let i = 0; i < word.length; i++) {
    const isV = vowels.indexOf(word[i]) >= 0;
    if (isV && !prevWasVowel) {
      sylls++;
      prevWasVowel = true;
    } else if (!isV) {
      prevWasVowel = false;
    }
  }
  // remove silent e
  if (word.endsWith('e')) sylls = Math.max(1, sylls - 1);
  return sylls || 1;
}

// --- Simplification ---
function simplifyText(text) {
  // Basic heuristic simplifier: split into sentences, replace complex words, break long sentences
  const replacements = {
    'utilize': 'use',
    'commence': 'start',
    'cease': 'stop',
    'approximately': 'about',
    'subsequently': 'then',
    'endeavour': 'try',
    'endeavor': 'try',
    'prior to': 'before',
    'in order to': 'to'
  };

  const sentences = text.split(/(?<=[.!?])\s+/);
  const out = [];
  for (let s of sentences) {
    s = s.replace(/\(.*?\)/g, ''); // remove parentheticals
    for (const [k, v] of Object.entries(replacements)) {
      const re = new RegExp('\\b' + k + '\\b', 'gi');
      s = s.replace(re, v);
    }
    // If sentence too long, split on commas into bullets
    if ((s.match(/,/g) || []).length >= 2 || s.length > 200) {
      const parts = s.split(/,\s*/).map(p => p.trim()).filter(Boolean);
      if (parts.length > 1) {
        out.push(parts.map(p => p + '.').join('\n- '));
        continue;
      }
    }
    out.push(s.trim());
  }

  const result = out.join('\n\n');
  return result;
}

// --- Audio / Wellness module ---
const tracks = [
  { name: 'Soft flute (mixkit)', url: 'https://assets.mixkit.co/sfx/preview/mixkit-soft-flute-meditation-2487.mp3' },
  { name: 'Calm ambient (mixkit)', url: 'https://assets.mixkit.co/sfx/preview/mixkit-calm-ambient-1226.mp3' },
  { name: 'Ocean waves (free)', url: 'https://cdn.pixabay.com/download/audio/2022/02/12/audio_2fd1c0a265.mp3?filename=ocean-waves-6282.mp3' }
];

const trackSelect = document.getElementById('trackSelect');
const playBtn = document.getElementById('playBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const volumeEl = document.getElementById('volume');

let audio = new Audio();
audio.crossOrigin = 'anonymous';
audio.loop = true;
audio.volume = parseFloat(volumeEl.value || 0.8);

function populateTracks() {
  for (const t of tracks) {
    const opt = document.createElement('option');
    opt.value = t.url;
    opt.textContent = t.name;
    trackSelect.appendChild(opt);
  }
}

populateTracks();

playBtn.addEventListener('click', () => {
  const url = trackSelect.value || tracks[0].url;
  if (audio.src !== url) audio.src = url;
  audio.play().catch(e => console.warn('Playback failed:', e));
});
pauseBtn.addEventListener('click', () => audio.pause());
stopBtn.addEventListener('click', () => { audio.pause(); audio.currentTime = 0; });
volumeEl.addEventListener('input', () => { audio.volume = parseFloat(volumeEl.value); });

// Expose minimal API for legacy buttons (if present)
function playChant() {
  // Backwards compatibility: play first track
  trackSelect.selectedIndex = 0;
  playBtn.click();
}

