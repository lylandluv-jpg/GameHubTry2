import { Platform, Vibration } from 'react-native';

export type RoastCue = 'submit' | 'reveal' | 'vote' | 'win' | 'savage';

interface FeedbackOptions {
  haptics: boolean;
  sound: boolean;
}

/**
 * Haptics use the platform vibrator. GameHub has no audio clips, so Sound
 * strengthens the vibration pattern and Haptics turns the buzz on or off.
 */
export function playCue(cue: RoastCue, options: FeedbackOptions): void {
  if (!options.haptics || Platform.OS === 'web') {
    return;
  }

  const accent = options.sound ? 28 : 16;

  if (cue === 'submit' || cue === 'reveal') {
    Vibration.vibrate(accent);
    return;
  }

  if (cue === 'vote' || cue === 'savage') {
    Vibration.vibrate([0, accent, 40, accent]);
    return;
  }

  Vibration.vibrate([0, accent, 50, accent, 50, accent * 2]);
}
