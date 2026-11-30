import { Platform, Vibration } from 'react-native';

export type FeedbackCue = 'flip' | 'match' | 'mismatch' | 'challenge' | 'win';

export function playCue(cue: FeedbackCue, enabled: boolean): void {
  if (!enabled || Platform.OS === 'web') {
    return;
  }

  if (cue === 'flip') {
    Vibration.vibrate(12);
    return;
  }

  if (cue === 'match' || cue === 'challenge') {
    Vibration.vibrate([0, 18, 40, 28]);
    return;
  }

  if (cue === 'mismatch') {
    Vibration.vibrate(36);
    return;
  }

  Vibration.vibrate([0, 28, 50, 28, 50, 70]);
}
