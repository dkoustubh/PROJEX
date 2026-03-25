/* Git Service Stub — placeholder for future VCS integration */
export const gitService = {
  status: async () => ({ clean: true, files: [] }),
  log: async () => [],
  diff: async () => "",
  branches: async () => [],
  getBranches: async (ownerId: string, repoName: string) => [],
  getCommits: async (ownerId: string, repoName: string, branch: string) => [],
  getTree: async (ownerId: string, repoName: string, branch: string, path: string) => [],
  getFileContent: async (ownerId: string, repoName: string, branch: string, path: string) => "",
  createRepository: async (ownerId: string, repoName: string) => ({ success: true }),
};
