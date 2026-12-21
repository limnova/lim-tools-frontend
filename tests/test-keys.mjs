import { generateKeyPairSync, sign } from 'node:crypto'
import { writeFileSync } from 'node:fs'

// One signing key per disposable test database. Never persist the private key.
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
function session(alias) {
  const userId = 'user_test_' + alias
  const header = encode({ typ: 'JWT', alg: 'RS256', kid: 'test' })
  const claims = encode({
    iss: process.env.CLERK_ISSUER,
    azp: process.env.APP_ORIGIN,
    iat: now,
    nbf: now - 5,
    exp: now + 8 * 3600,
    v: 2,
    sid: 'sess_test_' + alias,
    sub: userId,
    sts: 'active',
  })
  const input = header + '.' + claims
  const token = input + '.' + sign('RSA-SHA256', Buffer.from(input), privateKey).toString('base64url')
  return { userId, token }
}

writeFileSync('public.pem', publicKey.export({ type: 'spki', format: 'pem' }))
writeFileSync('sessions.json', JSON.stringify({ owner: session('owner'), friend: session('friend') }))
