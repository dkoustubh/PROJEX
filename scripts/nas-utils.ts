import fs from 'fs';
import path from 'path';

/**
 * PROJEX NAS UTILITY
 * Handles folder creation and deletion on the mounted NAS drive.
 * Mac Mount Point: /Volumes/projex pms/Tracker Master Report
 */

const NAS_MOUNT_PATH = "/Volumes/projex pms/Tracker Master Report";

export function createNasFolder(projectCode: string) {
  const fullPath = path.join(NAS_MOUNT_PATH, projectCode);
  try {
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
      console.log(`✅ [NAS] Created folder for: ${projectCode}`);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`❌ [NAS] Create Error for ${projectCode}:`, error);
    return false;
  }
}

export function deleteNasFolder(projectCode: string) {
  const fullPath = path.join(NAS_MOUNT_PATH, projectCode);
  try {
    if (fs.existsSync(fullPath)) {
      fs.rmSync(fullPath, { recursive: true, force: true });
      console.log(`🗑️ [NAS] Deleted folder for: ${projectCode}`);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`❌ [NAS] Delete Error for ${projectCode}:`, error);
    return false;
  }
}

// CLI Support: npm run nas:create -- PROJECT_CODE
if (require.main === module) {
  const args = process.argv.slice(2);
  const action = args[0]; // create or delete
  const code = args[1];

  if (!code) {
    console.error("Usage: ts-node scripts/nas-utils.ts <create|delete> <project_code>");
    process.exit(1);
  }

  if (action === "create") createNasFolder(code);
  else if (action === "delete") deleteNasFolder(code);
  else console.log("Invalid action. Use 'create' or 'delete'.");
}
