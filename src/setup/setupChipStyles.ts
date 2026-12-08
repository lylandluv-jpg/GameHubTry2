import { TextStyle, ViewStyle } from 'react-native';
import { theme } from '../systems/ThemeSystem';

function contrastTextOn(hex: string): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return theme.colors.text;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? theme.colors.background : theme.colors.text;
}

/** Pill / chip for packs and categories on setup screens */
export function setupChipContainerStyle(
  selected: boolean,
  accentColor: string = theme.colors.success
): ViewStyle {
  if (selected) {
    return {
      backgroundColor: accentColor,
      borderColor: accentColor,
      borderWidth: 2
    };
  }
  return {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
    borderWidth: 2
  };
}

export function setupChipLabelStyle(
  selected: boolean,
  accentColor: string = theme.colors.success
): TextStyle {
  if (selected) {
    return {
      color: contrastTextOn(accentColor),
      fontWeight: '700'
    };
  }
  return {
    color: theme.colors.textSecondary,
    fontWeight: '600'
  };
}

export function setupChipBadgeColor(
  selected: boolean,
  accentColor: string = theme.colors.success
): string {
  return selected ? contrastTextOn(accentColor) : theme.colors.textMuted;
}