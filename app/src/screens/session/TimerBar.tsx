import { Pause, Play, SkipForward, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { IconButton } from '../../components/ui/IconButton'
import { clock, pauseTimer, resumeTimer, skipSegment, viewTimer } from '../../core/timer'
import { beep, vibrateRestOver } from '../../lib/feedback'
import { useNow } from '../../lib/useNow'
import { setTimer, useTimer } from '../../store/timer'

export function TimerBar() {
  const timer = useTimer()
  const now = useNow(250, timer != null)
  const seen = useRef<string>('')
  const v = timer ? viewTimer(timer, now) : null
  const mark = timer && v ? `${timer.startedAt}` : ''
  const index = v?.index ?? -1

  // Signal each change once, but not when a timer is opened or was over long ago.
  useEffect(() => {
    if (!mark || index < 0) return
    const [oldMark, oldIndex] = seen.current.split('/')
    if (oldMark === mark && Number(oldIndex) < index) {
      beep()
      vibrateRestOver()
    }
    seen.current = `${mark}/${index}`
  }, [mark, index])

  if (!timer || !v) return null
  return (
    <div className={['shrink-0 border-t px-4 py-2', v.done ? 'rest-over-pulse border-accent bg-surface' : 'border-hairline bg-surface'].join(' ')}>
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <p className="truncate text-caption text-text-2">{timer.title}{v.done || v.label === timer.title ? '' : ` · ${v.label}`}</p>
          <p className="num font-numeric text-display font-semibold" role="timer">{v.done ? 'Go' : clock(v.left)}</p>
        </div>
        {v.done ? null : (
          <>
            <IconButton icon={v.paused ? Play : Pause} aria-label={v.paused ? 'Resume timer' : 'Pause timer'} onClick={() => setTimer(v.paused ? resumeTimer(timer, Date.now()) : pauseTimer(timer, Date.now()))} />
            <IconButton icon={SkipForward} aria-label="Next part of the timer" onClick={() => setTimer(skipSegment(resumeTimer(timer, Date.now()), Date.now()))} />
          </>
        )}
        <IconButton icon={X} aria-label="Close timer" onClick={() => setTimer(null)} />
      </div>
      {v.done ? null : (
        <div className="mb-1 mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
          <div className="rest-sweep h-full bg-accent" style={{ transform: `scaleX(${v.left / v.total})` }} />
        </div>
      )}
    </div>
  )
}
