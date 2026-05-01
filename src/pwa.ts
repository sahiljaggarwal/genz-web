import { registerSW } from 'virtual:pwa-register';

registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('New content available, click to refresh');
  },
  onOfflineReady() {
    console.log('App ready to work offline');
  },
});
