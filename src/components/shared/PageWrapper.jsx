import Navbar from './Navbar'
import Footer from './Footer'

export default function PageWrapper({ children, fullWidth = false, wrapperStyle }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#f8fafc',
        width: '100%',
        overflowX: 'hidden',
        ...wrapperStyle,
      }}
    >
      <Navbar />
      <main
        style={{
          flex: 1,
          maxWidth: fullWidth ? undefined : 1280,
          margin: '0 auto',
          width: '100%',
          padding: fullWidth ? '96px 0 0' : '110px 24px 40px',
        }}
      >
        {children}
      </main>
      <Footer />
    </div>
  )
}
