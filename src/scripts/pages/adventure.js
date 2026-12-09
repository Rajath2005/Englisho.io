import { AdventureService, chapters, getAdventure, getQuestions, getRoute, isUnlocked } from '../services/AdventureService.js';
import { WordbookService } from '../services/WordbookService.js';

const art = {
    'missing-lantern': new URL('../../assets/images/adventure/harbor.webp', import.meta.url).href,
    'rising-tide': new URL('../../assets/images/adventure/tide.webp', import.meta.url).href,
    'harbor-light': new URL('../../assets/images/adventure/light.webp', import.meta.url).href
};
const ui = Object.fromEntries(Array.from(document.querySelectorAll('[id^="adventure-"]'), element =>
    [element.id.slice('adventure-'.length), element]));

let adventure = getAdventure();
let chapter = chapters.find(item => item.id === new URLSearchParams(location.search).get('chapter'));
if (!isUnlocked(adventure, chapter)) chapter = undefined;

function chooseView(item) {
    ui.status.textContent = '';
    chapter = item;
    const url = new URL(location.href);
    if (item) url.searchParams.set('chapter', item.id);
    else url.searchParams.delete('chapter');
    history.replaceState(null, '', url);
    render(true);
}

function apply(event, focus = true) {
    ui.status.textContent = '';
    try {
        adventure = AdventureService.update(chapter, adventure.runs[chapter.id], event);
        render(focus, event.type === 'answer');
    } catch (error) {
        adventure = getAdventure();
        render(false);
        ui.status.textContent = error.message === 'Checkpoint changed'
            ? 'This chapter changed in another tab. Your latest checkpoint is shown.'
            : 'Your checkpoint could not be saved. Try again with browser storage available.';
    }
}

function openChapter(item) {
    chooseView(item);
    if (!adventure.runs[item.id] && !adventure.completed[item.id]) apply({ type: 'start' });
}

function renderMap(moveFocus) {
    const completed = Object.keys(adventure.completed).length;
    const upcoming = chapters.find(item => adventure.runs[item.id])
        ?? chapters.find(item => !adventure.completed[item.id])
        ?? chapters[0];

    ui['map-status'].textContent = `${completed} of ${chapters.length} chapters complete`;
    ui['map-progress'].value = completed;
    ui.resume.hidden = false;
    ui.resume.textContent = adventure.runs[upcoming.id]
        ? 'Resume adventure'
        : completed === chapters.length ? 'Revisit the adventure' : completed ? 'Continue adventure' : 'Start the adventure';
    ui.resume.onclick = () => openChapter(upcoming);
    ui.chapters.replaceChildren();

    for (const [index, item] of chapters.entries()) {
        const card = ui['chapter-card'].content.cloneNode(true);
        const unlocked = isUnlocked(adventure, item);
        const result = adventure.completed[item.id];
        const run = adventure.runs[item.id];
        card.querySelector('img').src = art[item.id];
        card.querySelector('[data-chapter-label]').textContent = `Chapter ${index + 1}`;
        card.querySelector('h3').textContent = item.title;
        card.querySelector('[data-summary]').textContent = item.summary;
        card.querySelector('[data-chapter-status]').textContent = !unlocked
            ? 'Complete the previous chapter to unlock'
            : result ? `Best: ${result.best} of ${getQuestions(item, result).length} · ${result.explored.length} of ${item.routes.length} routes explored`
            : run ? 'Checkpoint saved' : 'Ready to play';

        const button = card.querySelector('button');
        button.disabled = !unlocked;
        button.textContent = !unlocked ? 'Locked' : run ? 'Resume chapter' : result ? 'View results' : 'Start chapter';
        button.setAttribute('aria-label', `${button.textContent}, ${item.title}`);
        button.addEventListener('click', () => openChapter(item));
        ui.chapters.append(card);
    }

    if (moveFocus) ui['map-title'].focus();
}

function option(label, handler, description) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'adventure-option';
    button.textContent = label;
    if (description) {
        const detail = document.createElement('small');
        detail.textContent = description;
        button.append(detail);
    }
    button.addEventListener('click', handler);
    return button;
}

function renderResults(result) {
    const questions = getQuestions(chapter, result);
    ui['progress-label'].textContent = 'Chapter complete';
    ui['step-title'].textContent = chapter.title;
    ui.scene.textContent = chapter.ending;
    ui.feedback.textContent = `You solved ${result.score} of ${questions.length} clues. Best score: ${result.best} of ${questions.length}.`;
    ui.results.hidden = false;
    ui.breakdown.replaceChildren();

    for (const [index, question] of questions.entries()) {
        const item = document.createElement('li');
        const label = document.createElement('strong');
        const detail = document.createElement('p');
        const correct = question.correct === result.answers[index];
        label.textContent = `${correct ? 'Correct' : 'Review'} · ${question.prompt}`;
        detail.textContent = question.explanation;
        item.append(label, detail);
        ui.breakdown.append(item);
    }

    const following = chapters[chapters.indexOf(chapter) + 1];
    ui.next.hidden = !following;
    if (following) {
        ui.next.textContent = `Continue to ${following.title}`;
        ui.next.onclick = () => openChapter(following);
    }
    ui.replay.onclick = () => apply({ type: 'start' });

    ui.word.hidden = false;
    ui['word-title'].textContent = chapter.word.word;
    ui['word-definition'].textContent = chapter.word.definition;
    ui['word-status'].textContent = '';
    function updateSaveButton() {
        const saved = WordbookService.has(chapter.word.word);
        ui['save-word'].disabled = saved;
        ui['save-word'].textContent = saved ? 'Saved to Wordbook' : 'Save to Wordbook';
    }
    updateSaveButton();
    ui['save-word'].onclick = () => {
        try {
            WordbookService.save(chapter.word);
            updateSaveButton();
            ui['word-status'].textContent = `Saved “${chapter.word.word}” to your Wordbook.`;
        } catch {
            ui['word-status'].textContent = 'Could not save this word.';
        }
    };
}

function renderPlay(moveFocus, answeredNow) {
    const run = adventure.runs[chapter.id];
    const result = adventure.completed[chapter.id];
    const selectedRoute = getRoute(chapter, run ?? result ?? {});
    ui['log-image'].src = art[chapter.id];
    ui['log-route'].textContent = selectedRoute?.label ?? 'Choose a route to open your expedition log.';
    ui['log-clue'].textContent = selectedRoute && (!run || run.answers.length >= selectedRoute.questions.length)
        ? selectedRoute.clue : '';
    ui.word.hidden = true;
    ui.options.replaceChildren();
    ui.feedback.textContent = '';
    ui.results.hidden = ui.continue.hidden = ui.progress.hidden = true;

    if (!run && result) {
        renderResults(result);
    } else if (!run || !selectedRoute) {
        ui['progress-label'].textContent = `Chapter ${chapters.indexOf(chapter) + 1} · Choose a route`;
        ui['step-title'].textContent = chapter.title;
        ui.scene.textContent = chapter.intro;
        for (const route of chapter.routes) {
            ui.options.append(option(route.label, () => apply({ type: 'route', route: route.id }), route.description));
        }
    } else {
        const questions = getQuestions(chapter, run);
        const question = questions[run.step];
        const answer = run.answers[run.step];
        ui['progress-label'].textContent = `Clue ${run.step + 1} of ${questions.length}`;
        ui.progress.hidden = false;
        ui.progress.max = questions.length;
        ui.progress.value = run.answers.length;
        ui['step-title'].textContent = question.prompt;
        ui.scene.textContent = question.scene;
        for (const [choice, label] of question.choices.entries()) {
            const button = option(label, () => apply({ type: 'answer', choice }));
            if (answer !== undefined) {
                button.disabled = true;
                if (choice === question.correct) button.dataset.result = 'correct';
                else if (choice === answer) button.dataset.result = 'wrong';
            }
            ui.options.append(button);
        }
        if (answer !== undefined) {
            ui.feedback.textContent = answer === question.correct
                ? `Correct! ${question.explanation}`
                : `Answer: ${question.choices[question.correct]} ${question.explanation}`;
            ui.continue.hidden = false;
            ui.continue.textContent = run.step + 1 === questions.length ? 'Finish chapter' : 'Read the next clue';
            ui.continue.onclick = () => apply({ type: 'continue' });
        }
    }

    if (moveFocus) (answeredNow ? ui.continue : ui['step-title']).focus();
}

function render(moveFocus = false, answeredNow = false) {
    ui.cover.hidden = ui.map.hidden = Boolean(chapter);
    ui.play.hidden = !chapter;
    if (chapter) renderPlay(moveFocus, answeredNow);
    else renderMap(moveFocus);
}

ui.back.addEventListener('click', () => chooseView(undefined));
window.addEventListener('pageshow', () => {
    adventure = getAdventure();
    if (chapter && !isUnlocked(adventure, chapter)) chapter = undefined;
    render();
});

if (chapter && !adventure.runs[chapter.id] && !adventure.completed[chapter.id]) apply({ type: 'start' }, false);
else render();
