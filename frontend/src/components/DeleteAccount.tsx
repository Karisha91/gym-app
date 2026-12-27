import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { deleteAccount } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Button } from './Button'

export function DeleteAccount() {
  const { email, showSignedOut } = useAuth()
  const [isConfirming, setIsConfirming] = useState(false)
  const deletion = useMutation({ mutationFn: deleteAccount, onSuccess: showSignedOut })

  if (!isConfirming) {
    return (
      <Button variant="danger-text" onClick={() => setIsConfirming(true)}>
        Delete my account
      </Button>
    )
  }

  function cancel() {
    deletion.reset()
    setIsConfirming(false)
  }

  return (
    <div
      role="group"
      aria-labelledby="delete-title"
      aria-describedby="delete-text"
      className="g-card g-confirm"
    >
      <h3 id="delete-title" className="g-title">
        Delete your account?
      </h3>
      <p id="delete-text" className="text-soft">
        This deletes the account <strong className="break-all text-text">{email}</strong>, your
        profile, all your workouts and logged sets, and signs you out on all devices. It can't be
        undone.
      </p>
      {deletion.error && (
        <p role="alert" className="g-error">
          {deletion.error.message}
        </p>
      )}
      <div className="mt-4 grid gap-3">
        <Button variant="danger" onClick={() => deletion.mutate()} disabled={deletion.isPending}>
          {deletion.isPending ? 'Deleting…' : 'Yes, delete everything'}
        </Button>
        {/* Cancel is last because it appears where "Delete my account" was, so a double tap is
            harmless. The scroll margin in .g-confirm puts it there. */}
        <Button autoFocus onClick={cancel} disabled={deletion.isPending}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
