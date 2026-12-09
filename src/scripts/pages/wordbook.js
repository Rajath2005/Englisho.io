import { WordbookService, isDue, normalizeWord } from '../services/WordbookService.js';
import { speakText } from '../utils/tts.js';

const listPanel = document.getElementById('wordbook-list');
const list = document.getElementById('saved-words');
const filter = document.getElementById('wordbook-filter');
const filterLabel = document.getElementById('wordbook-filter-label');
const status = document.getElementById('wordbook-status');
const template = document.getElementById('saved-word');
const start = document.getElementById('start-practice');
const review = document.getElementById('start-review');
const dueStatus = document.getElementById('wordbook-due');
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
let scheduled = false;
const reviewDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

function renderWords(message = '') {
    const words = WordbookService.getWords();
    const query = normalizeWord(filter.value);
    const matches = words.filter(entry => entry.id.includes(query));
    const dueCount = words.filter(word => isDue(word)).length;
    start.hidden = filter.hidden = filterLabel.hidden = words.length === 0;
    review.hidden = dueCount === 0;
    dueStatus.textContent = words.length === 0 ? '' : dueCount
        ? `${dueCount} ${dueCount === 1 ? 'word' : 'words'} due for review`
        : 'You’re caught up on reviews.';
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
        card.querySelector('[data-review-date]').textContent = isDue(word)
            ? 'Due for review'
            : `Next review ${reviewDate.format(new Date(`${word.review.due}T12:00:00`))}`;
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
    if (scheduled) {
        try {
            const interval = WordbookService.recordReview(queue[index].id, correct);
            if (interval) {
                feedback.textContent += interval === 1 ? ' Review again tomorrow.' : ` Review again in ${interval} days.`;
            }
        } catch {
            feedback.textContent += ' The review date could not be saved.';
        }
    }
    form.hidden = true;
    next.hidden = false;
    next.textContent = index + 1 < queue.length ? 'Next word' : 'See result';
    next.focus();
}

function startRound(words, isScheduled) {
    if (!words.length) {
        renderWords();
        return;
    }
    scheduled = isScheduled;
    queue = words.slice(0, 8);
    index = recalled = 0;
    listPanel.hidden = true;
    practice.hidden = false;
    showQuestion();
}

review.addEventListener('click', () => startRound(WordbookService.getDueWords(), true));

start.addEventListener('click', () => {
    const words = WordbookService.getWords();
    for (let last = words.length - 1; last > 0; last -= 1) {
        const other = Math.floor(Math.random() * (last + 1));
        [words[last], words[other]] = [words[other], words[last]];
    }
    startRound(words, false);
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
        title.textContent = scheduled ? 'Review complete' : 'Practice complete';
        definition.hidden = true;
        feedback.textContent = `You recalled ${recalled} of ${queue.length} words.`;
        const remaining = scheduled ? WordbookService.getDueWords().length : 0;
        if (remaining) feedback.textContent += ` ${remaining} ${remaining === 1 ? 'word is' : 'words are'} still due.`;
        next.hidden = true;
        title.focus();
    }
});
leave.addEventListener('click', () => {
    practice.hidden = true;
    listPanel.hidden = false;
    renderWords();
    const nextAction = [review, start].find(button => !button.hidden) ?? listPanel.querySelector('a');
    nextAction.focus();
});
filter.addEventListener('input', () => renderWords());
window.addEventListener('pageshow', () => renderWords());

renderWords();
