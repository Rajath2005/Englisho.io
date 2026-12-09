import { WordbookService, normalizeWord } from '../services/WordbookService.js';
import { speakText } from '../utils/tts.js';

const listPanel = document.getElementById('wordbook-list');
const list = document.getElementById('saved-words');
const filter = document.getElementById('wordbook-filter');
const filterLabel = document.getElementById('wordbook-filter-label');
const status = document.getElementById('wordbook-status');
const template = document.getElementById('saved-word');
const start = document.getElementById('start-practice');
const practice = document.getElementById('wordbook-practice');
const step = document.getElementById('practice-step');
const title = document.getElementById('practice-title');
const definition = document.getElementById('practice-definition');
const form = document.getElementById('practice-form');
const answer = document.getElementById('practice-answer');
const reveal = document.getElementById('reveal-word');
const feedback = document.getElementById('practice-feedback');
const next = document.getElementById('next-word');
const leave = document.getElementById('leave-practice');

let queue = [];
let index = 0;
let recalled = 0;

function renderWords(message = '') {
    const words = WordbookService.getWords();
    const query = normalizeWord(filter.value);
    const matches = words.filter(entry => entry.id.includes(query));
    start.hidden = filter.hidden = filterLabel.hidden = words.length === 0;
    list.replaceChildren();
    status.textContent = message || (words.length === 0 ? 'No saved words yet.' :
        matches.length === 0 ? 'No saved words match your filter.' :
        `${matches.length} of ${words.length} saved words`);

    for (const word of matches) {
        const card = template.content.cloneNode(true);
        card.querySelector('h2').textContent = word.word;
        const details = card.querySelector('[data-details]');
        details.textContent = [word.phonetic, word.partOfSpeech].filter(Boolean).join(' · ');
        details.hidden = !details.textContent;
        card.querySelector('[data-definition]').textContent = word.definition;
        const example = card.querySelector('[data-example]');
        example.textContent = word.example ? `“${word.example}”` : '';
        example.hidden = !word.example;

        const listen = card.querySelector('[data-listen]');
        listen.hidden = !('speechSynthesis' in window);
        listen.setAttribute('aria-label', `Listen to ${word.word}`);
        listen.addEventListener('click', () => speakText(word.word, word.definition));

        const remove = card.querySelector('[data-remove]');
        remove.setAttribute('aria-label', `Remove ${word.word}`);
        remove.addEventListener('click', () => {
            try {
                WordbookService.remove(word.id);
                renderWords(`Removed “${word.word}”.`);
                (filter.hidden ? listPanel.querySelector('a') : filter).focus();
            } catch {
                status.textContent = 'Could not remove this word. Check that browser storage is available.';
            }
        });
        list.append(card);
    }
}

function showQuestion() {
    step.textContent = `Word ${index + 1} of ${queue.length}`;
    title.textContent = 'Recall the word';
    definition.textContent = queue[index].definition;
    definition.hidden = false;
    form.hidden = false;
    answer.value = '';
    feedback.textContent = '';
    next.hidden = true;
    title.focus();
}

function showAnswer(correct) {
    if (correct) recalled += 1;
    feedback.textContent = correct ? `Correct! ${queue[index].word}` : `The word is “${queue[index].word}”.`;
    form.hidden = true;
    next.hidden = false;
    next.textContent = index + 1 < queue.length ? 'Next word' : 'See result';
    next.focus();
}

start.addEventListener('click', () => {
    const words = WordbookService.getWords();
    if (!words.length) return;
    for (let last = words.length - 1; last > 0; last -= 1) {
        const other = Math.floor(Math.random() * (last + 1));
        [words[last], words[other]] = [words[other], words[last]];
    }
    queue = words.slice(0, 8);
    index = recalled = 0;
    listPanel.hidden = true;
    practice.hidden = false;
    showQuestion();
});

form.addEventListener('submit', event => {
    event.preventDefault();
    showAnswer(normalizeWord(answer.value) === queue[index].id);
});
reveal.addEventListener('click', () => showAnswer(false));
next.addEventListener('click', () => {
    index += 1;
    if (index < queue.length) {
        showQuestion();
    } else {
        step.textContent = '';
        title.textContent = 'Practice complete';
        definition.hidden = true;
        feedback.textContent = `You recalled ${recalled} of ${queue.length} words.`;
        next.hidden = true;
        title.focus();
    }
});
leave.addEventListener('click', () => {
    practice.hidden = true;
    listPanel.hidden = false;
    renderWords();
    (start.hidden ? listPanel.querySelector('a') : start).focus();
});
filter.addEventListener('input', () => renderWords());
window.addEventListener('pageshow', () => renderWords());

renderWords();
