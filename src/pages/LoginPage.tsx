import { useState } from 'react'
import { AuthShell, EmailMagicLinkForm, SubdomainClaimForm } from '../components/AuthShell'
import { RecentStore } from '../components/RecentStore'
import { useT } from 'quick-translate-sdk/react'
import { getLastSignIn } from '../lib/lastSignIn'
import { useAuthForm } from '../lib/useAuthForm'

export default function LoginPage() {
  const t = useT()
  const auth = useAuthForm('login')
  const [last] = useState(getLastSignIn)
  const isSubdomainStep = auth.step === 'subdomain'

  return (
    <AuthShell
      title={isSubdomainStep ? t('claim.title') : t('auth.continueTo')}
      subtitle={
        isSubdomainStep
          ? t('claim.subtitle')
          : t('auth.loginSubtitle')
      }
      onGoogle={auth.handleGoogle}
      loading={auth.loading}
      hideProviders={isSubdomainStep}
      recentGoogle={last?.method === 'google'}
      below={!isSubdomainStep && last && <RecentStore store={last.store} />}
    >
      {isSubdomainStep ? (
        <SubdomainClaimForm
          storeName={auth.storeName}
          onStoreNameChange={auth.handleStoreNameChange}
          subdomain={auth.subdomain}
          onSubdomainChange={auth.handleSubdomainChange}
          sharesTrial={auth.hasStores}
          phone={auth.phone}
          onPhoneChange={auth.setPhone}
          availability={auth.availability}
          availabilityReason={auth.availabilityReason}
          loading={auth.loading}
          onSubmit={auth.handleSubdomainSubmit}
        />
      ) : (
        <EmailMagicLinkForm
          email={auth.email}
          onEmailChange={auth.setEmail}
          loading={auth.loading}
          submitLabel={auth.awaitingLinkEmailConfirm ? t('auth.confirmSignIn') : t('auth.continueEmail')}
          helperText={t('auth.emailHelp')}
          recent={last?.method === 'email'}
          onSubmit={auth.handleEmailSubmit}
        />
      )}
    </AuthShell>
  )
}
