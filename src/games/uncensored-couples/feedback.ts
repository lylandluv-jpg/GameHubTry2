import { Platform, Vibration } from 'react-native';

export type CouplesCue = 'tap' | 'match' | 'mismatch' | 'win';

interface FeedbackOptions {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export function playCouplesCue(cue: CouplesCue, options: FeedbackOptions): void {
  if (Platform.OS === 'web' || !options.hapticsEnabled) {
    return;
  }

  const celebrate = options.soundEnabled;

  if (cue === 'tap') {
    Vibration.vibrate(celebrate ? 16 : 10);
    return;
  }

  if (cue === 'match') {
    Vibration.vibrate(celebrate ? [0, 18, 40, 28] : 18);
    return;
  }

  if (cue === 'mismatch') {
    Vibration.vibrate(celebrate ? 40 : 24);
    return;
  }

  Vibration.vibrate(celebrate ? [0, 28, 50, 28, 50, 70] : [0, 24, 40, 24]);
}
