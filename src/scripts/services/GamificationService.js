import { SessionManager } from './SessionManager.js';

function storageKey() {
    const user = SessionManager.getUser();
    if (!user) return 'englisho_stats';
    const identity = user.email
        ? ['parent', user.email.trim().toLowerCase()]
        : [user.role, user.name.trim().toLowerCase(), String(user.age ?? '')];
    return 'englisho_stats:' + JSON.stringify(identity);
}

export function dateKey(daysAgo = 0) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

function readStats(key) {
    try {
        const stored = JSON.parse(localStorage.getItem(key));
        return { xp: 0, lessons: {}, activity: {}, ...stored };
    } catch {
        return { xp: 0, lessons: {}, activity: {} };
    }
}

function recordActivity(stats, xp, lesson = false, today = dateKey()) {
    const activity = stats.activity[today] ?? { xp: 0, lessons: 0 };
    stats.activity[today] = { ...activity, xp: activity.xp + xp, lessons: activity.lessons + Number(lesson) };
    stats.xp += xp;
}

export const GamificationService = {
    getStats() {
        const stats = readStats(storageKey());
        let offset = stats.activity[dateKey()] ? 0 : 1;
        let streak = 0;
        while (stats.activity[dateKey(offset)]) {
            streak += 1;
            offset += 1;
        }

        const week = Array.from({ length: 7 }, (_, index) => {
            const daysAgo = 6 - index;
            const date = new Date();
            date.setDate(date.getDate() - daysAgo);
            return {
                label: date.toLocaleDateString(undefined, { weekday: 'short' }),
                xp: 0,
                lessons: 0,
                ...stats.activity[dateKey(daysAgo)]
            };
        });
        return { ...stats, streak, week };
    },

    addXP(amount) {
        const key = storageKey();
        const stats = readStats(key);
        recordActivity(stats, amount);
        localStorage.setItem(key, JSON.stringify(stats));
        return this.getStats();
    },

    completeLesson(id, score, total, missed) {
        const key = storageKey();
        const stats = readStats(key);
        const previous = stats.lessons[id];
        const earned = previous ? 0 : score * 5;
        const improved = !previous || score > previous.score;
        const best = improved ? score : previous.score;
        stats.lessons[id] = { score: best, total, missed };
        recordActivity(stats, earned, !previous);
        localStorage.setItem(key, JSON.stringify(stats));
        return { earned, best };
    },

    completeArcade(day, score) {
        const key = storageKey();
        const stats = readStats(key);
        const previous = stats.activity[day]?.arcadeBest ?? 0;
        const best = Math.max(previous, score);
        const earned = (best - previous) * 5;
        recordActivity(stats, earned, false, day);
        stats.activity[day].arcadeBest = best;
        localStorage.setItem(key, JSON.stringify(stats));
        return { best, earned };
    },

    saveReview(id, mastered) {
        const key = storageKey();
        const stats = readStats(key);
        const result = stats.lessons[id];
        if (!result?.missed?.length) return;
        result.missed = result.missed.filter(letter => !mastered.includes(letter));
        recordActivity(stats, 0);
        localStorage.setItem(key, JSON.stringify(stats));
    }
};
