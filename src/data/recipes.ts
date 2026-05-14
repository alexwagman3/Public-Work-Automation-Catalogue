export type RecipeGoal =
  | "notify"
  | "sync"
  | "scrape"
  | "schedule"
  | "transform";

export type RecipeStack =
  | "github-actions"
  | "apps-script"
  | "vercel-cron"
  | "n8n"
  | "val-town"
  | "shortcuts-ios";

export type RecipeDifficulty = "beginner" | "intermediate" | "advanced";

export interface Recipe {
  id: string;
  title: string;
  goal: RecipeGoal;
  stack: RecipeStack;
  free_tier_limit: string;
  paid_alt: string;
  setup_minutes: number;
  difficulty: RecipeDifficulty;
  description: string;
  starter_code: string;
  docs_url: string;
}

export const STACK_LABELS: Record<RecipeStack, string> = {
  "github-actions": "GitHub Actions",
  "apps-script": "Google Apps Script",
  "vercel-cron": "Vercel Cron",
  n8n: "n8n (self-hosted)",
  "val-town": "Val.town",
  "shortcuts-ios": "iOS Shortcuts",
};

export const GOAL_LABELS: Record<RecipeGoal, string> = {
  notify: "Notify",
  sync: "Sync",
  scrape: "Scrape",
  schedule: "Schedule",
  transform: "Transform",
};

export const recipes: Recipe[] = [
  // -------------------- GITHUB ACTIONS --------------------
  {
    id: "gha-page-diff-commit",
    title: "Scrape a webpage daily and commit the diff",
    goal: "scrape",
    stack: "github-actions",
    free_tier_limit: "2,000 min/month (public repos: unlimited)",
    paid_alt: "Visualping Pro $20/mo",
    setup_minutes: 10,
    difficulty: "beginner",
    description:
      "Fetches a URL every morning and commits the HTML back to the repo. Use git history as a free 'changed since' log.",
    starter_code: `# .github/workflows/page-diff.yml
name: page-diff
on:
  schedule:
    - cron: "17 13 * * *"   # 13:17 UTC daily
  workflow_dispatch:

permissions:
  contents: write

jobs:
  snapshot:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Fetch page
        run: |
          mkdir -p snapshots
          curl -sSL "https://example.com" > snapshots/example.html
      - name: Commit if changed
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add snapshots/
          git diff --cached --quiet || git commit -m "snapshot: $(date -u +%F)"
          git push
`,
    docs_url:
      "https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule",
  },
  {
    id: "gha-rss-to-issues",
    title: "Convert an RSS feed into GitHub issues",
    goal: "sync",
    stack: "github-actions",
    free_tier_limit: "Unlimited on public repos",
    paid_alt: "Zapier RSS->Trello $20/mo",
    setup_minutes: 8,
    difficulty: "beginner",
    description:
      "Polls any RSS/Atom feed and opens an issue for each new item. Great lightweight reading queue or vendor-news log.",
    starter_code: `# .github/workflows/rss-to-issues.yml
name: rss-to-issues
on:
  schedule:
    - cron: "0 * * * *"
  workflow_dispatch:

permissions:
  issues: write
  contents: read

jobs:
  ingest:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npm i fast-xml-parser
      - name: Open issues for new entries
        uses: actions/github-script@v7
        with:
          script: |
            const { XMLParser } = require('fast-xml-parser');
            const url = 'https://hnrss.org/frontpage';
            const xml = await (await fetch(url)).text();
            const feed = new XMLParser().parse(xml);
            const items = feed?.rss?.channel?.item ?? [];
            const existing = await github.paginate(github.rest.issues.listForRepo, {
              owner: context.repo.owner,
              repo: context.repo.repo,
              state: 'all',
              per_page: 100,
              labels: 'rss',
            });
            const seen = new Set(existing.map(i => i.title));
            for (const item of items.slice(0, 10)) {
              if (seen.has(item.title)) continue;
              await github.rest.issues.create({
                owner: context.repo.owner,
                repo: context.repo.repo,
                title: item.title,
                body: item.link,
                labels: ['rss'],
              });
            }
`,
    docs_url: "https://docs.github.com/en/rest/issues/issues",
  },
  {
    id: "gha-discord-deploy-ping",
    title: "Ping Discord when a deploy finishes",
    goal: "notify",
    stack: "github-actions",
    free_tier_limit: "Unlimited on public repos",
    paid_alt: "Statuspage $29/mo",
    setup_minutes: 5,
    difficulty: "beginner",
    description:
      "Posts a Discord webhook message on every push to main. Replace the URL with any other webhook (Slack, Teams) — Discord just works without an app.",
    starter_code: `# .github/workflows/discord-ping.yml
name: discord-ping
on:
  push:
    branches: [main]

jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - name: Post to Discord
        env:
          WEBHOOK: \${{ secrets.DISCORD_WEBHOOK }}
        run: |
          curl -H "Content-Type: application/json" \\
            -d "{\\"content\\":\\":rocket: deploy \${GITHUB_REPOSITORY} @ \${GITHUB_SHA::7}\\"}" \\
            "$WEBHOOK"
`,
    docs_url:
      "https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks",
  },
  {
    id: "gha-cert-expiry",
    title: "Warn me 14 days before a TLS cert expires",
    goal: "notify",
    stack: "github-actions",
    free_tier_limit: "Unlimited on public repos",
    paid_alt: "UptimeRobot Pro $7/mo",
    setup_minutes: 10,
    difficulty: "intermediate",
    description:
      "Uses openssl s_client to check a domain's cert and fails the job (which can email you on failure) if expiry is within 14 days.",
    starter_code: `# .github/workflows/cert-expiry.yml
name: cert-expiry
on:
  schedule:
    - cron: "0 7 * * *"
  workflow_dispatch:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - name: Check example.com
        run: |
          end=$(echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null \\
            | openssl x509 -noout -enddate | cut -d= -f2)
          end_ts=$(date -d "$end" +%s)
          now_ts=$(date +%s)
          days=$(( (end_ts - now_ts) / 86400 ))
          echo "Days remaining: $days"
          if [ "$days" -lt 14 ]; then
            echo "::error::Cert expires in $days days"
            exit 1
          fi
`,
    docs_url:
      "https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/re-running-workflows-and-jobs",
  },
  {
    id: "gha-backup-public-data",
    title: "Snapshot a public JSON API into git history",
    goal: "scrape",
    stack: "github-actions",
    free_tier_limit: "Unlimited on public repos",
    paid_alt: "Apify $49/mo",
    setup_minutes: 8,
    difficulty: "beginner",
    description:
      "Pulls a JSON endpoint, pretty-prints it, and commits. Perfect for archiving public datasets (USGS, GBIF, COVID, transit).",
    starter_code: `# .github/workflows/json-snapshot.yml
name: json-snapshot
on:
  schedule:
    - cron: "0 */6 * * *"
  workflow_dispatch:

permissions:
  contents: write

jobs:
  snap:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Pull + pretty print
        run: |
          mkdir -p data
          curl -sSL "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson" \\
            | jq . > data/quakes.json
      - run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add data/
          git diff --cached --quiet || git commit -m "snap: $(date -u +%FT%TZ)"
          git push
`,
    docs_url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php",
  },
  {
    id: "gha-lighthouse-budget",
    title: "Fail PRs that regress Lighthouse performance",
    goal: "transform",
    stack: "github-actions",
    free_tier_limit: "Unlimited on public repos",
    paid_alt: "SpeedCurve $20/mo",
    setup_minutes: 12,
    difficulty: "intermediate",
    description:
      "Runs Google's Lighthouse CI against your preview URL and enforces a perf budget. Posts a comment on the PR with scores.",
    starter_code: `# .github/workflows/lighthouse.yml
name: lighthouse
on: pull_request

jobs:
  lhci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: npm i -g @lhci/cli@0.13.x
      - run: |
          lhci autorun \\
            --collect.url=https://example.com \\
            --assert.assertions.categories:performance=0.85 \\
            --upload.target=temporary-public-storage
`,
    docs_url: "https://github.com/GoogleChrome/lighthouse-ci",
  },
  {
    id: "gha-readme-stats",
    title: "Auto-update README with latest GitHub stars",
    goal: "transform",
    stack: "github-actions",
    free_tier_limit: "Unlimited on public repos",
    paid_alt: "n/a",
    setup_minutes: 7,
    difficulty: "beginner",
    description:
      "Replaces a <!-- STARS --> block in your README with the current count from the GitHub API.",
    starter_code: `# .github/workflows/readme-stats.yml
name: readme-stats
on:
  schedule:
    - cron: "0 12 * * *"
  workflow_dispatch:

permissions:
  contents: write

jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Update README
        run: |
          stars=$(curl -s https://api.github.com/repos/\${{ github.repository }} | jq .stargazers_count)
          sed -i "s|<!-- STARS -->.*<!-- /STARS -->|<!-- STARS -->$stars<!-- /STARS -->|" README.md
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add README.md
          git diff --cached --quiet || git commit -m "readme: $stars stars"
          git push
`,
    docs_url: "https://docs.github.com/en/rest/repos/repos#get-a-repository",
  },
  {
    id: "gha-weekly-digest",
    title: "Weekly digest email of your repo activity",
    goal: "notify",
    stack: "github-actions",
    free_tier_limit: "Unlimited on public repos",
    paid_alt: "Mailchimp $13/mo",
    setup_minutes: 12,
    difficulty: "intermediate",
    description:
      "Every Monday, summarizes commits/issues from the past 7 days and sends via the Resend free tier (3,000 emails/mo).",
    starter_code: `# .github/workflows/weekly-digest.yml
name: weekly-digest
on:
  schedule:
    - cron: "0 13 * * 1"
  workflow_dispatch:

jobs:
  send:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/github-script@v7
        id: data
        with:
          script: |
            const since = new Date(Date.now() - 7*864e5).toISOString();
            const commits = await github.paginate(github.rest.repos.listCommits, {
              owner: context.repo.owner, repo: context.repo.repo, since, per_page: 100
            });
            const lines = commits.map(c => '* ' + c.commit.message.split('\\n')[0]);
            core.setOutput('body', lines.join('\\n') || '_no commits this week_');
      - name: Send via Resend
        env:
          RESEND_KEY: \${{ secrets.RESEND_KEY }}
          TO: \${{ secrets.DIGEST_TO }}
        run: |
          curl -s https://api.resend.com/emails \\
            -H "Authorization: Bearer $RESEND_KEY" \\
            -H "Content-Type: application/json" \\
            -d "{
              \\"from\\":\\"digest@resend.dev\\",
              \\"to\\":\\"$TO\\",
              \\"subject\\":\\"Weekly digest\\",
              \\"text\\":$(jq -Rs . <<< '\${{ steps.data.outputs.body }}')
            }"
`,
    docs_url: "https://resend.com/docs/api-reference/emails/send-email",
  },
  {
    id: "gha-stale-issue-bot",
    title: "Close stale issues after 60 days",
    goal: "schedule",
    stack: "github-actions",
    free_tier_limit: "Unlimited on public repos",
    paid_alt: "Linear $8/user/mo",
    setup_minutes: 3,
    difficulty: "beginner",
    description:
      "Uses GitHub's official actions/stale to label and close issues that haven't seen activity in 60 days.",
    starter_code: `# .github/workflows/stale.yml
name: stale
on:
  schedule:
    - cron: "0 1 * * *"

jobs:
  stale:
    runs-on: ubuntu-latest
    permissions:
      issues: write
      pull-requests: write
    steps:
      - uses: actions/stale@v9
        with:
          days-before-stale: 60
          days-before-close: 14
          stale-issue-message: "Stale — closing in 14 days unless updated."
          stale-pr-message: "Stale PR — closing in 14 days unless updated."
          stale-issue-label: stale
          stale-pr-label: stale
`,
    docs_url: "https://github.com/actions/stale",
  },

  // -------------------- APPS SCRIPT --------------------
  {
    id: "gas-sheet-threshold-email",
    title: "Email me when a Google Sheet cell hits a threshold",
    goal: "notify",
    stack: "apps-script",
    free_tier_limit: "20,000 emails/day (consumer)",
    paid_alt: "Zapier Starter $20/mo",
    setup_minutes: 6,
    difficulty: "beginner",
    description:
      "Time-driven trigger reads a cell every 5 minutes; if it crosses a threshold, MailApp sends you an alert. Pure Google, no external services.",
    starter_code: `// Extensions -> Apps Script. Set a time-driven trigger for checkThreshold.
function checkThreshold() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Metrics');
  const value = Number(sheet.getRange('B2').getValue());
  const threshold = 1000;
  const props = PropertiesService.getScriptProperties();
  const lastNotified = Number(props.getProperty('lastNotified') || '0');

  if (value >= threshold && Date.now() - lastNotified > 3600 * 1000) {
    MailApp.sendEmail({
      to: Session.getActiveUser().getEmail(),
      subject: 'Metric crossed ' + threshold,
      body: 'Current value: ' + value
    });
    props.setProperty('lastNotified', String(Date.now()));
  }
}`,
    docs_url:
      "https://developers.google.com/apps-script/guides/triggers/installable",
  },
  {
    id: "gas-news-brief",
    title: "Daily news brief to my email",
    goal: "notify",
    stack: "apps-script",
    free_tier_limit: "20,000 emails/day (consumer)",
    paid_alt: "Feedly Pro $8/mo",
    setup_minutes: 8,
    difficulty: "beginner",
    description:
      "Pulls headlines from a handful of RSS feeds with UrlFetchApp + XmlService and mails you a digest each morning.",
    starter_code: `// Set a daily time-driven trigger for sendBrief.
function sendBrief() {
  const feeds = [
    'https://hnrss.org/frontpage',
    'https://www.theverge.com/rss/index.xml'
  ];
  const items = [];
  for (const url of feeds) {
    const xml = UrlFetchApp.fetch(url).getContentText();
    const doc = XmlService.parse(xml);
    const root = doc.getRootElement();
    const entries = root.getName() === 'rss'
      ? root.getChild('channel').getChildren('item')
      : root.getChildren('entry', root.getNamespace());
    entries.slice(0, 5).forEach(e => {
      const title = e.getChildText('title') || e.getChildText('title', root.getNamespace());
      items.push('• ' + title);
    });
  }
  MailApp.sendEmail({
    to: Session.getActiveUser().getEmail(),
    subject: 'Daily brief — ' + new Date().toDateString(),
    body: items.join('\\n')
  });
}`,
    docs_url:
      "https://developers.google.com/apps-script/reference/xml-service",
  },
  {
    id: "gas-form-to-slack",
    title: "Google Form submission posts to Slack",
    goal: "notify",
    stack: "apps-script",
    free_tier_limit: "Free; 6 min execution limit",
    paid_alt: "Zapier Starter $20/mo",
    setup_minutes: 5,
    difficulty: "beginner",
    description:
      "Installable trigger on a Google Form posts each response to a Slack incoming webhook.",
    starter_code: `// In the Form's Apps Script editor:
// Triggers -> Add Trigger -> onFormSubmit -> on form submit
const SLACK_WEBHOOK = 'https://hooks.slack.com/services/XXX/YYY/ZZZ';

function onFormSubmit(e) {
  const answers = e.response.getItemResponses()
    .map(r => '*' + r.getItem().getTitle() + ':* ' + r.getResponse())
    .join('\\n');
  UrlFetchApp.fetch(SLACK_WEBHOOK, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ text: 'New response:\\n' + answers })
  });
}`,
    docs_url: "https://api.slack.com/messaging/webhooks",
  },
  {
    id: "gas-gmail-label-archive",
    title: "Archive newsletters into a Drive folder as PDFs",
    goal: "transform",
    stack: "apps-script",
    free_tier_limit: "Free; 15 GB Drive",
    paid_alt: "Evernote $15/mo",
    setup_minutes: 10,
    difficulty: "intermediate",
    description:
      "Walks Gmail messages with a label, exports each as a PDF into a Drive folder, and removes the label so it doesn't re-process.",
    starter_code: `function archiveNewsletters() {
  const label = GmailApp.getUserLabelByName('Newsletter');
  const folder = DriveApp.getFolderById('YOUR_FOLDER_ID');
  const threads = label.getThreads(0, 20);
  for (const t of threads) {
    for (const m of t.getMessages()) {
      const blob = Utilities.newBlob(m.getBody(), 'text/html', m.getSubject() + '.html')
        .getAs('application/pdf');
      folder.createFile(blob).setName(m.getSubject() + '.pdf');
    }
    t.removeLabel(label);
  }
}`,
    docs_url:
      "https://developers.google.com/apps-script/reference/gmail/gmail-app",
  },
  {
    id: "gas-calendar-block-focus",
    title: "Auto-block 9–11am 'focus time' on weekdays",
    goal: "schedule",
    stack: "apps-script",
    free_tier_limit: "Free",
    paid_alt: "Reclaim.ai $10/mo",
    setup_minutes: 5,
    difficulty: "beginner",
    description:
      "Weekly trigger creates focus-blocks on your primary calendar for the upcoming week if not already present.",
    starter_code: `function ensureFocusBlocks() {
  const cal = CalendarApp.getDefaultCalendar();
  const start = new Date();
  start.setHours(0,0,0,0);
  for (let d = 0; d < 7; d++) {
    const day = new Date(start.getTime() + d * 86400000);
    const dow = day.getDay();
    if (dow === 0 || dow === 6) continue;
    const s = new Date(day); s.setHours(9, 0, 0, 0);
    const e = new Date(day); e.setHours(11, 0, 0, 0);
    const existing = cal.getEvents(s, e).some(ev => ev.getTitle() === 'Focus');
    if (!existing) cal.createEvent('Focus', s, e);
  }
}`,
    docs_url:
      "https://developers.google.com/apps-script/reference/calendar/calendar-app",
  },
  {
    id: "gas-sheet-to-json-api",
    title: "Turn a Google Sheet into a JSON API",
    goal: "transform",
    stack: "apps-script",
    free_tier_limit: "Free; 20,000 URL fetch/day",
    paid_alt: "Sheety $7/mo",
    setup_minutes: 5,
    difficulty: "beginner",
    description:
      "Deploy as a web app to serve sheet rows as JSON. Useful for static sites that need a cheap, editable data source.",
    starter_code: `// Deploy -> New deployment -> Web app -> Execute as me, Access: Anyone
function doGet() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Data');
  const [headers, ...rows] = sheet.getDataRange().getValues();
  const data = rows.map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]])));
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}`,
    docs_url:
      "https://developers.google.com/apps-script/guides/web",
  },
  {
    id: "gas-airtable-sync",
    title: "Sync a Google Sheet to Airtable hourly",
    goal: "sync",
    stack: "apps-script",
    free_tier_limit: "Free; Airtable free up to 1,000 records",
    paid_alt: "Airtable Sync $20/mo",
    setup_minutes: 12,
    difficulty: "intermediate",
    description:
      "Hourly trigger upserts each sheet row into an Airtable base via the REST API. Idempotent on a key column.",
    starter_code: `const AT_TOKEN = PropertiesService.getScriptProperties().getProperty('AT_TOKEN');
const BASE = 'appXXXXXXXXXXXXXX';
const TABLE = 'Contacts';

function sync() {
  const [headers, ...rows] = SpreadsheetApp.getActive()
    .getSheetByName('Contacts').getDataRange().getValues();
  for (const r of rows) {
    const fields = Object.fromEntries(headers.map((h, i) => [h, r[i]]));
    UrlFetchApp.fetch(\`https://api.airtable.com/v0/\${BASE}/\${TABLE}\`, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + AT_TOKEN },
      payload: JSON.stringify({
        performUpsert: { fieldsToMergeOn: ['Email'] },
        records: [{ fields }]
      })
    });
  }
}`,
    docs_url: "https://airtable.com/developers/web/api/upsert-multiple-records",
  },

  // -------------------- VERCEL CRON --------------------
  {
    id: "vc-llm-to-webhook",
    title: "Daily LLM brief posted to a webhook",
    goal: "notify",
    stack: "vercel-cron",
    free_tier_limit: "100 GB-hours/mo Hobby; daily cron only on Hobby",
    paid_alt: "Make.com Pro $16/mo",
    setup_minutes: 10,
    difficulty: "intermediate",
    description:
      "Hobby projects allow one daily cron. This endpoint asks an LLM for the day's standup prompt and posts it to Discord/Slack.",
    starter_code: `// app/api/cron/standup/route.ts
import { NextResponse } from 'next/server';

export const runtime = 'edge';

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== \`Bearer \${process.env.CRON_SECRET}\`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: \`Bearer \${process.env.OPENAI_API_KEY}\`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'Write one short standup prompt.' }],
    }),
  });
  const { choices } = await r.json();
  await fetch(process.env.DISCORD_WEBHOOK!, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: choices[0].message.content }),
  });
  return NextResponse.json({ ok: true });
}

// vercel.json
// {
//   "crons": [{ "path": "/api/cron/standup", "schedule": "0 13 * * *" }]
// }`,
    docs_url: "https://vercel.com/docs/cron-jobs",
  },
  {
    id: "vc-uptime-ping",
    title: "Pinger that hits 3 URLs and alerts on failure",
    goal: "schedule",
    stack: "vercel-cron",
    free_tier_limit: "Hobby: 1 cron, daily",
    paid_alt: "UptimeRobot Pro $7/mo",
    setup_minutes: 8,
    difficulty: "beginner",
    description:
      "Curls a list of endpoints; on any non-2xx, fires a Discord webhook. Run from a Hobby project once a day, or upgrade for higher frequency.",
    starter_code: `// app/api/cron/uptime/route.ts
import { NextResponse } from 'next/server';

const URLS = ['https://example.com', 'https://api.example.com/health'];

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== \`Bearer \${process.env.CRON_SECRET}\`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const failed: string[] = [];
  for (const u of URLS) {
    try {
      const r = await fetch(u, { cache: 'no-store' });
      if (!r.ok) failed.push(\`\${u} -> \${r.status}\`);
    } catch (e) {
      failed.push(\`\${u} -> \${(e as Error).message}\`);
    }
  }
  if (failed.length) {
    await fetch(process.env.DISCORD_WEBHOOK!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '🔥 Down:\\n' + failed.join('\\n') }),
    });
  }
  return NextResponse.json({ failed });
}`,
    docs_url: "https://vercel.com/docs/cron-jobs/manage-cron-jobs",
  },
  {
    id: "vc-revalidate-static",
    title: "Nightly revalidate of cached static pages",
    goal: "schedule",
    stack: "vercel-cron",
    free_tier_limit: "Hobby: 1 cron, daily",
    paid_alt: "Contentful $300/mo",
    setup_minutes: 6,
    difficulty: "intermediate",
    description:
      "Calls Next.js's revalidate API once a day to refresh ISR pages without redeploying.",
    starter_code: `// app/api/cron/revalidate/route.ts
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== \`Bearer \${process.env.CRON_SECRET}\`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  for (const path of ['/', '/blog', '/changelog']) revalidatePath(path);
  return NextResponse.json({ revalidated: true, at: Date.now() });
}`,
    docs_url:
      "https://nextjs.org/docs/app/api-reference/functions/revalidatePath",
  },
  {
    id: "vc-rss-to-bluesky",
    title: "Auto-post new RSS items to Bluesky",
    goal: "sync",
    stack: "vercel-cron",
    free_tier_limit: "Hobby: 1 cron, daily",
    paid_alt: "Buffer $6/mo",
    setup_minutes: 15,
    difficulty: "advanced",
    description:
      "Polls a feed, dedupes via Vercel KV (or external Upstash), and posts each new item to Bluesky using the AT Protocol.",
    starter_code: `// app/api/cron/bsky/route.ts
import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';
import { XMLParser } from 'fast-xml-parser';

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== \`Bearer \${process.env.CRON_SECRET}\`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const session = await (await fetch('https://bsky.social/xrpc/com.atproto.server.createSession', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: process.env.BSKY_HANDLE,
      password: process.env.BSKY_APP_PASSWORD,
    }),
  })).json();

  const xml = await (await fetch('https://hnrss.org/frontpage')).text();
  const items = new XMLParser().parse(xml).rss.channel.item.slice(0, 5);

  for (const it of items) {
    const seen = await kv.get('bsky:' + it.guid);
    if (seen) continue;
    await fetch('https://bsky.social/xrpc/com.atproto.repo.createRecord', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + session.accessJwt,
      },
      body: JSON.stringify({
        repo: session.did,
        collection: 'app.bsky.feed.post',
        record: { text: it.title + '\\n' + it.link, createdAt: new Date().toISOString() },
      }),
    });
    await kv.set('bsky:' + it.guid, 1, { ex: 60 * 60 * 24 * 30 });
  }
  return NextResponse.json({ ok: true });
}`,
    docs_url: "https://docs.bsky.app/docs/get-started",
  },
  {
    id: "vc-sitemap-snapshot",
    title: "Daily snapshot of competitor sitemaps",
    goal: "scrape",
    stack: "vercel-cron",
    free_tier_limit: "Hobby: 1 cron, daily",
    paid_alt: "Ahrefs $99/mo",
    setup_minutes: 10,
    difficulty: "intermediate",
    description:
      "Fetches a list of sitemap URLs, hashes them, and stores diffs in Vercel KV. Cheap competitive intel.",
    starter_code: `// app/api/cron/sitemaps/route.ts
import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';

const SITES = ['https://competitor.com/sitemap.xml'];

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== \`Bearer \${process.env.CRON_SECRET}\`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const out: Record<string, { added: number; removed: number }> = {};
  for (const url of SITES) {
    const xml = await (await fetch(url)).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\\/loc>/g)].map(m => m[1]);
    const prev = ((await kv.get<string[]>('sitemap:' + url)) ?? []);
    const prevSet = new Set(prev);
    const newSet = new Set(urls);
    const added = urls.filter(u => !prevSet.has(u)).length;
    const removed = prev.filter(u => !newSet.has(u)).length;
    out[url] = { added, removed };
    await kv.set('sitemap:' + url, urls);
  }
  return NextResponse.json(out);
}`,
    docs_url: "https://vercel.com/docs/storage/vercel-kv",
  },

  // -------------------- n8n --------------------
  {
    id: "n8n-rss-to-discord",
    title: "Self-hosted RSS to Discord workflow",
    goal: "sync",
    stack: "n8n",
    free_tier_limit: "Free self-hosted (community edition)",
    paid_alt: "Zapier Pro $49/mo",
    setup_minutes: 15,
    difficulty: "intermediate",
    description:
      "Importable n8n workflow JSON: RSS Feed Read -> Loop Over Items -> Discord. Run via `docker run -p 5678:5678 n8nio/n8n`.",
    starter_code: `{
  "name": "RSS to Discord",
  "nodes": [
    {
      "parameters": { "rule": { "interval": [{ "field": "hours", "hoursInterval": 1 }] } },
      "name": "Every hour",
      "type": "n8n-nodes-base.scheduleTrigger",
      "typeVersion": 1,
      "position": [240, 300]
    },
    {
      "parameters": { "url": "https://hnrss.org/frontpage" },
      "name": "Read RSS",
      "type": "n8n-nodes-base.rssFeedRead",
      "typeVersion": 1,
      "position": [460, 300]
    },
    {
      "parameters": {
        "webhookUri": "={{$env.DISCORD_WEBHOOK}}",
        "text": "={{$json.title}}\\n{{$json.link}}"
      },
      "name": "Discord",
      "type": "n8n-nodes-base.discord",
      "typeVersion": 1,
      "position": [680, 300]
    }
  ],
  "connections": {
    "Every hour": { "main": [[{ "node": "Read RSS", "type": "main", "index": 0 }]] },
    "Read RSS": { "main": [[{ "node": "Discord", "type": "main", "index": 0 }]] }
  }
}`,
    docs_url: "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.rssfeedread/",
  },
  {
    id: "n8n-webhook-to-sheet",
    title: "Webhook -> Google Sheet append",
    goal: "sync",
    stack: "n8n",
    free_tier_limit: "Free self-hosted",
    paid_alt: "Zapier Starter $20/mo",
    setup_minutes: 10,
    difficulty: "beginner",
    description:
      "Exposes a public webhook URL; every POST appends a row to a Google Sheet. Useful as a free form backend.",
    starter_code: `{
  "name": "Webhook to Sheet",
  "nodes": [
    {
      "parameters": { "path": "intake", "responseMode": "lastNode" },
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1.1,
      "position": [240, 300]
    },
    {
      "parameters": {
        "operation": "append",
        "sheetId": "YOUR_SHEET_ID",
        "range": "Sheet1!A:C",
        "options": {},
        "valueInputMode": "RAW",
        "fields": {
          "values": ["={{$json.body.name}}", "={{$json.body.email}}", "={{$now}}"]
        }
      },
      "name": "Append row",
      "type": "n8n-nodes-base.googleSheets",
      "typeVersion": 4,
      "position": [460, 300]
    }
  ],
  "connections": {
    "Webhook": { "main": [[{ "node": "Append row", "type": "main", "index": 0 }]] }
  }
}`,
    docs_url: "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/",
  },
  {
    id: "n8n-ai-classify-email",
    title: "Classify inbound emails with an LLM and route",
    goal: "transform",
    stack: "n8n",
    free_tier_limit: "Free self-hosted (pay only for LLM tokens)",
    paid_alt: "Front $24/user/mo",
    setup_minutes: 25,
    difficulty: "advanced",
    description:
      "IMAP trigger -> OpenAI classifier -> Switch to Slack/Asana/Discord. Cuts manual triage; runs entirely on your box.",
    starter_code: `{
  "name": "Classify emails",
  "nodes": [
    {
      "parameters": { "mailbox": "INBOX" },
      "name": "IMAP",
      "type": "n8n-nodes-base.emailReadImap",
      "typeVersion": 2,
      "position": [200, 300]
    },
    {
      "parameters": {
        "model": "gpt-4o-mini",
        "messages": {
          "values": [
            { "role": "system", "content": "Reply with one of: SALES, SUPPORT, OTHER" },
            { "role": "user", "content": "={{$json.subject}}\\n\\n{{$json.text}}" }
          ]
        }
      },
      "name": "Classify",
      "type": "@n8n/n8n-nodes-langchain.openAi",
      "typeVersion": 1,
      "position": [420, 300]
    },
    {
      "parameters": {
        "dataPropertyName": "message.content",
        "rules": { "values": [{ "value2": "SALES" }, { "value2": "SUPPORT" }] }
      },
      "name": "Route",
      "type": "n8n-nodes-base.switch",
      "typeVersion": 2,
      "position": [640, 300]
    }
  ],
  "connections": {
    "IMAP": { "main": [[{ "node": "Classify", "type": "main", "index": 0 }]] },
    "Classify": { "main": [[{ "node": "Route", "type": "main", "index": 0 }]] }
  }
}`,
    docs_url: "https://docs.n8n.io/integrations/builtin/trigger-nodes/n8n-nodes-base.emailreadimap/",
  },
  {
    id: "n8n-stripe-to-notion",
    title: "Mirror Stripe charges into a Notion database",
    goal: "sync",
    stack: "n8n",
    free_tier_limit: "Free self-hosted",
    paid_alt: "Stripe + Zapier $20/mo",
    setup_minutes: 12,
    difficulty: "intermediate",
    description:
      "Stripe webhook trigger -> Notion 'Create database page' with charge amount, customer email, and timestamp.",
    starter_code: `{
  "name": "Stripe to Notion",
  "nodes": [
    {
      "parameters": { "events": ["charge.succeeded"] },
      "name": "Stripe Trigger",
      "type": "n8n-nodes-base.stripeTrigger",
      "typeVersion": 1,
      "position": [240, 300]
    },
    {
      "parameters": {
        "resource": "databasePage",
        "operation": "create",
        "databaseId": "YOUR_DB_ID",
        "propertiesUi": {
          "propertyValues": [
            { "key": "Name|title", "title": "={{$json.data.object.id}}" },
            { "key": "Amount|number", "numberValue": "={{$json.data.object.amount / 100}}" },
            { "key": "Email|email", "emailValue": "={{$json.data.object.billing_details.email}}" }
          ]
        }
      },
      "name": "Notion",
      "type": "n8n-nodes-base.notion",
      "typeVersion": 2,
      "position": [460, 300]
    }
  ],
  "connections": {
    "Stripe Trigger": { "main": [[{ "node": "Notion", "type": "main", "index": 0 }]] }
  }
}`,
    docs_url: "https://docs.n8n.io/integrations/builtin/trigger-nodes/n8n-nodes-base.stripetrigger/",
  },

  // -------------------- VAL.TOWN --------------------
  {
    id: "val-cron-llm-newsletter",
    title: "Cron val: daily AI newsletter to email",
    goal: "schedule",
    stack: "val-town",
    free_tier_limit: "Free: scheduled vals every 1+ minute",
    paid_alt: "Substack Pro $50/mo equivalent",
    setup_minutes: 6,
    difficulty: "beginner",
    description:
      "Create a 'Scheduled' val. It pulls headlines from HN, asks an LLM to summarize, and emails the result with `console.email()`.",
    starter_code: `// Val.town -> New val -> type "Scheduled" -> cron "0 13 * * *"
import { email } from "https://esm.town/v/std/email";
import { OpenAI } from "https://esm.town/v/std/openai";

export default async function () {
  const res = await fetch("https://hnrss.org/frontpage").then((r) => r.text());
  const titles = [...res.matchAll(/<title>([^<]+)<\\/title>/g)]
    .slice(1, 11)
    .map((m) => m[1])
    .join("\\n");
  const ai = new OpenAI();
  const { choices } = await ai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "Summarize these headlines in 5 bullets." },
      { role: "user", content: titles },
    ],
  });
  await email({ subject: "Morning brief", text: choices[0].message.content ?? "" });
}`,
    docs_url: "https://docs.val.town/vals/cron/",
  },
  {
    id: "val-http-webhook-relay",
    title: "HTTP val: relay a webhook into Discord",
    goal: "notify",
    stack: "val-town",
    free_tier_limit: "Free: 100k HTTP req/day",
    paid_alt: "Pipedream $19/mo",
    setup_minutes: 3,
    difficulty: "beginner",
    description:
      "Each Val.town val gets a public URL. Use one as an instant webhook proxy that re-formats payloads into Discord-friendly text.",
    starter_code: `// Val.town -> New val -> type "HTTP"
export default async function (req: Request): Promise<Response> {
  const body = await req.json().catch(() => ({}));
  await fetch(Deno.env.get("DISCORD_WEBHOOK")!, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: \`📥 \${body.event ?? "event"}: \${JSON.stringify(body).slice(0, 1500)}\`,
    }),
  });
  return new Response("ok");
}`,
    docs_url: "https://docs.val.town/vals/http/",
  },
  {
    id: "val-sqlite-counter",
    title: "Tiny SQLite-backed click counter API",
    goal: "transform",
    stack: "val-town",
    free_tier_limit: "Free SQLite, 10 MB per user",
    paid_alt: "Supabase $25/mo",
    setup_minutes: 5,
    difficulty: "intermediate",
    description:
      "An HTTP val that stores hit counts in Val.town's free SQLite. GET /?k=foo bumps and returns the count. Useful for OG-image badges.",
    starter_code: `import { sqlite } from "https://esm.town/v/std/sqlite";

await sqlite.execute(\`
  CREATE TABLE IF NOT EXISTS counters (key TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)
\`);

export default async function (req: Request): Promise<Response> {
  const k = new URL(req.url).searchParams.get("k") ?? "default";
  await sqlite.execute({
    sql: "INSERT INTO counters(key, n) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET n = n + 1",
    args: [k],
  });
  const row = await sqlite.execute({ sql: "SELECT n FROM counters WHERE key = ?", args: [k] });
  return Response.json({ key: k, n: row.rows[0][0] });
}`,
    docs_url: "https://docs.val.town/std/sqlite/",
  },
  {
    id: "val-blob-rss-cache",
    title: "Cache an RSS feed in Val.town Blob",
    goal: "scrape",
    stack: "val-town",
    free_tier_limit: "Free Blob storage, generous quotas",
    paid_alt: "AWS S3 (pennies/mo, but more setup)",
    setup_minutes: 6,
    difficulty: "intermediate",
    description:
      "Scheduled val pulls a feed and writes the raw XML to Blob. An HTTP val serves the latest cached copy, smoothing flaky sources.",
    starter_code: `// Cron val (every 30 min)
import { blob } from "https://esm.town/v/std/blob";

export default async function () {
  const xml = await fetch("https://hnrss.org/frontpage").then((r) => r.text());
  await blob.set("hn-frontpage.xml", xml);
}

// Companion HTTP val — paste in a separate val:
// import { blob } from "https://esm.town/v/std/blob";
// export default async (): Promise<Response> => {
//   const xml = await blob.get("hn-frontpage.xml");
//   return new Response(xml, { headers: { "Content-Type": "application/xml" } });
// };`,
    docs_url: "https://docs.val.town/std/blob/",
  },
  {
    id: "val-github-star-watcher",
    title: "Alert when any repo crosses a star threshold",
    goal: "notify",
    stack: "val-town",
    free_tier_limit: "Free scheduled + HTTP",
    paid_alt: "GitTrends app $5/mo",
    setup_minutes: 7,
    difficulty: "beginner",
    description:
      "Daily scheduled val checks star counts for a list of repos and pings Slack if any pass a configured threshold.",
    starter_code: `import { blob } from "https://esm.town/v/std/blob";

const REPOS = ["facebook/react", "tldraw/tldraw"];
const THRESHOLD = 100000;

export default async function () {
  const seen = (await blob.getJSON("star-seen")) ?? {};
  for (const repo of REPOS) {
    const data = await fetch(\`https://api.github.com/repos/\${repo}\`).then((r) => r.json());
    if (data.stargazers_count >= THRESHOLD && !seen[repo]) {
      await fetch(Deno.env.get("SLACK_WEBHOOK")!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: \`⭐ \${repo} hit \${data.stargazers_count}\` }),
      });
      seen[repo] = true;
    }
  }
  await blob.setJSON("star-seen", seen);
}`,
    docs_url: "https://docs.val.town/std/blob/",
  },

  // -------------------- iOS SHORTCUTS --------------------
  {
    id: "ios-mood-to-form",
    title: "Log mood (1-5) to a Google Form",
    goal: "sync",
    stack: "shortcuts-ios",
    free_tier_limit: "Free; built into iOS",
    paid_alt: "Daylio Premium $30/yr",
    setup_minutes: 8,
    difficulty: "beginner",
    description:
      "Shortcut asks for a 1–5 score, then POSTs to the prefill URL of a Google Form. Add to a Lock Screen widget for one-tap logging.",
    starter_code: `Recipe (build in the Shortcuts app):

1. Action: "Choose from Menu" — items: 1, 2, 3, 4, 5
2. For each menu branch -> Action: "Get Contents of URL"
   URL: https://docs.google.com/forms/d/e/FORM_ID/formResponse
   Method: POST
   Request Body (Form):
     entry.123456789 = <the number>
     submit = Submit
3. Action: "Show Notification" — "Mood logged ✓"

How to get entry.* ids:
- Open the live form -> View Source -> search for FB_PUBLIC_LOAD_DATA_
  or use the "Get pre-filled link" feature and copy the entry.* keys.

iCloud share-link export of this shortcut is optional; the steps above
recreate it exactly.`,
    docs_url:
      "https://support.apple.com/guide/shortcuts/welcome/ios",
  },
  {
    id: "ios-clipboard-to-notion",
    title: "Send clipboard text to a Notion database",
    goal: "sync",
    stack: "shortcuts-ios",
    free_tier_limit: "Free; Notion free plan",
    paid_alt: "Drafts Pro $20/yr",
    setup_minutes: 10,
    difficulty: "intermediate",
    description:
      "From Share Sheet or clipboard, post the selected text as a new page in a Notion database. Great for quick-capture workflows.",
    starter_code: `Recipe:

1. Action: "Get Clipboard" (or accept Share Sheet text input)
2. Action: "Text" — wrap into JSON:
{
  "parent": { "database_id": "YOUR_DB_ID" },
  "properties": {
    "Name": { "title": [{ "text": { "content": "[Clipboard]" } }] }
  },
  "children": [
    { "object": "block", "type": "paragraph",
      "paragraph": { "rich_text": [{ "type": "text", "text": { "content": "[Clipboard]" } }] } }
  ]
}
3. Action: "Get Contents of URL"
   URL: https://api.notion.com/v1/pages
   Method: POST
   Headers:
     Authorization: Bearer secret_xxx
     Notion-Version: 2022-06-28
     Content-Type: application/json
   Body: from previous step (JSON)
4. Action: "Show Notification" — "Sent to Notion"`,
    docs_url: "https://developers.notion.com/reference/post-page",
  },
  {
    id: "ios-arrival-shortcut",
    title: "Auto-text spouse when I arrive home",
    goal: "notify",
    stack: "shortcuts-ios",
    free_tier_limit: "Free; built into iOS",
    paid_alt: "Life360 Premium $8/mo",
    setup_minutes: 4,
    difficulty: "beginner",
    description:
      "Personal Automation in Shortcuts triggers on 'Arrive Home' and sends an iMessage. No third-party services needed.",
    starter_code: `Recipe (in Shortcuts app, Automation tab):

1. New Personal Automation -> "Arrive"
2. Location: Home (uses your Contact Card or a chosen address)
3. Arrival Range: any
4. Time Range: All day
5. Action: "Send Message"
   Recipients: <spouse>
   Message: "Just got home 🚗"
6. Disable "Notify Before Running" and enable "Run Immediately"

Note: Apple now requires the "Run Immediately" toggle for unattended
automations to skip the confirmation banner.`,
    docs_url: "https://support.apple.com/guide/shortcuts/intro-to-personal-automations-apdb1a3ec168/ios",
  },
  {
    id: "ios-photo-to-airtable",
    title: "Receipt photo -> OCR -> Airtable expense row",
    goal: "transform",
    stack: "shortcuts-ios",
    free_tier_limit: "Free; Airtable free up to 1,000 records",
    paid_alt: "Expensify $5/user/mo",
    setup_minutes: 15,
    difficulty: "advanced",
    description:
      "Share a receipt photo to this shortcut: it runs on-device OCR via 'Extract Text From Image', then POSTs to Airtable.",
    starter_code: `Recipe:

1. Accept input: Images (from Share Sheet)
2. Action: "Extract Text From Image"
3. Action: "Match Text" with regex \\d+\\.\\d{2} (find first amount)
4. Action: "Get Item from List" — first match
5. Action: "Get Contents of URL"
   URL: https://api.airtable.com/v0/appXXXX/Expenses
   Method: POST
   Headers:
     Authorization: Bearer pat_xxx
     Content-Type: application/json
   Body (JSON):
   {
     "fields": {
       "Amount": <matched number>,
       "RawOCR": "<full OCR text>",
       "Date": "<Current Date, ISO 8601>"
     }
   }
6. Action: "Show Notification" — "Logged $<amount>"`,
    docs_url:
      "https://airtable.com/developers/web/api/create-records",
  },
  {
    id: "ios-meeting-notes",
    title: "Start a meeting note in Drafts/Notes from Calendar",
    goal: "transform",
    stack: "shortcuts-ios",
    free_tier_limit: "Free; built into iOS",
    paid_alt: "Fellow.app $7/user/mo",
    setup_minutes: 6,
    difficulty: "beginner",
    description:
      "Pulls your next calendar event and creates a Notes note pre-filled with title, attendees, and an 'Action items' section.",
    starter_code: `Recipe:

1. Action: "Find Calendar Events"
   - Filter: Start Date is in the next 1 hour
   - Sort by: Start Date ascending
   - Limit: 1
2. Action: "Get Details of Calendar Events" -> Title -> Variable: title
3. Action: "Get Details of Calendar Events" -> Attendees -> Variable: attendees
4. Action: "Text":
   # [title]
   Attendees: [attendees]
   When: [Current Date]

   ## Notes

   ## Action items
   - [ ]
5. Action: "Create Note" in folder "Meetings"
6. Action: "Show Result"`,
    docs_url: "https://support.apple.com/guide/shortcuts/find-and-filter-content-apdf0a3ee532/ios",
  },
];

export const STACKS: RecipeStack[] = [
  "github-actions",
  "apps-script",
  "vercel-cron",
  "n8n",
  "val-town",
  "shortcuts-ios",
];

export const GOALS: RecipeGoal[] = [
  "notify",
  "sync",
  "scrape",
  "schedule",
  "transform",
];

export const DIFFICULTIES: RecipeDifficulty[] = [
  "beginner",
  "intermediate",
  "advanced",
];
