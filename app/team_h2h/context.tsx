'use client'

import React, { useContext } from 'react'
import { TeamH2HContextType } from './types'

export const TeamH2HContext = React.createContext<TeamH2HContextType | null>(null)

export function useModelState() {
    const context = useContext(TeamH2HContext)
    if (!context) throw new Error('useModelState must be used within TeamH2HContext')
    return context.state
}

export function useModelActions() {
    const context = useContext(TeamH2HContext)
    if (!context) throw new Error('useModelActions must be used within TeamH2HContext')
    return context.actions
}

export function useCtrl() {
    const context = useContext(TeamH2HContext)
    if (!context) throw new Error('useCtrl must be used within TeamH2HContext')
    return context.ctrl
}

