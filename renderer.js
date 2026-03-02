const navLocal = document.getElementById('nav-local');
const navRemote = document.getElementById('nav-remote');
const screenLocal = document.getElementById('screen-local');
const screenRemote = document.getElementById('screen-remote');

navLocal.addEventListener('click', () => {
    navLocal.classList.add('active');
     navRemote.classList.remove('active');
    screenLocal.classList.add('active'); 
    screenRemote.classList.remove('active');
});

navRemote.addEventListener('click', () => {
    navRemote.classList.add('active'); 
    navLocal.classList.remove('active');
    screenRemote.classList.add('active'); 
    screenLocal.classList.remove('active'); 
});

// State to hold the paths
let paths = { myLib: null, friendLib: null, output: null };
let remotePaths = { myLib: null, json: null, output: null };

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

document.getElementById('btn-export-list').addEventListener('click', async () => {
    // You'll need to select your library first or have it stored
    const libPath = await window.api.selectFolder();
    if (libPath) {
        const result = await window.api.exportLibrary(libPath);
        document.getElementById('status').innerText = result || "Exported!";
    }
});

document.getElementById('btn-import-json').addEventListener('click', async () => {
    // Note: We'll need a new API bridge for 'selectFile' instead of 'selectFolder'
    const filePath = await window.api.selectFile(); 
    if (filePath) {
        remotePaths.json = filePath;
        document.getElementById('path-friend-json').innerText = filePath;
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

// Add listeners for the Remote folder buttons
document.getElementById('btn-select-my-lib-remote').addEventListener('click', async () => {
    const folderPath = await window.api.selectFolder();
    if (folderPath) {
        remotePaths.myLib = folderPath;
        document.getElementById('path-my-lib-remote').innerText = folderPath;
    }
});

document.getElementById('btn-output-remote').addEventListener('click', async () => {
    const folderPath = await window.api.selectFolder();
    if (folderPath) {
        remotePaths.output = folderPath;
        document.getElementById('path-output-remote').innerText = folderPath;
    }
});

// The Remote Sync Button
document.getElementById('btn-sync-remote').addEventListener('click', async () => {
    if (!remotePaths.myLib || !remotePaths.json || !remotePaths.output) {
        alert("Please select your library, the JSON file, and an output folder!");
        return;
    }
    document.getElementById('status').innerText = "Processing Remote Sync...";
    // Make sure your preload.js exposes 'syncRemote'
    await window.api.syncRemote(remotePaths.myLib, remotePaths.json, remotePaths.output);
});