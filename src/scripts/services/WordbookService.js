import { profileStorageKey } from './SessionManager.js';
import { dateKey } from '../utils/dateKey.js';

const intervals = [1, 3, 7, 14, 30];

export function normalizeWord(word) {
    return word.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}

function readWords(key) {
    try {
        const words = JSON.parse(localStorage.getItem(key));
        return Array.isArray(words) ? words : [];
    } catch {
        return [];
    }
}

export function isDue(entry, today = dateKey()) {
    return !entry.review?.due || entry.review.due <= today;
}

export const WordbookService = {
    getWords() {
        return readWords(profileStorageKey('englisho_wordbook'));
    },

    getDueWords() {
        const today = dateKey();
        return this.getWords()
            .filter(word => isDue(word, today))
            .sort((a, b) => (a.review?.due ?? today).localeCompare(b.review?.due ?? today));
    },

    recordReview(id, correct) {
        const key = profileStorageKey('englisho_wordbook');
        const words = readWords(key);
        const entry = words.find(word => word.id === id);
        if (!entry || !isDue(entry)) return null;
        const previousStage = entry.review?.stage ?? 0;
        const interval = correct ? intervals[previousStage] : intervals[0];
        entry.review = {
            stage: correct ? Math.min(previousStage + 1, intervals.length - 1) : 0,
            due: dateKey(-interval)
        };
        localStorage.setItem(key, JSON.stringify(words));
        return interval;
    },

    has(word) {
        const id = normalizeWord(word);
        return this.getWords().some(entry => entry.id === id);
    },

    save(entry) {
        const key = profileStorageKey('englisho_wordbook');
        const words = readWords(key);
        const id = normalizeWord(entry.word);
        if (words.some(word => word.id === id)) return;
        localStorage.setItem(key, JSON.stringify([{ ...entry, id }, ...words]));
    },

    remove(id) {
        const key = profileStorageKey('englisho_wordbook');
        localStorage.setItem(key, JSON.stringify(readWords(key).filter(word => word.id !== id)));
    }
};
