'use client'

import React, { useState, useRef, useEffect, ReactNode, CSSProperties, ChangeEvent, MouseEvent } from 'react';

interface NativeColumn<T = any> {
    title: string;
    dataIndex: string;
    key?: string;
    render?: (text: any, record: T, index: number) => ReactNode;
}

interface NativeTableProps<T = any> {
    columns: NativeColumn<T>[];
    dataSource: T[];
    pagination?: boolean;
    size?: 'small' | 'default' | 'large' | 'middle';
    scroll?: { x?: string | number; y?: string | number };
    showHeader?: boolean;
}

// 原生 Table 组件
export function NativeTable<T = any>({ columns, dataSource, pagination = true, size = 'default', scroll }: NativeTableProps<T>) {
    const tableStyle: CSSProperties = {
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: size === 'small' ? '12px' : size === 'large' ? '16px' : '14px',
        ...(scroll?.x && { minWidth: scroll.x })
    };

    const thStyle: CSSProperties = {
        padding: '6px 8px',
        backgroundColor: '#fafafa',
        borderBottom: '2px solid #e8e8e8',
        textAlign: 'left',
        fontWeight: '600',
        color: '#262626',
        whiteSpace: 'nowrap',
        fontSize: size === 'small' ? '12px' : '13px'
    };

    const tdStyle: CSSProperties = {
        padding: '6px 8px',
        borderBottom: '1px solid #f0f0f0',
        color: '#595959',
        fontSize: size === 'small' ? '12px' : '13px'
    };

    return (
        <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #f0f0f0', backgroundColor: '#fff' }}>
            <table style={tableStyle}>
                <thead>
                    <tr>
                        {columns.map((col, index) => (
                            <th
                                key={col.key || index}
                                style={thStyle}
                            >
                                {col.title}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {dataSource.map((row: any, rowIndex) => (
                        <tr
                            key={row.key || rowIndex}
                            style={{
                                transition: 'background-color 0.3s',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#fafafa';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                        >
                            {columns.map((col, colIndex) => (
                                <td key={colIndex} style={tdStyle}>
                                    {col.render ?
                                        col.render(row[col.dataIndex], row, rowIndex) :
                                        row[col.dataIndex]
                                    }
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

interface NativeSpinProps {
    children?: ReactNode;
    size?: 'small' | 'default' | 'large';
    tip?: string;
}

// 原生 Spin 组件
export function NativeSpin({ children, size = 'default', tip }: NativeSpinProps) {
    const spinnerStyle: CSSProperties = {
        display: 'inline-block',
        width: size === 'small' ? '14px' : size === 'large' ? '32px' : '20px',
        height: size === 'small' ? '14px' : size === 'large' ? '32px' : '20px',
        border: '2px solid #f3f3f3',
        borderTop: '2px solid #1890ff',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
    };

    const containerStyle: CSSProperties = {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px'
    };

    return (
        <div style={containerStyle}>
            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
            <div style={spinnerStyle}></div>
            {tip && <div style={{ color: '#666', fontSize: '14px' }}>{tip}</div>}
            {children}
        </div>
    );
}

interface NativeButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
    children?: ReactNode;
    onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
    type?: 'default' | 'primary' | 'dashed' | 'text' | 'link';
    htmlType?: 'button' | 'submit' | 'reset';
    size?: 'large' | 'middle' | 'small';
    style?: CSSProperties;
    disabled?: boolean;
}

// 原生 Button 组件
export function NativeButton({ children, onClick, type = 'default', htmlType = 'button', size = 'middle', style, disabled, ...props }: NativeButtonProps) {
    const getButtonStyle = (): CSSProperties => {
        let padding = '4px 15px';
        let fontSize = '14px';
        let height = '32px';

        if (size === 'small') {
            padding = '0px 7px';
            fontSize = '12px';
            height = '24px';
        } else if (size === 'large') {
            padding = '6px 15px';
            fontSize = '16px';
            height = '40px';
        }

        const baseStyle: CSSProperties = {
            padding,
            height,
            border: '1px solid #d9d9d9',
            borderRadius: '6px',

            cursor: disabled ? 'not-allowed' : 'pointer',
            fontSize,
            lineHeight: '1.5715',
            backgroundColor: '#fff',
            color: '#000000d9',
            transition: 'all 0.3s',
            outline: 'none',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...style
        };

        switch (type) {
            case 'primary':
                return {
                    ...baseStyle,
                    backgroundColor: '#1890ff',
                    borderColor: '#1890ff',
                    color: '#fff'
                };
            case 'dashed':
                return {
                    ...baseStyle,
                    borderStyle: 'dashed'
                };
            case 'text':
                return {
                    ...baseStyle,
                    border: 'none',
                    backgroundColor: 'transparent'
                };
            case 'link':
                return {
                    ...baseStyle,
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: '#1890ff'
                };
            default:
                return baseStyle;
        }
    };

    const handleMouseEnter = (e: MouseEvent<HTMLButtonElement>) => {
        const target = e.currentTarget;
        if (!disabled && type === 'primary') {
            target.style.backgroundColor = '#40a9ff';
        } else if (!disabled) {
            target.style.borderColor = '#40a9ff';
            target.style.color = '#40a9ff';
        }
    };

    const handleMouseLeave = (e: MouseEvent<HTMLButtonElement>) => {
        const target = e.currentTarget;
        if (!disabled && type === 'primary') {
            target.style.backgroundColor = '#1890ff';
        } else if (!disabled) {
            target.style.borderColor = '#d9d9d9';
            target.style.color = '#000000d9';
        }
    };

    return (
        <button
            type={htmlType}
            style={getButtonStyle()}
            onClick={disabled ? undefined : onClick}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            disabled={disabled}
            {...props}
        >
            {children}
        </button>
    );
}

interface NativeModalProps {
    visible: boolean;
    onOk?: () => void;
    onCancel?: () => void;
    title?: ReactNode;
    children?: ReactNode;
    width?: number | string;
    footer?: ReactNode | null;
}

// 原生 Modal 组件
export function NativeModal({ visible, onOk, onCancel, title, children, width = 520, footer }: NativeModalProps) {
    if (!visible) return null;

    const overlayStyle: CSSProperties = {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        backdropFilter: 'blur(2px)'
    };

    const modalStyle: CSSProperties = {
        backgroundColor: '#fff',
        borderRadius: '12px',
        width: typeof width === 'number' ? width : width,
        maxWidth: '90vw',
        maxHeight: '90vh',
        overflow: 'hidden',
        boxShadow: '0 12px 24px rgba(0, 0, 0, 0.15), 0 4px 8px rgba(0, 0, 0, 0.1)',
        transform: 'translateY(-20px)',
        animation: 'modalFadeIn 0.3s ease-out forwards'
    };

    const headerStyle: CSSProperties = {
        padding: '16px 24px',
        borderBottom: '1px solid #f0f0f0',
        fontSize: '18px',
        fontWeight: '600',
        color: '#262626',
        background: 'linear-gradient(135deg, #fafafa 0%, #f5f5f5 100%)'
    };

    const bodyStyle: CSSProperties = {
        padding: '12px 18px',
        maxHeight: '60vh',
        overflowY: 'auto',
        fontSize: '14px',
        lineHeight: '1.6',
        color: '#595959'
    };

    const footerStyle: CSSProperties = {
        padding: '16px 24px 20px 24px',
        borderTop: '1px solid #f0f0f0',
        textAlign: 'right',
        background: '#fafafa',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '12px'
    };

    const handleOverlayClick = (e: MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) {
            onCancel?.();
        }
    };

    // 添加CSS动画
    const modalKeyframes = `
        @keyframes modalFadeIn {
            0% {
                opacity: 0;
                transform: translateY(-30px) scale(0.95);
            }
            100% {
                opacity: 1;
                transform: translateY(-20px) scale(1);
            }
        }
    `;

    return (
        <>
            <style>{modalKeyframes}</style>
            <div style={overlayStyle} onClick={handleOverlayClick}>
                <div style={modalStyle as React.CSSProperties}>
                    {title && (
                        <div style={headerStyle}>
                            {title}
                        </div>
                    )}
                    <div style={bodyStyle}>
                        {children}
                    </div>
                    {footer !== null && (
                        <div style={footerStyle}>
                            {footer || (
                                <>
                                    <NativeButton 
                                        onClick={onCancel} 
                                        style={{ 
                                            minWidth: '80px',
                                            height: '36px'
                                        }}
                                    >
                                        取消
                                    </NativeButton>
                                    <NativeButton 
                                        type="primary" 
                                        onClick={onOk}
                                        style={{ 
                                            minWidth: '80px',
                                            height: '36px'
                                        }}
                                    >
                                        确定
                                    </NativeButton>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

interface NativeDropdownItem {
    key?: string | number;
    label: ReactNode;
    onClick?: () => void;
}

interface NativeDropdownProps {
    menu: {
        items: NativeDropdownItem[];
        style?: CSSProperties;
    };
    children: ReactNode;
    placement?: 'bottom' | 'top';
}

// 原生 Dropdown 组件
export function NativeDropdown({ menu, children, placement = 'bottom' }: NativeDropdownProps) {
    const [visible, setVisible] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: globalThis.MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setVisible(false);
            }
        };

        if (visible) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [visible]);

    const containerStyle: CSSProperties = {
        position: 'relative',
        display: 'inline-block'
    };

    const menuStyle: CSSProperties = {
        position: 'absolute',
        top: placement === 'bottom' ? '100%' : 'auto',
        bottom: placement === 'top' ? '100%' : 'auto',
        left: 0,
        backgroundColor: '#fff',
        border: '1px solid #d9d9d9',
        borderRadius: '6px',
        boxShadow: '0 3px 6px -4px rgba(0, 0, 0, 0.12), 0 6px 16px 0 rgba(0, 0, 0, 0.08), 0 9px 28px 8px rgba(0, 0, 0, 0.05)',
        zIndex: 1050,
        minWidth: '40px',
        maxHeight: menu?.style?.height || 'auto',
        overflowY: (menu?.style?.overflowY as any) || 'visible'
    };

    const menuItemStyle: CSSProperties = {
        padding: '8px 12px',
        cursor: 'pointer',
        fontSize: '14px',
        borderBottom: '1px solid #f0f0f0'
    };

    const handleToggle = () => {
        setVisible(!visible);
    };

    const handleItemClick = (item: NativeDropdownItem) => {
        item.onClick?.();
        setVisible(false);
    };

    return (
        <div style={containerStyle} ref={dropdownRef}>
            <div onClick={handleToggle}>
                {children}
            </div>
            {visible && (
                <div style={{ ...menuStyle, ...menu?.style }}>
                    {menu?.items?.map((item, index: number) => (
                        <div
                            key={item.key || index}
                            style={menuItemStyle}
                            onClick={() => handleItemClick(item)}
                            onMouseEnter={(e: MouseEvent<HTMLDivElement>) => {
                                e.currentTarget.style.backgroundColor = '#f5f5f5';
                            }}
                            onMouseLeave={(e: MouseEvent<HTMLDivElement>) => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                        >
                            {item.label}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

interface NativeRadioProps extends React.InputHTMLAttributes<HTMLInputElement> {
    children?: ReactNode;
}

interface NativeRadioComponent extends React.FC<NativeRadioProps> {
    Group: typeof NativeRadioGroup;
    Button: typeof NativeRadioButton;
}




// 原生 Radio 组件
export const NativeRadio: NativeRadioComponent = ({ children, value, checked, onChange, ...props }: NativeRadioProps) => {
    const radioStyle: CSSProperties = {
        marginRight: '8px',
        cursor: 'pointer'
    };

    const labelStyle: CSSProperties = {
        cursor: 'pointer',
        fontSize: '14px'
    };

    return (
        <label style={{ display: 'inline-flex', alignItems: 'center', marginRight: '16px' }}>
            <input
                type="radio"
                style={radioStyle}
                value={value}
                checked={checked}
                onChange={onChange}
                {...props}
            />
            <span style={labelStyle}>{children}</span>
        </label>
    );
}

interface NativeRadioGroupProps {
    children: ReactNode;
    value?: any;
    onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
    style?: CSSProperties;
}

// 原生 Radio.Group 组件
export function NativeRadioGroup({ children, value, onChange, style }: NativeRadioGroupProps) {
    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        onChange?.(e);
    };

    return (
        <div style={style}>
            {React.Children.map(children, (child) => {
                if (React.isValidElement(child)) {
                    return React.cloneElement(child, {
                        checked: (child.props as any).value === value,
                        onChange: handleChange
                    } as any);
                }
                return child;
            })}
        </div>
    );
}

NativeRadio.Group = NativeRadioGroup;
NativeRadio.Button = NativeRadioButton;

interface NativeRadioButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children?: ReactNode;
    value?: any;
    checked?: boolean;
    onChange?: (e: any) => void;
    style?: CSSProperties;
}

// 原生 Radio.Button 组件
export function NativeRadioButton({ children, value, checked, onChange, style, ...props }: NativeRadioButtonProps) {
    const buttonStyle: CSSProperties = {
        padding: '6px 15px',
        border: checked ? '1px solid #1890ff' : '1px solid #d9d9d9',
        backgroundColor: checked ? '#1890ff' : '#fff',
        color: checked ? '#fff' : '#000000d9',
        cursor: 'pointer',
        fontSize: '14px',
        borderRadius: '6px',
        outline: 'none',
        marginRight: '4px',
        transition: 'all 0.3s ease',
        fontWeight: '400',
        ...style
    };

    const handleClick = () => {
        onChange?.({ target: { value } });
    };

    return (
        <button
            style={buttonStyle}
            onClick={handleClick}
            {...props}
        >
            {children}
        </button>
    );
}

// 添加到 NativeRadio 的静态属性
(NativeRadio as any).Group = NativeRadioGroup;
(NativeRadio as any).Button = NativeRadioButton;
