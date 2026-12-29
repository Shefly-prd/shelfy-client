import { FormEvent, useCallback, useEffect, useState } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { DASHBOARD_BUTTON } from '../components/ui'
import { toast } from '../lib/toast'
import { getAdmins, inviteAdmin, removeAdmin, type AdminPerson } from './api'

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
      else toast.error(`${sent.email} was added, but the email didn’t go out. Ask them to open this page and log in.`, 15000)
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
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#181818]">Admins</h1>
      <form onSubmit={handleInvite} className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#181818]">Invite an admin</h2>
        <p className="mt-0.5 text-xs text-[#626262]">They can see this admin page. Only you can invite or remove people.</p>
        <label htmlFor="invite-email" className="mt-4 block text-xs font-semibold text-neutral-800">
          Email address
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
            className="tap min-w-0 flex-[1_1_14rem] rounded-[4px] border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className={`${DASHBOARD_BUTTON} tap px-4 py-2 text-xs`}
          >
            Send invite
          </button>
        </div>
      </form>

      {team && (
        <section aria-labelledby="team-title" className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-6">
          <h2 id="team-title" className="text-lg font-semibold tracking-[-0.02em] text-[#181818]">Who has access</h2>
          <ul className="mt-2 divide-y divide-[#e9e9e9]">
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
        </section>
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
    </div>
  )
}

function Person({ email, status, onRemove }: { email: string; status: string; onRemove?: () => void }) {
  return (
    <li className="flex min-h-[60px] items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="break-words text-sm font-semibold text-neutral-900">{email}</p>
        <p className="text-xs text-[#626262]">{status}</p>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${email}`}
          className="tap shrink-0 rounded-[4px] border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-neutral-50"
        >
          Remove
        </button>
      )}
    </li>
  )
}
