import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RECIPES } from './src/data/recipes';
import { Recipe } from './src/types/recipe';
import { HomeScreen } from './src/screens/HomeScreen';
import { IngredientsScreen } from './src/screens/IngredientsScreen';
import { CookingScreen } from './src/screens/CookingScreen';

type ScreenMode = 'home' | 'ingredients' | 'cooking';

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('home');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [missingIngredients, setMissingIngredients] = useState<string[]>([]);
  const [serverUrl, setServerUrl] = useState<string>(
    process.env.EXPO_PUBLIC_AGENT_SERVER_URL ?? 'http://172.30.1.14:8787'
  );
  const userId = 'wino-iphone';

  const handleSelectRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setMissingIngredients([]);
    setScreen('ingredients');
  };

  const handleStartCooking = (missingNames: string[]) => {
    setMissingIngredients(missingNames);
    setScreen('cooking');
  };

  const handleResetHome = () => {
    setScreen('home');
    setSelectedRecipe(null);
    setMissingIngredients([]);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {screen === 'home' && (
        <HomeScreen
          recipes={RECIPES}
          serverUrl={serverUrl}
          userId={userId}
          onSaveServerUrl={setServerUrl}
          onSelectRecipe={handleSelectRecipe}
        />
      )}
      {screen === 'ingredients' && selectedRecipe && (
        <IngredientsScreen
          recipe={selectedRecipe}
          onBack={handleResetHome}
          onStartCooking={handleStartCooking}
        />
      )}
      {screen === 'cooking' && selectedRecipe && (
        <CookingScreen
          recipe={selectedRecipe}
          missingIngredientNames={missingIngredients}
          serverUrl={serverUrl}
          userId={userId}
          onFinish={handleResetHome}
        />
      )}
    </SafeAreaProvider>
  );
}
