const { execSync } = require('child_process');
console.log('[ParkOptima Build] Running inside frontend directory directly...');
execSync('npm run build', { stdio: 'inherit' });
console.log('[ParkOptima Build] Build completed successfully!');
