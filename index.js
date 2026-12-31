import {AppRegistry} from 'react-native';
import App from './App';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => function Root() {
  return <SafeAreaProvider><App /></SafeAreaProvider>;
});
