import * as Speech from 'expo-speech';

export function readStory(text: string, onFinish?: () => void): void {
  try {
    Speech.stop();
    Speech.speak(text, {
      language: 'en-US',
      rate: 0.94,
      pitch: 1,
      onDone: onFinish,
      onStopped: onFinish,
      onError: onFinish
    });
  } catch {
    onFinish?.();
  }
}

export function stopReading(): void {
  try {
    Speech.stop();
  } catch {
    // The story is still on screen if speech is unavailable.
  }
}
