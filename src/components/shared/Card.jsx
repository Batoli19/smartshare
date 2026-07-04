export default function Card({ children, hover = false, style, ...props }) {
  return (
    <div
      style={{
        background: 'white',
        borderRadius: 16,
        border: '1px solid #e2e8f0',
        transition: 'all 0.2s ease',
        ...style,
      }}
      onMouseEnter={hover ? (e) => {
        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'
        e.currentTarget.style.borderColor = '#cbd5e1'
      } : undefined}
      onMouseLeave={hover ? (e) => {
        e.currentTarget.style.boxShadow = 'none'
        e.currentTarget.style.borderColor = '#e2e8f0'
      } : undefined}
      {...props}
    >
      {children}
    </div>
  )
}

Card.Header = function CardHeader({ children, style }) {
  return <div style={{ padding: '16px 24px', borderBottom: '1px solid #f1f5f9', ...style }}>{children}</div>
}

Card.Body = function CardBody({ children, style }) {
  return <div style={{ padding: '16px 24px', ...style }}>{children}</div>
}

Card.Footer = function CardFooter({ children, style }) {
  return <div style={{ padding: '16px 24px', borderTop: '1px solid #f1f5f9', ...style }}>{children}</div>
}
