import { AuthShell, EmailMagicLinkForm, SubdomainClaimForm } from '../components/AuthShell'
import { useAuthForm } from '../lib/useAuthForm'

export default function SignupPage() {
  const auth = useAuthForm('signup')
  const isSubdomainStep = auth.step === 'subdomain'

  return (
    <AuthShell
      title={isSubdomainStep ? 'Claim your storefront' : 'Continue to Shefly'}
      subtitle={
        isSubdomainStep
          ? 'Choose your store address on shefly.store'
          : 'Try free for 14 days. No card needed.'
      }
      countryCode={auth.countryCode}
      onCountryChange={auth.setCountryCode}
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
          submitLabel={auth.awaitingLinkEmailConfirm ? 'Confirm email & continue' : 'Continue with email'}
          helperText="We'll email you a magic link for password-free sign-in."
          onSubmit={auth.handleEmailSubmit}
        />
      )}
    </AuthShell>
  )
}
