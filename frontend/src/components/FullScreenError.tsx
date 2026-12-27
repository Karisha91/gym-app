import { Button } from './Button'
import { FullScreenMessage } from './FullScreenMessage'

type FullScreenErrorProps = {
  message: string
  onRetry: () => void
}

export function FullScreenError({ message, onRetry }: FullScreenErrorProps) {
  return (
    <FullScreenMessage>
      <p role="alert" className="g-error">
        {message}
      </p>
      <Button variant="primary" onClick={onRetry}>
        Try again
      </Button>
    </FullScreenMessage>
  )
}
