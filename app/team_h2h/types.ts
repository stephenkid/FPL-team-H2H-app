export interface TeamInfo {
    id: number;
    name?: string;
    [key: string]: any;
}

export interface PlayerData {
    current: Array<{
        event: number;
        points: number;
        event_transfers_cost: number;
        [key: string]: any;
    }>;
    [key: string]: any;
}

export interface LeagueDataItem {
    id: number;
    players: PlayerData[];
    [key: string]: any;
}

export interface GameweekSettingItem {
    teamId: number;
    benchIds: number[];
    captainId: number | null;
    inherited: boolean;
}

export interface TeamH2HState {
    html: {
        title: string;
    };
    select_tab: string;
    fixtures: any[] | null;
    select_round: number | null;
    team_infos: TeamInfo[];
    league_data: LeagueDataItem[] | null;
    currentEvent: number | null;
    nextEvent: number | null;
    currentEventStatus: string | null;
    lastFinishedEvent: number | null;
    fixtures_real: any | null;
    challenge_team_data: any | null;
    bootstrap: any | null;
    unavailableEntryIds?: number[];
    gameweekSettings: GameweekSettingItem[] | null;
}

export interface TeamH2HContextType {
    state: TeamH2HState;
    actions: any;
    ctrl: any;
}
