// State to hold the paths
let paths = { myLib: null, friendLib: null, output: null };

// Button listeners for selecting folders
document.getElementById('btn-my-lib').addEventListener('click', async () => {
    const folderPath = await window.api.selectFolder();
    if (folderPath) {
        paths.myLib = folderPath;
        document.getElementById('path-my-lib').innerText = folderPath;
    }
});

document.getElementById('btn-friend-lib').addEventListener('click', async () => {
    const folderPath = await window.api.selectFolder();
    if (folderPath) {
        paths.friendLib = folderPath;
        document.getElementById('path-friend-lib').innerText = folderPath;
    }
});

document.getElementById('btn-output').addEventListener('click', async () => {
    const folderPath = await window.api.selectFolder();
    if (folderPath) {
        paths.output = folderPath;
        document.getElementById('path-output').innerText = folderPath;
    }
});

// The Sync Button
document.getElementById('btn-sync').addEventListener('click', async () => {
    if (!paths.myLib || !paths.friendLib || !paths.output) {
        alert("Please select all three folders first!");
        return;
    }
    document.getElementById('status').innerText = "Processing...";
    await window.api.syncLibraries(paths.myLib, paths.friendLib, paths.output);
});

// Listen for updates
window.api.onStatusUpdate((message) => {
    const statusDiv = document.getElementById('status');
    const progressBar = document.getElementById('progress-bar');
    
    statusDiv.innerText = message;
    
    // Regex to find the number before the % sign
    const match = message.match(/(\d+)%/);
    if (match) {
        const percent = match[1];
        progressBar.style.width = percent + '%';
    }

    if (message.includes('Success')) {
        progressBar.style.background = '#28a745'; // Turn green on finish
        progressBar.style.width = '100%';
    }
});