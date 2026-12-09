const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const button = document.getElementById('start-btn');
const status = document.getElementById('speech-status');
const result = document.getElementById('result');
const box = document.getElementById('transcript-box');

if (!Recognition) {
    button.disabled = true;
    status.textContent = 'Speech transcription is unavailable in this browser.';
} else {
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    let failed = false;

    function setRecording(active) {
        button.disabled = false;
        button.classList.toggle('recording', active);
        box.classList.toggle('active', active);
        button.setAttribute('aria-label', active ? 'Stop transcription' : 'Start transcription');
    }

    recognition.onstart = () => {
        result.textContent = '';
        status.textContent = 'Listening… Select the microphone to stop.';
        setRecording(true);
    };

    recognition.onresult = event => {
        result.textContent = Array.from(event.results, item => item[0].transcript).join(' ');
    };

    recognition.onerror = event => {
        failed = true;
        status.textContent = event.error === 'not-allowed'
            ? 'Microphone permission was denied. Allow access in your browser and try again.'
            : 'Speech transcription stopped. Check your microphone and try again.';
    };

    recognition.onend = () => {
        setRecording(false);
        if (!failed) status.textContent = result.textContent ? 'Transcription ended.' : 'No speech was detected. Try again.';
    };

    button.addEventListener('click', () => {
        button.disabled = true;
        try {
            if (button.classList.contains('recording')) {
                recognition.stop();
            } else {
                failed = false;
                status.textContent = 'Starting transcription…';
                recognition.start();
            }
        } catch {
            setRecording(false);
            status.textContent = 'Could not start or stop transcription. Try again.';
        }
    });
}
