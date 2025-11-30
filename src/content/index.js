import { storageService } from './services/storage';
import { inputController } from './controllers/input-controller';

// Initialize services
console.log('Content Script Entry Point Loaded');
storageService.init();
inputController.init();

// Handle cleanup on unload if necessary (though content scripts usually die with the page)
// window.addEventListener('unload', () => {
//   inputController.destroy();
// });
