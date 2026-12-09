import { fetchDictionaryData } from '../services/dictionaryApi.js';
import { speakText } from '../utils/tts.js';

const inputEl = document.getElementById("input");
const infoTextEl = document.getElementById("info-text");
const meaningContainerEl = document.getElementById("meaning-container");
const titleEl = document.getElementById("title");
const phoneticEl = document.getElementById("phonetic");
const partOfSpeechEl = document.getElementById("part-of-speech");
const meaningEl = document.getElementById("meaning");
const exampleEl = document.getElementById("example");
const audioEl = document.getElementById("audio");
const audioGroupEl = document.getElementById("audio-group");
const historyListEl = document.getElementById("history-list");
const historyPanelEl = document.getElementById("history-panel");
const speakBtn = document.getElementById("speak-btn");

const searchContainer = document.querySelector('.ai-search-container');
const searchHistory = [];
let latestSearch = 0;

async function handleSearch(word) {
  if (!word) return;
  const search = ++latestSearch;
  searchContainer.style.marginTop = '2rem';
  searchContainer.querySelector('h1').style.display = 'none';
  searchContainer.querySelector('p.text-muted').style.display = 'none';
  audioEl.pause();
  audioEl.removeAttribute('src');
  audioEl.load();
  audioGroupEl.style.display = 'none';
  meaningContainerEl.style.display = 'none';
  infoTextEl.style.display = 'block';
  infoTextEl.textContent = `Searching for “${word}”…`;

  try {
    const entries = await fetchDictionaryData(word);
    if (search !== latestSearch) return;

    const entry = entries?.[0];
    const meaning = entry?.meanings?.[0];
    const definition = meaning?.definitions?.[0];
    titleEl.textContent = entry?.word || word;
    phoneticEl.textContent = entry?.phonetic || entry?.phonetics?.find(p => p.text)?.text || '';
    partOfSpeechEl.textContent = meaning?.partOfSpeech || '';
    meaningEl.textContent = definition?.definition || 'No definition found for this word.';
    exampleEl.textContent = definition?.example ? `“${definition.example}”` :
      definition ? 'No example available.' : 'Try checking the spelling and searching again.';
    speakBtn.style.display = definition && 'speechSynthesis' in window ? 'flex' : 'none';

    const audio = entry?.phonetics?.find(p => p.audio)?.audio;
    if (audio) {
      audioEl.src = audio;
      audioGroupEl.style.display = 'block';
    }

    infoTextEl.style.display = 'none';
    meaningContainerEl.style.display = 'block';
    addToHistory(word);
  } catch (error) {
    if (search !== latestSearch) return;
    console.error(error);
    infoTextEl.textContent = 'Could not reach the dictionary. Try again in a moment.';
  }
}

audioEl.addEventListener('error', () => {
  audioGroupEl.style.display = 'none';
});

function addToHistory(word) {
  const normalised = word.toLowerCase().trim();
  if (!searchHistory.includes(normalised)) {
    searchHistory.unshift(normalised);
    // Keep only last 10
    if (searchHistory.length > 10) searchHistory.pop();
    renderHistory();
  }
}

function renderHistory() {
  if (!historyListEl) return;
  historyListEl.innerHTML = "";
  // Fix #1: Show the history panel once there are items
  if (historyPanelEl) historyPanelEl.style.display = searchHistory.length ? "block" : "none";
  
  searchHistory.forEach(word => {
    const li = document.createElement("li");
    li.textContent = word;
    li.addEventListener('click', () => {
      inputEl.value = word;
      handleSearch(word);
    });
    historyListEl.appendChild(li);
  });
}

inputEl.addEventListener("keyup", (e) => {
  if (e.target.value && e.key === "Enter") {
    handleSearch(e.target.value.trim());
  }
});

speakBtn.addEventListener("click", () => {
  speakText(titleEl.innerText, meaningEl.innerText);
});
