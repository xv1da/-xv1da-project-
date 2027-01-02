import {AppRegistry} from 'react-native';
import NativeApp from './NativeApp';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => NativeApp);
