import { AuthShell, EmailMagicLinkForm, SubdomainClaimForm } from '../components/AuthShell'
import { useT } from 'quick-translate-sdk/react'
import { useAuthForm } from '../lib/useAuthForm'

export default function SignupPage() {
  const t = useT()
  const auth = useAuthForm('signup')
  const isSubdomainStep = auth.step === 'subdomain'

  return (
    <AuthShell
      title={isSubdomainStep ? t('claim.title') : t('auth.continueTo')}
      subtitle={
        isSubdomainStep
          ? t('claim.subtitle')
          : t('auth.signupSubtitle')
      }
      onGoogle={auth.handleGoogle}
      loading={auth.loading}
      hideProviders={isSubdomainStep}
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
          submitLabel={auth.awaitingLinkEmailConfirm ? t('auth.confirmContinue') : t('auth.continueEmail')}
          helperText={t('auth.emailHelp')}
          onSubmit={auth.handleEmailSubmit}
        />
      )}
    </AuthShell>
  )
}
