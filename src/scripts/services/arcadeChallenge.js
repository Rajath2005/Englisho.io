import curriculum from '../../data/curriculum.json';

function shuffle(items, random) {
    const shuffled = [...items];
    for (let last = shuffled.length - 1; last > 0; last -= 1) {
        const other = Math.floor(random() * (last + 1));
        [shuffled[last], shuffled[other]] = [shuffled[other], shuffled[last]];
    }
    return shuffled;
}

export function dailyQuestions(day) {
    let seed = Number(day.replaceAll('-', ''));
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    const cards = curriculum.flashcards;
    return shuffle(cards, random).slice(0, 6).map((card, index) => {
        const distractors = shuffle(cards.filter(other => other !== card), random).slice(0, 3);
        const choices = shuffle([card, ...distractors], random);
        switch (index % 3) {
            case 0:
                return { card, title: 'Match the picture to its word', picture: true, choices: choices.map(item => item.word), answer: card.word };
            case 1:
                return { card, title: 'Choose the starting letter', clue: card.word, choices: choices.map(item => item.letter), answer: card.letter };
            default:
                return { card, title: 'Fill in the missing letter', picture: true, clue: `_${card.word.slice(1)}`, choices: choices.map(item => item.letter), answer: card.letter };
        }
    });
}
