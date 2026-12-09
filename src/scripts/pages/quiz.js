import { GamificationService } from '../services/GamificationService.js';
import curriculumData from '../../data/curriculum.json';
import { imageMap } from '../../data/images.js';

const checkAnswerButton = document.getElementById('check-answer');

document.addEventListener('DOMContentLoaded', () => {
    const stats = GamificationService.getStats();
    document.getElementById('streak-display').innerText = stats.streak;

    // Load Quiz
    const container = document.getElementById('quiz-container');
    const flashcards = curriculumData.flashcards;

    // Pick 1 correct answer randomly
    const correctIndex = Math.floor(Math.random() * flashcards.length);
    const correctCard = flashcards[correctIndex];

    // Pick 3 wrong answers
    const wrongOptions = [];
    while (wrongOptions.length < 3) {
        const randomIdx = Math.floor(Math.random() * flashcards.length);
        if (randomIdx !== correctIndex && !wrongOptions.includes(flashcards[randomIdx])) {
            wrongOptions.push(flashcards[randomIdx]);
        }
    }

    // Combine and shuffle
    let options = [
        { value: 'correct', label: correctCard.word, image: correctCard.image, isCorrect: true },
        ...wrongOptions.map((w, i) => ({ value: 'wrong' + i, label: w.word, image: w.image, isCorrect: false }))
    ];
    options.sort(() => Math.random() - 0.5);

    const q = {
        id: 'q_dynamic',
        question: `What does '${correctCard.letter}' stand for?`,
        options: options
    };


    let optionsHtml = '';
    q.options.forEach((opt) => {
        optionsHtml += `
            <label class="quiz-option" onclick="selectOption(this, '${q.id}')">
                <input type="radio" name="${q.id}" value="${opt.value}" data-correct="${opt.isCorrect}">
                <img src="${imageMap[opt.image] || imageMap.logo}" alt="${opt.label}">
            </label>
        `;
    });

    container.innerHTML = `
        <div class="question-block" id="${q.id}">
            <h2 class="text-text mb-lg text-center" style="font-size: 2rem; font-weight: 800;">${q.question}</h2>
            <div class="grid grid-cols-2 gap-md">
                ${optionsHtml}
            </div>
        </div>
    `;
});

window.selectOption = function(labelElement, groupName) {
    const allInputs = document.querySelectorAll(`input[name="${groupName}"]`);
    allInputs.forEach(input => {
        input.parentElement.classList.remove('selected');
        input.parentElement.style.borderColor = '';
        input.parentElement.style.background = '';
    });
    labelElement.classList.add('selected');
    document.getElementById('progress-bar').style.width = '33%';
};

checkAnswerButton.addEventListener('click', () => {
    // Fix #5: Find the selected radio and validate it
    const selectedInput = document.querySelector(`input[type="radio"]:checked`);

    if (!selectedInput) {
        // No option selected — shake the button as a hint
        const btn = checkAnswerButton;
        btn.style.animation = 'none';
        setTimeout(() => {
            btn.style.animation = '';
        }, 10);
        alert('Please select an answer!');
        return;
    }

    const isCorrect = selectedInput.dataset.correct === 'true';

    if (isCorrect) {
        checkAnswerButton.disabled = true;
        // Award XP and show success overlay
        const newStats = GamificationService.addXP(15);
        document.getElementById('streak-display').innerText = newStats.streak;
        document.getElementById('progress-bar').style.width = '100%';
        document.getElementById('success-overlay').classList.add('active');
    } else {
        // Wrong answer — highlight selected label red, correct label green
        selectedInput.parentElement.style.borderColor = 'var(--clr-danger)';
        selectedInput.parentElement.style.background = '#fee2e2';

        // Show correct option in green
        const allInputs = document.querySelectorAll('input[type="radio"]');
        allInputs.forEach(inp => {
            if (inp.dataset.correct === 'true') {
                inp.parentElement.style.borderColor = 'var(--clr-success)';
                inp.parentElement.style.background = 'var(--clr-success-bg)';
            }
        });
    }
});
