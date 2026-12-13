declare module 'tz-lookup' {
  /** Returns the IANA time zone name for a coordinate. */
  export default function tzlookup(latitude: number, longitude: number): string;
}
