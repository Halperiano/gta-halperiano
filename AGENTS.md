# Agent Guidelines for GTA Halperiano

## 🎯 Project Identity

**Name:** GTA Halperiano  
**Description:** A GTA-inspired physics sandbox with Three.js and Rapier integration  
**Primary Model:** Ollama qwen3.5:4b  
**Development Cycle:** 30-minute autonomous execution intervals  

---

## 🚫 Strict Rules (Never Violate)

1. **como-iniciar.php** - Never read or modify this file
2. **Git Branches** - Never change branches, never run destructive Git commands
3. **Automated Commits** - Never commit or push automatically
4. **User Changes** - Never overwrite unrelated user changes
5. **Project Directory** - Never leave the project directory
6. **Dependencies** - Do not install unnecessary dependencies
7. **Overlapping Runs** - Do not start another task if a previous run is active
8. **Blockers** - Stop and document blockers instead of retrying indefinitely

---

## ✅ Current Priority Tasks

### BACK-001: Three.js + Rapier Physics Sandbox Integration

**Description:** Consolidate Three.js rendering with Rapier physics into one functional implementation  
**Status:** pending  
**Acceptance Criteria:**
- [ ] Three.js rendering is fully integrated with Rapier physics
- [ ] Physics sandbox runs without errors or crashes
- [ ] Objects can interact with physics forces (gravity, collisions)
- [ ] No duplicate physics systems exist in other modules
- [ ] TypeScript compilation passes with no errors

**DO NOT:** Start character or hand development until the physics sandbox works

---

## 📋 Execution Workflow

```mermaid
graph TD
    A[Start] --> B{Check Blockers}
    B -->|Blocker Found| C[Document & Stop]
    B -->|No Blockers| D[Inspect Git Status]
    D --> E[Read Docs: AGENTS.md/BACKLOG.md/PROGRESS.md]
    F{Backlog Exists?}
    F -->|No| G[Create Prioritized Backlog]
    F -->|Yes| H[Select ONE Task]
    I[Implement Task] --> J{Typecheck, Build, Tests}
    K{Tests Pass?}
    K -->|No| L[Document & Stop]
    K -->|Yes| M[Update PROGRESS.md]
    M --> N{Criteria Met?}
    N -->|No| O[Document Blocker]
    N -->|Yes| P[Mark Task Complete]
    Q[Generate Report] --> R[End Run]
```

---

## 📊 Verification Steps

1. **Typecheck** - `npm run typecheck`
2. **Build** - `npm run build`
3. **Tests** - `npm test`
4. **Validation** - Verify all acceptance criteria are met before marking complete

---

## 🧰 Available Tools & Commands

- `node .opencode/run-autonomous.js` - Run autonomous cycle manually
- `git status --porcelain` - Check uncommitted changes
- `git branch --show-current` - View current branch
- TypeScript (qwen3.5:4b) - Code generation and implementation

---

## 📝 Progress Tracking

All executions update `docs/PROGRESS.md` with:
- Task ID
- Status (pending/in-progress/complete/failured)
- Acceptance criteria verification results
- Any documented blockers or issues

---

Last Updated: December 2026
