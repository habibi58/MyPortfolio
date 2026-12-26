import { useCallback, useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import { ChatWidget, Navbar, Footer, LoadingScreen, StarrySky } from './components';
import { Home } from './pages';
import { useLenis } from './hooks';

function App() {
  useLenis();
  const [isPageThere, setIsPageThere] = useState(false);
  const [isIntroOver, setIsIntroOver] = useState(false);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false));

  const showPage = useCallback(() => setIsPageThere(true), []);
  const endIntro = useCallback(() => setIsIntroOver(true), []);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {!isIntroOver && <LoadingScreen isPageThere={isPageThere} onWritten={showPage} onFinished={endIntro} />}

      <div className="min-h-screen bg-black text-white antialiased flex w-full flex-col">
        <StarrySky />

        {/* The page only appears once the intro starts to leave, so its own
            opening animations don't play unseen behind the intro. */}
        {isPageThere && (
          <>
            <Navbar />
            <Home isIntroOver={isIntroOver} footer={<Footer />} />
            <ChatWidget />
            <Toaster
              position={isMobile ? 'top-center' : 'top-right'}
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#1e293b',
                  color: '#f1f5f9',
                  borderRadius: '12px',
                  border: '1px solid rgba(148, 163, 184, 0.1)',
                  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
                  fontFamily: 'Inter, sans-serif',
                  maxWidth: isMobile ? 'calc(100vw - 20px)' : '420px',
                  width: isMobile ? 'calc(100vw - 20px)' : 'auto',
                  marginTop: isMobile ? '0' : '60px',
                  marginRight: isMobile ? '0' : '90px',
                },
              }}
            />
          </>
        )}
      </div>
    </MotionConfig>
  );
}

export default App;