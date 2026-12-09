import packs from '../../data/listening.js';
import { profileStorageKey } from '../services/SessionManager.js';
import { normalizeWord } from '../services/WordbookService.js';

const library = document.getElementById('listening-library');
const libraryTitle = document.getElementById('pack-title');
const list = document.getElementById('listening-packs');
const template = document.getElementById('listening-pack');
const round = document.getElementById('listening-round');
const step = document.getElementById('listening-step');
const title = document.getElementById('listening-title');
const clue = document.getElementById('listening-clue');
const audio = document.getElementById('listening-audio');
const audioStatus = document.getElementById('listening-audio-status');
const form = document.getElementById('listening-form');
const answer = document.getElementById('listening-answer');
const feedback = document.getElementById('listening-feedback');
const transcript = document.getElementById('listening-transcript');
const next = document.getElementById('listening-next');
const player = new Audio();
player.preload = 'none';

let pack;
let index = 0;
let score = 0;
let playback = 0;

function getResults() {
    try {
        return JSON.parse(localStorage.getItem(profileStorageKey('englisho_listening'))) || {};
    } catch {
        return {};
    }
}

function renderPacks() {
    const results = getResults();
    list.replaceChildren();
    for (const item of packs) {
        const card = template.content.cloneNode(true);
        card.querySelector('h3').textContent = item.title;
        const best = results[item.id];
        card.querySelector('p').textContent = best === undefined
            ? `${item.sentences.length} sentences`
            : `Best score: ${best} of ${item.sentences.length}`;
        const button = card.querySelector('button');
        button.setAttribute('aria-label', `Start ${item.title}`);
        button.addEventListener('click', () => {
            pack = item;
            index = score = 0;
            library.hidden = true;
            round.hidden = false;
            showSentence();
        });
        list.append(card);
    }
}

function sentenceText(sentence, word) {
    const separator = /^[.!?,]/.test(sentence.after) ? '' : ' ';
    return `${sentence.before} ${word}${separator}${sentence.after}`;
}

function stopAudio() {
    playback += 1;
    player.pause();
}

async function play(rate) {
    const request = ++playback;
    player.currentTime = 0;
    player.playbackRate = rate;
    audioStatus.textContent = 'Playing sentence…';
    try {
        await player.play();
    } catch {
        if (request === playback) {
            audioStatus.textContent = 'Could not play the audio. Try again or use the transcript.';
        }
    }
}

player.addEventListener('ended', () => {
    audioStatus.textContent = '';
});
player.addEventListener('error', () => {
    if (!audio.hidden && !round.hidden) {
        audioStatus.textContent = 'Could not play the audio. Try again or use the transcript.';
    }
});

function showSentence() {
    const sentence = pack.sentences[index];
    step.textContent = `${pack.title} · Sentence ${index + 1} of ${pack.sentences.length}`;
    title.textContent = 'Find the missing word';
    clue.textContent = sentenceText(sentence, '____');
    clue.hidden = false;
    form.hidden = false;
    answer.value = '';
    feedback.textContent = '';
    transcript.hidden = true;
    next.hidden = true;
    audio.hidden = false;
    audioStatus.textContent = '';
    player.src = sentence.audio;
    title.focus();
}

function showAnswer(correct, revealed = false) {
    const sentence = pack.sentences[index];
    if (correct) score += 1;
    feedback.textContent = correct ? 'Correct!' : revealed ? 'Here’s the full sentence.' : `The missing word was “${sentence.word}”.`;
    transcript.textContent = sentenceText(sentence, sentence.word);
    transcript.hidden = false;
    form.hidden = true;
    next.hidden = false;
    next.textContent = index + 1 < pack.sentences.length ? 'Next sentence' : 'See result';
    next.focus();
}

function showResult() {
    const results = getResults();
    const best = Math.max(score, results[pack.id] ?? 0);
    let saved = true;
    try {
        localStorage.setItem(profileStorageKey('englisho_listening'), JSON.stringify({ ...results, [pack.id]: best }));
    } catch {
        saved = false;
    }
    title.textContent = 'Listening practice complete';
    step.textContent = pack.title;
    clue.hidden = audio.hidden = transcript.hidden = next.hidden = true;
    audioStatus.textContent = '';
    feedback.textContent = `You recalled ${score} of ${pack.sentences.length} words.`;
    feedback.textContent += saved ? ` Best score: ${best}.` : ' This result could not be saved.';
    title.focus();
}

document.getElementById('play-sentence').addEventListener('click', () => play(1));
document.getElementById('play-slow').addEventListener('click', () => play(0.72));
document.getElementById('show-transcript').addEventListener('click', () => showAnswer(false, true));
form.addEventListener('submit', event => {
    event.preventDefault();
    showAnswer(normalizeWord(answer.value) === pack.sentences[index].word);
});
next.addEventListener('click', () => {
    stopAudio();
    index += 1;
    if (index < pack.sentences.length) showSentence();
    else showResult();
});
document.getElementById('listening-back').addEventListener('click', () => {
    stopAudio();
    round.hidden = true;
    library.hidden = false;
    renderPacks();
    libraryTitle.focus();
});
window.addEventListener('pagehide', stopAudio);
window.addEventListener('pageshow', () => {
    if (!library.hidden) renderPacks();
});

renderPacks();
