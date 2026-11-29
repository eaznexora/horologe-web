/**
 * Pure server-safe and client-safe Indian Rupee (INR) currency formatter.
 * Strictly adheres to Indian numbering system (e.g. 28,50,000).
 */
export function formatINR(val?: number, includeDecimals = true): string {
  if (val === undefined || val === null || isNaN(val)) {
    return includeDecimals ? "₹0.00" : "₹0";
  }

  const numStr = Math.floor(Math.abs(val)).toString();
  let lastThree = numStr.substring(numStr.length - 3);
  const otherNumbers = numStr.substring(0, numStr.length - 3);
  if (otherNumbers !== "") {
    lastThree = "," + lastThree;
  }
  const formattedWhole =
    otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + lastThree;
  const prefix = val < 0 ? "-₹" : "₹";

  return includeDecimals ? `${prefix}${formattedWhole}.00` : `${prefix}${formattedWhole}`;
}
