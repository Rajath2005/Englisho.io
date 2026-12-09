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
const review = document.getElementById('lesson-review');

const params = new URLSearchParams(window.location.search);
const requested = params.get('lesson');
let lesson = lessons.find(item => item.id === requested)
    ?? nextLesson(GamificationService.getStats().lessons)
    ?? lessons[0];
let index = 0;
let score = 0;
let questions = lesson.cards;
let missed = [];
let reviewing = false;

function showHeading(phase, heading) {
    step.textContent = `${lesson.title} · ${phase}`;
    title.textContent = heading;
    title.focus();
    feedback.textContent = '';
    review.hidden = true;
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
    const correct = questions[index];
    const phase = reviewing ? 'Review' : 'Question';
    showHeading(`${phase} ${index + 1} of ${questions.length}`, `Which word starts with ${correct.letter}?`);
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
        else missed.push(correct.letter);
        feedback.textContent = selected === correct ? 'Correct!' : `${correct.letter} is for ${correct.word}.`;
        for (const button of options.children) button.disabled = true;
        action.textContent = index + 1 < questions.length ? 'Next question' : 'See result';
        action.onclick = () => {
            index += 1;
            if (index < questions.length) showQuestion();
            else showResult();
        };
    };
}

function startReview(letters) {
    questions = lesson.cards.filter(card => letters.includes(card.letter));
    if (!questions.length) return false;
    reviewing = true;
    index = 0;
    score = 0;
    missed = [];
    showQuestion();
    return true;
}

function showResult() {
    if (reviewing) {
        const mastered = questions.filter(card => !missed.includes(card.letter)).map(card => card.letter);
        GamificationService.saveReview(lesson.id, mastered);
        showHeading('Review results', 'Review complete');
        feedback.textContent = `You got ${score} of ${questions.length} correct.`;
    } else {
        const { earned, best } = GamificationService.completeLesson(lesson.id, score, lesson.cards.length, missed);
        showHeading('Results', 'Lesson complete');
        feedback.textContent = `You got ${score} of ${lesson.cards.length} correct. Best score: ${best}. ${earned ? `+${earned} XP` : ''}`.trim();
    }

    options.hidden = true;
    review.hidden = missed.length === 0;
    review.onclick = () => startReview(missed);
    const next = nextLesson(GamificationService.getStats().lessons);
    action.textContent = next ? 'Continue learning' : 'Practice again';
    action.onclick = () => {
        lesson = next ?? lessons[0];
        questions = lesson.cards;
        reviewing = false;
        index = 0;
        score = 0;
        missed = [];
        showCard();
    };
}

listen.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(lesson.cards[index].word));
});

const pending = GamificationService.getStats().lessons[lesson.id]?.missed ?? [];
if (params.get('review') !== '1' || !startReview(pending)) showCard();
