import { imageMap } from '../../data/images.js';
import { GamificationService } from '../services/GamificationService.js';
import { lessons, nextLesson } from '../services/lessons.js';

const step = document.getElementById('lesson-step');
const title = document.getElementById('lesson-title');
const image = document.getElementById('lesson-image');
const listen = document.getElementById('lesson-listen');
const options = document.getElementById('lesson-options');
const feedback = document.getElementById('lesson-feedback');
const action = document.getElementById('lesson-action');

const requested = new URLSearchParams(window.location.search).get('lesson');
let lesson = lessons.find(item => item.id === requested)
    ?? nextLesson(GamificationService.getStats().lessons)
    ?? lessons[0];
let index = 0;
let score = 0;

function showHeading(phase, heading) {
    step.textContent = `${lesson.title} · ${phase}`;
    title.textContent = heading;
    title.focus();
    feedback.textContent = '';
}

function showCard() {
    const card = lesson.cards[index];
    showHeading(`Card ${index + 1} of ${lesson.cards.length}`, `${card.letter} is for ${card.word}`);
    image.src = imageMap[card.image] || imageMap.logo;
    image.hidden = false;
    listen.hidden = !('speechSynthesis' in window);
    options.hidden = true;
    action.disabled = false;
    action.textContent = index + 1 < lesson.cards.length ? 'Next card' : 'Start quiz';
    action.onclick = () => {
        index += 1;
        if (index < lesson.cards.length) {
            showCard();
        } else {
            index = 0;
            showQuestion();
        }
    };
}

function showQuestion() {
    const correct = lesson.cards[index];
    showHeading(`Question ${index + 1} of ${lesson.cards.length}`, `Which word starts with ${correct.letter}?`);
    image.hidden = true;
    listen.hidden = true;
    options.hidden = false;
    options.replaceChildren();
    action.textContent = 'Check answer';
    action.disabled = true;
    let selected;
    const choices = [...lesson.cards];
    for (let last = choices.length - 1; last > 0; last -= 1) {
        const other = Math.floor(Math.random() * (last + 1));
        [choices[last], choices[other]] = [choices[other], choices[last]];
    }
    for (const choice of choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-outline';
        button.textContent = choice.word;
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => {
            options.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-pressed', 'true');
            selected = choice;
            action.disabled = false;
        });
        options.append(button);
    }
    action.onclick = () => {
        if (selected === correct) score += 1;
        feedback.textContent = selected === correct ? 'Correct!' : `${correct.letter} is for ${correct.word}.`;
        for (const button of options.children) button.disabled = true;
        action.textContent = index + 1 < lesson.cards.length ? 'Next question' : 'See result';
        action.onclick = () => {
            index += 1;
            if (index < lesson.cards.length) showQuestion();
            else showResult();
        };
    };
}

function showResult() {
    const { earned, best } = GamificationService.completeLesson(lesson.id, score, lesson.cards.length);
    showHeading('Results', 'Lesson complete');
    options.hidden = true;
    feedback.textContent = `You got ${score} of ${lesson.cards.length} correct. Best score: ${best}. ${earned ? `+${earned} XP` : ''}`.trim();
    const next = nextLesson(GamificationService.getStats().lessons);
    action.textContent = next ? 'Continue learning' : 'Practice again';
    action.onclick = () => {
        lesson = next ?? lessons[0];
        index = 0;
        score = 0;
        showCard();
    };
}

listen.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(lesson.cards[index].word));
});

showCard();
