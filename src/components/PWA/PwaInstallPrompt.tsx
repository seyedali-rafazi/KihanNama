import { useCallback, useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Slide from '@mui/material/Slide'
import Typography from '@mui/material/Typography'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded'
import { useLanguage } from '../../context/LanguageContext'
import { useLoading } from '../../context/LoadingContext'
import {
  getDeferredInstallPrompt,
  hasHandledInstallPrompt,
  isIosDevice,
  isStandaloneMode,
  markInstallPromptHandled,
  subscribeDeferredInstallPrompt,
  type BeforeInstallPromptEvent,
} from '../../utils/pwa'

const SHOW_DELAY_MS = 600

function PwaInstallPrompt() {
  const { t } = useLanguage()
  const { isComplete } = useLoading()

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    getDeferredInstallPrompt(),
  )
  const [iosEligible] = useState<boolean>(
    () => !isStandaloneMode() && !hasHandledInstallPrompt() && isIosDevice(),
  )
  const [visible, setVisible] = useState(false)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    const unsubscribe = subscribeDeferredInstallPrompt((event) => {
      setDeferredPrompt(event)
      if (!event && hasHandledInstallPrompt()) {
        setVisible(false)
      }
    })
    return unsubscribe
  }, [])

  const mode: 'native' | 'ios' | null = deferredPrompt ? 'native' : iosEligible ? 'ios' : null

  useEffect(() => {
    if (!isComplete || !mode) return
    if (isStandaloneMode() || hasHandledInstallPrompt()) {
      setVisible(false)
      return
    }

    const timer = window.setTimeout(() => {
      if (!isStandaloneMode() && !hasHandledInstallPrompt()) {
        setVisible(true)
      }
    }, SHOW_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [isComplete, mode])

  const handleDismiss = useCallback(() => {
    markInstallPromptHandled('dismissed')
    setVisible(false)
  }, [])

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt || installing) return

    setInstalling(true)
    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      markInstallPromptHandled(outcome === 'accepted' ? 'installed' : 'dismissed')
      setVisible(false)
    } catch {
      markInstallPromptHandled('dismissed')
      setVisible(false)
    } finally {
      setInstalling(false)
    }
  }, [deferredPrompt, installing])

  if (!mode) return null

  return (
    <Box
      sx={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
        zIndex: 1400,
        display: 'flex',
        justifyContent: 'center',
        px: 2,
        pointerEvents: 'none',
      }}
    >
      <Slide direction="up" in={visible} mountOnEnter unmountOnExit timeout={300}>
        <Paper
          role="dialog"
          aria-label={t('pwaInstallTitle')}
          elevation={6}
          sx={{
            pointerEvents: 'auto',
            width: '100%',
            maxWidth: 360,
            px: 1.5,
            py: 1,
            borderRadius: '14px',
            backgroundColor: 'rgba(24, 27, 30, 0.88)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
          }}
        >
          <Box
            component="img"
            src="/pwa-192x192.png?v=6"
            alt={t('brand')}
            sx={{
              width: 32,
              height: 32,
              borderRadius: '8px',
              flexShrink: 0,
              backgroundColor: 'transparent',
            }}
          />

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="body2"
              noWrap
              sx={{
                fontWeight: 600,
                fontSize: '0.85rem',
                color: 'text.primary',
                lineHeight: 1.3,
              }}
            >
              {t('pwaInstallTitle')}
            </Typography>

            {mode === 'ios' && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.2 }}>
                <IosShareRoundedIcon sx={{ fontSize: 13, color: 'primary.light', flexShrink: 0 }} />
                <Typography
                  variant="caption"
                  noWrap
                  sx={{
                    color: 'text.secondary',
                    fontSize: '0.72rem',
                    lineHeight: 1.2,
                  }}
                >
                  {t('pwaIosInstruction')}
                </Typography>
              </Box>
            )}
          </Box>

          {mode === 'native' && (
            <Button
              variant="contained"
              size="small"
              disabled={installing}
              onClick={handleInstall}
              sx={{
                minWidth: 'auto',
                px: 1.75,
                py: 0.45,
                borderRadius: '9px',
                fontSize: '0.78rem',
                fontWeight: 600,
                boxShadow: 'none',
                flexShrink: 0,
                '&:hover': {
                  boxShadow: 'none',
                },
              }}
            >
              {t('pwaInstallButton')}
            </Button>
          )}

          <IconButton
            size="small"
            onClick={handleDismiss}
            aria-label={t('pwaCloseAria')}
            sx={{
              p: 0.5,
              color: 'text.secondary',
              flexShrink: 0,
              '&:hover': {
                color: 'text.primary',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
              },
            }}
          >
            <CloseRoundedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Paper>
      </Slide>
    </Box>
  )
}

export default PwaInstallPrompt
