# Design Document: Individual Scoring

## Overview

The Individual Scoring feature introduces a parallel competition mode alongside the existing Team H2H system. While the team competition uses bench/captain mechanics (7 starters + 3 bench from 10 players), the individual scoring mode matches all 10 players 1v1 by rank position against the opposing team. Players are ranked using a rolling window of recent FPL net points performance, and matchup results contribute to a separate league table.

This design covers:
- A pure scoring engine (`lib/individual-scoring.ts`) that calculates rankings, matchup results, and bonus points
- Integration with the existing fixture schedule and league data
- A new "个人赛" tab in the team H2H view with fixture details and league table
- Updates to the team competition to support 10 players (3 bench, 1 captain from 7 starters)

## Architecture

```mermaid
graph TD
    subgraph "Data Layer"
        FPL[FPL API / Cache]
        DB[(PostgreSQL / Prisma)]
        Config[team-h2h-config.ts]
    end

    subgraph "Scoring Engine (lib/)"
        IS[individual-scoring.ts]
        TS[scoring.ts - updated]
    end

    subgraph "Service Layer"
        SVC[team-h2h-service.ts]
    end

    subgraph "UI Layer (app/team_h2h/)"
        CTRL[controller.ts]
        VIEW[view.tsx]
        TAB[Tab.tsx - updated]
        IF[IndividualFixture.tsx - new]
        ILT[IndividualLeagueTable.tsx - new]
    end

    FPL --> SVC
    DB --> SVC
    Config --> SVC
    SVC --> IS
    SVC --> TS
    SVC --> CTRL
    CTRL --> VIEW
    VIEW --> TAB
    VIEW --> IF
    VIEW --> ILT
```

The architecture keeps scoring logic pure and stateless in `lib/`, with the service layer orchestrating data fetching. The UI renders results using either stored snapshots (for finished GWs) or live computed results (for the current GW). A new admin API allows locking finished gameweeks into immutable snapshots.

## Components and Interfaces

### 1. Individual Scoring Engine (`lib/individual-scoring.ts`)

Pure functions for ranking, matchup calculation, and bonus computation.

```typescript
// --- Types ---

export interface PlayerNetPoints {
  entryId: number
  netPoints: number // points - transferCost for a single GW
}

export interface RankedPlayer {
  entryId: number
  rank: number // 1-10
  cumulativeNetPoints: number // sum over ranking window
}

export interface MatchupResult {
  rank: number
  homeEntryId: number
  homeNetPoints: number
  awayEntryId: number
  awayNetPoints: number
  outcome: 'home_win' | 'away_win' | 'draw'
}

export interface IndividualFixtureResult {
  event: number
  homeTeamId: number
  awayTeamId: number
  matchups: MatchupResult[]
  homeMatchupPoints: number // sum of 3/1/0 for home
  awayMatchupPoints: number
  homeWins: number
  awayWins: number
  draws: number
  homeBonusPoints: number
  awayBonusPoints: number
  homeTotalPoints: number // matchup + bonus
  awayTotalPoints: number
}

export interface IndividualTableEntry {
  teamId: number
  played: number
  totalPoints: number
  matchupWins: number
  matchupDraws: number
  matchupLosses: number
  bonusPoints: number
  netPointsDiff: number // sum of all GW net points diff
}

// --- Functions ---

/** Rank players 1-10 by cumulative net points over the ranking window */
export function rankPlayers(
  playerHistories: Array<{ entryId: number; gwNetPoints: Map<number, number> }>,
  currentEvent: number
): RankedPlayer[]

/** Calculate the ranking window range for a given event */
export function getRankingWindow(currentEvent: number): { start: number; end: number }

/** Calculate all 10 matchup results for a fixture */
export function calculateMatchups(
  homeRanked: RankedPlayer[],
  awayRanked: RankedPlayer[],
  homeGwScores: PlayerNetPoints[],
  awayGwScores: PlayerNetPoints[]
): MatchupResult[]

/** Calculate bonus points based on win count */
export function calculateBonusPoints(wins: number): number

/** Calculate full individual fixture result */
export function calculateIndividualFixtureResult(
  event: number,
  homeTeamId: number,
  awayTeamId: number,
  homeRanked: RankedPlayer[],
  awayRanked: RankedPlayer[],
  homeGwScores: PlayerNetPoints[],
  awayGwScores: PlayerNetPoints[]
): IndividualFixtureResult

/** Build the full league table from all fixture results */
export function buildIndividualLeagueTable(
  fixtureResults: IndividualFixtureResult[]
): IndividualTableEntry[]
```

### 2. Updated Team Scoring (`lib/scoring.ts`)

The existing `calculateTeamScore` function is updated to handle 10-player teams with 3 bench + 1 captain from 7 starters. The interface remains the same — the change is in validation expectations (previously 12 players, now 10; previously 3 bench from 9 starters, now 3 bench from 10).

### 3. Tab Navigation Update (`app/team_h2h/components/Tab.tsx`)

Add a fourth tab "个人赛" with value `'individual'` to the existing radio group.

### 4. New UI Components

- **`IndividualFixture.tsx`**: Shows the 10 matchup pairs for the selected gameweek fixture, with player names, ranks, net points, and win/loss indicators. Includes bonus point display.
- **`IndividualLeagueTable.tsx`**: A league table sorted by total individual scoring points with tiebreakers.

### 5. State Extension (`app/team_h2h/types.ts`)

Add `'individual'` to the `select_tab` union. No new state fields needed — all individual scoring is computed from existing `league_data` and `fixtures`.

### 6. Snapshot API (`app/api/admin/finalize-gameweek/route.ts`)

Admin-only endpoint that computes and persists final results for a finished gameweek:
- Calculates team competition scores (using locked GameweekSettings)
- Calculates individual scoring (rankings + matchups + bonus)
- Stores both into `TeamMatchResult` and `IndividualMatchResult` tables
- Once stored, these become the source of truth for that GW

### 7. Results API (`app/api/team-h2h/results/route.ts`)

Public endpoint that returns stored snapshots for a given event. If no snapshot exists, returns null (UI falls back to live calculation).

## Data Models

### New Database Tables (Prisma Schema)

To persist historical results and ensure data immutability after each gameweek finishes, we add snapshot tables:

```prisma
// Team H2H match result snapshot (per fixture per event)
model TeamMatchResult {
  id            Int    @id @default(autoincrement())
  event         Int
  homeTeamId    Int
  awayTeamId    Int
  homeScore     Int    // team competition total score
  awayScore     Int    // team competition total score
  createdAt     DateTime @default(now())

  @@unique([event, homeTeamId, awayTeamId])
}

// Individual scoring fixture result snapshot
model IndividualMatchResult {
  id                Int    @id @default(autoincrement())
  event             Int
  homeTeamId        Int
  awayTeamId        Int
  homeMatchupPoints Int    // sum of 3/1/0
  awayMatchupPoints Int
  homeWins          Int
  awayWins          Int
  draws             Int
  homeBonusPoints   Int
  awayBonusPoints   Int
  homeTotalPoints   Int    // matchup + bonus
  awayTotalPoints   Int
  matchups          Json   // full 10-pair detail: [{rank, homeEntryId, homeNetPoints, awayEntryId, awayNetPoints, outcome}]
  rankings          Json   // player rank snapshots: {home: [{entryId, rank, cumulativeNetPoints}], away: [...]}
  createdAt         DateTime @default(now())

  @@unique([event, homeTeamId, awayTeamId])
}
```

### Snapshot Strategy

**When to snapshot:**
- After a gameweek's FPL deadline passes AND all matches in that GW are marked `finished` (based on official fixtures API)
- Triggered by an admin action ("锁定本轮") or an automated cron/API check

**Snapshot behavior:**
- Once a snapshot exists for a GW, it becomes the source of truth for league tables
- If no snapshot exists yet (current/live GW), compute results on-the-fly from FPL data (existing behavior)
- Snapshots are immutable — once written, they cannot be modified

**Data flow with snapshots:**

```mermaid
sequenceDiagram
    participant UI as UI Components
    participant API as API Route
    participant DB as Database
    participant FPL as FPL Cache

    alt Viewing a finished GW (snapshot exists)
        UI->>API: GET /api/team-h2h/results?event=N
        API->>DB: Query TeamMatchResult + IndividualMatchResult
        API-->>UI: Return stored results
    else Viewing current/live GW (no snapshot)
        UI->>API: Existing page load
        API->>FPL: Fetch live data
        API-->>UI: Compute results on-the-fly
    end

    Note over API,DB: Admin triggers "锁定本轮"
    API->>FPL: Fetch final GW data
    API->>API: Calculate team + individual results
    API->>DB: INSERT TeamMatchResult + IndividualMatchResult
```

### API for Snapshot Management

```typescript
// POST /api/admin/finalize-gameweek
// Body: { event: number }
// Admin-only: locks a finished GW by computing and storing results
// Returns: { teamResults: TeamMatchResult[], individualResults: IndividualMatchResult[] }

// GET /api/team-h2h/results?event=N
// Returns stored snapshot if exists, otherwise null (UI falls back to live calculation)
```

### Existing Data (unchanged)

The following still provides live/in-progress data:

- **Player history** (`league_data[].players[].current[]`): Provides `{ event, points, event_transfers_cost }` per player per GW
- **Fixtures** (`TEAM_H2H_CONFIG.fixtures`): Provides team pairings per event
- **Team infos** (`team_infos`): Provides team roster (10 players per team)

### Data Flow for Individual Scoring

```mermaid
sequenceDiagram
    participant UI as IndividualFixture
    participant Ctrl as Controller
    participant Svc as Service
    participant Cache as FPL Cache

    Note over UI,Cache: Data already loaded on page init
    UI->>Ctrl: Read state.league_data, state.fixtures
    UI->>UI: computeRankings(league_data, event)
    UI->>UI: calculateMatchups(homeRanked, awayRanked, gwScores)
    UI->>UI: calculateBonusPoints(wins)
    UI->>UI: Render matchup results
```

### Ranking Window Logic

| Current GW | Window Start | Window End | Window Size |
|-----------|-------------|-----------|-------------|
| 1         | N/A (use fallback) | N/A | 0 |
| 2         | 1           | 1         | 1 |
| 3         | 1           | 2         | 2 |
| 4         | 1           | 3         | 3 |
| 5         | 1           | 4         | 4 |
| 6         | 1           | 5         | 5 |
| 7         | 2           | 6         | 5 |
| N (≥6)   | N-5         | N-1       | 5 |

### Tiebreaker for Rankings

When two or more players have identical cumulative net points within the ranking window, the tiebreaker order is:
1. Higher net points in the most recent gameweek of the window
2. Alphabetical order by entry ID (deterministic fallback)

### Bonus Points Table

| Matchup Wins | Bonus Points |
|-------------|-------------|
| 0-6         | 0           |
| 7-9         | +2          |
| 10 (sweep)  | +7 (2+5)   |



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Ranking window correctness

*For any* event N ≥ 2, the ranking calculator SHALL use cumulative net points from round `max(1, N-5)` through round `N-1` to determine player order, producing the same result as manually summing over that window.

**Validates: Requirements 2.2, 2.3**

### Property 2: Rankings produce valid, sorted, unique ranks

*For any* set of 10 players with any distribution of gameweek net points, the ranking function SHALL produce exactly 10 unique ranks (1 through 10) where rank 1 has cumulative net points ≥ rank 2 ≥ ... ≥ rank 10, and the assignment is deterministic (same input always produces same output).

**Validates: Requirements 2.4, 2.5, 1.1**

### Property 3: Matchup structure invariant

*For any* two teams of 10 ranked players, `calculateMatchups` SHALL produce exactly 10 matchups where each rank from 1 to 10 appears exactly once, pairing home rank K against away rank K.

**Validates: Requirements 3.1**

### Property 4: Matchup scoring rule

*For any* individual matchup between two players, if homeNetPoints > awayNetPoints the home team receives 3 and away receives 0; if homeNetPoints == awayNetPoints each team receives 1; if homeNetPoints < awayNetPoints the home team receives 0 and away receives 3. The total matchup points for both teams in a fixture always equals `3 * (homeWins + awayWins) + 2 * draws`.

**Validates: Requirements 3.2, 3.3, 3.4**

### Property 5: Net points formula

*For any* player score with points P and transfer cost C, the net points used in individual scoring SHALL equal P - C, consistent with the team competition formula.

**Validates: Requirements 3.5**

### Property 6: Bonus points thresholds

*For any* win count W in the range [0, 10]: if W ≤ 6, bonus = 0; if 7 ≤ W ≤ 9, bonus = 2; if W = 10, bonus = 7. The function is monotonically non-decreasing with respect to win count.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 7: Fixture total points composition

*For any* individual fixture result, a team's total points SHALL equal the sum of its individual matchup points (each being 0, 1, or 3) plus its bonus points. Equivalently: `totalPoints = homeWins * 3 + draws * 1 + bonusPoints`.

**Validates: Requirements 7.4**

### Property 8: League table accumulation and ordering

*For any* sequence of individual fixture results across multiple gameweeks, building the league table SHALL produce entries where each team's `totalPoints` equals the sum of that team's `totalPoints` from each fixture, and the table is sorted by totalPoints descending with tiebreakers (matchupWins, then netPointsDiff).

**Validates: Requirements 6.2, 6.3, 6.4, 6.5**

### Property 9: Individual scoring independence from team settings

*For any* team with any bench/captain configuration, the individual scoring engine SHALL produce identical matchup results regardless of which players are benched or captained — all 10 players participate with raw net points (points - transferCost) only.

**Validates: Requirements 9.1, 9.2, 9.3**

### Property 10: Team competition 10-player scoring

*For any* set of 10 player scores and a valid gameweek setting (exactly 3 bench IDs, 1 captain ID from non-bench), the team total SHALL equal the sum of the 6 non-bench non-captain players' net scores plus the captain's net score × 2, with the 3 bench players excluded.

**Validates: Requirements 10.2, 10.3, 10.4**

## Error Handling

| Scenario | Handling |
|----------|----------|
| Team has < 10 players | `rankPlayers` returns empty array; UI shows "数据不足" message |
| Player has no history for ranking window GWs | Treat missing GW net points as 0 |
| FPL entry unavailable (404) | Use existing `unavailableEntryIds` pattern; show player as "N/A" with 0 net points |
| GW1 with no prior data for ranking | Use entry ID ascending as deterministic fallback rank order |
| Event not yet finished | Show live/partial scores with "进行中" indicator (existing pattern) |
| Fixture data not loaded | Show spinner (existing `NativeSpin` pattern) |

## Testing Strategy

### Property-Based Tests (using `fast-check`)

Each correctness property from the design document will be implemented as a property-based test with minimum 100 iterations. Tests will be located in `lib/individual-scoring.test.ts`.

**Library**: `fast-check` (already compatible with the project's `vitest` setup)

**Test configuration**:
- Minimum 100 iterations per property
- Each test tagged with: `Feature: individual-scoring, Property {N}: {title}`

**Generator strategy**:
- Player net points: `fc.integer({ min: -20, max: 150 })` (covers negative from transfer costs)
- Team size: always exactly 10 for valid cases; `fc.integer({ min: 0, max: 20 })` for edge cases
- Event number: `fc.integer({ min: 1, max: 38 })`
- Win count: `fc.integer({ min: 0, max: 10 })`

### Unit Tests (example-based)

Located in `lib/individual-scoring.test.ts` alongside property tests:

- GW1 fallback ranking behavior (requirement 2.1)
- Sweep bonus = 7 (requirement 4.2)
- Specific fixture example with known inputs/outputs
- Updated `lib/scoring.test.ts` for 10-player team scoring (requirement 10.4)

### Integration / UI Tests

- Tab navigation renders "个人赛" tab (requirement 8.1, 8.4)
- Selecting individual tab shows `IndividualFixture` or `IndividualLeagueTable` components (requirement 8.2)
- Mobile layout respects 600px max-width (requirement 8.3)
- Fixture detail shows all 10 matchup rows (requirement 7.1, 7.2)
- Bonus display shows correct type label (requirement 7.3)
