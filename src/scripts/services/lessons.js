import curriculum from '../../data/curriculum.json';

const cardsPerLesson = 4;
export const lessons = Array.from(
    { length: Math.ceil(curriculum.flashcards.length / cardsPerLesson) },
    (_, index) => {
        const start = index * cardsPerLesson;
        const cards = curriculum.flashcards.slice(start, start + cardsPerLesson);
        const id = cards[0].letter;
        return { id, title: `Letters ${id}–${cards.at(-1).letter}`, cards };
    }
);

export function nextLesson(results) {
    return lessons.find(lesson => !Object.hasOwn(results, lesson.id));
}
