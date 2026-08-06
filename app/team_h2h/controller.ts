'use client'

import { useState, useEffect, useCallback } from 'react'
import { TeamH2HState } from './types'

const initialState: TeamH2HState = {
    html: {
        title: '团队赛'
    },
    select_tab: 'fixture',
    fixtures: null,
    select_round: null,
    team_infos: [],
    league_data: null,
    currentEvent: null,
    nextEvent: null,
    currentEventStatus: null,
    lastFinishedEvent: null,
    fixtures_real: null,
    challenge_team_data: null,
    bootstrap: null,
    gameweekSettings: null,
}

export function useTeamH2HController(initialData?: Partial<TeamH2HState>) {
    const [state, setState] = useState<TeamH2HState>(() => ({
        ...initialState,
        ...initialData
    }))

    const UPDATE_STATE = useCallback((payload: Partial<TeamH2HState>) => {
        setState(prev => ({ ...prev, ...payload }))
    }, [])

    const fetchApi = useCallback(async (url: string, options: RequestInit = {}) => {
        const res = await fetch(url, options)
        if (!res.ok) {
            throw new Error(`Failed to fetch ${url}`)
        }
        return res.json()
    }, [])


    const postApi = useCallback(async (url: string, body: any, options: RequestInit = {}) => {
        const res = await fetch(url, {
            ...options,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            body: JSON.stringify(body)
        })
        if (!res.ok) {
            throw new Error(`Failed to fetch ${url}`)
        }
        return res.json()
    }, [])

    const fetchBootstrapLite = useCallback(async () => {
        let url = `/api/team-h2h/bootstrap`
        let data = await fetchApi(url)
        UPDATE_STATE({
            bootstrap: data,
        })
    }, [fetchApi, UPDATE_STATE])

    const fetchEntryInfo = useCallback(async (id: number) => {
        try {
            let url = `/api/team-h2h/entries?id=${id}`
            let data = await fetchApi(url)
            return data
        } catch {
            return { id, name: `ID ${id}`, player_first_name: '', player_last_name: '' }
        }
    }, [fetchApi])

    const fetchLatestEntrysPicks = useCallback(async (ids: number[]) => {
        let url = `/api/team-h2h/picks`
        let params = {
            entryIds: ids,
        }
        let data = await postApi(url, params)
        let result: any[] = []
        if (Array.isArray(data)) {
            data.forEach((item: any) => {
                if (item.picks) {
                    result.push(...item.picks)
                }
            })
        }
        return result
    }, [postApi])

    /* Initialize data removed for SSR */

    // Fetch bootstrap data on client side
    useEffect(() => {
        if (!state.bootstrap) {
            fetchBootstrapLite()
        }
    }, [state.bootstrap, fetchBootstrapLite])

    // Fetch gameweek settings when select_round changes
    useEffect(() => {
        if (state.select_round && state.select_round > 0) {
            fetchApi(`/api/team-h2h/all-settings?event=${state.select_round}`)
                .then((data) => {
                    UPDATE_STATE({ gameweekSettings: data })
                })
                .catch(() => {
                    UPDATE_STATE({ gameweekSettings: null })
                })
        }
    }, [state.select_round, fetchApi, UPDATE_STATE])


    return {
        state,
        actions: { UPDATE_STATE },
        ctrl: {
            fetchEntryInfo,
            fetchLatestEntrysPicks
        }
    }
}
