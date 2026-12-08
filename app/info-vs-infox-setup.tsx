// Info vs InfoX Setup page - Category selection for the game
// Single category selection with horizontal scrollable category buttons

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { theme } from '../src/systems/ThemeSystem';
import { useFadeIn } from '../src/systems/AnimationPresets';
import { useGameSession } from '../src/systems/GameSessionContext';
import AnimatedButton from '../src/components/AnimatedButton';
import { setupChipBadgeColor, setupChipContainerStyle, setupChipLabelStyle } from '../src/setup/setupChipStyles';

const CATEGORIES = [
  { id: 'General Knowledge', name: 'General Knowledge', color: '#E74C3C' },
  { id: 'History', name: 'History', color: '#9B59B6' },
  { id: 'Animals', name: 'Animals', color: '#F39C12' },
  { id: 'Pop Culture', name: 'Pop Culture', color: '#E91E8C' },
  { id: 'Space & Universe', name: 'Space & Universe', color: '#3F51B5' },
  { id: 'Food & Drink', name: 'Food & Drink', color: '#FF6B9D' },
  { id: 'Laws & Weird Rules', name: 'Laws & Weird Rules', color: '#FF8C42' },
  { id: 'Tech & Internet', name: 'Tech & Internet', color: '#00B894' },
  { id: 'Psychology', name: 'Psychology', color: '#9B59B6' }
];

export default function InfoVsInfoXSetupScreen() {
  const router = useRouter();
  const { setSelectedGameId, setSelectedCategories } = useGameSession();
  const { animatedStyle: fadeStyle, animate: animateFade } = useFadeIn();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    animateFade();
    setSelectedGameId('info_vs_infox');
  }, []);

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(prev => (prev === categoryId ? null : categoryId));
  };

  const handleStartGame = () => {
    if (!selectedCategory) {
      Alert.alert('Error', 'Please select a category');
      return;
    }

    setSelectedCategories([selectedCategory]);
    router.push('/info-vs-infox' as any);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.header, fadeStyle]}>
          <Text style={styles.title}>Info vs InfoX</Text>
          <Text style={styles.subtitle}>Setup your game</Text>
        </Animated.View>

        {/* Info Box */}
        <Animated.View style={[styles.infoBox, fadeStyle]}>
          <Text style={styles.infoBoxTitle}>How to Play</Text>
          <Text style={styles.infoBoxText}>
            You will be shown 10 random statements from the selected category. Guess if each statement is true (INFO) or false (INFOX). You have 15 seconds per question.
          </Text>
        </Animated.View>

        {/* Category Selection */}
        <Animated.View style={[styles.section, fadeStyle]}>
          <Text style={styles.sectionTitle}>Select Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesContainer}
          >
            {CATEGORIES.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  setupChipContainerStyle(selectedCategory === category.id, category.color)
                ]}
                onPress={() => handleCategorySelect(category.id)}
              >
                <Text
                  style={[
                    styles.categoryButtonText,
                    setupChipLabelStyle(selectedCategory === category.id, category.color)
                  ]}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animated.View>
      </ScrollView>

      {/* Fixed Start Button */}
      <View style={styles.buttonContainer}>
        <AnimatedButton
          title="Start Game"
          onPress={handleStartGame}
          variant="primary"
          fullWidth
          disabled={!selectedCategory}
          style={styles.nextButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  scrollView: {
    flex: 1
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl
  },
  header: {
    marginBottom: theme.spacing.xl
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    textAlign: 'center'
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center'
  },
  infoBox: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.success
  },
  infoBoxTitle: {
    ...theme.typography.h3,
    color: theme.colors.success,
    marginBottom: theme.spacing.sm
  },
  infoBoxText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    lineHeight: 22
  },
  section: {
    marginBottom: theme.spacing.xl
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.md
  },
  categoriesContainer: {
    paddingRight: theme.spacing.md
  },
  categoryButton: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.full,
    borderWidth: 2,
    marginRight: theme.spacing.md,
    backgroundColor: theme.colors.card,
    alignItems: 'center'
  },
  categoryButtonActive: {
    backgroundColor: theme.colors.cardDark
  },
  categoryButtonText: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600'
  },
  buttonContainer: {
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    ...theme.shadows.lg
  },
  nextButton: {
    paddingVertical: theme.spacing.md
  }
});
