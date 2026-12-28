// The legal entity named in the site's payment policies.
// Set SELLER_LEGAL_NAME to the owner's confirmed legal business name, or their
// own full name when selling individually, to finalise the policy pages.
export const SELLER_TRADING_NAME = 'Indian Landlord';

export const SELLER_LEGAL_NAME: string | null = null;

export const sellerConfirmed = SELLER_LEGAL_NAME !== null;

export const sellerLabel = SELLER_LEGAL_NAME
  ? `${SELLER_LEGAL_NAME} (trading as ${SELLER_TRADING_NAME})`
  : SELLER_TRADING_NAME;
