import { useState } from 'react'
import { useModelState, useModelActions } from '../context'
import { NativeRadio } from '../../components/NativeComponents'

export default function Tab() {
    let { UPDATE_STATE } = useModelActions()
    let { select_tab } = useModelState()

    const [mode, setMode] = useState(select_tab)
    const handleModeChange = (e) => {
        let tab = e.target.value
        setMode(tab)
        UPDATE_STATE({
            select_tab: tab
        })
    }

    const tabStyle = (value: string) => ({
        border: 'none',
        boxShadow: mode === value ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
        borderRadius: '4px',
        padding: '2px 6px',
        backgroundColor: mode === value ? '#ffffff' : 'transparent',
        color: mode === value ? '#1890ff' : '#666',
        fontWeight: mode === value ? '600' : '400',
        transition: 'all 0.3s',
        fontSize: '12px',
        height: '24px',
        display: 'flex',
        alignItems: 'center'
    })

    return (
        <NativeRadio.Group
            onChange={handleModeChange}
            value={mode}
            style={{
                display: 'inline-flex',
                backgroundColor: '#f5f5f5',
                padding: '2px',
                borderRadius: '6px',
                gap: '1px',
                flexShrink: 0
            }}
        >
            <NativeRadio.Button value="fixture" style={tabStyle('fixture')}>
                对阵
            </NativeRadio.Button>
            <NativeRadio.Button value="table" style={tabStyle('table')}>
                团体赛积分
            </NativeRadio.Button>
            <NativeRadio.Button value="individual" style={tabStyle('individual')}>
                个人赛积分
            </NativeRadio.Button>
            <NativeRadio.Button value="top" style={tabStyle('top')}>
                最佳
            </NativeRadio.Button>
        </NativeRadio.Group>
    )
}
