import { useEffect, useState } from 'react'

export function useRestTimer() {
  const [endTime, setEndTime] = useState<number | null>(null)
  const [now, setNow] = useState<number>(Date.now())

  useEffect(() => {
    if (endTime === null) return

    const interval = setInterval(() => {
      const currentTime = Date.now()
      setNow(currentTime)

      
      if (currentTime >= endTime) {
        setEndTime(null)
        clearInterval(interval)
      }
    }, 250)

    return () => clearInterval(interval)
  }, [endTime])

  const start = (seconds: number) => {
    const current = Date.now()
    setEndTime(current + seconds * 1000)
   
    setNow(current)
  }

  const stop = () => {
    setEndTime(null)
  }

  const secondsLeft = endTime === null ? 0 : Math.max(0, Math.ceil((endTime - now) / 1000))

  return { secondsLeft, start, stop }
}