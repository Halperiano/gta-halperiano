#!/usr/bin/env node
/**
 * Automated PR Summary Script for GTA Halperiano
 * Runs every 30 minutes to check for open PRs and summarize them
 */

const axios = require('axios');

// GitHub API configuration (replace with your actual credentials)
const GITHUB_API_URL = 'https://api.github.com';
const OAUTH_TOKEN = process.env.GITHUB_TOKEN || 'your-github-token-here'; // Required for unauthenticated calls
const REPO_OWNER = 'gta-halperiano';
const REPO_NAME = 'gta-halperiano';

/**
 * Get open PRs from the repository
 */
async function getOpenPRs() {
  try {
    const response = await axios.get(`${GITHUB_API_URL}/${REPO_OWNER}/${REPO_NAME}/pulls`, {
      headers: {
        'Authorization': `token ${OAUTH_TOKEN}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching PRs:', error.message);
    return [];
  }
}

/**
 * Count total open and closed PRs over time
 */
async function getPRStatistics() {
  try {
    const prs = await getOpenPRs();
    
    let openCount = 0;
    let recentActivity = {};
    
    for (const pr of prs) {
      openCount++;
      
      // Track activity per day
      const date = new Date(pr.created_at).toISOString().split('T')[0];
      if (!recentActivity[date]) {
        recentActivity[date] = 0;
      }
      recentActivity[date]++;
    }
    
    return { openCount, recentActivity };
  } catch (error) {
    console.error('Error fetching PR statistics:', error.message);
    return { openCount: 0, recentActivity: {} };
  }
}

/**
 * Format and print the summary to stdout
 */
function formatSummary(prs, totalOpen, activity, timestamp) {
  console.log('\n========================================');
  console.log(`PR Summary - ${timestamp}`);
  console.log('========================================');
  
  if (prs.length > 0) {
    console.log(`\n📦 Found ${prs.length} open PR(s):\n`);
    
    // Group by state
    const openPrs = prs.filter(p => p.state === 'open');
    const closedPrs = prs.filter(p => p.state !== 'open');
    
    console.log(`  • Open: ${openPrs.length} PR(s)`);
    if (closedPrs.length > 0) {
      console.log(`  • Closed: ${closedPrs.length}`);
    }
    
    // List open PR titles and numbers
    openPrs.forEach(pr => {
      const author = pr.user?.login || 'Unknown';
      console.log(`  #${pr.number} - "${pr.title}" by @${author}`);
    });
  } else {
    console.log('\n✅ No open PRs found');
  }
  
  // Activity summary if available
  if (Object.keys(activity).length > 0) {
    const sortedDates = Object.keys(activity).sort().reverse();
    console.log(`\n📊 Recent activity:`);
    sortedDates.forEach(date => {
      const count = activity[date];
      console.log(`  • ${date}: ${count} PR(s)`);
    });
  }
  
  if (totalOpen > 0) {
    console.log(`\n📈 Total PRs tracked: ${totalOpen}`);
  }
  
  console.log('\n========================================');
}

/**
 * Main automation loop - runs every 30 minutes via cron-like execution
 */
async function main() {
  const timestamp = new Date().toLocaleString('en-US', { 
    dateStyle: 'full', 
    timeStyle: 'short' 
  });
  
  console.log(`🔍 Starting PR monitoring...`);
  
  const prs = await getOpenPRs();
  const totalOpen = prs.length;
  const activity = {};
  
  // Track all-time activity by calculating from creation dates
  for (const pr of prs) {
    const date = new Date(pr.created_at).toISOString().split('T')[0];
    if (!activity[date]) {
      activity[date] = 0;
    }
    activity[date]++;
  }
  
  // If we got a response with data, format it
  if (totalOpen > 0) {
    formatSummary(prs, totalOpen, activity, timestamp);
  } else {
    console.log(`✅ No open PRs to report as of ${timestamp}`);
  }
  
  console.log('⏱️  Running next in 30 minutes...\n');
}

// If running directly (not via cron), run once and exit
if (require.main === module) {
  main().catch(err => {
    console.error('Failed to summarize PRs:', err);
    process.exit(1);
  });
}

module.exports = { getOpenPRs, getPRStatistics };
