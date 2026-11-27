# Campaign x — Digital Marketing Campaign Budget Optimizer

A browser-local MCA Advanced Data Structures and Algorithms project. Campaign x turns historical campaign records into explainable allocation plans. The first launch includes 60 clearly labeled, reproducible synthetic campaigns. No credentials, database server, or advertising account are needed.

## Run on your Mac

Use Node.js 24.x and npm. Unzip the archive and open the inner folder containing package.json in VS Code. In its integrated terminal run:

```bash
npm install
npm run dev
```

Open http://localhost:3000. Keep the terminal running. Press Control-C to stop. The first request compiles the application. For a reproducible install from the included lockfile, use `npm ci`.

For a production run:

```bash
npm run build
npm run start
```

Both commands for starting the app default to a local interface. Stop the development server before starting production on the same port.

## Aim and problem statement

A campaign with the highest total revenue may be a poor use of the next rupee. Campaign x ranks comparable campaigns, estimates incremental benefit from historical measurements, and plans spending under a shared budget and individual caps. It exposes which constraints matter and lets a student demonstrate when a fast heuristic loses to an exact algorithm.

## Workspace

| Page | What you can do |
| --- | --- |
| Overview | Filter the dataset, inspect KPIs, timeline, channel mix, ROI, conversion trend, spend-vs-conversions and leading campaigns. |
| Campaigns | Create, edit, delete, inspect, search, filter, sort, paginate and export records. Exact IDs use binary search, text uses a linear scan. |
| Campaign analytics | Explore the same filtered analytical charts with selectable timeline measures. |
| Campaign ranking | Compare ROI, CTR, conversions, CPA, historical revenue, engagement or a normalized weighted score with four algorithms. |
| Budget optimizer | Choose flexible unit packages or fixed whole-campaign investments. Review the reconstructed plan and export every allocation. |
| Scenario simulator | Change constraints, efficiency, channel eligibility or budgets. Both scenarios share the objective and target. |
| Algorithm comparison | Time four ranking algorithms on the same synthetic input. Compare Greedy and DP with one set of allocation constraints. |
| Structure visualizer | Play, pause, step or reset seven educational traces. Edit small inputs, speed and binary-search target. |
| Execution history | Inspect the latest twelve optimization runs and download their campaign-level decisions. |
| Dataset manager | Preview CSV, map columns, validate records, clean duplicates, download sample data or restore the demo. |
| Reports | CSV export and browser print/PDF for campaign, channel, optimization, algorithm and scenario reports. |
| Settings | Persist the theme in local storage. |
| Documentation | Read the model, formulae, complexity notes and dataset-specific rule-based findings. |

## Architecture and source layout

The Next.js App Router dispatches pages. React Context shares the active workspace. IndexedDB commits each dataset and its analysis history atomically. A revision check rejects stale tab writes. Dataset edits invalidate runs so that reports always refer to the current data. The local theme is independent of the dataset.

```text
campaign-x/
  app/
    [[...section]]/page.tsx    route dispatch and 404 handling
    layout.tsx                shared workspace shell
    loading.tsx, error.tsx    route state and recovery
    style.css                 responsive layout and themes
  components/
    workspace.tsx, data.ts    state, persistence, jobs and exports
    dashboard.tsx             filtered KPIs and charts
    records.tsx               campaign CRUD and CSV import
    analysis.tsx              rankings, optimizer, simulator and lab
    management.tsx            traces, reports, history and documentation
    common.tsx, ui/           accessible controls and shared presentation
  lib/
    model.ts, csv.ts          typed campaign schema, validation and import
    analytics.ts, rank.ts     aggregation and scoring
    structures.ts, indexes.ts algorithms and data structures
    optimizer.ts, traces.ts   pure allocation engine and educational steps
  public/
    job.js, engine/           worker entry and generated ES modules
    geist.woff2               bundled font with license
  scripts/                    dev launcher and worker compilation
  tests/                      Vitest and Playwright suites
  package.json, package-lock.json, tsconfig.json
```

The UI uses TypeScript, Tailwind CSS, a local shadcn-style Radix/CVA button, Lucide React, Recharts, Framer Motion and Geist. Papa Parse writes CSV exports with spreadsheet-formula escaping. Import uses a stateful chunk parser so validation, mapping and cleaning run in a worker. Zod validates ranking limits. The same typed engines run in tests and compile into the worker. Restart the development command or run `npm run prepare:assets` after changing a worker module.

## Dataset contract

Only a unique campaign ID is mandatory for storage. The importer recognizes the supplied common marketing schema, including Campaign_ID, Channel_Used, Acquisition_Cost, ROI, Clicks, Impressions, Conversion_Rate, Customer_Segment and Date. Optional values can be blank. Dates use YYYY-MM-DD. Conversion_Rate and ROI are fractions, so 0.05 means 5%. Clean currency symbols and thousands separators are supported in numeric fields. Quoted fields, commas, double quotes, CRLF and UTF-8 across byte chunks are supported.

The source dataset may lack historical spend, conversion counts, revenue, spend limits and status. Supply those columns by CSV or edit a campaign. Clear “Only campaigns marked Active” to include rows with no recorded status. Acquisition_Cost is CPA. A conversion rate alone is insufficient for a measured conversion count. Import never invents spend, budget, revenue or conversions. Duplicate cleaning retains the first valid record for each ID, and the summary counts skipped rows.

Historical results are measured or supplied. Derived metrics use campaign inputs. Dashboard sums cover recorded values, average ROI is an unweighted mean, and aggregate CTR/CPA use matched numerator/denominator records. Estimates in future allocations assume a linear response. Revenue ranking uses same-spend historical revenue. Weighted ranking min–max normalizes ROI and engagement; a constant metric contributes zero.

## Mathematical model

Let B be the available budget and u the positive whole-rupee unit. Each eligible campaign i has historical spend sᵢ > 0 and a declared budget cap. For conversions its benefit per rupee is bᵢ = efficiency × conversionsᵢ / sᵢ. Revenue uses revenueᵢ / sᵢ. Advertising profit uses revenueᵢ / sᵢ − 1. Estimates describe ad-attributed outcomes and exclude other business expenses.

Choose xᵢ = 0 or one permitted package. In flexible mode, each positive xᵢ is a multiple of u between the configured minimum and the smaller of the campaign and global maximum. In fixed mode the sole positive package equals the campaign’s whole budget, must be divisible by u and must meet all limits.

Maximize Σ bᵢxᵢ subject to Σ xᵢ ≤ B. For the conversion target, minimize total cost among plans attaining the requested conversions. A positive minimum applies only when a campaign receives funding. Unspent rupees are reported explicitly.

**Greedy.** A priority queue selects the best positive benefit per rupee and respects the caps. Common-sized units and constant marginal returns give an optimal greedy solution when the activation threshold is one unit. Fixed packages and larger minimums can make the greedy solution suboptimal. Failure to reach a target with greedy does not prove infeasibility.

**DP.** D[i,w] is the greatest estimated benefit at exact spend w units after i campaigns. Initialize D[0,0] = 0 and all other states to negative infinity. Compare skipping the campaign with D[i−1,w−k] + ku bᵢ for each allowed package size k. Fixed mode is 0/1 knapsack; flexible mode is multiple-choice knapsack. Keep two score rows and one choice row per campaign. Backtrack from the best feasible state (or the smallest state reaching the target). Deterministic ID order and scan order break ties. A state guard rejects excessive DP work before allocating a table.

**Improvement.** Estimated objective lift compares the plan’s objective with the historical spend mix scaled to the same allocated total. That reference mix can violate the new caps and serves as a descriptive baseline. Missing or nonpositive denominators display a dash. The conversion efficiency multiplier also applies to the conversion baseline.

## Data structures and complexity

| Operation | Time | Auxiliary space / notes |
| --- | --- | --- |
| Dynamic campaign array | O(1) amortized append, O(n) traversal | O(n) records; immutable UI edits copy the array |
| Chained hash index | O(1) expected lookup or update, O(n) worst | O(n) buckets and entries |
| Linear search / binary search | O(n) / O(log n) | Matches use O(n) worst; binary search requires a sorted ID index |
| Merge sort | O(n log n) | O(n) peak auxiliary storage |
| Iterative quicksort | O(n log n) average, O(n²) worst | O(n) upper bound including returned copy |
| Heap sort | O(n log n) | O(n) heap and output |
| Heap top-K | O(n log k) | O(k) ranking heap, O(n) for score preparation |
| Min/max binary heap and priority queue | O(log n) push/pop | O(n) heap; comparator selects priority direction |
| FIFO scenario job queue | O(1) amortized enqueue/dequeue | O(n) queued jobs |
| Greedy budget allocation | O(n log n) | O(n) |
| Fixed 0/1 knapsack | O(nW) | O(nW) choices and O(W) scores |
| Multiple-choice DP | O(nWU) | O(nW) choices and O(W) scores |

W = floor(B/u); U is the largest number of allowed positive packages. Benchmarks measure elapsed worker time with performance.now(), including scoring and allocation preparation. Browser startup, message transfer and rendering are outside that timer.

## Tests

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite starts the production server on port 3100. TEST_BASE_URL can point at an already running test instance. CHROMIUM_PATH can select an installed Chromium binary. Tests exercise exhaustive small allocation problems, mathematical limits, CSV cleaning, large imports, ranking agreement, navigation, persistence, mobile layout, themes, real worker jobs, exports and record management.

## GitHub and Vercel

1. In VS Code open the folder containing package.json. Initialize a Git repository and commit the source and lockfile. The included .gitignore excludes dependencies, build output and test results.
2. Push this directory to your GitHub repository. In Vercel, create a new project and import that repository.
3. Set the root directory to the folder containing package.json. Select the Next.js preset, Node 24.x, Install Command `npm ci` and Build Command `npm run build`. Keep the framework’s output directory setting. No environment variables or secrets are needed.
4. Deploy and open the generated URL. A new origin starts with its own demo workspace. Use CSV export/import to move campaign records from localhost.

Official deployment reference: https://vercel.com/docs/frameworks/full-stack/nextjs

## Known limits and future scope

- Persistent data belongs to the browser and origin. Clearing browser storage removes local records. Large histories depend on available IndexedDB quota.
- The CSV limit is 200,000 records. Chunk processing uses 256 KiB blocks. Exports are in memory. The dashboard limits scatter rendering to 500 samples and groups long timelines into at most 120 chronological buckets.
- The exact solver permits up to 1.5 million table cells and 16 million candidate transitions. A larger unit reduces the state space. The greedy solver supports larger inputs.
- Printed reports cover the displayed page of up to 40 records; CSV contains all report rows. Save as PDF from the browser print dialog.
- Estimates assume unchanged response per rupee, independent campaigns and comparable attribution periods. Shared audiences, auction dynamics and diminishing returns require richer response curves.
- Future work could add per-campaign response curves, uncertainty intervals, explicit gross margins and versioned shared workspaces.

## Verification from the packaged source

The project was exercised with Node.js 24 on Linux. TypeScript checking, ESLint and the optimized Next.js build succeeded. All 15 Vitest cases and all 7 Chromium end-to-end tests passed. The browser suite included a 200,000-row import followed by reload, campaign CRUD, CSV download, both solvers, scenario persistence, all navigation destinations, dark mode and a 390-pixel mobile viewport. The browser fixture checked for uncaught exceptions and console errors in each tested flow. A Vercel deployment and a Safari browser run were outside this verification.
