let currentMode = 0;
const modes = ['Red Punch', 'Blue Cannon', 'Rail Gun', 'Reflect Shield', 'No Mode'];

function cycleMode() {
    currentMode = (currentMode + 1) % modes.length;
    console.log(`Current Mode: ${modes[currentMode]}`);
}

document.addEventListener('keydown', function(event) {
    if (event.key === 'q' || event.key === 'Q') {
        cycleMode();
    }
});
