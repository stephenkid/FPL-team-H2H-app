# Requirements Document

## Introduction

This document specifies the "Individual Scoring" (个人积分赛制) feature for the FPL Team H2H app. The Individual Scoring mode runs in parallel with the existing Team H2H competition, using the same fixtures and player data but applying a distinct scoring system based on rank-ordered individual matchups between team members. Each team's 10 players are ranked by recent FPL net points performance and matched against the opposing team's players by rank position.

## Glossary

- **Individual_Scoring_Engine**: The module responsible for calculating individual matchup results, bonus points, and league table standings for the individual scoring mode
- **Ranking_Calculator**: The module responsible for ordering a team's 10 players from rank 1 to rank 10 based on cumulative FPL net points over a rolling window of recent rounds
- **Net_Points**: A player's FPL gameweek points minus transfer costs (points - transfer_cost) for a single gameweek
- **Ranking_Window**: The set of recent gameweeks used to calculate cumulative net points for player ordering; grows from 1 to 5 rounds, then remains a fixed rolling window of 5
- **Individual_Matchup**: A 1v1 comparison between two players at the same rank position from opposing teams within a fixture
- **Matchup_Points**: Points awarded for an individual matchup result: 3 for a win, 1 for a draw, 0 for a loss
- **Bonus_Points**: Additional points awarded to a team when winning 7+ individual matchups in a single fixture
- **Sweep**: A result where one team wins all 10 individual matchups in a fixture
- **Fixture**: A scheduled match between two teams in a given gameweek, shared between Team H2H and Individual Scoring modes
- **League_Table**: The cumulative standings showing total individual scoring points earned across all played gameweeks
- **Team**: A group of 10 FPL managers competing together in both Team H2H and Individual Scoring modes

## Requirements

### Requirement 1: Team Size Configuration

**User Story:** As a league administrator, I want each team to consist of exactly 10 players, so that the competition format supports both team and individual scoring mechanics.

#### Acceptance Criteria

1. THE System SHALL configure each team to contain exactly 10 players
2. WHEN a team has fewer than 10 players assigned, THE System SHALL prevent individual scoring calculation for that team
3. WHEN a team has more than 10 players assigned, THE System SHALL reject the team configuration

### Requirement 2: Player Ranking Calculation

**User Story:** As a user, I want players within each team to be ranked 1-10 based on recent FPL performance, so that individual matchups are fair and reflect current form.

#### Acceptance Criteria

1. WHEN the current gameweek is round 1, THE Ranking_Calculator SHALL assign player ranks using either a random draw or the previous season's final ranking
2. WHEN the current gameweek is round N where N is between 2 and 5 inclusive, THE Ranking_Calculator SHALL rank players by their cumulative net points from round 1 through round N-1 in descending order
3. WHEN the current gameweek is round N where N is 6 or greater, THE Ranking_Calculator SHALL rank players by their cumulative net points from round N-5 through round N-1 in descending order (rolling window of 5 rounds)
4. WHEN two or more players have identical cumulative net points within the ranking window, THE Ranking_Calculator SHALL apply a tiebreaker to determine their order
5. THE Ranking_Calculator SHALL assign rank 1 to the player with the highest cumulative net points and rank 10 to the player with the lowest

### Requirement 3: Individual Matchup Scoring

**User Story:** As a user, I want each team's players matched 1v1 by rank against the opposing team, so that individual performance contributes to team scoring.

#### Acceptance Criteria

1. WHEN two teams face each other in a fixture, THE Individual_Scoring_Engine SHALL create 10 individual matchups by pairing players at the same rank position (rank 1 vs rank 1, rank 2 vs rank 2, ..., rank 10 vs rank 10)
2. WHEN a player's net points for the current gameweek exceed the opposing player's net points, THE Individual_Scoring_Engine SHALL award 3 matchup points to the winning player's team
3. WHEN both players in a matchup have equal net points for the current gameweek, THE Individual_Scoring_Engine SHALL award 1 matchup point to each team
4. WHEN a player's net points for the current gameweek are less than the opposing player's net points, THE Individual_Scoring_Engine SHALL award 0 matchup points to the losing player's team
5. THE Individual_Scoring_Engine SHALL use the same net points value (FPL points minus transfer cost) used in the team competition for each player in each gameweek

### Requirement 4: Bonus Points Calculation

**User Story:** As a user, I want teams to earn bonus points for dominant performances, so that sweeping victories are rewarded beyond the base matchup points.

#### Acceptance Criteria

1. WHEN a team wins exactly 7, 8, or 9 out of 10 individual matchups in a fixture, THE Individual_Scoring_Engine SHALL award an additional 2 bonus points to that team
2. WHEN a team wins all 10 individual matchups in a fixture (sweep), THE Individual_Scoring_Engine SHALL award an additional 7 bonus points to that team (2 for the 7+ threshold plus 5 for the sweep)
3. WHEN a team wins 6 or fewer individual matchups in a fixture, THE Individual_Scoring_Engine SHALL award 0 bonus points to that team

### Requirement 5: Fixture Sharing

**User Story:** As a league administrator, I want individual scoring to use the same fixture schedule as the team H2H competition, so that both modes run in parallel without separate scheduling.

#### Acceptance Criteria

1. THE Individual_Scoring_Engine SHALL use the same 38-round fixture schedule as the Team H2H competition
2. THE Individual_Scoring_Engine SHALL use the same team pairings per gameweek as the Team H2H competition
3. WHEN a new gameweek fixture is generated for Team H2H, THE Individual_Scoring_Engine SHALL use the same fixture for individual scoring calculation

### Requirement 6: Individual Scoring League Table

**User Story:** As a user, I want a separate league table for individual scoring, so that I can track standings independently from the team competition.

#### Acceptance Criteria

1. THE System SHALL maintain a separate league table for individual scoring that is independent of the Team H2H league table
2. THE League_Table SHALL display each team's total individual scoring points accumulated across all played gameweeks
3. THE League_Table SHALL rank teams by total individual scoring points in descending order
4. WHEN two or more teams have identical total individual scoring points, THE League_Table SHALL apply a tiebreaker based on total individual matchup wins, then total net points differential
5. THE League_Table SHALL display for each team: total points, matches played, total matchup wins, total matchup draws, total matchup losses, and bonus points earned

### Requirement 7: Individual Matchup Detail Display

**User Story:** As a user, I want to see the detailed matchup results for each fixture, so that I can understand which individual matchups were won or lost.

#### Acceptance Criteria

1. WHEN a user views a fixture result, THE System SHALL display all 10 individual matchup pairs with each player's name, rank, and net points for that gameweek
2. WHEN a user views a fixture result, THE System SHALL clearly indicate the win/draw/loss status of each individual matchup
3. WHEN a fixture result includes bonus points, THE System SHALL display the bonus type (7+ win bonus or sweep bonus) and the bonus points awarded
4. THE System SHALL display the total individual scoring points earned by each team for that fixture (sum of matchup points plus bonus points)

### Requirement 8: UI Navigation for Individual Scoring

**User Story:** As a user, I want to access individual scoring results through a dedicated tab or section, so that I can easily switch between team and individual scoring views.

#### Acceptance Criteria

1. THE System SHALL provide a navigation element (tab or section) for individual scoring within the main team H2H page
2. WHEN a user selects the individual scoring navigation, THE System SHALL display individual scoring fixtures, league table, and matchup details
3. THE System SHALL render individual scoring views as mobile-friendly with a maximum content width of 600px
4. THE System SHALL display the individual scoring tab alongside existing tabs (对阵, 积分榜, 最佳)

### Requirement 9: Independence from Team Competition Mechanics

**User Story:** As a user, I want individual scoring to ignore captain and bench mechanics, so that the scoring is purely based on each player's raw net points.

#### Acceptance Criteria

1. THE Individual_Scoring_Engine SHALL use each player's base net points (points minus transfer cost) without applying captain multiplier
2. THE Individual_Scoring_Engine SHALL include all 10 players in individual matchup calculations regardless of bench status in the team competition
3. THE Individual_Scoring_Engine SHALL calculate scores independently from the team competition's bench and captain settings

### Requirement 10: Team Competition Adjustment (10-Player Format)

**User Story:** As a league administrator, I want the team competition updated to support 10 players with 3 bench and 1 captain from 7 starters, so that both competitions use the same team roster.

#### Acceptance Criteria

1. THE System SHALL support a team size of 10 players for the team competition
2. WHEN a manager configures gameweek settings, THE System SHALL allow selecting exactly 3 players as bench from the 10
3. WHEN a manager configures gameweek settings, THE System SHALL allow selecting exactly 1 captain from the 7 non-bench players
4. THE System SHALL calculate team competition scores using 7 starters (6 regular + 1 captain with 2x multiplier) and 3 benched players (excluded from scoring)
