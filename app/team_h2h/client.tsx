'use client'

import React from 'react'
import { useTeamH2HController } from './controller'
import TeamH2HView from './view'
import { TeamH2HState } from './types'

interface ClientProps {
    initialData: Partial<TeamH2HState>
}

export default function TeamH2HClient({ initialData }: ClientProps) {
    const controller = useTeamH2HController(initialData)
    return <TeamH2HView controller={controller} />
}
