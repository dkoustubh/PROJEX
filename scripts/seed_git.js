/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const simpleGit = require('simple-git');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const REPO_STORAGE_PATH = path.join(process.cwd(), 'storage', 'repositories');
const TMP_CLONE_PATH = path.join(process.cwd(), 'tmp', 'seeding-repo');

async function seedGit() {
  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  if (!admin) throw new Error("No admin found in DB");

  const repoName = 'projex-core';
  const bareRepoPath = path.join(REPO_STORAGE_PATH, admin.id, repoName);

  // 1. Create the Bare Repository
  if (!fs.existsSync(bareRepoPath)) {
    fs.mkdirSync(bareRepoPath, { recursive: true });
    await simpleGit(bareRepoPath).init(true);
    console.log(`Created Bare repo at: ${bareRepoPath}`);
  }

  // 2. Setup a temporary working directory to make an initial commit
  if (fs.existsSync(TMP_CLONE_PATH)) {
    fs.rmSync(TMP_CLONE_PATH, { recursive: true, force: true });
  }
  fs.mkdirSync(TMP_CLONE_PATH, { recursive: true });
  
  const git = simpleGit(TMP_CLONE_PATH);
  await git.init();
  
  // 3. Create some dummy files
  fs.writeFileSync(path.join(TMP_CLONE_PATH, 'README.md'), '# Projex Core\n\nThe core engine of the system.\n');
  
  const srcPath = path.join(TMP_CLONE_PATH, 'src');
  fs.mkdirSync(srcPath);
  fs.writeFileSync(path.join(srcPath, 'main.js'), 'console.log("Projex Initialized");\n');
  
  // 4. Commit to the temp repo
  await git.add('./*');
  await git.commit('Initial commit - Scaffolding');
  
  // Create another commit
  fs.writeFileSync(path.join(srcPath, 'utils.js'), 'module.exports = { sum: (a,b) => a + b };\n');
  await git.add('./*');
  await git.commit('Add util module');

  // 5. Add bare repo as remote and push
  await git.addRemote('origin', bareRepoPath);
  
  // push HEAD to master or main
  // Use a generic git push command since default branch name might differ
  await git.raw(['push', 'origin', 'HEAD:refs/heads/main']);
  
  console.log("Successfully seeded git repository with 2 commits on branch 'main'");
  
  // Cleanup tmp
  fs.rmSync(TMP_CLONE_PATH, { recursive: true, force: true });
}

seedGit()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
