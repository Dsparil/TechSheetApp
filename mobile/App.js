import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>BandTech 👋</Text>
      <Text>Backend Flask + MariaDB OK, front RN en place.</Text>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  title: {
    fontSize: 24,
    color: '#fff',
    marginBottom: 12,
    fontWeight: 'bold'
  }
});
