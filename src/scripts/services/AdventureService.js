import chapters from '../../data/adventure.json';
import { profileStorageKey } from './SessionManager.js';

export { chapters };

export function getAdventure() {
    const key = profileStorageKey('englisho_adventure');
    try {
        const stored = JSON.parse(localStorage.getItem(key));
        return { runs: {}, completed: {}, ...stored };
    } catch {
        return { runs: {}, completed: {} };
    }
}

export function isUnlocked(adventure, chapter) {
    const index = chapters.indexOf(chapter);
    return index === 0 || Boolean(index > 0 && adventure.completed[chapters[index - 1].id]);
}

export function getRoute(chapter, run) {
    return chapter.routes.find(route => route.id === run.route);
}

export function getQuestions(chapter, run) {
    const route = getRoute(chapter, run);
    return route ? [...route.questions, ...chapter.questions] : [];
}

function update(chapter, expected, event) {
    const adventure = getAdventure();
    if (!isUnlocked(adventure, chapter)) throw new Error('Chapter is locked');

    const current = adventure.runs[chapter.id];
    if (current?.id !== expected?.id || current?.revision !== expected?.revision) {
        throw new Error('Checkpoint changed');
    }

    if (event.type === 'start' && !current) {
        adventure.runs[chapter.id] = { id: crypto.randomUUID(), revision: 0, route: null, step: 0, answers: [] };
    } else if (current) {
        const questions = getQuestions(chapter, current);
        const question = questions[current.step];
        const answered = current.answers.length > current.step;
        if (event.type === 'route' && !current.route && chapter.routes.some(route => route.id === event.route)) {
            current.route = event.route;
        } else if (event.type === 'answer' && question && !answered && Number.isInteger(event.choice) && question.choices[event.choice]) {
            current.answers.push(event.choice);
        } else if (event.type === 'continue' && answered && question) {
            current.step += 1;
        } else {
            throw new Error('Invalid chapter transition');
        }

        if (questions.length && current.step === questions.length) {
            const score = questions.filter((item, index) => current.answers[index] === item.correct).length;
            const previous = adventure.completed[chapter.id];
            adventure.completed[chapter.id] = {
                best: Math.max(previous?.best ?? 0, score),
                score,
                route: current.route,
                answers: current.answers,
                explored: [...new Set([...(previous?.explored ?? []), current.route])]
            };
            delete adventure.runs[chapter.id];
        } else {
            current.revision += 1;
        }
    } else {
        throw new Error('Chapter needs a checkpoint');
    }

    localStorage.setItem(profileStorageKey('englisho_adventure'), JSON.stringify(adventure));
    return adventure;
}

export const AdventureService = { update };
