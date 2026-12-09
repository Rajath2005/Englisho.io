import { GamificationService } from '../services/GamificationService.js';
import curriculumData from '../../data/curriculum.json';
import { imageMap } from '../../data/images.js';

const container = document.getElementById('flashcard-container');
// Shuffle the flashcards array randomly as requested
const flashcards = [...curriculumData.flashcards].sort(() => Math.random() - 0.5);

flashcards.forEach((item, i) => {
    const scene = document.createElement('div');
    scene.className = 'flashcard-scene animate-fade-up';
    scene.style.animationDelay = `${(i % 10) * 0.05}s`;

    const card = document.createElement('div');
    card.className = 'flashcard';

    const xpBadge = document.createElement('div');
    xpBadge.className = 'badge-xp';
    xpBadge.innerText = '+5 XP';
    scene.appendChild(xpBadge);

    const front = document.createElement('button');
    front.type = 'button';
    front.setAttribute('aria-label', `Reveal flashcard ${i + 1}`);
    front.className = 'flashcard-face flashcard-front';
    const img = document.createElement('img');
    img.src = imageMap[item.image] || imageMap.logo;
    img.alt = item.word;
    img.loading = "lazy";
    img.addEventListener('error', () => {
        img.src = imageMap.logo;
    }, { once: true });
    front.appendChild(img);

    const back = document.createElement('div');
    back.className = 'flashcard-face flashcard-back';
    back.innerHTML = `<h2>${item.letter}</h2>
                      <p style="font-size:1.2rem; font-weight: 600; margin-bottom: 0.5rem;">${item.word}</p>
                      <button class="btn btn-outline"
                        type="button" data-listen
                        style="border-radius: var(--radius-full); padding: 0.25rem 1rem;">🔊 Listen</button>
                      <button type="button" class="btn btn-outline" data-hide>Hide word</button>`;

    card.appendChild(front);
    card.appendChild(back);
    scene.appendChild(card);
    container.appendChild(scene);

    back.inert = true;
    back.setAttribute('aria-hidden', 'true');
    const listenButton = back.querySelector('[data-listen]');
    const hideButton = back.querySelector('[data-hide]');

    front.addEventListener('click', () => {
        scene.classList.add('is-flipped');
        back.inert = false;
        back.removeAttribute('aria-hidden');
        (listenButton.hidden ? hideButton : listenButton).focus();
        front.inert = true;
        front.setAttribute('aria-hidden', 'true');
    });
    front.addEventListener('click', () => GamificationService.addXP(5), { once: true });

    listenButton.hidden = !('speechSynthesis' in window);
    listenButton.addEventListener('click', () => {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(item.word));
    });

    hideButton.addEventListener('click', () => {
        scene.classList.remove('is-flipped');
        front.inert = false;
        front.removeAttribute('aria-hidden');
        front.focus();
        back.inert = true;
        back.setAttribute('aria-hidden', 'true');
    });
});
