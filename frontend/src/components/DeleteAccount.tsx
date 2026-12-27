import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { deleteAccount } from '../api/client'
import { useAuth } from '../auth/AuthContext'

export function DeleteAccount() {
  const { email, showSignedOut } = useAuth()
  const [isConfirming, setIsConfirming] = useState(false)
  const deletion = useMutation({ mutationFn: deleteAccount, onSuccess: showSignedOut })

  if (!isConfirming) {
    return (
      <button
        type="button"
        onClick={() => setIsConfirming(true)}
        className="h-11 w-full rounded-2xl border border-border bg-surface text-sm font-semibold text-danger transition active:scale-[0.98]"
      >
        Delete my account
      </button>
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
      className="rounded-3xl border-2 border-danger/50 bg-surface p-5"
    >
      <h3 id="delete-title" className="text-lg font-semibold">
        Delete your account?
      </h3>
      <p id="delete-text" className="mt-2 text-sm leading-relaxed text-soft">
        This deletes the account <strong className="break-all text-text">{email}</strong>, your
        profile, all your workouts and logged sets, and signs you out on all devices. It can't be
        undone.
      </p>
      {deletion.error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {deletion.error.message}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => deletion.mutate()}
          disabled={deletion.isPending}
          className="h-12 rounded-2xl bg-danger font-semibold text-zinc-950 transition active:scale-[0.98] disabled:opacity-50"
        >
          {deletion.isPending ? 'Deleting…' : 'Yes, delete everything'}
        </button>
        {/* Cancel is last because it appears where "Delete my account" was, so a double tap is
            harmless. The scroll margin keeps it above the save bar. */}
        <button
          type="button"
          autoFocus
          onClick={cancel}
          disabled={deletion.isPending}
          className="h-12 scroll-mb-36 rounded-2xl border border-border font-semibold transition active:scale-[0.98] disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
