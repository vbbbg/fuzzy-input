import { storageService } from './services/storage';
import { inputController } from './controllers/input-controller';

// Initialize services
storageService.init();
inputController.init();

// Handle cleanup on unload if necessary (though content scripts usually die with the page)
// window.addEventListener('unload', () => {
//   inputController.destroy();
// });
