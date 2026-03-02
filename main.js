const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');

function createWindow() {
    const win = new BrowserWindow({
    width: 600,
    height: 500,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true
    }
    });
    win.loadFile('index.html');
}

app.whenReady().then(() => {
    createWindow();
    // Handle Folder Selection Dialog
    ipcMain.handle('dialog:selectFolder', async () => {
        const { canceled, filePaths } = await dialog.showOpenDialog({ properties: ['openDirectory'] });
        if (canceled) return null;
        return filePaths[0];
    });

    // Handle File Selection Dialog (For JSON files)
    ipcMain.handle('dialog:selectFile', async () => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            properties: ['openFile'],
            filters: [{ name: 'Song List', extensions: ['json'] }] // Only allow .json files
        });
        if (canceled) return null;
        return filePaths[0];
    });
    // Handle the Syncing Logic
    ipcMain.handle('app:sync', async (event, myLibPath, friendLibPath, outputPath) => {
        try {
            const mySongs = fs.readdirSync(myLibPath);
            const friendSongs = fs.readdirSync(friendLibPath);
            const missingSongs = mySongs.filter(song => !friendSongs.includes(song));
            if (missingSongs.length === 0) {
                event.sender.send('sync-status', "Friend's library is already up to date!");
                return;
            }
            event.sender.send('sync-status', `Found ${missingSongs.length} missing songs. Zipping...`);
            
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
        const year = String(now.getFullYear()).slice(-2); // Gets last 2 digits (26)

        const dateStr = `${day}-${month}-${year}`;
        const outputZipPath = path.join(outputPath, `CH_Update_${dateStr}.zip`);

            const outputStream = fs.createWriteStream(outputZipPath);
            const archive = archiver('zip', { zlib: { level: 9 } });
            // Wrap the archiver in a promise so we know when it finishes
            return new Promise((resolve, reject) => {
            outputStream.on('close', () => {
                event.sender.send('sync-status', `Success! Packed ${missingSongs.length} songs.`);
    
                shell.showItemInFolder(outputZipPath); 
    
                resolve();
});
archive.on('progress', (data) => {
    // Check if total entries exist to avoid division by zero
    const total = data.entries.total || 1; 
    const percent = Math.round((data.entries.processed / total) * 100);
    event.sender.send('sync-status', `Zipping: ${percent}% (${data.entries.processed}/${data.entries.total} folders)`);
});
                archive.on('error', (err) => reject(err));
                archive.pipe(outputStream);

                missingSongs.forEach(songFolderName => {
                    const fullSongPath = path.join(myLibPath, songFolderName);
                    if (fs.statSync(fullSongPath).isDirectory()) {
                        archive.directory(fullSongPath, songFolderName);
                    }
                });

                archive.finalize();
            });

        } catch (error) {
            event.sender.send('sync-status', `Error: ${error.message}`);
        }
    });
});

// EXPORT: Create the tiny list file
ipcMain.handle('app:export-list', async (event, myLibPath) => {
    const folders = fs.readdirSync(myLibPath).filter(f => 
        fs.statSync(path.join(myLibPath, f)).isDirectory()
    );
    const { filePath } = await dialog.showSaveDialog({
        title: 'Save Library List',
        defaultPath: 'my_songs.json',
        filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (filePath) {
        fs.writeFileSync(filePath, JSON.stringify(folders, null, 2));
        return "List saved! Send this to your friend.";
    }
});

ipcMain.handle('app:sync-remote', async (event, myLibPath, jsonPath, outputPath) => {
    try {
        const myFolders = fs.readdirSync(myLibPath);
        const friendList = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

        // Filter missing songs and ensure they are actually directories
        const missingSongs = myFolders.filter(songName => {
            const fullPath = path.join(myLibPath, songName);
            return !friendList.includes(songName) && fs.statSync(fullPath).isDirectory();
        });

        if (missingSongs.length === 0) {
            event.sender.send('sync-status', "Friend's library is already up to date!");
            return;
        }

        event.sender.send('sync-status', `Found ${missingSongs.length} missing songs. Zipping...`);

        // Date setup
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = String(now.getFullYear()).slice(-2);
        const dateStr = `${day}-${month}-${year}`;
        const outputZipPath = path.join(outputPath, `CH_Update_${dateStr}.zip`);

        const outputStream = fs.createWriteStream(outputZipPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        return new Promise((resolve, reject) => {
            outputStream.on('close', () => {
                event.sender.send('sync-status', `Success! Packed ${missingSongs.length} songs.`);
                shell.showItemInFolder(outputZipPath);
                resolve();
            });

            archive.on('progress', (data) => {
                const total = data.entries.total || 1;
                const percent = Math.round((data.entries.processed / total) * 100);
                event.sender.send('sync-status', `Zipping: ${percent}% (${data.entries.processed}/${data.entries.total} folders)`);
            });

            archive.on('error', (err) => {
                event.sender.send('sync-status', `Zip Error: ${err.message}`);
                reject(err);
            });

            archive.pipe(outputStream);

            missingSongs.forEach(songFolderName => {
                const fullSongPath = path.join(myLibPath, songFolderName);
                archive.directory(fullSongPath, songFolderName);
            });

            archive.finalize();
        });

    } catch (error) {
        event.sender.send('sync-status', `Error: ${error.message}`);
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});