// Helper function to get emoji based on score
function getScoreEmoji(score) {
  const percentage = Math.round(score * 100);
  if (percentage >= 90) return '🟢';
  if (percentage >= 50) return '🟡';
  return '🔴';
}

  // Helper function to format score with emoji
function formatScore(score) {
  const percentage = Math.round(score * 100);
  const emoji = getScoreEmoji(score);
  return `${percentage}&nbsp;${emoji}`;
}

// Helper function to format column names for display
function formatColumnName(key) {
  if (key === 'seo') return 'SEO';
  return key.split('-').map(word =>
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
}

// Helper function to format column separators
function formatColumnSeps(key) {
  return key.replace(/./g, '-').replace(/-$/, ':');
}

export default async function postPerformanceReport ({ github, context }) {
  const credentials = {
    owner: context.repo.owner,
    repo: context.repo.repo,
  }

  const commentKey = `<!-- tricky preview: ${ process.env.STORE } -->`;
  const reportKey = `<!-- lighthouse report -->`;

  // Parse the JSON data
  const links = JSON.parse(process.env.LINKS);
  const manifest = JSON.parse(process.env.MANIFEST);

  // Collect all unique summary keys from all manifest items
  const summarySet = new Set();
  manifest.forEach(item => {
    Object.keys(item.summary).forEach(key => summarySet.add(key));
  });
  const summaryKeys = Array.from(summarySet);

  // Create table header dynamically
  const tableHeader = [
    `| ${['Page', ...summaryKeys.map(formatColumnName), 'Report'].join(' | ')} |`,
    `| ${['----', ...summaryKeys.map(formatColumnSeps), '------'].join(' | ')} |`
  ];

  // Create table rows
  const tableRows = manifest
    .filter(item => item.isRepresentativeRun === true)
    .map((item, index) => {
      // Find matching report link
      const reportLink = Object.values(links)[index];

      // Get page name from URL path
      const url = new URL(item.url);
      const urlPath = url.pathname;

      // Remove specific query parameters while keeping others
      const paramsToRemove = ['preview_theme_id', '_ab', '_fd', '_sc', 'key', 'pb'];
      paramsToRemove.forEach(param => url.searchParams.delete(param));

      // Construct the final path with remaining query parameters
      const queryString = url.search;
      const finalPath = urlPath + queryString;
      const pageLink = `[\`${finalPath}\`](${item.url})`;

      // Generate score columns dynamically based on available summary keys
      const scoreColumns = Array.from(summaryKeys).map(key => {
        const score = item.summary[key];
        return score !== undefined ? formatScore(score) : 'N/A';
      });

      const report = reportLink ? `[Report](${reportLink})` : 'N/A';

      return `| ${[pageLink, ...scoreColumns, report].join(' | ')} |`;
    });

  const report = [
    reportKey,
    '### 🚀 Performance Report',
    '',
    ...tableHeader,
    ...tableRows,
    '',
    '- Lighthouse Performance measurement is not deterministic, and [fluctuation in scores between runs is to be expected](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring#fluctuations). Use them to identify overall trends.',
    '- Use the Report links in the table above to identify specific areas for improvement.',
  ].join('\n');

  const comments = await github.paginate(github.rest.issues.listComments, {
    ...credentials,
    issue_number: context.issue.number,
  });

  const existingComment = comments.find(({ body }) => {
    return body.includes(commentKey);
  })

  if (existingComment === undefined) {
    throw new Error('No existing comment found. Please ensure that `post-links.js` has already executed.');
  }

  const newBody = existingComment.body.replace(reportKey, report)

  await github.rest.issues.updateComment({
    ...credentials,
    comment_id: existingComment.id,
    body: newBody,
  });
}
