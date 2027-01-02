#!/usr/bin/env node
/**
 * One-shot migration for legacy Arabic transaction category labels.
 *
 * Dry run by default. Review the counts, then rerun with --apply to write.
 * Authentication: set FIRESTORE_ACCESS_TOKEN to a Google OAuth access token
 * with Datastore/Cloud Datastore Owner permissions, or use gcloud auth login
 * so "gcloud auth print-access-token" can provide one.
 *
 * This script scans users/{uid}/transactions/* via a collection-group query.
 * It does not modify any document unless --apply is explicitly supplied.
 */
const { execFileSync } = require('node:child_process');

const projectId = process.env.FIREBASE_PROJECT_ID || 'lifeos-76407';
const apply = process.argv.includes('--apply');
const categoryMap = new Map([
  ['الطعام', 'food'],
  ['النقل', 'transport'],
  ['الفواتير', 'bills'],
  ['التسوق', 'shopping'],
  ['الصحة', 'health'],
  ['الدخل', 'income'],
  ['أخرى', 'other'],
]);

function accessToken() {
  if (process.env.FIRESTORE_ACCESS_TOKEN) return process.env.FIRESTORE_ACCESS_TOKEN;
  try {
    return execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' }).trim();
  } catch {
    throw new Error('Définissez FIRESTORE_ACCESS_TOKEN ou connectez gcloud avec les droits Firestore.');
  }
}

async function request(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  if (!response.ok) throw new Error(`Firestore API ${response.status}: ${await response.text()}`);
  return response.status === 204 ? null : response.json();
}

async function main() {
  const token = accessToken();
  const endpoint = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`;
  const rows = await request(endpoint, token, {
    method: 'POST',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'transactions', allDescendants: true }],
        select: { fields: [{ fieldPath: 'category' }] },
      },
    }),
  });

  const changes = (rows || []).flatMap((row) => {
    const document = row.document;
    const category = document?.fields?.category?.stringValue;
    const key = typeof category === 'string' ? categoryMap.get(category.trim()) : undefined;
    return key ? [{ name: document.name, from: category, to: key }] : [];
  });

  console.log(`Projet: ${projectId}`);
  console.log(`Transactions à migrer: ${changes.length}`);
  for (const item of changes) console.log(`- ${item.name}: "${item.from}" -> "${item.to}"`);

  if (!apply) {
    console.log('\nMode aperçu : aucune donnée modifiée. Relancez avec --apply après vérification.');
    return;
  }

  let updated = 0;
  for (const item of changes) {
    const url = new URL(`https://firestore.googleapis.com/v1/${item.name}`);
    url.searchParams.set('updateMask.fieldPaths', 'category');
    await request(url.toString(), token, {
      method: 'PATCH',
      body: JSON.stringify({ fields: { category: { stringValue: item.to } } }),
    });
    updated += 1;
  }
  console.log(`Migration terminée : ${updated} transaction(s) mise(s) à jour.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
