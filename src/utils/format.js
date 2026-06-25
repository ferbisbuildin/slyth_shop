export const formatPrice = (priceInINR) => {
  // Always format as INR
  return `₹${priceInINR.toLocaleString('en-IN')}`;
};
