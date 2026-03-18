const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function checkNAS() {
    const storagePath = process.env.STORAGE_PATH || path.join(process.cwd(), "shared_docs");
    console.log(`\n🔍 CHECKING NAS CONFIGURATION...`);
    console.log(`-----------------------------------`);
    console.log(`Configured Path: ${storagePath}`);

    try {
        // 1. Check if path exists
        if (!fs.existsSync(storagePath)) {
            console.log(`❌ STATUS: DISCONNECTED (Path does not exist)`);
            console.log(`💡 Tip: Ensure the NAS is mounted at '${storagePath}'`);
            return;
        }

        // 2. Check if it's a directory
        const stats = fs.statSync(storagePath);
        if (!stats.isDirectory()) {
            console.log(`❌ STATUS: ERROR (Path exists but is not a directory)`);
            return;
        }

        // 3. Try to write a test file
        const testFile = path.join(storagePath, `nas_test_${Date.now()}.txt`);
        try {
            fs.writeFileSync(testFile, 'Projex NAS Connectivity Test');
            console.log(`✅ STATUS: CONNECTED & WRITABLE`);
            console.log(`📂 Real Disk Location: ${path.resolve(storagePath)}`);
            
            // Clean up
            fs.unlinkSync(testFile);
        } catch (err) {
            console.log(`⚠️  STATUS: READ-ONLY (Cannot write to location)`);
            console.log(`Error: ${err.message}`);
        }

        // 4. Verification for other users (Simulation)
        console.log(`-----------------------------------`);
        console.log(`Can other users see files?`);
        console.log(`- If this is a Network Share (SMB/NFS) mounted at the same path on all PCs, YES.`);
        console.log(`- If this path only exists on YOUR PC, other users will NOT see the files.`);
        
    } catch (error) {
        console.log(`❌ CRITICAL ERROR: ${error.message}`);
    }
}

checkNAS();
