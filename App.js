import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useThemeStudio } from './src/theme/ThemeContext';
import { SpotifyProvider } from './src/integrations/spotify/SpotifyContext';
import { Navigator } from './src/navigation/Navigator';
import HomeScreen from './src/screens/HomeScreen';
import ThemesScreen from './src/screens/ThemesScreen';
import CustomizeScreen from './src/screens/CustomizeScreen';
import SpotifyScreen from './src/screens/SpotifyScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ThemeDetailScreen from './src/screens/ThemeDetailScreen';
import ImportExportScreen from './src/screens/ImportExportScreen';
import LimitationsScreen from './src/screens/LimitationsScreen';
import PhoneNowPlayingScreen from './src/screens/PhoneNowPlayingScreen';

const tabScreens = {
  Home: { component: HomeScreen }, Themes: { component: ThemesScreen }, Customize: { component: CustomizeScreen },
  Spotify: { component: SpotifyScreen }, Settings: { component: SettingsScreen },
};
const stackScreens = {
  ThemeDetail: { component: ThemeDetailScreen, title: 'Theme preview' },
  ImportExport: { component: ImportExportScreen, title: 'Import & export' },
  Limitations: { component: LimitationsScreen, title: 'Limitations' },
  PhoneNowPlaying: { component: PhoneNowPlayingScreen, title: 'On this phone' },
};

class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: '#101311', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <Text style={{ color: '#F5F7F5', fontSize: 20, fontWeight: '800' }}>Something went wrong</Text>
        <Text style={{ color: '#8E9991', marginTop: 10, textAlign: 'center' }}>{String(this.state.error?.message || this.state.error)}</Text>
        <Text onPress={() => this.setState({ error: null })} style={{ color: '#1ED760', marginTop: 20, fontWeight: '800' }}>Try again</Text>
      </View>
    );
  }
}

function Root() {
  const { loaded } = useThemeStudio();
  if (!loaded) return <View style={{ flex: 1, backgroundColor: '#101311', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#1ED760" /></View>;
  return <Navigator tabScreens={tabScreens} stackScreens={stackScreens} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <SpotifyProvider>
            <Root />
          </SpotifyProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
