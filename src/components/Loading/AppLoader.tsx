import { useEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { keyframes } from '@mui/material/styles'
import { useLanguage } from '../../context/LanguageContext'
import { useLoading } from '../../context/LoadingContext'

const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
`

const slowDrift = keyframes`
  0% { transform: scale(1) translateY(0); }
  50% { transform: scale(1.035) translateY(-4px); }
  100% { transform: scale(1) translateY(0); }
`

const dotPulse = keyframes`
  0%, 100% { opacity: 1; transform: scale(1); box-shadow: 0 0 10px rgba(59, 130, 246, 0.9); }
  50% { opacity: 0.45; transform: scale(0.82); box-shadow: 0 0 4px rgba(59, 130, 246, 0.45); }
`

const progressGlow = keyframes`
  0%, 100% { opacity: 0.85; }
  50% { opacity: 1; }
`

function AppLoader() {
  const { t, dir } = useLanguage()
  const isRtl = dir === 'rtl'
  const { steps, displayIndex, progress, isComplete } = useLoading()
  const [visible, setVisible] = useState(true)
  const [exiting, setExiting] = useState(false)
  const [messageVisible, setMessageVisible] = useState(true)
  const [shownIndex, setShownIndex] = useState(0)
  const prevIndexRef = useRef(displayIndex)

  useEffect(() => {
    if (prevIndexRef.current === displayIndex) return

    setMessageVisible(false)
    const timer = window.setTimeout(() => {
      setShownIndex(displayIndex)
      setMessageVisible(true)
      prevIndexRef.current = displayIndex
    }, 280)

    return () => window.clearTimeout(timer)
  }, [displayIndex])

  useEffect(() => {
    if (!isComplete || exiting) return
    setExiting(true)
  }, [isComplete, exiting])

  useEffect(() => {
    if (!exiting) return

    const timer = window.setTimeout(() => {
      setVisible(false)
    }, 650)

    return () => window.clearTimeout(timer)
  }, [exiting])

  if (!visible) return null

  const step = steps[shownIndex] ?? steps[0]
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)))

  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 10001,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#02060f',
        opacity: exiting ? 0 : 1,
        transition: 'opacity 0.65s ease',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* Deep space ambient backdrop */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 85% 60% at 50% 42%, rgba(12, 34, 72, 0.28) 0%, rgba(2, 6, 15, 0.96) 72%, #02060f 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Earth horizon, orbital arc & satellite visual */}
      <Box
        sx={{
          position: 'absolute',
          top: { xs: '6%', sm: '4%', md: '2%' },
          left: '50%',
          transform: 'translateX(-50%)',
          width: { xs: '145vw', sm: '115vw', md: '100vw' },
          maxWidth: 1680,
          pointerEvents: 'none',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Box
          component="img"
          src="/loader-earth.webp"
          alt=""
          sx={{
            width: '100%',
            height: 'auto',
            display: 'block',
            animation: `${slowDrift} 14s ease-in-out infinite`,
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 74%, rgba(0,0,0,0) 100%)',
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 74%, rgba(0,0,0,0) 100%)',
          }}
        />
      </Box>

      {/* Foreground brand, tagline, glowing progress bar & status */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          width: 'min(90vw, 560px)',
          mt: { xs: '24vh', sm: '30vh', md: '34vh' },
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          animation: `${fadeUp} 0.6s ease`,
        }}
      >
        {/* Brand Title with orbital swoosh */}
        <Box sx={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', mb: 1.5 }}>
          <Box
            component="svg"
            viewBox="0 0 110 72"
            fill="none"
            aria-hidden="true"
            sx={{
              position: 'absolute',
              top: { xs: -12, sm: -16 },
              ...(isRtl
                ? { left: { xs: -24, sm: -30 }, transform: 'none' }
                : { right: { xs: -24, sm: -30 }, transform: 'scaleX(-1)' }),
              width: { xs: 76, sm: 92 },
              height: 'auto',
              pointerEvents: 'none',
              filter: 'drop-shadow(0 0 10px rgba(56, 189, 248, 0.55))',
            }}
          >
            <defs>
              <linearGradient id="loaderSwooshGrad" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M 54 14 C 12 2, -2 24, 34 62 C 18 34, 30 14, 72 20"
              stroke="url(#loaderSwooshGrad)"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
          </Box>

          <Typography
            variant="h3"
            sx={{
              position: 'relative',
              fontWeight: 800,
              fontSize: { xs: '2.1rem', sm: '2.75rem', md: '3rem' },
              letterSpacing: isRtl ? '0' : '0.02em',
              lineHeight: 1.2,
              color: '#f8fbff',
              textShadow: '0 4px 28px rgba(56, 189, 248, 0.25)',
            }}
          >
            {t('brand')}
          </Typography>
        </Box>

        {/* Subtitle with subtle side hairlines */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: { xs: 1.5, sm: 2.25 },
            mb: { xs: 3.5, sm: 4.5 },
            width: '100%',
            maxWidth: 420,
          }}
        >
          <Box
            sx={{
              flex: 1,
              maxWidth: 56,
              height: '1px',
              background: 'linear-gradient(90deg, transparent, rgba(148, 178, 214, 0.38))',
            }}
          />
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(196, 212, 232, 0.72)',
              fontSize: { xs: '0.88rem', sm: '0.98rem' },
              fontWeight: 400,
              letterSpacing: isRtl ? '0' : '0.03em',
              whiteSpace: 'nowrap',
            }}
          >
            {t('loadingSubtitle')}
          </Typography>
          <Box
            sx={{
              flex: 1,
              maxWidth: 56,
              height: '1px',
              background: 'linear-gradient(270deg, transparent, rgba(148, 178, 214, 0.38))',
            }}
          />
        </Box>

        {/* Glowing progress bar + percentage (LTR fill to match mockup) */}
        <Box
          dir="ltr"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            width: '100%',
            maxWidth: 520,
            mb: 2.25,
          }}
        >
          <Box
            sx={{
              position: 'relative',
              flex: 1,
              height: 8,
              borderRadius: 999,
              bgcolor: 'rgba(10, 22, 44, 0.65)',
              border: '1px solid rgba(96, 165, 250, 0.26)',
              overflow: 'visible',
              p: '1px',
            }}
          >
            <Box
              sx={{
                height: '100%',
                width: `${clampedProgress}%`,
                borderRadius: 999,
                background: 'linear-gradient(90deg, #2563eb 0%, #38bdf8 65%, #93c5fd 100%)',
                boxShadow:
                  '0 0 14px rgba(56, 189, 248, 0.75), 0 0 28px rgba(37, 99, 235, 0.5)',
                transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                animation: `${progressGlow} 2.4s ease-in-out infinite`,
              }}
            />
          </Box>

          <Typography
            variant="body2"
            sx={{
              minWidth: 40,
              textAlign: 'right',
              color: '#dbeafe',
              fontSize: { xs: '0.82rem', sm: '0.88rem' },
              fontWeight: 500,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '0.02em',
            }}
          >
            {clampedProgress}%
          </Typography>
        </Box>

        {/* Live step status with pulsing blue dot */}
        <Box
          sx={{
            minHeight: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.1,
            opacity: messageVisible ? 1 : 0,
            transform: messageVisible ? 'translateY(0)' : 'translateY(5px)',
            transition: 'opacity 0.28s ease, transform 0.28s ease',
          }}
        >
          <Typography
            key={`status-${shownIndex}`}
            variant="caption"
            sx={{
              color: 'rgba(186, 204, 226, 0.72)',
              fontSize: { xs: '0.8rem', sm: '0.86rem' },
              fontWeight: 400,
            }}
          >
            {t(step.descKey)}...
          </Typography>
          <Box
            sx={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              bgcolor: '#3b82f6',
              flexShrink: 0,
              animation: `${dotPulse} 1.6s ease-in-out infinite`,
            }}
          />
        </Box>
      </Box>
    </Box>
  )
}

export default AppLoader
