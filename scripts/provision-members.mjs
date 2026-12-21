import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!serviceAccountPath) throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS to a private service-account JSON path (never commit it).');
const serviceAccount = JSON.parse(await readFile(serviceAccountPath, 'utf8'));
initializeApp({ credential: cert(serviceAccount), projectId: 'greatness-a0e85' });
const members = JSON.parse(await readFile(new URL('../data/members.json', import.meta.url), 'utf8'));
const rl = createInterface({ input, output });
try {
  for (const member of members) {
    const email = `${member.id}@members.greatness.local`;
    let existing;
    try { existing = await getAuth().getUserByEmail(email); } catch (e) { if (e.code !== 'auth/user-not-found') throw e; }
    const action = existing ? 'Reset password for existing' : 'Create';
    const password = await rl.question(`${action} ${member.alias} (${member.id}) — enter a unique temporary password, then share securely: `);
    if (password.length < 12) throw new Error('Use a unique password of at least 12 characters.');
    const user = existing ? await getAuth().updateUser(existing.uid, { password }) : await getAuth().createUser({ email, password, displayName: member.alias });
    const role = member.id === 'm_abd1' ? 'superAdmin' : member.id === 'm_hassan' ? 'owner' : 'member';
    await getAuth().setCustomUserClaims(user.uid, { memberId: member.id, role });
    console.log(`Provisioned ${member.id}; credentials are not written to files.`);
  }
} finally { rl.close(); }
