/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-unused-vars */
const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(cors());

const PORT = 8080;
const REPO_STORAGE_PATH = path.resolve(__dirname, '../../storage/repositories');

app.use((req, res, next) => {
  console.log(`[GIT Microservice] ${req.method} ${req.url}`);
  next();
});

app.use((req, res, next) => {
  if (req.path === '/health') return res.send('Git Microservice is Healthy!');
  const urlParts = req.path.split('/').filter(Boolean);
  if (urlParts.length < 2) return res.status(404).send('Invalid route format');
  
  const ownerId = urlParts[0];
  const repoName = urlParts[1];
  
  if (!repoName) return res.status(404).send('Repo not specified');
  
  // Clean off .git if present just for tracking but git-http-backend expects specific PATH_INFO
  const cleanRepoName = repoName.replace('.git', '');
  
  const projectRoot = path.join(REPO_STORAGE_PATH, ownerId);
  const repoPath = path.join(projectRoot, cleanRepoName);
  
  if (!fs.existsSync(repoPath)) {
    console.error("Repository missing:", repoPath);
    return res.status(404).send('Repository not found on disk');
  }

  // Extract the specific git protocol command (e.g. info/refs, git-upload-pack, git-receive-pack)
  const reqPath = req.path.replace(`/${ownerId}/${repoName}`, '');

  // Setup OS-level Environment Variables for CGI git-http-backend
  const env = {
    ...process.env,
    GIT_PROJECT_ROOT: projectRoot,
    GIT_HTTP_EXPORT_ALL: '1',
    PATH_INFO: `/${cleanRepoName}${reqPath}`,
    REMOTE_USER: 'projex_user', // Authentication placeholder
    REQUEST_METHOD: req.method,
    QUERY_STRING: req.url.split('?')[1] || '',
    CONTENT_TYPE: req.headers['content-type'] || '',
  };

  // Turn on git config for recieving pushes over http if not already set over the bare repo
  // We do it eagerly per request natively to ensure it always evaluates properly
  spawn('git', ['config', 'http.receivepack', 'true'], { cwd: repoPath });

  const child = spawn('git', ['http-backend'], { env });

  // Standard CGI stdout -> HTTP Response Mapper
  let headerParsed = false;
  let stdoutData = Buffer.alloc(0);

  child.stdout.on('data', (chunk) => {
    if (!headerParsed) {
      stdoutData = Buffer.concat([stdoutData, chunk]);
      const headerEndIndex = stdoutData.indexOf('\r\n\r\n');
      if (headerEndIndex !== -1) {
        headerParsed = true;
        const headersStr = stdoutData.slice(0, headerEndIndex).toString('utf-8');
        const lines = headersStr.split('\r\n');
        
        let statusCode = 200;
        lines.forEach((line) => {
          if (line.toLowerCase().startsWith('status:')) {
            statusCode = parseInt(line.split(':')[1].trim(), 10);
          } else {
            const separatorIndex = line.indexOf(':');
            if (separatorIndex !== -1) {
              const k = line.substring(0, separatorIndex).trim();
              const v = line.substring(separatorIndex + 1).trim();
              res.setHeader(k, v);
            }
          }
        });
        
        res.status(statusCode);
        
        // Write the remaining binary body data containing git packets
        const bodyBuf = stdoutData.slice(headerEndIndex + 4);
        if (bodyBuf.length > 0) {
          res.write(bodyBuf);
        }
      }
    } else {
      res.write(chunk); // Stream remaining git pack binary data directly
    }
  });

  child.stdout.on('end', () => {
    res.end();
  });

  child.stderr.on('data', (err) => {
    console.error(`[GIT-HTTP-BACKEND] stderr: ${err.toString()}`);
  });
  
  // Pipe any incoming git pack binary body to the CGI process directly
  req.pipe(child.stdin);
});

app.listen(PORT, () => {
  console.log(`
=============================================
🚀 PROJEX Git Microservice Initialized
=============================================
Port:                ${PORT}
Repository Storage:  ${REPO_STORAGE_PATH}
Format:              http://localhost:${PORT}/{ownerId}/{repoName}.git
=============================================
`);
});
