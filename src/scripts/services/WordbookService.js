import { profileStorageKey } from './SessionManager.js';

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

export const WordbookService = {
    getWords() {
        return readWords(profileStorageKey('englisho_wordbook'));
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
