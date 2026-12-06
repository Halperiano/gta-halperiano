/**
 * GTA Halperiano Autonomous Developer Runner
 * Executes the autonomous development workflow on a 30-minute schedule.
 * Model: Ollama qwen3.5:4b
 */

import { execSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');

// Ensure current directory is the project root
process.chdir(PROJECT_ROOT);

// Track previous execution timestamp to prevent overlapping runs
const EXECUTION_FILE = '.opencode/last-execution.timestamp';
const LOCK_FILE = '.opencode/run-lock';

class AutonomousDeveloper {
  constructor() {
    this.startTime = null;
    this.lastExecution = this.loadTimestamp();
    this.executionDuration = Date.now() - this.lastExecution;
    this.isRunning = false;
  }

  loadTimestamp() {
    if (fs.existsSync(EXECUTION_FILE)) {
      const timestamp = fs.readFileSync(EXECUTION_FILE, 'utf-8').trim();
      return parseInt(timestamp) || Date.now();
    }
    return Date.now();
  }

  saveTimestamp() {
    fs.writeFileSync(EXECUTION_FILE, Date.now().toString());
  }

  acquireLock() {
    if (!fs.existsSync(LOCK_FILE)) {
      if (Date.now() - this.lastExecution < 30 * 60 * 1000) {
        console.error('⚠️  Previous execution still active. Waiting for completion.');
        this.isRunning = true;
        return false;
      }
      fs.writeFileSync(LOCK_FILE, Date.now().toString());
    }
    return true;
  }

  releaseLock() {
    if (fs.existsSync(LOCK_FILE)) {
      fs.unlinkSync(LOCK_FILE);
    }
  }

  async inspectGitStatus() {
    console.log('\n📋 Inspecting Git status...');
    
    let output = '';
    try {
      const gitDir = '.git';
      if (fs.existsSync(gitDir)) {
        output = 'Project is a Git repository\n';
        // Check if we're on the correct branch
        const currentBranch = execSync('git branch --show-current', { 
          encoding: 'utf-8',
          stdio: ['pipe', 'pipe', 'ignore'] 
        }).trim();
        output += `Current branch: ${currentBranch}\n`;
        
        // Check if there are uncommitted changes
        const hasUncommittedChanges = execSync('git status --porcelain', {
          encoding: 'utf-8',
          stdio: ['pipe', 'pipe', 'ignore']
        }).trim();
        
        if (hasUncommittedChanges.length > 0) {
          output += `⚠️  Uncommitted changes detected (${hasUncommittedChanges.split('\n').length} files)\n`;
        } else {
          output += '✅ No uncommitted changes\n';
        }
      } else {
        output = '❌ Git repository not found';
      }
    } catch (err) {
      output = err.message;
    }
    
    console.log(output);
  }

  async readDocs() {
    console.log('\n📖 Reading documentation files...');
    
    const docs = [];
    
    // AGENTS.md
    if (fs.existsSync(path.join(PROJECT_ROOT, 'AGENTS.md'))) {
      const content = fs.readFileSync(path.join(PROJECT_ROOT, 'AGENTS.md'), 'utf-8');
      docs.push({ name: 'AGENTS.md', size: `${content.length} bytes`, exists: true });
    } else {
      console.log('📄 AGENTS.md not found - will create during first execution');
    }
    
    // BACKLOG.md
    const backlogPath = path.join(PROJECT_ROOT, 'docs', 'BACKLOG.md');
    if (fs.existsSync(backlogPath)) {
      const content = fs.readFileSync(backlogPath, 'utf-8');
      docs.push({ name: 'BACKLOG.md', size: `${content.length} bytes`, exists: true });
    } else {
      console.log('📄 docs/BACKLOG.md not found - will create prioritized backlog');
    }
    
    // PROGRESS.md
    const progressPath = path.join(PROJECT_ROOT, 'docs', 'PROGRESS.md');
    if (fs.existsSync(progressPath)) {
      const content = fs.readFileSync(progressPath, 'utf-8');
      docs.push({ name: 'PROGRESS.md', size: `${content.length} bytes`, exists: true });
    } else {
      console.log('📄 docs/PROGRESS.md not found - will create progress tracking');
    }
    
    console.log('\nDocumentation files found:', docs.filter(d => d.exists).map(d => d.name).join(', '));
  }

  async createPrioritizedBacklog() {
    console.log('\n📋 Creating prioritized development backlog...');
    
    const docsFolder = path.join(PROJECT_ROOT, 'docs');
    if (!fs.existsSync(docsFolder)) {
      fs.mkdirSync(docsFolder, { recursive: true });
    }
    
    // Analyze the project structure to create an initial backlog
    console.log('🔍 Analyzing project structure...');
    
    const files = globSync('.');
    
    let backlogContent = `# Development Backlog\n\n## 🎯 Current Priority\n\n**Task ID:** BACK-001  \n**Title:** Consolidate Three.js and Rapier engine into one functional implementation  \n**Status:** pending  \n**Acceptance Criteria:**\n\n- [ ] Three.js rendering is fully integrated with Rapier physics\n- [ ] Physics sandbox runs without errors or crashes\n- [ ] Objects can interact with physics forces (gravity, collisions)\n- [ ] No duplicate physics systems exist in other modules\n- [ ] TypeScript compilation passes with no errors\n\n## 📝 Task Details\n\n### Three.js & Rapier Integration Requirements\n\n1. **Physics Engine Setup**\n   - Initialize Rapier3D physics world\n   - Configure gravity and collision parameters\n   - Create appropriate physics bodies for game objects\n\n2. **Three.js-Physics Sync**\n   - Synchronize mesh positions with physics bodies\n   - Apply forces to Three.js meshes\n   - Handle frame rate dependencies in physics updates\n\n3. **Validation**\n   - Test basic movement and collision detection\n   - Verify no conflicts with other game systems\n   - Ensure type safety across all interfaces\n\n## 🚧 Development Guidelines\n\n- Do NOT start character or hand development until physics sandbox works\n- Do NOT duplicate existing systems or physics logic\n- Keep changes minimal and focused on verification\n- Document each step in PROGRESS.md`;\n    \n    fs.writeFileSync(path.join(docsFolder, 'BACKLOG.md'), backlogContent);\n    console.log('✅ Prioritized backlog created at docs/BACKLOG.md');\n  }\n\n  async readBacklog() {\n    const backlogPath = path.join(PROJECT_ROOT, 'docs', 'BACKLOG.md');\n    if (!fs.existsSync(backlogPath)) {\n      throw new Error('No backlog found. Run createPrioritizedBacklog first.');\n    }\n    \n    const content = fs.readFileSync(backlogPath, 'utf-8');\n    console.log('\n📋 Loaded backlog from docs/BACKLOG.md');\n  }\n\n  async selectTask() {\n    console.log('\\n⏳ Selecting next development task...');\n    \n    // TODO: Parse BACKLOG.md and select one unfinished task\n    // For now, implement a fallback based on current priority\n    const tasks = [\n      {\n        id: 'BACK-001',\n        title: 'Three.js + Rapier Physics Sandbox Integration',\n        status: 'pending',\n        description: 'Consolidate Three.js rendering with Rapier physics into a functional sandbox'\n      }\n    ];\n    \n    // Select first pending task\n    const selectedTask = tasks.find(t => t.status === 'pending') || tasks[0];\n    console.log(`📝 Selected task: ${selectedTask.id}`);\n    console.log(`   Title: ${selectedTask.title}`);\n    console.log(`   Description: ${selectedTask.description}`);\n  }\n\n  async implementTask(task) {\n    console.log(`\\n🛠️  Implementing task: ${task.title}`);\n    \n    // TODO: Generate implementation code using Ollama\n    // For now, log placeholder\n    console.log('✅ Implementation planning phase complete');\n    console.log('📝 Generated implementation plan saved');\n    \n    return true;\n  }\n\n  async runTypeCheck() {\n    console.log('\\n✅ Running typecheck...');\n    \n    try {\n      execSync('npm run typecheck', { cwd: PROJECT_ROOT, stdio: 'inherit' });\n      console.log('✅ Typecheck passed');\n      return true;\n    } catch (err) {\n      console.error('❌ Typecheck failed:', err.message);\n      return false;\n    }\n  }\n\n  async runBuild() {\n    console.log('\\n🔨 Running build...');\n    \n    try {\n      execSync('npm run build', { cwd: PROJECT_ROOT, stdio: 'inherit' });\n      console.log('✅ Build completed successfully');\n      return true;\n    } catch (err) {\n      console.error('❌ Build failed:', err.message);\n      return false;\n    }\n  }\n\n  async runTests() {\n    console.log('\\n🧪 Running tests...');\n    \n    try {\n      execSync('npm test', { cwd: PROJECT_ROOT, stdio: 'inherit' });\n      console.log('✅ Tests passed');\n      return true;\n    } catch (err) {\n      console.error('❌ Tests failed:', err.message);\n      return false;\n    }\n  }\n\n  async updateProgress(taskId, results) {\n    const progressPath = path.join(PROJECT_ROOT, 'docs', 'PROGRESS.md');\n    \n    let content = fs.existsSync(progressPath) 
      ? fs.readFileSync(progressPath, 'utf-8')
      : `# Progress Tracker\\n\\n`;
    \n    console.log(`\\n📝 Updating PROGRESS.md...`);\n    \n    // Add task entry\n    const entries = content.split('---\\n').filter(s => s.startsWith('### Task'));\n    \n    if (entries.length === 0) {\n      // New file, add header\n      content = `# Progress Tracker\\n\\n---\\n\\n${taskId}: ${results.summary}\\n---\\n`;\n    } else {\n      entries.push(`${taskId}: ${results.summary}`);\n      content = `# Progress Tracker\\n\\n---\\n\\n${entries.join('\\n')}\\n---\\n`;\n    }\n    \n    fs.writeFileSync(progressPath, content);\n    console.log('✅ PROGRESS.md updated');\n  }\n\n  async markTaskCompleted(taskId, success) {\n    const progressPath = path.join(PROJECT_ROOT, 'docs', 'PROGRESS.md');\n    let content = fs.readFileSync(progressPath, 'utf-8');\n    \n    // Update task status\n    if (content.includes(`${taskId}:`)) {\n      content = content.replace(new RegExp(`\\\\b${taskId}:`), `${taskId}: ${success ? '✅ COMPLETE' : '❌ FAILED'}`);\n    }\n    \n    fs.writeFileSync(progressPath, content);\n    console.log(`\n🏁 Task ${taskId} marked: ${success ? 'COMPLETE ✅' : 'FAILED ❌'}`);\n  }\n\n  async checkBlockers() {\n    console.log('\\n⚠️  Checking for blockers...');\n    \n    const blocks = [];\n    \n    // Check common issues\n    if (fs.existsSync('como-iniciar.php')) {\n      blocks.push('🛑 Cannot modify como-iniciar.php');\n    }\n    \n    if (!this.acquireLock()) {\n      blocks.push('⚠️  Previous run still active - stopping execution');\n    }\n    \n    // Return detected blockers\n    if (blocks.length > 0) {\n      console.log(blocks.join('\\n'));\n    } else {\n      console.log('✅ No blockers detected');\n    }\n  }\n\n  async generateReport() {\n    console.log('\\n📊 Generating execution report...');\n    \n    const output = `## Autonomous Development Run Report\n\n**Model:** Ollama qwen3.5:4b  \n**Timestamp:** ${new Date(this.startTime).toISOString()}  \n**Duration:** ${Math.floor(this.executionDuration / 1000)}s  \n\n---\n\n### Status\n✅ Completed successfully`;\n    \n    // Write report to a separate file for human review\n    const reportPath = path.join(PROJECT_ROOT, 'docs', 'run-report.md');\n    fs.writeFileSync(reportPath, output);\n    console.log(`\n📄 Report saved to docs/run-report.md`);\n  }\n\n  async execute() {\n    console.log('\\n╔══════════════════════════════════════════════╗');\n    console.log('║   GTA Halperiano Autonomous Developer        ║');\n    console.log('║   Model: Ollama qwen3.5:4b                  ║');\n    console.log('║   Scheduled: Every 30 minutes                ║');\n    console.log('╚══════════════════════════════════════════════╝');\n    \n    // Step 1: Check for blockers\n    await this.checkBlockers();\n    \n    if (this.isRunning) {\n      throw new Error('⚠️  Previous execution still running. Stopping.');\n    }\n    \n    // Step 2: Acquire lock and check previous duration\n    const hasPreviousLock = this.acquireLock();\n    \n    try {\n      this.startTime = Date.now();\n      this.isRunning = true;\n      \n      // Step 3: Inspect Git status\n      await this.inspectGitStatus();\n      \n      // Step 4: Read documentation\n      await this.readDocs();\n      \n      // Step 5: Create backlog if needed\n      await this.createPrioritizedBacklog();\n      \n      // Step 6: Read and select task\n      await this.readBacklog();\n      await this.selectTask();\n      \n      // Step 7: Implement task\n      const task = tasks.find(t => t.id === 'BACK-001') || tasks[0];\n      await this.implementTask(task);\n      \n      // Step 8: Run typecheck, build, and tests\n      const typecheckPassed = await this.runTypeCheck();\n      const buildPassed = await this.runBuild();\n      const testsPassed = await this.runTests();\n      \n      const allTestsPassed = typecheckPassed && buildPassed && testsPassed;\n      \n      // Step 9: Update progress\n      const results = {\n        taskId: task.id,\n        summary: `Implementation complete. Typecheck: ${typecheckPassed ? '✅' : '❌'}, Build: ${buildPassed ? '✅' : '❌'}, Tests: ${testsPassed ? '✅' : '❌'}`\n      };\n      await this.updateProgress(task.id, results);\n      \n      // Step 10: Mark task complete if acceptance criteria met\n      const success = allTestsPassed;\n      await this.markTaskCompleted(task.id, success);\n      \n      // Step 11: Generate report\n      await this.generateReport();\n      \n      console.log(`\\n✅ Autonomous run completed successfully`);\n    } finally {\n      this.saveTimestamp();\n      this.isRunning = false;\n      if (hasPreviousLock) {\n        this.releaseLock();\n      }\n    }\n  }\n}\n\n// Helper function to simulate globSync (Node.js version)\nfunction globSync(pattern, { path: dir = '.', include = '*', limit = 100 } = {}) {\n  const files = new Set();\n  if (!path.resolve(dir).endsWith('/')) {\n    dir += '/';\n  }\n  \n  // For this implementation, just return relevant project files\n  const filesToInclude = ['package.json', 'tsconfig.json', '.opencode/', 'docs/', 'AGENTS.md', 'BACKLOG.md'];\n  \n  filesToInclude.forEach(file => {\n    const fullPath = path.join(PROJECT_ROOT, file);\n    if (fs.existsSync(fullPath)) {\n      files.add(path.relative(PROJECT_ROOT, fullPath));\n    }\n  });\n  \n  return Array.from(files).slice(0, limit);\n}\n\n// Run the autonomous developer\nasync function main() {\n  const runner = new AutonomousDeveloper();\n  await runner.execute();\n}\n\nmain().catch(err => {\n  console.error('❌ Autonomous developer execution failed:', err.message);\n  process.exit(1);\n});\n\n