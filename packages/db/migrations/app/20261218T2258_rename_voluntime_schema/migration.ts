#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4c5358d3cd6d22ff945c912759922dbdbd095a7212437178a49b45ef6f4cffb2/contract';
import startContract from '../../snapshots/4c5358d3cd6d22ff945c912759922dbdbd095a7212437178a49b45ef6f4cffb2/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e9d558e765e66eb37391c1da47ebd4ae68c1b57b2b27a915ea5400d07acb4d10/contract';
import endContract from '../../snapshots/e9d558e765e66eb37391c1da47ebd4ae68c1b57b2b27a915ea5400d07acb4d10/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';
import citext from '@prisma/orm-postgres-contrib/citext/runtime';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

const { sql: db, contract } = postgres({
  contract: contractFromJson<End>(endContract),
  extensions: [citext],
});

const emailCopyMatch = (
  f: { subject: unknown; heading: unknown; preview: unknown; template: unknown },
  fns: { or: (...args: unknown[]) => unknown; ilike: (field: unknown, pattern: string) => unknown },
) =>
  fns.or(
    fns.ilike(f.subject, '%VolunTime%'),
    fns.ilike(f.subject, '%Voluntime%'),
    fns.ilike(f.heading, '%VolunTime%'),
    fns.ilike(f.heading, '%Voluntime%'),
    fns.ilike(f.preview, '%VolunTime%'),
    fns.ilike(f.preview, '%Voluntime%'),
    fns.ilike(f.template, '%VolunTime%'),
    fns.ilike(f.template, '%Voluntime%'),
  );

const emailPhraseUpdates: Array<[keyof { subject: string; preview: string; template: string }, string, string]> = [
  ['subject', '{{tenant.name}} invited you to join VolunTime', '{{tenant.name}} invited you to join Time Track'],
  ['subject', '{{tenant.name}} invited you to join Voluntime', '{{tenant.name}} invited you to join Time Track'],
  ['subject', 'Your VolunTime password reset code', 'Your Time Track password reset code'],
  ['subject', 'Your Voluntime password reset code', 'Your Time Track password reset code'],
  ['preview', 'Your VolunTime password reset code is inside.', 'Your Time Track password reset code is inside.'],
  ['preview', 'Your Voluntime password reset code is inside.', 'Your Time Track password reset code is inside.'],
  [
    'template',
    '<p>An administrator created a VolunTime account for you at {{tenant.name}}.</p><p>Username: {{user.username}}</p><p>Temporary password: {{user.password}}</p><p><em>You will choose a new password the first time you sign in.</em></p><p>Sign in at <a href="{{account.url}}">{{account.url}}</a></p>',
    '<p>An administrator created a Time Track account for you at {{tenant.name}}.</p><p>Username: {{user.username}}</p><p>Temporary password: {{user.password}}</p><p><em>You will choose a new password the first time you sign in.</em></p><p>Sign in at <a href="{{account.url}}">{{account.url}}</a></p>',
  ],
  [
    'template',
    '<p>Use this code to reset your VolunTime password:</p><p>{{reset.code}}</p><p><em>The code expires in 15 minutes. If you did not ask for this, you can ignore this email.</em></p><p>Enter the code at <a href="{{reset.url}}">{{reset.url}}</a></p>',
    '<p>Use this code to reset your Time Track password:</p><p>{{reset.code}}</p><p><em>The code expires in 15 minutes. If you did not ask for this, you can ignore this email.</em></p><p>Enter the code at <a href="{{reset.url}}">{{reset.url}}</a></p>',
  ],
  [
    'template',
    '<p>Hi {{user.firstName}},</p><p>Thank you for sending this {{feedback.typeLabel}}: {{feedback.title}}. We read every report and use it to make VolunTime better.</p><p><em>We will email you again if this is completed.</em></p>',
    '<p>Hi {{user.firstName}},</p><p>Thank you for sending this {{feedback.typeLabel}}: {{feedback.title}}. We read every report and use it to make Time Track better.</p><p><em>We will email you again if this is completed.</em></p>',
  ],
  [
    'template',
    '<p>Hi {{user.firstName}},</p><p>About your {{feedback.typeLabel}} "{{feedback.title}}": {{feedback.outcome}}.</p><p>{{feedback.note}}</p><p><em>Thank you for helping us improve VolunTime.</em></p>',
    '<p>Hi {{user.firstName}},</p><p>About your {{feedback.typeLabel}} "{{feedback.title}}": {{feedback.outcome}}.</p><p>{{feedback.note}}</p><p><em>Thank you for helping us improve Time Track.</em></p>',
  ],
];

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.renameSchema({ schema: 'voluntime', to: 'timetrack' }),
      this.dataTransform(contract, 'rename-oauth-client-id', {
        check: () => db.auth.oauthClient.select('id').where((f, fns) => fns.eq(f.clientId, 'voluntime')).limit(1),
        run: [
          () => db.auth.oauthClient.update({ clientId: 'timetrack', name: 'Time Track' }).where((f, fns) => fns.eq(f.clientId, 'voluntime')),
          () => db.auth.oauthClientResource.update({ clientId: 'timetrack' }).where((f, fns) => fns.eq(f.clientId, 'voluntime')),
          () => db.auth.oauthRefreshToken.update({ clientId: 'timetrack' }).where((f, fns) => fns.eq(f.clientId, 'voluntime')),
          () => db.auth.oauthAccessToken.update({ clientId: 'timetrack' }).where((f, fns) => fns.eq(f.clientId, 'voluntime')),
          () => db.auth.oauthConsent.update({ clientId: 'timetrack' }).where((f, fns) => fns.eq(f.clientId, 'voluntime')),
        ],
      }),
      this.dataTransform(contract, 'rename-onboarding-item', {
        check: () =>
          db.portal.onboarding_item.select('id').where((f, fns) => fns.eq(f.name, 'VolunTime access')).limit(1),
        run: () =>
          db.portal.onboarding_item.update({ name: 'Time Track access' }).where((f, fns) => fns.eq(f.name, 'VolunTime access')),
      }),
      this.dataTransform(contract, 'rename-email-template-copy', {
        check: () => db.timetrack.email_template.select('id').where((f, fns) => emailCopyMatch(f, fns)).limit(1),
        run: emailPhraseUpdates.map(
          ([field, from, to]) => () =>
            db.timetrack.email_template.update({ [field]: to }).where((f, fns) => fns.eq(f[field], from)),
        ),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
