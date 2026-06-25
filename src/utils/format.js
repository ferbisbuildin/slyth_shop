export const formatPrice = (priceInINR, currency) => {
  if (currency === 'USD') {
    const converted = Math.round(priceInINR / 83);
    return `$${converted.toLocaleString('en-US')}`;
  } else if (currency === 'AED' || currency === 'DHIRAM' || currency === 'DIRHAM') {
    const converted = Math.round(priceInINR / 22.6);
    return `${converted.toLocaleString('en-US')} AED`;
  }
  // Default INR
  return `₹${priceInINR.toLocaleString('en-IN')}`;
};
