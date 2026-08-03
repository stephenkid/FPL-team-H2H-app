import { NativeDropdown, NativeButton } from '../../components/NativeComponents'
import { useModelState, useModelActions } from '../context'

export default function Header() {
    let { UPDATE_STATE } = useModelActions()
    let { fixtures, select_round } = useModelState()

    let items = fixtures.map((item) => {
        return {
            key: item.event,
            label: <div>GW{item.event}</div>,
            onClick: () => {
                UPDATE_STATE({
                    select_round: item.event,
                })
            },
        }
    })

    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
            <NativeButton
                onClick={() => {
                    if (select_round > 1) {
                        UPDATE_STATE({
                            select_round: select_round - 1,
                        })
                    }
                }}
                disabled={select_round <= 1}
                style={{
                    minWidth: '40px',
                    padding: '2px 4px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    fontSize: '11px',
                    height: '24px'
                }}
            >
                PREV
            </NativeButton>

            <NativeDropdown
                menu={{
                    items,
                    style: {
                        height: '400px',
                        overflowY: 'scroll',
                        width: '80px',
                        textAlign: 'center'
                    },
                }}
                placement="bottom"
            >
                <NativeButton
                    type="primary"
                    style={{
                        minWidth: '50px',
                        padding: '2px 6px',
                        fontWeight: '600',
                        fontSize: '12px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        height: '24px'
                    }}
                >
                    GW {select_round}
                </NativeButton>
            </NativeDropdown>

            <NativeButton
                onClick={() => {
                    if (select_round < fixtures.length) {
                        UPDATE_STATE({
                            select_round: select_round + 1,
                        })
                    }
                }}
                disabled={select_round >= fixtures.length}
                style={{
                    minWidth: '40px',
                    padding: '2px 4px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    fontSize: '11px',
                    height: '24px'
                }}
            >
                NEXT
            </NativeButton>
        </div>
    )
}
