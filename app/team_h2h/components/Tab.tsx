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
            <NativeRadio.Button
                value="fixture"
                style={{
                    border: 'none',
                    boxShadow: mode === 'fixture' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                    borderRadius: '4px',
                    padding: '2px 6px',
                    backgroundColor: mode === 'fixture' ? '#ffffff' : 'transparent',
                    color: mode === 'fixture' ? '#1890ff' : '#666',
                    fontWeight: mode === 'fixture' ? '600' : '400',
                    transition: 'all 0.3s',
                    fontSize: '12px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center'
                }}
            >
                对阵
            </NativeRadio.Button>
            <NativeRadio.Button
                value="table"
                style={{
                    border: 'none',
                    boxShadow: mode === 'table' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                    borderRadius: '4px',
                    padding: '2px 6px',
                    backgroundColor: mode === 'table' ? '#ffffff' : 'transparent',
                    color: mode === 'table' ? '#1890ff' : '#666',
                    fontWeight: mode === 'table' ? '600' : '400',
                    transition: 'all 0.3s',
                    fontSize: '12px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center'
                }}
            >
                积分榜
            </NativeRadio.Button>
            <NativeRadio.Button
                value="top"
                style={{
                    border: 'none',
                    boxShadow: mode === 'top' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                    borderRadius: '4px',
                    padding: '2px 6px',
                    backgroundColor: mode === 'top' ? '#ffffff' : 'transparent',
                    color: mode === 'top' ? '#1890ff' : '#666',
                    fontWeight: mode === 'top' ? '600' : '400',
                    transition: 'all 0.3s',
                    fontSize: '12px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center'
                }}
            >
                最佳
            </NativeRadio.Button>
            <NativeRadio.Button
                value="individual"
                style={{
                    border: 'none',
                    boxShadow: mode === 'individual' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                    borderRadius: '4px',
                    padding: '2px 6px',
                    backgroundColor: mode === 'individual' ? '#ffffff' : 'transparent',
                    color: mode === 'individual' ? '#1890ff' : '#666',
                    fontWeight: mode === 'individual' ? '600' : '400',
                    transition: 'all 0.3s',
                    fontSize: '12px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center'
                }}
            >
                个人赛
            </NativeRadio.Button>
        </NativeRadio.Group>
    )
}
