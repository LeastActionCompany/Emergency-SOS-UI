export function pickIdentifierQuery(identifier) {
  return [
    { email: identifier.toLowerCase() },
    { phone: identifier },
  ];
}
