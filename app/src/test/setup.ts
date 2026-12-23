import 'fake-indexeddb/auto'

// Training days are local calendar dates. A zone far ahead of UTC makes any code
// that uses the UTC date fail here: at 05:00 in India it is still yesterday in UTC.
process.env.TZ = 'Asia/Kolkata'
