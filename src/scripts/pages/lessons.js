import { GamificationService } from '../services/GamificationService.js';
import { lessons, nextLesson } from '../services/lessons.js';

const { lessons: results } = GamificationService.getStats();
const recommended = nextLesson(results);
const library = document.getElementById('lesson-library');
const template = document.getElementById('lesson-card');
const completed = lessons.filter(lesson => results[lesson.id]).length;
document.getElementById('library-progress').textContent = `${completed} of ${lessons.length} lessons completed`;

for (const lesson of lessons) {
    const card = template.content.cloneNode(true);
    const result = results[lesson.id];
    card.querySelector('h2').textContent = lesson.title;
    card.querySelector('[data-words]').textContent = lesson.cards.map(item => item.word).join(', ');
    card.querySelector('[data-result]').textContent = result
        ? `Best quiz score: ${result.score} of ${result.total}`
        : lesson === recommended ? 'Next lesson' : 'Ready to start';

    const open = card.querySelector('[data-open]');
    open.href += `?lesson=${lesson.id}`;
    open.textContent = result ? 'Replay lesson' : 'Start lesson';
    open.setAttribute('aria-label', `${open.textContent}, ${lesson.title}`);

    if (result?.missed?.length) {
        const review = card.querySelector('[data-review]');
        review.hidden = false;
        review.href += `?lesson=${lesson.id}&review=1`;
        review.setAttribute('aria-label', `Review missed words, ${lesson.title}`);
    }
    library.append(card);
}
