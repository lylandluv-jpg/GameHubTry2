import {Stack} from 'expo-router';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {GameSessionProvider} from '../src/systems/GameSessionContext';
import {LanguageProvider} from '../src/systems/LanguageContext';
import {UserProfileProvider} from '../src/systems/UserProfileContext';
import {FavoritesProvider} from '../src/systems/FavoritesContext';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <LanguageProvider>
        <UserProfileProvider>
        <FavoritesProvider>
        <GameSessionProvider>
          <Stack screenOptions={{headerShown: false}}>
          <Stack.Screen name="index" options={{headerShown: false}} />
          <Stack.Screen name="dashboard" options={{headerShown: false}} />
          <Stack.Screen name="settings" options={{headerShown: false}} />
          <Stack.Screen name="username-avatar" options={{headerShown: false}} />
          <Stack.Screen name="subscription" options={{headerShown: false}} />
          <Stack.Screen name="game-setup" options={{headerShown: false}} />
          <Stack.Screen name="rules-preview" options={{headerShown: false}} />
          <Stack.Screen name="simple-truth-or-dare" options={{headerShown: false}} />
          <Stack.Screen name="truth-or-dare" options={{headerShown: false}} />
          <Stack.Screen name="truth-or-dare-rules" options={{headerShown: false}} />
          <Stack.Screen name="truth-or-dare-setup" options={{headerShown: false}} />
          <Stack.Screen name="truth-or-dare-game" options={{headerShown: false}} />
          <Stack.Screen name="never-have-i-ever" options={{headerShown: false}} />
          <Stack.Screen name="would-you-rather" options={{headerShown: false}} />
          <Stack.Screen name="result" options={{headerShown: false}} />
        </Stack>
      </GameSessionProvider>
        </FavoritesProvider>
        </UserProfileProvider>
        </LanguageProvider>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
