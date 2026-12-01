import { registerRootComponent } from 'expo';
import { registerGlobals } from '@livekit/react-native';
import App from './App';

// LiveKit WebRTC 네이티브 글로벌 초기화 (EAS Development Build / Production 필수)
try {
  registerGlobals();
} catch {
  // Expo Go 환경에서는 네이티브 WebRTC 모듈이 없으므로 무시
}

registerRootComponent(App);
