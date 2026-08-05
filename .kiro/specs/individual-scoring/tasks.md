# Tasks

## Task 1: Update team size from 8 to 10 players

- [ ] Update `lib/team-h2h-config.ts`: add 2 more player entry IDs to each of the 20 teams (placeholder IDs for now)
- [ ] Update Prisma schema validation: change max players from 12 to 10 in `app/api/team-h2h/my-team/route.ts`
- [ ] Update `app/my-team/page.tsx`: change max from 12 to 10
- [ ] Update `app/my-team/gameweek/page.tsx`: adjust bench selection to work with 10 players (3 bench from 10, captain from remaining 7)
- [ ] Update `lib/scoring.ts`: update comments/docs to reflect 10-player teams with 7 starters + 3 bench + 1 captain
- [ ] Update `lib/scoring.test.ts`: adjust test cases from 12 players to 10 players with correct expectations (6 regular + captain×2, 3 bench excluded)
- [ ] Run tests to verify: `npx vitest run lib/scoring.test.ts`

**Requirements:** 1.1, 10.1, 10.2, 10.3, 10.4

## Task 2: Implement individual scoring engine (`lib/individual-scoring.ts`)

- [ ] Create `lib/individual-scoring.ts` with the following exported functions:
  - `getRankingWindow(currentEvent: number): { start: number; end: number }`
  - `rankPlayers(playerHistories, currentEvent): RankedPlayer[]`
  - `calculateMatchups(homeRanked, awayRanked, homeGwScores, awayGwScores): MatchupResult[]`
  - `calculateBonusPoints(wins: number): number`
  - `calculateIndividualFixtureResult(event, homeTeamId, awayTeamId, homeRanked, awayRanked, homeGwScores, awayGwScores): IndividualFixtureResult`
  - `buildIndividualLeagueTable(fixtureResults): IndividualTableEntry[]`
- [ ] Implement `getRankingWindow`: GW1 → null, GW2-5 → {1, N-1}, GW6+ → {N-5, N-1}
- [ ] Implement `rankPlayers`: sum net points over window, sort descending, tiebreaker by most recent GW then entryId
- [ ] Implement `calculateMatchups`: pair by rank, compare GW net points, assign outcomes
- [ ] Implement `calculateBonusPoints`: 0-6 wins → 0, 7-9 → +2, 10 → +7
- [ ] Implement `calculateIndividualFixtureResult`: orchestrates ranking + matchups + bonus
- [ ] Implement `buildIndividualLeagueTable`: accumulate fixture results, sort by totalPoints with tiebreakers
- [ ] Export all types: `PlayerNetPoints`, `RankedPlayer`, `MatchupResult`, `IndividualFixtureResult`, `IndividualTableEntry`

**Requirements:** 2.1-2.5, 3.1-3.5, 4.1-4.3, 9.1-9.3

## Task 3: Write tests for individual scoring engine

- [ ] Install `fast-check`: `npm install -D fast-check`
- [ ] Create `lib/individual-scoring.test.ts`
- [ ] Property test 1: Ranking window correctness (validates GW→window mapping)
- [ ] Property test 2: Rankings produce valid sorted unique ranks 1-10
- [ ] Property test 3: Matchup structure invariant (exactly 10 pairs, each rank once)
- [ ] Property test 4: Matchup scoring rule (win=3, draw=1, loss=0, total consistency)
- [ ] Property test 5: Net points formula (P - C)
- [ ] Property test 6: Bonus points thresholds (monotonically non-decreasing)
- [ ] Property test 7: Fixture total points composition (matchup + bonus)
- [ ] Property test 8: League table accumulation and ordering
- [ ] Property test 9: Independence from team settings
- [ ] Unit test: GW1 fallback ranking (entry ID ascending)
- [ ] Unit test: Sweep bonus = 7 specific case
- [ ] Unit test: Full fixture example with known inputs/outputs
- [ ] Run all tests: `npx vitest run lib/individual-scoring.test.ts`

**Requirements:** All (validation)

## Task 4: Add snapshot database tables

- [ ] Update `prisma/schema.prisma`: add `TeamMatchResult` model
- [ ] Update `prisma/schema.prisma`: add `IndividualMatchResult` model (with `matchups` Json field and `rankings` Json field)
- [ ] Generate SQL for new tables (user will run in Supabase SQL Editor)
- [ ] Run `npx prisma generate` to update Prisma Client

**Requirements:** 6.1 (persistence), 7.1 (historical data)

## Task 5: Implement finalize-gameweek API

- [ ] Create `app/api/admin/finalize-gameweek/route.ts`
- [ ] Implement POST handler: admin-only auth check
- [ ] Validate that the requested event has finished (all official fixtures finished)
- [ ] Validate no snapshot already exists for this event
- [ ] Calculate team competition results for all 10 fixtures using `calculateTeamScore` + `GameweekSetting`
- [ ] Calculate individual scoring results using `calculateIndividualFixtureResult` for all 10 fixtures
- [ ] Store `TeamMatchResult` records (10 rows per GW)
- [ ] Store `IndividualMatchResult` records (10 rows per GW) with matchups and rankings JSON
- [ ] Return success response with summary

**Requirements:** 5.1-5.3, 6.1

## Task 6: Implement results API

- [ ] Create `app/api/team-h2h/results/route.ts`
- [ ] Implement GET handler: accepts `?event=N` and optional `?type=team|individual|all`
- [ ] Query `TeamMatchResult` for the event (returns null if not finalized)
- [ ] Query `IndividualMatchResult` for the event (returns null if not finalized)
- [ ] Return structured response with both team and individual results

**Requirements:** 6.2, 7.1-7.4

## Task 7: Add "个人赛" tab to navigation

- [ ] Update `app/team_h2h/components/Tab.tsx`: add "个人赛" option with value `'individual'`
- [ ] Update `app/team_h2h/types.ts`: extend `select_tab` type to include `'individual'`
- [ ] Update `app/team_h2h/view.tsx`: render individual components when tab is `'individual'`

**Requirements:** 8.1, 8.4

## Task 8: Create IndividualFixture component

- [ ] Create `app/team_h2h/components/IndividualFixture.tsx`
- [ ] Display the 10 matchup pairs for current selected GW: player name/rank on each side
- [ ] Show net points for each player in the matchup
- [ ] Color-code win (green) / loss (red) / draw (yellow) per matchup row
- [ ] Show bonus points earned (if any) with label: "7+胜利奖 +2" or "横扫奖 +7"
- [ ] Show total individual scoring points for each team at the top
- [ ] For finished GWs: load from stored snapshot via `/api/team-h2h/results`
- [ ] For live/current GW: compute on-the-fly from `league_data`
- [ ] Use player entry names from batch API for display
- [ ] Mobile-friendly layout (max-width 600px)

**Requirements:** 7.1-7.4, 8.2, 8.3

## Task 9: Create IndividualLeagueTable component

- [ ] Create `app/team_h2h/components/IndividualLeagueTable.tsx`
- [ ] Fetch all finalized results from `/api/team-h2h/results` for events 1 through lastFinishedEvent
- [ ] Use `buildIndividualLeagueTable` to compute standings
- [ ] Display table columns: Rank, Team, P (played), W (matchup wins), D, L, Bonus, Pts
- [ ] Sort by total points descending, tiebreaker by matchup wins then net points diff
- [ ] Highlight top 4 / bottom 3 (or configurable styling)
- [ ] Mobile-friendly layout

**Requirements:** 6.2-6.5, 8.2, 8.3

## Task 10: Add admin UI for "锁定本轮"

- [ ] Add "锁定本轮" section to `/admin` page (or create `/admin/gameweek` page)
- [ ] Show list of finished but not-yet-finalized gameweeks
- [ ] Button to trigger `POST /api/admin/finalize-gameweek` for each
- [ ] Show confirmation with summary of results after finalization
- [ ] Show already-finalized GWs as locked (read-only)

**Requirements:** 5.1 (admin workflow)

## Task 11: Integration and deployment

- [ ] Run `npx tsc --noEmit` to verify no type errors
- [ ] Run `npx vitest run` to verify all tests pass
- [ ] Update database: provide SQL for new tables to run in Supabase SQL Editor
- [ ] Test locally end-to-end: verify individual tab shows data, finalize works
- [ ] Commit all changes
- [ ] Push to GitHub (user confirms)
- [ ] Verify Vercel deployment succeeds

**Requirements:** All
