# Pull Requst Description

## Tone and Style
- Clarity:
  - Use plain and precise language.
  - Have a bias towards brevity and conciseness.
- Comprehensive:
  - Breadth, not depth
- Sentences must end in a period.

## Template

```markdown
## Jira Ticket
https://rundtc.atlassian.net/browse/MUDSHOP-##
```
- Link to the Jira ticket associated with this pull request.
- Infer the JIRA ticket from the current branch name.
- Optional. Don't include this section if there is no Jira ticket in the branch name.


```markdown
## Changelog
```
- The audience of the changelog are the code reviewers and fellow developers.
- Each subsection below is optional.
- For each addition/change/deletion:
  - Use the format: `- path/to/file.ext`: Description of the change`.
  - If the description needs to be longer, use sub bullet points; focus on one aspect per bullet
- Consider the wider impact of the changes for future development work.

```markdown
### Additions
- …
```
- **Additions**: New files or features added. (optional if nothing new was added)

```markdown
### Changes
- …
```
- **Changes**: Modifications to existing files or features. (optional if nothing was changed)

```markdown
### Deletions
- …
```
- **Deletions**: Files or features removed. (optional if nothing was deleted)

```markdown
## Impact Assessment
- …
```
- Note the _scope_ of the changes Pull Request is introducing.
  - Is it just one section, page, or entire site?
- Intent is to identify any regression tests necessary.
- Note differences in behaviour between environments/sites your changes will affect.

```markdown
## Smoke Tests
```
- Purpose
  - Quick, superficial tests performed at ticket completion to ensure that the deliverable is working correctly.
  - Determine if the build is stable enough for code review and functional testing.
  - Facilitate review by Lead Developers, and handoff to Quality Assurance.
- Don't touch on cross-browser testing.
- Content should be:
  - User-Centric:
    - Put yourself in the shoes of the user, and think how they would interact with it.
    - Consider both business users and their customers.
  - Contextual:
    - Provide as much detail as necessary to help the verifier replicate your smoke tests.
    - Cover differences between viewports (i.e.: mobile, tablet, desktop) only when they are functionally different.
    - Provide both expected inputs, as well as inputs that should cause errors.
    - Identify issues that might arise due to third-party apps integration.

```markdown
### Smoke Test Title 1
1. …
```
- One or more, with each containing the following:
  - Title
  - Numbered list of steps
  - Links to specific pages where feature is found.
