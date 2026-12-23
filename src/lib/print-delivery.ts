export const FREE_NAIROBI_DELIVERY_THRESHOLD = 10_000;
export const MATATU_DELIVERY_FEE_KES = 200;

const NAIROBI_DELIVERY_ZONES = [
  "central business district", "cbd", "city centre", "city center", "industrial area",
  "spring valley", "garden estate", "nyayo estate", "imara daima", "upper hill",
  "lower hill", "south b", "south c", "westlands", "parklands", "highridge",
  "kileleshwa", "lavington", "hurlingham", "kilimani", "ngara", "pangani",
  "eastleigh", "langata", "karen", "embakasi", "donholm", "umoja", "buruburu",
  "komarock", "kayole", "fedha", "pipeline", "tassia", "kasarani", "roysambu",
  "kahawa", "zimmerman", "mirema", "ridgeways", "muthaiga", "gigiri", "runda",
  "kitisuru", "loresho", "mountain view", "dagoretti", "waithaka", "kibera",
  "mukuru", "dandora", "kariobangi", "mathare", "huruma", "kangemi",
  "mombasa road", "riverside", "chiromo", "madaraka", "nairobi west",
  "pumwani", "shauri moyo", "ziwani", "makongeni", "majengo", "garden city",
  "nyayo highrise", "kenyatta avenue", "koinange street", "university way",
  "kawangware", "riruta", "ruai", "njiru", "city stadium", "river road",
  "tom mboya", "gikomba", "jericho", "maringo", "savannah",
] as const;

function normalizeZone(zone: string) {
  return zone.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** Only recognised Nairobi neighbourhoods qualify; other delivery destinations keep normal distance pricing. */
export function isNairobiDeliveryZone(zone: string) {
  const normalized = normalizeZone(zone);
  if (normalized === "nairobi" || normalized === "nairobi county" || normalized === "nairobi city county" || normalized === "other nairobi") return true;
  return NAIROBI_DELIVERY_ZONES.some((knownZone) =>
    normalized === knownZone ||
    normalized.startsWith(`${knownZone} `) ||
    normalized.endsWith(` ${knownZone}`) ||
    normalized.includes(` ${knownZone} `),
  );
}

export function qualifiesForFreeNairobiDelivery(printSubtotal: number, zone: string) {
  return Number.isFinite(printSubtotal) &&
    printSubtotal >= FREE_NAIROBI_DELIVERY_THRESHOLD &&
    isNairobiDeliveryZone(zone);
}
