import { imageMap } from '../../data/images.js';
import { dailyQuestions } from '../services/arcadeChallenge.js';
import { GamificationService } from '../services/GamificationService.js';
import { dateKey } from '../utils/dateKey.js';

const label = document.getElementById('arcade-progress-label');
const progress = document.getElementById('arcade-progress');
const title = document.getElementById('arcade-title');
const scoreboard = document.getElementById('arcade-score');
const picture = document.getElementById('arcade-picture');
const clue = document.getElementById('arcade-clue');
const choices = document.getElementById('arcade-choices');
const feedback = document.getElementById('arcade-feedback');
const next = document.getElementById('arcade-next');

let day;
let questions;
let index;
let score;

function showBest() {
    const best = GamificationService.getStats().activity[dateKey()]?.arcadeBest;
    scoreboard.textContent = best === undefined ? 'Improve your daily best to earn XP.' : `Today’s best: ${best} of 6`;
}

function start() {
    day = dateKey();
    questions = dailyQuestions(day);
    index = 0;
    score = 0;
    showQuestion();
}

function showQuestion() {
    const question = questions[index];
    label.textContent = `Puzzle ${index + 1} of ${questions.length}`;
    progress.value = index;
    title.textContent = question.title;
    title.focus();
    scoreboard.textContent = `Score: ${score} of ${questions.length}`;
    feedback.textContent = '';
    next.hidden = true;
    clue.hidden = !question.clue;
    clue.textContent = question.clue ?? '';
    picture.hidden = !question.picture;
    if (question.picture) {
        picture.src = imageMap[question.card.image] || imageMap.logo;
        picture.alt = question.card.word;
    }

    choices.hidden = false;
    choices.replaceChildren();
    for (const value of question.choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-outline arcade-choice';
        button.textContent = value;
        button.addEventListener('click', () => {
            const correct = value === question.answer;
            if (correct) score += 1;
            scoreboard.textContent = `Score: ${score} of ${questions.length}`;
            feedback.textContent = correct
                ? `Correct! ${question.card.letter} is for ${question.card.word}.`
                : `The answer is ${question.answer}. ${question.card.letter} is for ${question.card.word}.`;
            for (const answer of choices.children) {
                answer.disabled = true;
                if (answer.textContent === question.answer) answer.dataset.result = 'correct';
            }
            if (!correct) button.dataset.result = 'wrong';
            progress.value = index + 1;
            next.hidden = false;
            next.textContent = index + 1 === questions.length ? 'See result' : 'Next puzzle';
            next.focus();
        });
        choices.append(button);
    }
}

function finish() {
    const { best, earned } = GamificationService.completeArcade(day, score);
    label.textContent = 'Challenge complete';
    title.textContent = `You solved ${score} of ${questions.length} puzzles`;
    title.focus();
    scoreboard.textContent = `Best for this challenge: ${best} of ${questions.length}`;
    feedback.textContent = earned ? `You earned ${earned} XP.` : 'Play again to try to beat your best.';
    picture.hidden = true;
    clue.hidden = true;
    choices.hidden = true;
    next.textContent = 'Play again';
    index = undefined;
}

next.addEventListener('click', () => {
    if (index === undefined) start();
    else if (++index < questions.length) showQuestion();
    else finish();
});

showBest();
