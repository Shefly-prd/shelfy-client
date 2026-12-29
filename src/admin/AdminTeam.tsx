import { FormEvent, useCallback, useEffect, useState } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { getAdmins, inviteAdmin, removeAdmin, type AdminPerson } from '../lib/api'
import { toast } from '../lib/toast'

const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.')

/** Only shown to the owner. */
export function AdminTeam() {
  const [team, setTeam] = useState<{ owner: string; admins: AdminPerson[] } | null>(null)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState<AdminPerson | null>(null)

  const load = useCallback(async () => {
    try {
      setTeam(await getAdmins())
    } catch (err) {
      toast.error(messageOf(err))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleInvite = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      const sent = await inviteAdmin(email)
      setEmail('')
      if (sent.emailed) toast.success(`Invite sent to ${sent.email}.`)
      else toast.error(`${sent.email} was added, but the email didn’t go out. Ask them to log in to Shefly, then open this page.`, 15000)
      await load()
    } catch (err) {
      toast.error(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async () => {
    if (!removing) return
    setBusy(true)
    try {
      await removeAdmin(removing.id)
      toast.success(`${removing.email} was removed.`)
      await load()
    } catch (err) {
      toast.error(messageOf(err))
    } finally {
      setRemoving(null)
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="team-title" className="mt-8 rounded-[10px] border border-gray-200 bg-white p-5">
      <h2 id="team-title" className="text-lg font-semibold tracking-[-0.02em]">
        Admins
      </h2>
      <form onSubmit={handleInvite} className="mt-3">
        <label htmlFor="invite-email" className="text-sm text-neutral-600">
          Invite someone by email
        </label>
        <div className="mt-1.5 flex flex-wrap gap-2">
          <input
            id="invite-email"
            type="email"
            required
            maxLength={254}
            autoComplete="off"
            placeholder="name@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="tap min-w-0 flex-[1_1_14rem] rounded-[4px] border border-neutral-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="tap rounded-[4px] bg-[#181818] px-4 py-2 text-xs font-semibold text-white hover:bg-[#363636] disabled:opacity-50"
          >
            Send invite
          </button>
        </div>
      </form>

      {team && (
        <ul className="mt-5 divide-y divide-gray-200 border-t border-gray-200">
          <Person email={team.owner} status="Owner" />
          {team.admins.map((person) => (
            <Person
              key={person.id}
              email={person.email}
              status={person.joined ? 'Admin' : 'Invited, no Shefly account yet'}
              onRemove={() => setRemoving(person)}
            />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!removing}
        title={`Remove ${removing?.email ?? ''}?`}
        confirmLabel="Remove"
        danger
        busy={busy}
        onConfirm={() => void handleRemove()}
        onCancel={() => setRemoving(null)}
      >
        They lose access to this page straight away. Their Shefly account isn’t affected.
      </ConfirmDialog>
    </section>
  )
}

function Person({ email, status, onRemove }: { email: string; status: string; onRemove?: () => void }) {
  return (
    <li className="flex min-h-[60px] items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="break-words text-sm font-medium">{email}</p>
        <p className="text-xs text-gray-500">{status}</p>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${email}`}
          className="tap shrink-0 rounded-[4px] bg-gray-100 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-gray-200"
        >
          Remove
        </button>
      )}
    </li>
  )
}
