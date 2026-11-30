import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import { springConfig } from '../../../systems/AnimationPresets';
import { theme } from '../../../systems/ThemeSystem';
import { CoupleQuestionOption } from '../engine/CouplesMatchTypes';
import { couplesPalette } from '../palette';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function Choice({
  label,
  selected,
  onPress
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      style={[styles.choice, selected && styles.choiceOn, style]}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.96, springConfig);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, springConfig);
      }}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextOn]}>{label}</Text>
    </AnimatedPressable>
  );
}

interface AnswerInputProps {
  options?: CoupleQuestionOption[];
  selectedOptionId: string | null;
  draft: string;
  onSelect: (optionId: string) => void;
  onDraft: (value: string) => void;
}

const AnswerInput: React.FC<AnswerInputProps> = ({
  options,
  selectedOptionId,
  draft,
  onSelect,
  onDraft
}) => {
  if (options && options.length > 0) {
    return (
      <View style={styles.stack}>
        {options.map(option => (
          <Choice
            key={option.id}
            label={option.label}
            selected={selectedOptionId === option.id}
            onPress={() => onSelect(option.id)}
          />
        ))}
        <Text style={styles.or}>Or type your own answer</Text>
        <TextInput
          value={selectedOptionId ? '' : draft}
          onChangeText={onDraft}
          placeholder="Custom answer"
          placeholderTextColor="rgba(255,255,255,0.45)"
          style={styles.input}
        />
      </View>
    );
  }

  return (
    <TextInput
      value={draft}
      onChangeText={onDraft}
      placeholder="Type an answer"
      placeholderTextColor="rgba(255,255,255,0.45)"
      style={[styles.input, styles.free]}
      multiline
    />
  );
};

const styles = StyleSheet.create({
  stack: {
    gap: theme.spacing.sm
  },
  choice: {
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: 'rgba(20, 8, 31, 0.35)'
  },
  choiceOn: {
    borderColor: couplesPalette.yellow,
    backgroundColor: 'rgba(253, 253, 78, 0.16)'
  },
  choiceText: {
    color: couplesPalette.white,
    fontWeight: '700',
    fontSize: 16
  },
  choiceTextOn: {
    color: couplesPalette.yellow
  },
  or: {
    color: 'rgba(255,255,255,0.7)',
    marginTop: theme.spacing.sm
  },
  input: {
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: couplesPalette.white,
    color: couplesPalette.white,
    padding: theme.spacing.md,
    fontSize: 18,
    backgroundColor: 'rgba(20, 8, 31, 0.35)'
  },
  free: {
    minHeight: 96,
    textAlignVertical: 'top'
  }
});

export default AnswerInput;
