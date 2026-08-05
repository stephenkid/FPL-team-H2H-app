'use client'

import React, { useMemo } from 'react'
import { TeamH2HContext } from './context'
import { NativeSpin } from '../components/NativeComponents'
import Fixture from './components/Fixture'
import Tab from './components/Tab'
import Gameweek from './components/Gameweek'
import LeagueTable from './components/LeagueTable'
import Top from './components/Top'
import IndividualFixture from './components/IndividualFixture'
import IndividualLeagueTable from './components/IndividualLeagueTable'
import UserNav from '../components/UserNav'
import { useTeamH2HController } from './controller'

type TeamH2HController = ReturnType<typeof useTeamH2HController>

interface TeamH2HViewProps {
    controller: TeamH2HController
}

export default function TeamH2HView({ controller }: TeamH2HViewProps) {
    const { state, actions, ctrl } = controller

    const contextValue = useMemo(() => ({
        state,
        actions,
        ctrl
    }), [state, actions, ctrl])

    if (!state.fixtures || state.select_round === null) {
        return (
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100vw',
                    height: '100vh',
                }}
            >
                <NativeSpin size="large" tip="Loading" />
            </div>
        )
    }

    return (
        <TeamH2HContext.Provider value={contextValue}>
            <div className="App" style={{ backgroundColor: '#fafafa', minHeight: '100vh', padding: '8px 4px' }}>
                <div
                    style={{
                        maxWidth: '600px',
                        margin: '0 auto',
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                        padding: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
                        <UserNav />
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'nowrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <Tab />
                        <Gameweek />
                    </div>
                    <div style={{ minHeight: '500px' }}>
                        {state.select_tab === 'fixture' && <Fixture />}
                        {state.select_tab === 'table' && <LeagueTable />}
                        {state.select_tab === 'top' && <Top />}
                        {state.select_tab === 'individual' && (
                            <>
                                <IndividualFixture />
                                <IndividualLeagueTable />
                            </>
                        )}
                    </div>
                </div>
            </div>
        </TeamH2HContext.Provider>
    )
}
