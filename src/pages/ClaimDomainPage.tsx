import { AuthShell, EmailMagicLinkForm, SubdomainClaimForm } from '../components/AuthShell'
import { useAuthForm } from '../lib/useAuthForm'

/** Claim a shop address: sign in if needed, then create a real store through the API. */
export default function ClaimDomainPage() {
  const auth = useAuthForm('claim')
  const isSubdomainStep = auth.step === 'subdomain'

  return (
    <AuthShell
      title="Claim your storefront"
      subtitle={isSubdomainStep ? 'Choose your store address on shefly.store' : 'Sign in to claim your store address'}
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
