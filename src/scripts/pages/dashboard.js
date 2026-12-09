import { chapters, getAdventure } from '../services/AdventureService.js';
import { SessionManager } from '../services/SessionManager.js';
import { GamificationService } from '../services/GamificationService.js';
import { WordbookService } from '../services/WordbookService.js';
import { lessons, nextLesson } from '../services/lessons.js';

function updateWordbookLink() {
    const due = WordbookService.getDueWords().length;
    document.getElementById('dashboard-wordbook').textContent = due ? `Open Wordbook (${due} due)` : 'Open Wordbook';
}

const adventureLink = document.getElementById('dashboard-adventure');
const adventureHref = adventureLink.href;
const adventureStatus = document.getElementById('dashboard-adventure-status');
const adventureIntro = adventureStatus.textContent;

function updateAdventureLink() {
    const adventure = getAdventure();
    const completed = chapters.filter(chapter => adventure.completed[chapter.id]).length;
    const active = chapters.find(chapter => adventure.runs[chapter.id]);
    adventureStatus.textContent = completed || active ? `${completed} of ${chapters.length} chapters complete` : adventureIntro;
    adventureLink.href = active ? `${adventureHref}?chapter=${active.id}` : adventureHref;
    adventureLink.textContent = active ? 'Resume Adventure' : 'Open Adventure';
}

window.addEventListener('pageshow', updateWordbookLink);
window.addEventListener('pageshow', updateAdventureLink);
document.addEventListener('DOMContentLoaded', () => {
    updateWordbookLink();
    updateAdventureLink();
    const user = SessionManager.getUser();
    if (user) {
        document.getElementById('welcome-message').innerText = `Welcome back, ${user.name}!`;
    }

    const stats = GamificationService.getStats();
    document.getElementById('xp-value').innerText = stats.xp.toLocaleString();
    document.getElementById('streak-value').innerText = stats.streak.toLocaleString();

    const weekTotal = stats.week.reduce((total, day) => total + day.lessons, 0);
    const total = Object.keys(stats.lessons).length;
    document.getElementById('lesson-count').textContent = `${total} of ${lessons.length} lessons completed · ${weekTotal} of 5 toward your weekly goal`;
    const next = nextLesson(stats.lessons);
    const continueLink = document.getElementById('continue-learning');
    if (next) continueLink.href += `?lesson=${next.id}`;
    else continueLink.textContent = 'Practice Again';

    const activity = document.getElementById('activity-grid');
    for (const day of stats.week) {
        const label = document.createElement('span');
        label.className = 'text-center text-muted text-sm';
        label.textContent = day.label;
        activity.append(label);
    }
    for (const day of stats.week) {
        const cell = document.createElement('span');
        cell.className = `heat-cell heat-${Math.min(4, Math.ceil(day.xp / 5))}`;
        cell.title = `${day.label}: ${day.xp} XP`;
        cell.setAttribute('aria-label', cell.title);
        activity.append(cell);
    }

    const goalPercentage = Math.min(100, weekTotal * 20);
    document.getElementById('goal-value').innerText = `${goalPercentage}%`;
    document.getElementById('goal-progress').style.background = `conic-gradient(var(--clr-primary) ${goalPercentage}%, var(--clr-border) 0)`;
});
