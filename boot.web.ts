// The website: the drawing engine has to load before the game does.
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { registerRootComponent } from 'expo';

LoadSkiaWeb({ locateFile: (file) => file })
  .then(() => registerRootComponent(require('./App').default))
  .catch((e) => {
    console.error(e);
    document.getElementById('loading')!.textContent = 'Kal Dive could not start. Check your internet and open it again.';
  });

if (!__DEV__) {
  navigator.serviceWorker?.register('sw.js').catch((e) => console.warn('Offline play is not available', e));
  navigator.storage?.persist?.().catch(() => {}); // ask the browser never to clear the saved game
}
