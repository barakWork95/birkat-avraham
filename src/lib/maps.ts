/** Opens Waze (the app when installed) at the given address. */
export const wazeUrl = (address: string): string =>
  `https://waze.com/ul?q=${encodeURIComponent(address)}`
