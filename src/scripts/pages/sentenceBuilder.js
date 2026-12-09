import topics from '../../data/sentences.json';
import { profileStorageKey } from '../services/SessionManager.js';

const library = document.getElementById('builder-library');
const topicTitle = document.getElementById('builder-topic');
const topicList = document.getElementById('builder-topics');
const template = document.getElementById('builder-card');
const round = document.getElementById('builder-round');
const progress = document.getElementById('builder-progress');
const title = document.getElementById('builder-title');
const workspace = document.getElementById('builder-workspace');
const line = document.getElementById('builder-line');
const empty = document.getElementById('builder-empty');
const bank = document.getElementById('builder-bank');
const feedback = document.getElementById('builder-feedback');
const check = document.getElementById('builder-check');
const clear = document.getElementById('builder-clear');
const example = document.getElementById('builder-example');
const next = document.getElementById('builder-next');

let topic;
let index;
let score;
let tried;
let tiles;

function getResults() {
    try {
        return JSON.parse(localStorage.getItem(profileStorageKey('englisho_sentence_builder'))) || {};
    } catch {
        return {};
    }
}

function renderTopics() {
    const results = getResults();
    topicList.replaceChildren();
    for (const item of topics) {
        const card = template.content.cloneNode(true);
        card.querySelector('h3').textContent = item.title;
        const best = results[item.id];
        card.querySelector('p').textContent = best === undefined
            ? `${item.puzzles.length} puzzles`
            : `Best first-try score: ${best} of ${item.puzzles.length}`;
        const button = card.querySelector('button');
        button.setAttribute('aria-label', `Start ${item.title}`);
        button.addEventListener('click', () => {
            topic = item;
            index = score = 0;
            library.hidden = true;
            round.hidden = false;
            showPuzzle();
        });
        topicList.append(card);
    }
}

function wordsOf(sentence) {
    return sentence.slice(0, -1).split(' ').map(word =>
        ['I', 'Maya', 'Ben', 'Sunday'].includes(word) ? word : word.toLowerCase());
}

function updateControls() {
    empty.hidden = line.childElementCount > 0;
    clear.disabled = line.childElementCount === 0;
    check.disabled = bank.childElementCount > 0;
}

function place(tile, target) {
    target.append(tile);
    tile.setAttribute('aria-label', `${target === line ? 'Remove' : 'Add'} ${tile.textContent}`);
    updateControls();
}

function showPuzzle() {
    const puzzle = topic.puzzles[index];
    progress.textContent = `${topic.title} · Puzzle ${index + 1} of ${topic.puzzles.length}`;
    title.textContent = puzzle.prompt;
    workspace.hidden = check.hidden = clear.hidden = example.hidden = false;
    next.hidden = true;
    feedback.textContent = '';
    tried = false;
    line.replaceChildren();
    bank.replaceChildren();
    const original = wordsOf(puzzle.answers[0]);
    const shuffled = [...original];
    for (let end = shuffled.length - 1; end > 0; end -= 1) {
        const pick = Math.floor(Math.random() * (end + 1));
        [shuffled[end], shuffled[pick]] = [shuffled[pick], shuffled[end]];
    }
    const solutions = puzzle.answers.map(answer => wordsOf(answer).join(' '));
    // Start from a scrambled order even when a shuffle happens to form a solution.
    if (solutions.includes(shuffled.join(' '))) shuffled.push(shuffled.shift());

    tiles = shuffled.map(word => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'btn btn-outline';
        tile.textContent = word;
        tile.addEventListener('click', () => {
            const target = tile.parentNode === line ? bank : line;
            const previous = tile.parentNode;
            const following = tile.nextElementSibling;
            place(tile, target);
            (following ?? previous.querySelector('button') ?? (target === line ? check : tile)).focus();
        });
        place(tile, bank);
        return tile;
    });
    updateControls();
    title.focus();
}

function finishPuzzle(message) {
    feedback.textContent = message;
    workspace.hidden = check.hidden = clear.hidden = example.hidden = true;
    next.hidden = false;
    next.textContent = index + 1 < topic.puzzles.length ? 'Next sentence' : 'See results';
    next.focus();
}

function showResults() {
    const results = getResults();
    const best = Math.max(score, results[topic.id] ?? 0);
    let note = ` Best score: ${best} of ${topic.puzzles.length}.`;
    try {
        localStorage.setItem(profileStorageKey('englisho_sentence_builder'), JSON.stringify({ ...results, [topic.id]: best }));
    } catch {
        note = ' Your best score could not be saved.';
    }
    progress.textContent = topic.title;
    title.textContent = 'Topic complete';
    feedback.textContent = `You solved ${score} of ${topic.puzzles.length} on your first try.${note}`;
    next.hidden = true;
    title.focus();
}

check.addEventListener('click', () => {
    const arrangement = Array.from(line.children, tile => tile.textContent).join(' ');
    const { answers } = topic.puzzles[index];
    const solution = answers.find(answer => wordsOf(answer).join(' ') === arrangement);
    if (solution) {
        if (!tried) score += 1;
        finishPuzzle(`Correct! ${solution}`);
    } else {
        tried = true;
        feedback.textContent = 'Try another order. You can move the words back to the tile bank.';
    }
});

clear.addEventListener('click', () => {
    for (const tile of tiles) place(tile, bank);
    bank.firstElementChild.focus();
});
example.addEventListener('click', () => finishPuzzle(`One way to say it: ${topic.puzzles[index].answers[0]}`));
next.addEventListener('click', () => {
    index += 1;
    if (index < topic.puzzles.length) showPuzzle();
    else showResults();
});
document.getElementById('builder-back').addEventListener('click', () => {
    round.hidden = true;
    library.hidden = false;
    renderTopics();
    topicTitle.focus();
});
window.addEventListener('pageshow', () => {
    if (!library.hidden) renderTopics();
});

renderTopics();
