import { Platform, Vibration } from 'react-native';

export type RapidFireCue = 'ready' | 'tick' | 'warning' | 'success' | 'fail' | 'win' | 'skip';

export function playCue(cue: RapidFireCue, enabled: boolean): void {
  if (!enabled || Platform.OS === 'web') {
    return;
  }

  if (cue === 'ready' || cue === 'tick') {
    Vibration.vibrate(12);
    return;
  }

  if (cue === 'warning') {
    Vibration.vibrate([0, 30, 40, 40]);
    return;
  }

  if (cue === 'success' || cue === 'win') {
    Vibration.vibrate([0, 20, 40, 28, 50, 60]);
    return;
  }

  if (cue === 'skip') {
    Vibration.vibrate(20);
    return;
  }

  Vibration.vibrate([0, 50, 40, 50]);
}
