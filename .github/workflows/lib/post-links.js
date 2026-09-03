export default async function postLinks ({ github, context, store }) {
  const credentials = {
    owner: context.repo.owner,
    repo: context.repo.repo,
  }

  const { data: currentRun } = await github.rest.actions.getWorkflowRun({
    ...credentials,
    run_id: context.runId,
  });

  const key = `<!-- tricky preview: ${store} -->`;
  const reportKey = `<!-- lighthouse report -->`;

  // Generate expiry date using native Date API (7 days from now)
  const expiryDate = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000));
  const expiryFormatted = expiryDate.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone: process.env.TZ || 'UTC',
  });

  const comment = [
    key,
    `## \`${store}\``,
    `### 🔗 Preview Links`,
    `- 🎨 **[Preview](${ process.env.PREVIEW_URL })**`,
    `- 🛠️ **[Editor](${ process.env.EDITOR_URL })**`,
    `  - ⚠️ Changes saved in this editor will be overwritten by the next commit.`,
    `- ⏳ **Expires:** ${expiryFormatted}`,
    `  - ♻️ To generate a new preview, push a new commit, or re-run [this workflow](${currentRun.html_url}?pr=${context.issue.number}).`,
    reportKey,
  ].join('\n');

  const comments = await github.paginate(github.rest.issues.listComments, {
    ...credentials,
    issue_number: context.issue.number,
  });

  const existingComment = comments.find(({ body }) => {
    return body.includes(key);
  })

  if (existingComment === undefined) {
    await github.rest.issues.createComment({
      ...credentials,
      issue_number: context.issue.number,
      body: comment,
    });
  } else {
    await github.rest.issues.updateComment({
      ...credentials,
      comment_id: existingComment.id,
      body: comment,
    });
  }
}
