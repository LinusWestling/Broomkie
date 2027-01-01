import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { createLocalBookingApi } from './backend/localBookingApi';
import { Availability } from './frontend/Availability';
import { colors } from './frontend/controls';

const api = createLocalBookingApi();

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style="dark" />
        <Availability api={api} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
